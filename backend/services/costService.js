const { SYSTEM_PARAMETERS, RATE_CARD } = require('../config/cloudConfig');
const {
  roundToTwo,
  calculateRequiredInstances,
  selectIaasVm,
  getReservedHourlyRate,
  getOnPremiseMonthlyFixedCost,
  calculateStorageCost,
  calculateDataTransferCost,
} = require('../utils/pricingHelpers');

/**
 * Normalises a 24-hour RPS curve to 24 non-negative numbers.
 */
function normaliseHourlyRps(hourlyRps) {
  if (!Array.isArray(hourlyRps) || hourlyRps.length !== 24) {
    throw new Error('hourlyRps must be an array of exactly 24 numeric values.');
  }
  return hourlyRps.map((value) => Math.max(0, Number(value) || 0));
}

/**
 * Finds the cheapest combination of Reserved + On-Demand IaaS instances
 * for the selected VM size. Reserved instances are billed for all 720 hours
 * at the 40% discounted rate; extra peak demand uses On-Demand instances.
 */
function findOptimalMixedIaasPlan(hourlyRps, vm, storageCost, dataTransferCost) {
  const { billingPeriodDays, totalBillingHours } = SYSTEM_PARAMETERS;
  const reservedRate = getReservedHourlyRate(vm.hourlyRate);
  const hourlyDemand = hourlyRps.map((rps) =>
    calculateRequiredInstances(rps, vm.capacityRps)
  );
  const peakInstances = Math.max(...hourlyDemand);

  let bestPlan = null;

  for (let reservedCount = 0; reservedCount <= peakInstances; reservedCount += 1) {
    const reservedCompute = reservedCount * reservedRate * totalBillingHours;

    const dailyOnDemandInstanceHours = hourlyDemand.reduce(
      (sum, needed) => sum + Math.max(0, needed - reservedCount),
      0
    );
    const monthlyOnDemandInstanceHours = dailyOnDemandInstanceHours * billingPeriodDays;
    const onDemandCompute = monthlyOnDemandInstanceHours * vm.hourlyRate;
    const totalCompute = roundToTwo(reservedCompute + onDemandCompute);

    if (!bestPlan || totalCompute < bestPlan.computeCost) {
      bestPlan = {
        vmSize: vm.id,
        vmName: vm.name,
        reservedInstances: reservedCount,
        peakInstances,
        maxOnDemandBurstInstances: Math.max(0, peakInstances - reservedCount),
        reservedComputeCost: roundToTwo(reservedCompute),
        onDemandComputeCost: roundToTwo(onDemandCompute),
        onDemandInstanceHours: monthlyOnDemandInstanceHours,
        computeCost: totalCompute,
        storageCost,
        dataTransferCost,
        totalMonthlyCost: roundToTwo(totalCompute + storageCost + dataTransferCost),
      };
    }
  }

  return bestPlan;
}

/**
 * Calculates cumulative spend over 48 months to show when (if ever)
 * On-Premise hardware becomes cheaper than the cheapest cloud option.
 */
function calculateBreakEvenAnalysis(cheapestCloudMonthlyTotal, storageCost, dataTransferCost) {
  const { oneTimeServerCost, monthlyPowerAndMaintenance } = RATE_CARD.onPremise;
  const onPremiseRecurring = monthlyPowerAndMaintenance + storageCost + dataTransferCost;
  const horizonMonths = 48;

  let breakEvenMonth = null;
  const timeline = [];

  for (let month = 1; month <= horizonMonths; month += 1) {
    const onPremiseCumulative = roundToTwo(oneTimeServerCost + onPremiseRecurring * month);
    const cloudCumulative = roundToTwo(cheapestCloudMonthlyTotal * month);

    if (breakEvenMonth === null && onPremiseCumulative <= cloudCumulative) {
      breakEvenMonth = month;
    }

    if (month === 1 || month % 3 === 0 || month === breakEvenMonth) {
      timeline.push({
        month,
        onPremiseCumulative,
        cloudCumulative,
      });
    }
  }

  // Ensure timeline stays sorted and deduplicated by month
  const uniqueTimeline = Array.from(
    new Map(timeline.map((point) => [point.month, point])).values()
  ).sort((a, b) => a.month - b.month);

  return {
    horizonMonths,
    breakEvenMonth,
    oneTimeServerCost,
    onPremiseMonthlyRecurring: roundToTwo(onPremiseRecurring),
    cloudMonthlyTotal: roundToTwo(cheapestCloudMonthlyTotal),
    timeline: uniqueTimeline,
  };
}

