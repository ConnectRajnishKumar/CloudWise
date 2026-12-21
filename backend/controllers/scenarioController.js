const mongoose = require('mongoose');
const Scenario = require('../models/Scenario');
const { evaluateWorkload } = require('./estimateController');
const { roundToTwo } = require('../utils/pricingHelpers');

/**
 * Returns HTTP 503 immediately if MongoDB is disconnected, avoiding Mongoose timeout hangs.
 */
function ensureDatabaseConnected(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      error: {
        message:
          'Database is not connected. Please configure MONGODB_URI in backend/.env and restart the server.',
        statusCode: 503,
      },
    });
    return false;
  }
  return true;
}

/**
 * POST /api/scenarios
 * Recomputes recommendation, costs, and scaling simulation server-side,
 * then persists the scenario in MongoDB Atlas.
 */
async function createScenario(req, res, next) {
  if (!ensureDatabaseConnected(res)) return undefined;

  try {
    const workload = req.validatedWorkload;
    const { recommendation, costBreakdown, simulationResults } =
      evaluateWorkload(workload);

    const scenario = await Scenario.create({
      name: workload.name,
      workloadInputs: workload,
      recommendation,
      deploymentModel: recommendation.deploymentModel,
      costBreakdown,
      simulationResults,
    });

    return res.status(201).json({
      success: true,
      data: scenario,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/scenarios
 * Lists all saved scenarios ordered from newest to oldest.
 */
async function getScenarios(_req, res, next) {
  if (!ensureDatabaseConnected(res)) return undefined;

  try {
    const scenarios = await Scenario.find().sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      count: scenarios.length,
      data: scenarios,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/scenarios/:id
 * Retrieves a single saved scenario (supports shareable /scenario/:id URLs).
 */
async function getScenarioById(req, res, next) {
  if (!ensureDatabaseConnected(res)) return undefined;

  try {
    const scenario = await Scenario.findById(req.params.id).lean();
    if (!scenario) {
      return res.status(404).json({
        success: false,
        error: {
          message: `Scenario not found with ID: ${req.params.id}`,
          statusCode: 404,
        },
      });
    }

    return res.status(200).json({
      success: true,
      data: scenario,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/scenarios/:id
 * Updates a saved scenario and recalculates all outputs server-side.
 */
async function updateScenario(req, res, next) {
  if (!ensureDatabaseConnected(res)) return undefined;

  try {
    const workload = req.validatedWorkload;
    const { recommendation, costBreakdown, simulationResults } =
      evaluateWorkload(workload);

    const updated = await Scenario.findByIdAndUpdate(
      req.params.id,
      {
        name: workload.name,
        workloadInputs: workload,
        recommendation,
        deploymentModel: recommendation.deploymentModel,
        costBreakdown,
        simulationResults,
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        error: {
          message: `Scenario not found with ID: ${req.params.id}`,
          statusCode: 404,
        },
      });
    }

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/scenarios/:id
 * Permanently deletes a saved scenario from MongoDB Atlas.
 */
async function deleteScenario(req, res, next) {
  if (!ensureDatabaseConnected(res)) return undefined;

  try {
    const deleted = await Scenario.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: {
          message: `Scenario not found with ID: ${req.params.id}`,
          statusCode: 404,
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: `Scenario "${deleted.name}" deleted successfully.`,
      data: { id: deleted._id },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/scenarios/compare/:id1/:id2
 * Compares two saved scenarios side by side and highlights the cheaper option.
 */
async function compareScenarios(req, res, next) {
  if (!ensureDatabaseConnected(res)) return undefined;

  try {
    const { id1, id2 } = req.params;
    const [scenarioA, scenarioB] = await Promise.all([
      Scenario.findById(id1).lean(),
      Scenario.findById(id2).lean(),
    ]);

    if (!scenarioA || !scenarioB) {
      const missing = [];
      if (!scenarioA) missing.push(id1);
      if (!scenarioB) missing.push(id2);
      return res.status(404).json({
        success: false,
        error: {
          message: `Scenario(s) not found: ${missing.join(', ')}`,
          statusCode: 404,
        },
      });
    }

    const costA = scenarioA.costBreakdown?.cheapestOption?.totalMonthlyCost ?? 0;
    const costB = scenarioB.costBreakdown?.cheapestOption?.totalMonthlyCost ?? 0;
    const elasticA = scenarioA.simulationResults?.summary?.elasticMonthlyCost ?? 0;
    const elasticB = scenarioB.simulationResults?.summary?.elasticMonthlyCost ?? 0;

    const monthlyDifference = roundToTwo(Math.abs(costA - costB));
    const maxCost = Math.max(costA, costB);
    const percentageDifference =
      maxCost > 0 ? roundToTwo((monthlyDifference / maxCost) * 100) : 0;

    let cheaperScenarioId = null;
    let cheaperScenarioName = 'Tie (Equal Monthly Cost)';
    if (costA < costB) {
      cheaperScenarioId = String(scenarioA._id);
      cheaperScenarioName = scenarioA.name;
    } else if (costB < costA) {
      cheaperScenarioId = String(scenarioB._id);
      cheaperScenarioName = scenarioB.name;
    }

    return res.status(200).json({
      success: true,
      data: {
        scenarioA,
        scenarioB,
        comparison: {
          cheaperScenarioId,
          cheaperScenarioName,
          monthlyCostDifference: monthlyDifference,
          percentageDifference,
          elasticCostDifference: roundToTwo(Math.abs(elasticA - elasticB)),
          metrics: {
            users: {
              a: scenarioA.workloadInputs.users,
              b: scenarioB.workloadInputs.users,
            },
            storageGB: {
              a: scenarioA.workloadInputs.storageGB,
              b: scenarioB.workloadInputs.storageGB,
            },
            dataTransferGB: {
              a: scenarioA.workloadInputs.dataTransferGB,
              b: scenarioB.workloadInputs.dataTransferGB,
            },
            serviceModel: {
              a: scenarioA.recommendation?.serviceModel,
              b: scenarioB.recommendation?.serviceModel,
            },
            deploymentModel: {
              a: scenarioA.deploymentModel,
              b: scenarioB.deploymentModel,
            },
            cheapestMonthlyCost: {
              a: costA,
              b: costB,
            },
            cheapestOptionName: {
              a: scenarioA.costBreakdown?.cheapestOption?.name,
              b: scenarioB.costBreakdown?.cheapestOption?.name,
            },
            elasticMonthlyCost: {
              a: elasticA,
              b: elasticB,
            },
            potentialSavings: {
              a: scenarioA.costBreakdown?.potentialSavings?.amount ?? 0,
              b: scenarioB.costBreakdown?.potentialSavings?.amount ?? 0,
            },
            slaBreachHours: {
              a: scenarioA.simulationResults?.summary?.slaBreachHours ?? 0,
              b: scenarioB.simulationResults?.summary?.slaBreachHours ?? 0,
            },
          },
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createScenario,
  getScenarios,
  getScenarioById,
  updateScenario,
  deleteScenario,
  compareScenarios,
};
