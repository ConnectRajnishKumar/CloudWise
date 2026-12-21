const mongoose = require('mongoose');

const VALID_VM_SIZES = ['small', 'medium', 'large'];
const VALID_SIM_MODELS = ['paas', 'iaas'];

/**
 * Validates and normalises a 24-hour traffic curve array.
 */
function parseHourlyRps(hourlyRps, errors) {
  if (!Array.isArray(hourlyRps) || hourlyRps.length !== 24) {
    errors.push('hourlyRps must be an array of exactly 24 numeric values (hours 0–23).');
    return null;
  }

  const parsed = hourlyRps.map((val) => Number(val));
  const hasInvalid = parsed.some((num) => !Number.isFinite(num) || num < 0);
  if (hasInvalid) {
    errors.push('Every value in hourlyRps must be a valid number greater than or equal to 0.');
    return null;
  }

  return parsed;
}

/**
 * Validates full workload input payloads for:
 *   POST /api/estimate
 *   POST /api/scenarios
 *   PUT /api/scenarios/:id
 */
function validateWorkloadInput(req, res, next) {
  const body = req.body || {};
  const errors = [];

  const rawName = typeof body.name === 'string' ? body.name.trim() : '';
  if (!rawName) {
    errors.push('Application / workload name is required.');
  } else if (rawName.length > 120) {
    errors.push('Workload name must be at most 120 characters.');
  }

  const users = Number(body.users);
  if (!Number.isFinite(users) || users < 1 || !Number.isInteger(users)) {
    errors.push('users must be a whole number greater than or equal to 1.');
  }

  const storageGB = Number(body.storageGB);
  if (!Number.isFinite(storageGB) || storageGB < 0) {
    errors.push('storageGB must be a valid number greater than or equal to 0.');
  }

  const dataTransferGB = Number(body.dataTransferGB);
  if (!Number.isFinite(dataTransferGB) || dataTransferGB < 0) {
    errors.push('dataTransferGB must be a valid number greater than or equal to 0.');
  }

  if (typeof body.requiresOsControl !== 'boolean') {
    errors.push('requiresOsControl must be a boolean (true or false).');
  }

  if (typeof body.mustRemainOnCampus !== 'boolean') {
    errors.push('mustRemainOnCampus must be a boolean (true or false).');
  }

  const hourlyRps = parseHourlyRps(body.hourlyRps, errors);

  let preferredVmSize = null;
  if (body.preferredVmSize !== undefined && body.preferredVmSize !== null && body.preferredVmSize !== '') {
    if (!VALID_VM_SIZES.includes(body.preferredVmSize)) {
      errors.push('preferredVmSize must be one of: small, medium, large.');
    } else {
      preferredVmSize = body.preferredVmSize;
    }
  }

  let simulationModel = null;
  if (body.simulationModel !== undefined && body.simulationModel !== null && body.simulationModel !== '') {
    if (!VALID_SIM_MODELS.includes(body.simulationModel)) {
      errors.push('simulationModel must be one of: paas, iaas.');
    } else {
      simulationModel = body.simulationModel;
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Validation failed.',
        statusCode: 400,
        details: errors,
      },
    });
  }

  req.validatedWorkload = {
    name: rawName,
    templateId: typeof body.templateId === 'string' && body.templateId.trim() ? body.templateId.trim() : 'custom',
    users,
    hourlyRps,
    storageGB,
    dataTransferGB,
    requiresOsControl: body.requiresOsControl,
    mustRemainOnCampus: body.mustRemainOnCampus,
    prefersReadyMadeSoftware: Boolean(body.prefersReadyMadeSoftware),
    hybridWorkloadSplit: Boolean(body.hybridWorkloadSplit),
    sharesWithInstitutions: Boolean(body.sharesWithInstitutions),
    preferredVmSize,
    simulationModel,
  };

  return next();
}

/**
 * Validates payload for POST /api/simulate.
 */
function validateSimulationInput(req, res, next) {
  const body = req.body || {};
  const errors = [];

  const hourlyRps = parseHourlyRps(body.hourlyRps, errors);

  let model = 'paas';
  if (body.model !== undefined && body.model !== null && body.model !== '') {
    if (!VALID_SIM_MODELS.includes(body.model)) {
      errors.push('model must be one of: paas, iaas.');
    } else {
      model = body.model;
    }
  }

  let preferredVmSize = null;
  if (body.preferredVmSize !== undefined && body.preferredVmSize !== null && body.preferredVmSize !== '') {
    if (!VALID_VM_SIZES.includes(body.preferredVmSize)) {
      errors.push('preferredVmSize must be one of: small, medium, large.');
    } else {
      preferredVmSize = body.preferredVmSize;
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Validation failed.',
        statusCode: 400,
        details: errors,
      },
    });
  }

  req.validatedSimulation = {
    hourlyRps,
    model,
    preferredVmSize,
  };

  return next();
}

/**
 * Middleware factory verifying that one or more route params are valid MongoDB ObjectIds.
 */
function validateObjectIdParams(...paramNames) {
  return (req, res, next) => {
    for (const param of paramNames) {
      const value = req.params[param];
      if (!mongoose.Types.ObjectId.isValid(value)) {
        return res.status(400).json({
          success: false,
          error: {
            message: `Invalid scenario ID format for "${param}": ${value}`,
            statusCode: 400,
          },
        });
      }
    }
    return next();
  };
}

module.exports = {
  validateWorkloadInput,
  validateSimulationInput,
  validateObjectIdParams,
};
