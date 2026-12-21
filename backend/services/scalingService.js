const { SYSTEM_PARAMETERS, RATE_CARD } = require('../config/cloudConfig');
const {
  roundToTwo,
  getEffectiveCapacity,
  calculateRequiredInstances,
  selectIaasVm,
} = require('../utils/pricingHelpers');

/**
 * Formats an hour index (0..23) as a readable label like "09:00".
 */
function formatHourLabel(hour) {
  return `${String(hour).padStart(2, '0')}:00`;
}

/**
 * Runs a 24-hour auto-scaling simulation comparing Fixed vs Elastic provisioning.
 *
 * Key rules (all loaded from backend/config/cloudConfig.js):
 * - Target utilisation: 70%
 * - Minimum instances: 1
 * - Scale-up delay: 1 hour (new instances requested in hour t come online in hour t + delay)
 * - Scale-down: immediate when demand drops (no artificial over-billing on fall)
 * - Hour 0 starts warmed to required[0] (at least minInstances).
 */
function simulateAutoScaling(input) {
  const {
    targetUtilisation,
    minInstances,
    scaleUpDelayHours,
    billingPeriodDays,
  } = SYSTEM_PARAMETERS;

  const hourlyRps = input.hourlyRps;
  if (!Array.isArray(hourlyRps) || hourlyRps.length !== 24) {
    throw new Error('hourlyRps must be an array of exactly 24 numeric values.');
  }

  const safeCurve = hourlyRps.map((val) => Math.max(0, Number(val) || 0));
  const peakRps = Math.max(...safeCurve);

  // Select compute profile: PaaS (default) or IaaS (Small/Medium/Large)
  const modelKey = input.model === 'iaas' ? 'iaas' : 'paas';
  let profile;

  if (modelKey === 'iaas') {
    const vm = selectIaasVm(peakRps, input.preferredVmSize);
    profile = {
      model: 'IaaS',
      vmSize: vm.id,
      name: vm.name,
      hourlyRate: vm.hourlyRate,
      capacityRps: vm.capacityRps,
      effectiveCapacityRps: roundToTwo(getEffectiveCapacity(vm.capacityRps)),
    };
  } else {
    profile = {
      model: 'PaaS',
      vmSize: null,
      name: RATE_CARD.paas.name,
      hourlyRate: RATE_CARD.paas.hourlyRate,
      capacityRps: RATE_CARD.paas.capacityRps,
      effectiveCapacityRps: roundToTwo(getEffectiveCapacity(RATE_CARD.paas.capacityRps)),
    };
  }

  // Step 1: Required instances for every hour
  const requiredByHour = safeCurve.map((rps) =>
    calculateRequiredInstances(rps, profile.capacityRps)
  );
  const peakInstances = Math.max(minInstances, ...requiredByHour);

  // Step 2: Simulate Elastic provisioning with scale-up delay
  // `pendingTarget[h]` holds instances that finish launching and become ready at hour h.
  const pendingScaleUps = new Array(24).fill(0);
  let currentAvailable = Math.max(minInstances, requiredByHour[0]);

  const hourlyData = [];
  let totalRequiredInstanceHours = 0;
  let totalElasticInstanceHours = 0;
  let totalFixedInstanceHours = 0;
  let slaBreachHours = 0;
  const breachedHours = [];

  for (let hour = 0; hour < 24; hour += 1) {
    // Apply any instances that finished booting by this hour
    if (pendingScaleUps[hour] > currentAvailable) {
      currentAvailable = pendingScaleUps[hour];
    }

    const rps = safeCurve[hour];
    const requiredInstances = requiredByHour[hour];

    let availableInstances = currentAvailable;
    let requestedScaleUp = 0;
    let scaleEvent = 'steady';

    if (requiredInstances > availableInstances) {
      // Scale-up needed: new instances won't be ready until (hour + scaleUpDelayHours)
      requestedScaleUp = requiredInstances - availableInstances;
      const readyHour = hour + scaleUpDelayHours;
      if (readyHour < 24) {
        pendingScaleUps[readyHour] = Math.max(
          pendingScaleUps[readyHour],
          requiredInstances
        );
      }
      scaleEvent = 'scaling_up';
    } else if (requiredInstances < availableInstances) {
      // Demand dropped: scale down immediately to avoid idle cost
      availableInstances = Math.max(minInstances, requiredInstances);
      currentAvailable = availableInstances;
      scaleEvent = 'scaled_down';
    }

    const deficitInstances = Math.max(0, requiredInstances - availableInstances);
    const isSlaBreach = deficitInstances > 0;

    if (isSlaBreach) {
      slaBreachHours += 1;
      breachedHours.push(formatHourLabel(hour));
    }

    const fixedHourlyCost = roundToTwo(peakInstances * profile.hourlyRate);
    const elasticHourlyCost = roundToTwo(availableInstances * profile.hourlyRate);
    const capacityProvidedRps = roundToTwo(
      availableInstances * profile.effectiveCapacityRps
    );
    const utilisationPct =
      capacityProvidedRps > 0
        ? roundToTwo(Math.min(100, (rps / (availableInstances * profile.capacityRps)) * 100))
        : 0;

    totalRequiredInstanceHours += requiredInstances;
    totalElasticInstanceHours += availableInstances;
    totalFixedInstanceHours += peakInstances;

    hourlyData.push({
      hour,
      label: formatHourLabel(hour),
      rps,
      requiredInstances,
      availableInstances,
      fixedInstances: peakInstances,
      deficitInstances,
      requestedScaleUp,
      isSlaBreach,
      scaleEvent,
      fixedHourlyCost,
      elasticHourlyCost,
      hourlySavings: roundToTwo(fixedHourlyCost - elasticHourlyCost),
      utilisationPct,
    });
  }

  // Step 3: Aggregate daily & monthly totals
  const fixedDailyCost = roundToTwo(totalFixedInstanceHours * profile.hourlyRate);
  const elasticDailyCost = roundToTwo(totalElasticInstanceHours * profile.hourlyRate);
  const fixedMonthlyCost = roundToTwo(fixedDailyCost * billingPeriodDays);
  const elasticMonthlyCost = roundToTwo(elasticDailyCost * billingPeriodDays);

  const moneySavedDaily = roundToTwo(fixedDailyCost - elasticDailyCost);
  const moneySavedMonthly = roundToTwo(fixedMonthlyCost - elasticMonthlyCost);

  const savingsPercentage =
    fixedDailyCost > 0
      ? roundToTwo((moneySavedDaily / fixedDailyCost) * 100)
      : 0;

  const overProvisioningWastePct =
    totalFixedInstanceHours > 0
      ? roundToTwo(
          ((totalFixedInstanceHours - totalRequiredInstanceHours) /
            totalFixedInstanceHours) *
            100
        )
      : 0;

  const elasticIdleHours = Math.max(
    0,
    totalElasticInstanceHours - totalRequiredInstanceHours
  );
  const elasticWastePct =
    totalElasticInstanceHours > 0
      ? roundToTwo((elasticIdleHours / totalElasticInstanceHours) * 100)
      : 0;

  return {
    parameters: {
      targetUtilisation,
      minInstances,
      scaleUpDelayHours,
      billingPeriodDays,
    },
    profile,
    summary: {
      peakRps,
      peakInstances,
      totalRequiredInstanceHours,
      totalFixedInstanceHours,
      totalElasticInstanceHours,
      fixedDailyCost,
      elasticDailyCost,
      fixedMonthlyCost,
      elasticMonthlyCost,
      moneySavedDaily,
      moneySavedMonthly,
      savingsPercentage,
      overProvisioningWastePct,
      elasticWastePct,
      slaBreachHours,
      breachedHours,
    },
    explanation: `Each ${profile.name} handles ${profile.capacityRps} req/s (${profile.effectiveCapacityRps} req/s at ${Math.round(targetUtilisation * 100)}% target utilisation). Elastic scaling uses a ${scaleUpDelayHours}-hour scale-up delay: when traffic spikes above running capacity, extra instances are requested immediately and become available the next hour, causing ${slaBreachHours} SLA breach hour(s). Billing counts running/available instances per hour.`,
    hourlyData,
  };
}

module.exports = { simulateAutoScaling };
