const { SYSTEM_PARAMETERS, RATE_CARD } = require('../config/cloudConfig');

/**
 * Rounds a number to 2 decimal places for consistent currency output.
 */
function roundToTwo(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates usable capacity per instance after applying target utilisation (70%).
 */
function getEffectiveCapacity(capacityRps) {
  return capacityRps * SYSTEM_PARAMETERS.targetUtilisation;
}

/**
 * Calculates required instances for a given RPS using the exact CloudWise formula:
 *   instances = ceil(rps / (instanceCapacity * targetUtilisation))
 * Enforces the minimum instance count from SYSTEM_PARAMETERS.
 */
function calculateRequiredInstances(requestsPerSecond, capacityRps) {
  const safeRps = Math.max(0, Number(requestsPerSecond) || 0);
  const effectiveCapacity = getEffectiveCapacity(capacityRps);
  const rawInstances = Math.ceil(safeRps / effectiveCapacity);
  return Math.max(SYSTEM_PARAMETERS.minInstances, rawInstances);
}

/**
 * Selects the most appropriate IaaS VM tier based on peak RPS (or optional override).
 * Chooses the smallest VM whose single-instance effective capacity handles peak RPS,
 * falling back to VM Large for workloads that need horizontal scaling beyond Medium.
 */
function selectIaasVm(peakRps, preferredSize) {
  const iaasTiers = RATE_CARD.iaas;
  const validSizes = ['small', 'medium', 'large'];

  if (preferredSize && validSizes.includes(preferredSize)) {
    return iaasTiers[preferredSize];
  }

  const safePeak = Math.max(0, Number(peakRps) || 0);

  if (safePeak <= getEffectiveCapacity(iaasTiers.small.capacityRps)) {
    return iaasTiers.small;
  }
  if (safePeak <= getEffectiveCapacity(iaasTiers.medium.capacityRps)) {
    return iaasTiers.medium;
  }
  return iaasTiers.large;
}

/**
 * Calculates discounted hourly rate for Reserved IaaS (40% off).
 */
function getReservedHourlyRate(hourlyRate) {
  return roundToTwo(hourlyRate * (1 - RATE_CARD.iaas.reservedDiscount));
}

/**
 * Calculates monthly fixed cost for on-premise hardware:
 *   (₹2,40,000 / 36) + ₹3,000
 */
function getOnPremiseMonthlyFixedCost() {
  const { oneTimeServerCost, amortisationMonths, monthlyPowerAndMaintenance } =
    RATE_CARD.onPremise;
  const amortisedHardware = oneTimeServerCost / amortisationMonths;
  return {
    amortisedHardware: roundToTwo(amortisedHardware),
    monthlyMaintenance: monthlyPowerAndMaintenance,
    totalMonthlyCompute: roundToTwo(amortisedHardware + monthlyPowerAndMaintenance),
  };
}

/**
 * Calculates shared monthly storage cost: storageGB * ₹2/GB/month.
 */
function calculateStorageCost(storageGB) {
  const safeStorage = Math.max(0, Number(storageGB) || 0);
  return roundToTwo(safeStorage * RATE_CARD.storage.monthlyRatePerGB);
}

/**
 * Calculates shared monthly outgoing data transfer cost: dataTransferGB * ₹5/GB.
 */
function calculateDataTransferCost(dataTransferGB) {
  const safeTransfer = Math.max(0, Number(dataTransferGB) || 0);
  return roundToTwo(safeTransfer * RATE_CARD.dataTransfer.ratePerGB);
}

module.exports = {
  roundToTwo,
  getEffectiveCapacity,
  calculateRequiredInstances,
  selectIaasVm,
  getReservedHourlyRate,
  getOnPremiseMonthlyFixedCost,
  calculateStorageCost,
  calculateDataTransferCost,
};
