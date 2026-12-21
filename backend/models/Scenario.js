const mongoose = require('mongoose');

const workloadInputsSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Workload name is required.'],
      trim: true,
      maxlength: [120, 'Workload name must be at most 120 characters.'],
    },
    templateId: {
      type: String,
      trim: true,
      default: 'custom',
    },
    users: {
      type: Number,
      required: [true, 'Number of users is required.'],
      min: [1, 'Number of users must be at least 1.'],
    },
    hourlyRps: {
      type: [Number],
      required: [true, '24-hour traffic curve (hourlyRps) is required.'],
      validate: {
        validator(arr) {
          return (
            Array.isArray(arr) &&
            arr.length === 24 &&
            arr.every((val) => typeof val === 'number' && Number.isFinite(val) && val >= 0)
          );
        },
        message: 'hourlyRps must contain exactly 24 non-negative numbers.',
      },
    },
    storageGB: {
      type: Number,
      required: [true, 'Storage requirement (GB) is required.'],
      min: [0, 'Storage cannot be negative.'],
    },
    dataTransferGB: {
      type: Number,
      required: [true, 'Monthly outgoing data transfer (GB) is required.'],
      min: [0, 'Data transfer cannot be negative.'],
    },
    requiresOsControl: {
      type: Boolean,
      required: [true, 'requiresOsControl flag is required.'],
      default: false,
    },
    mustRemainOnCampus: {
      type: Boolean,
      required: [true, 'mustRemainOnCampus flag is required.'],
      default: false,
    },
    prefersReadyMadeSoftware: {
      type: Boolean,
      default: false,
    },
    hybridWorkloadSplit: {
      type: Boolean,
      default: false,
    },
    sharesWithInstitutions: {
      type: Boolean,
      default: false,
    },
    preferredVmSize: {
      type: String,
      enum: ['small', 'medium', 'large', null],
      default: null,
    },
    simulationModel: {
      type: String,
      enum: ['paas', 'iaas', null],
      default: null,
    },
  },
  { _id: false }
);

const scenarioSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Scenario name is required.'],
      trim: true,
      maxlength: [120, 'Scenario name must be at most 120 characters.'],
    },
    workloadInputs: {
      type: workloadInputsSchema,
      required: true,
    },
    recommendation: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    deploymentModel: {
      type: String,
      required: true,
      enum: ['Public Cloud', 'Private Cloud', 'Hybrid Cloud', 'Community Cloud'],
    },
    costBreakdown: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    simulationResults: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

module.exports = mongoose.model('Scenario', scenarioSchema);
