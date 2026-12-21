const { generateRecommendation } = require('../services/recommendationService');
const { calculateMonthlyCosts } = require('../services/costService');
const { simulateAutoScaling } = require('../services/scalingService');

/**
 * Runs the full CloudWise evaluation pipeline (recommendation + cost + scaling)
 * strictly on the backend. Reused by /api/estimate and scenario create/update.
 */
function evaluateWorkload(workload) {
  const recommendation = generateRecommendation(workload);
  const costBreakdown = calculateMonthlyCosts(workload);

  // If the user explicitly picked a simulation model use it; otherwise mirror the recommendation
  const effectiveSimModel =
    workload.simulationModel ||
    (recommendation.serviceModel === 'IaaS' ? 'iaas' : 'paas');

  const simulationResults = simulateAutoScaling({
    hourlyRps: workload.hourlyRps,
    model: effectiveSimModel,
    preferredVmSize: workload.preferredVmSize,
  });

  return {
    recommendation,
    costBreakdown,
    simulationResults,
  };
}

/**
 * POST /api/estimate
 * Accepts workload JSON and returns complete recommendation, cost breakdown,
 * and 24-hour auto-scaling simulation without persisting to MongoDB.
 */
function estimateWorkload(req, res, next) {
  try {
    const workload = req.validatedWorkload;
    const evaluation = evaluateWorkload(workload);

    return res.status(200).json({
      success: true,
      data: {
        workloadInputs: workload,
        ...evaluation,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/simulate
 * Runs the 24-hour auto-scaling simulation independently for interactive tuning.
 */
function runSimulation(req, res, next) {
  try {
    const result = simulateAutoScaling(req.validatedSimulation);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  evaluateWorkload,
  estimateWorkload,
  runSimulation,
};