/**
 * Calculates and compares monthly costs across all 5 ABES Cloud options:
 *   1. On-demand IaaS
 *   2. Reserved IaaS
 *   3. PaaS
 *   4. SaaS
 *   5. On-premise
 *
 * Uses central values strictly from backend/config/cloudConfig.js.
 */
function calculateMonthlyCosts(workload) {
  const { billingPeriodDays, totalBillingHours } = SYSTEM_PARAMETERS;
  const hourlyRps = normaliseHourlyRps(workload.hourlyRps);
  const users = Math.max(0, Number(workload.users) || 0);
  const storageGB = Math.max(0, Number(workload.storageGB) || 0);
  const dataTransferGB = Math.max(0, Number(workload.dataTransferGB) || 0);

  const storageCost = calculateStorageCost(storageGB);
  const dataTransferCost = calculateDataTransferCost(dataTransferGB);
  const peakRps = Math.max(...hourlyRps);

  // 1. On-Demand IaaS
  const selectedVm = selectIaasVm(peakRps, workload.preferredVmSize);
  const iaasHourlyInstances = hourlyRps.map((rps) =>
    calculateRequiredInstances(rps, selectedVm.capacityRps)
  );
  const iaasDailyInstanceHours = iaasHourlyInstances.reduce((sum, n) => sum + n, 0);
  const iaasMonthlyInstanceHours = iaasDailyInstanceHours * billingPeriodDays;
  const iaasPeakInstances = Math.max(...iaasHourlyInstances);
  const iaasOnDemandCompute = roundToTwo(iaasMonthlyInstanceHours * selectedVm.hourlyRate);

  // 2. Reserved IaaS (40% discount, billed all 720 hours for peak instance count)
  const reservedHourlyRate = getReservedHourlyRate(selectedVm.hourlyRate);
  const iaasReservedCompute = roundToTwo(
    iaasPeakInstances * reservedHourlyRate * totalBillingHours
  );

  // 3. PaaS (scales one instance at a time)
  const paasHourlyInstances = hourlyRps.map((rps) =>
    calculateRequiredInstances(rps, RATE_CARD.paas.capacityRps)
  );
  const paasDailyInstanceHours = paasHourlyInstances.reduce((sum, n) => sum + n, 0);
  const paasMonthlyInstanceHours = paasDailyInstanceHours * billingPeriodDays;
  const paasPeakInstances = Math.max(...paasHourlyInstances);
  const paasCompute = roundToTwo(paasMonthlyInstanceHours * RATE_CARD.paas.hourlyRate);

  // 4. SaaS (per-user monthly subscription, unlimited capacity)
  const saasCompute = roundToTwo(users * RATE_CARD.saas.monthlyRatePerUser);

  // 5. On-Premise ((₹2,40,000 / 36) + ₹3,000)
  const onPremiseFixed = getOnPremiseMonthlyFixedCost();
  const onPremiseCompute = onPremiseFixed.totalMonthlyCompute;

  const rawOptions = [
    {
      id: 'iaas_on_demand',
      name: 'On-demand IaaS',
      category: 'IaaS',
      details: `${selectedVm.name} (${selectedVm.vcpu} vCPU, ${selectedVm.ramGB} GB RAM) · ${iaasMonthlyInstanceHours} instance-hrs @ ₹${selectedVm.hourlyRate}/hr`,
      vmSize: selectedVm.id,
      peakInstances: iaasPeakInstances,
      instanceHours: iaasMonthlyInstanceHours,
      computeCost: iaasOnDemandCompute,
      storageCost,
      dataTransferCost,
      totalMonthlyCost: roundToTwo(iaasOnDemandCompute + storageCost + dataTransferCost),
    },
    {
      id: 'iaas_reserved',
      name: 'Reserved IaaS',
      category: 'IaaS',
      details: `${iaasPeakInstances} × ${selectedVm.name} · ${totalBillingHours} hrs @ ₹${reservedHourlyRate}/hr (40% off)`,
      vmSize: selectedVm.id,
      peakInstances: iaasPeakInstances,
      instanceHours: iaasPeakInstances * totalBillingHours,
      computeCost: iaasReservedCompute,
      storageCost,
      dataTransferCost,
      totalMonthlyCost: roundToTwo(iaasReservedCompute + storageCost + dataTransferCost),
    },
    {
      id: 'paas',
      name: 'PaaS',
      category: 'PaaS',
      details: `${paasMonthlyInstanceHours} instance-hrs @ ₹${RATE_CARD.paas.hourlyRate}/hr (capacity ${RATE_CARD.paas.capacityRps} req/s each)`,
      peakInstances: paasPeakInstances,
      instanceHours: paasMonthlyInstanceHours,
      computeCost: paasCompute,
      storageCost,
      dataTransferCost,
      totalMonthlyCost: roundToTwo(paasCompute + storageCost + dataTransferCost),
    },
    {
      id: 'saas',
      name: 'SaaS',
      category: 'SaaS',
      details: `${users} user(s) × ₹${RATE_CARD.saas.monthlyRatePerUser}/user/month (unlimited capacity)`,
      computeCost: saasCompute,
      storageCost,
      dataTransferCost,
      totalMonthlyCost: roundToTwo(saasCompute + storageCost + dataTransferCost),
    },
    {
      id: 'on_premise',
      name: 'On-premise',
      category: 'On-Premise',
      details: `Hardware amortised ₹${onPremiseFixed.amortisedHardware}/mo + ₹${onPremiseFixed.monthlyMaintenance}/mo maintenance`,
      amortisedHardware: onPremiseFixed.amortisedHardware,
      monthlyMaintenance: onPremiseFixed.monthlyMaintenance,
      computeCost: onPremiseCompute,
      storageCost,
      dataTransferCost,
      totalMonthlyCost: roundToTwo(onPremiseCompute + storageCost + dataTransferCost),
    },
  ];

  // Identify cheapest and most expensive options
  const sortedByCost = [...rawOptions].sort(
    (a, b) => a.totalMonthlyCost - b.totalMonthlyCost
  );
  const cheapest = sortedByCost[0];
  const mostExpensive = sortedByCost[sortedByCost.length - 1];

  // Enrich each option with comparison metrics
  const options = rawOptions.map((option) => {
    const differenceFromCheapest = roundToTwo(
      option.totalMonthlyCost - cheapest.totalMonthlyCost
    );
    const savingsVsMostExpensive = roundToTwo(
      mostExpensive.totalMonthlyCost - option.totalMonthlyCost
    );
    const percentageSavings =
      mostExpensive.totalMonthlyCost > 0
        ? roundToTwo((savingsVsMostExpensive / mostExpensive.totalMonthlyCost) * 100)
        : 0;

    return {
      ...option,
      isCheapest: option.id === cheapest.id,
      differenceFromCheapest,
      savingsVsMostExpensive,
      percentageSavings,
    };
  });

  // Cheapest pure-cloud option for Break-Even analysis
  const cloudOnlyOptions = sortedByCost.filter((opt) => opt.id !== 'on_premise');
  const cheapestCloud = cloudOnlyOptions[0];

  const potentialSavingsAmount = roundToTwo(
    mostExpensive.totalMonthlyCost - cheapest.totalMonthlyCost
  );
  const potentialSavingsPercentage =
    mostExpensive.totalMonthlyCost > 0
      ? roundToTwo((potentialSavingsAmount / mostExpensive.totalMonthlyCost) * 100)
      : 0;

  return {
    selectedVm: {
      id: selectedVm.id,
      name: selectedVm.name,
      vcpu: selectedVm.vcpu,
      ramGB: selectedVm.ramGB,
      hourlyRate: selectedVm.hourlyRate,
      reservedHourlyRate,
      capacityRps: selectedVm.capacityRps,
    },
    sharedCosts: {
      storageGB,
      storageCost,
      dataTransferGB,
      dataTransferCost,
    },
    options,
    cheapestOption: {
      id: cheapest.id,
      name: cheapest.name,
      totalMonthlyCost: cheapest.totalMonthlyCost,
    },
    mostExpensiveOption: {
      id: mostExpensive.id,
      name: mostExpensive.name,
      totalMonthlyCost: mostExpensive.totalMonthlyCost,
    },
    potentialSavings: {
      amount: potentialSavingsAmount,
      percentage: potentialSavingsPercentage,
      comparisonNote: `Choosing ${cheapest.name} instead of ${mostExpensive.name}`,
    },
    optimalMixedIaas: findOptimalMixedIaasPlan(
      hourlyRps,
      selectedVm,
      storageCost,
      dataTransferCost
    ),
    breakEvenAnalysis: calculateBreakEvenAnalysis(
      cheapestCloud.totalMonthlyCost,
      storageCost,
      dataTransferCost
    ),
  };
}

module.exports = {
  calculateMonthlyCosts,
  findOptimalMixedIaasPlan,
  calculateBreakEvenAnalysis,
};
