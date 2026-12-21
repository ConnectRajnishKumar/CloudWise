const { roundToTwo } = require('../utils/pricingHelpers');

/**
 * Authoritative rule catalog displayed on the "How We Decide" page.
 * Keeping rules alongside the engine guarantees docs and logic never drift apart.
 */
const DECISION_RULES = Object.freeze({
  serviceModels: Object.freeze([
    {
      id: 'S1',
      model: 'IaaS',
      priority: 1,
      condition: 'OS-level control is required (requiresOsControl = true)',
      explanation:
        'Workloads needing custom OS configurations, kernel tuning, low-level networking, or legacy drivers require virtual machines where you control the operating system.',
      bestFor: 'Custom servers, legacy software, security appliances, specialised runtimes.',
    },
    {
      id: 'S2',
      model: 'SaaS',
      priority: 2,
      condition:
        'Ready-made software is preferred, OR small low-traffic group (users ≤ 25 and peak RPS ≤ 30) without OS-control needs',
      explanation:
        'When infrastructure management adds unnecessary overhead—or the team is small with light traffic—a per-user subscription eliminates patching, scaling, and ops effort.',
      bestFor: 'Standard business tools, small internal apps, quick-launch portals.',
    },
    {
      id: 'S3',
      model: 'PaaS',
      priority: 3,
      condition: 'Default for custom workloads without OS-level control requirements',
      explanation:
        'Developers focus purely on application code while the platform handles server provisioning, patching, runtime updates, and elastic scaling.',
      bestFor: 'Web apps, REST APIs, student portals, e-commerce, and food delivery backends.',
    },
  ]),
  deploymentModels: Object.freeze([
    {
      id: 'D1',
      model: 'Hybrid Cloud',
      priority: 1,
      condition:
        'Data must remain on campus AND either hybrid split is selected, OR traffic is very bursty (peak/average ≥ 3.0) with high outgoing transfer (≥ 200 GB)',
      explanation:
        'Keeps sensitive records inside campus/private infrastructure while bursting stateless web traffic onto public cloud capacity during demand spikes.',
      bestFor: 'University portals with exam spikes, fintech, healthcare, and ERP + public mobile apps.',
    },
    {
      id: 'D2',
      model: 'Private Cloud',
      priority: 2,
      condition: 'Data must remain on campus (mustRemainOnCampus = true)',
      explanation:
        'Ensures strict data residency, physical isolation, and institutional control for regulated or confidential datasets.',
      bestFor: 'Internal academic records, confidential databases, strict compliance workloads.',
    },
    {
      id: 'D3',
      model: 'Community Cloud',
      priority: 3,
      condition: 'Shared across multiple institutions or partner organisations (sharesWithInstitutions = true)',
      explanation:
        'Pools infrastructure cost and governance across organisations that share security policies, curricula, or regulatory requirements.',
      bestFor: 'Inter-college consortiums, research collaborations, shared municipal platforms.',
    },
    {
      id: 'D4',
      model: 'Public Cloud',
      priority: 4,
      condition: 'Default for general workloads with no campus-residency requirement',
      explanation:
        'Delivers zero upfront hardware cost, rapid elastic scaling, pay-as-you-go billing, and managed availability.',
      bestFor: 'Startups, consumer apps, SaaS platforms, variable-traffic workloads.',
    },
  ]),
});

const SERVICE_MODEL_NOTES = Object.freeze({
  IaaS: {
    label: 'Infrastructure as a Service',
    managementLevel: 'You manage OS, runtime, middleware, and app code.',
    keyBenefit: 'Maximum customisation and full OS-level control.',
  },
  PaaS: {
    label: 'Platform as a Service',
    managementLevel: 'Provider manages servers & OS; you deploy app code.',
    keyBenefit: 'Faster delivery with automated scaling and lower ops effort.',
  },
  SaaS: {
    label: 'Software as a Service',
    managementLevel: 'Provider manages everything; you subscribe per user.',
    keyBenefit: 'Zero infrastructure maintenance and unlimited request capacity.',
  },
});

/**
 * Summarises a 24-hour RPS array into key traffic characteristics.
 */
function analyseTrafficProfile(hourlyRps) {
  const safeCurve =
    Array.isArray(hourlyRps) && hourlyRps.length > 0
      ? hourlyRps.map((val) => Math.max(0, Number(val) || 0))
      : [0];

  const peakRps = Math.max(...safeCurve);
  const minRps = Math.min(...safeCurve);
  const totalRps = safeCurve.reduce((sum, val) => sum + val, 0);
  const averageRps = roundToTwo(totalRps / safeCurve.length);
  const peakToAverageRatio =
    averageRps > 0 ? roundToTwo(peakRps / averageRps) : 1;

  return {
    peakRps,
    minRps,
    averageRps,
    peakToAverageRatio,
    isSpiky: peakToAverageRatio >= 2.0,
  };
}

/**
 * Rule-based recommendation engine evaluating actual workload inputs.
 * Returns recommended service model, deployment model, rule IDs, explanations,
 * traffic characteristics, and brief trade-off notes for alternative models.
 */
function generateRecommendation(workload) {
  const users = Math.max(0, Number(workload.users) || 0);
  const storageGB = Math.max(0, Number(workload.storageGB) || 0);
  const dataTransferGB = Math.max(0, Number(workload.dataTransferGB) || 0);
  const requiresOsControl = Boolean(workload.requiresOsControl);
  const mustRemainOnCampus = Boolean(workload.mustRemainOnCampus);
  const prefersReadyMadeSoftware = Boolean(workload.prefersReadyMadeSoftware);
  const hybridWorkloadSplit = Boolean(workload.hybridWorkloadSplit);
  const sharesWithInstitutions = Boolean(workload.sharesWithInstitutions);

  const trafficProfile = analyseTrafficProfile(workload.hourlyRps);

  // ---- Service Model Decision (S1 -> S2 -> S3) ----
  let serviceModel;
  let serviceRuleId;
  const serviceReasoning = [];

  if (requiresOsControl) {
    serviceModel = 'IaaS';
    serviceRuleId = 'S1';
    serviceReasoning.push(
      'You indicated that OS-level control is required (custom software, kernel settings, or direct VM access).'
    );
    serviceReasoning.push(
      `Peak load reaches ${trafficProfile.peakRps} req/s across ${users} user(s); virtual machines let you choose and scale VM sizes directly.`
    );
  } else if (prefersReadyMadeSoftware) {
    serviceModel = 'SaaS';
    serviceRuleId = 'S2';
    serviceReasoning.push(
      'You indicated a preference for a ready-made software subscription without managing servers or deployments.'
    );
    serviceReasoning.push(
      `SaaS offers unlimited request capacity for ${users} user(s) at a predictable per-user monthly fee.`
    );
  } else if (users <= 25 && trafficProfile.peakRps <= 30) {
    serviceModel = 'SaaS';
    serviceRuleId = 'S2';
    serviceReasoning.push(
      `No OS-level control is required, and your workload is lightweight (${users} user(s), peak ${trafficProfile.peakRps} req/s).`
    );
    serviceReasoning.push(
      'A ready-made SaaS subscription removes server maintenance overhead and typically beats dedicated always-on compute for small teams.'
    );
  } else {
    serviceModel = 'PaaS';
    serviceRuleId = 'S3';
    serviceReasoning.push(
      'OS-level control is not required, so managing raw virtual machines adds unnecessary operational work.'
    );
    serviceReasoning.push(
      `PaaS handles runtime patching and scales automatically around your peak traffic of ${trafficProfile.peakRps} req/s (avg ${trafficProfile.averageRps} req/s).`
    );
    if (trafficProfile.isSpiky) {
      serviceReasoning.push(
        `Your traffic curve is spiky (peak-to-average ratio ${trafficProfile.peakToAverageRatio}x), which strongly benefits from elastic instance scaling.`
      );
    }
  }

  // ---- Deployment Model Decision (D1 -> D2 -> D3 -> D4) ----
  let deploymentModel;
  let deploymentRuleId;
  const deploymentReasoning = [];

  if (
    mustRemainOnCampus &&
    (hybridWorkloadSplit ||
      (trafficProfile.peakToAverageRatio >= 3 && dataTransferGB >= 200))
  ) {
    deploymentModel = 'Hybrid Cloud';
    deploymentRuleId = 'D1';
    if (hybridWorkloadSplit) {
      deploymentReasoning.push(
        'Sensitive data stays on campus while other application layers can run in public cloud.'
      );
    } else {
      deploymentReasoning.push(
        `Data must stay on campus, yet traffic is highly bursty (${trafficProfile.peakToAverageRatio}x peak/avg) with ${dataTransferGB} GB/month outgoing transfer.`
      );
    }
    deploymentReasoning.push(
      'Hybrid Cloud keeps confidential storage private while absorbing external spikes elastically in public cloud.'
    );
  } else if (mustRemainOnCampus) {
    deploymentModel = 'Private Cloud';
    deploymentRuleId = 'D2';
    deploymentReasoning.push(
      'You specified that data must remain on campus for compliance, privacy, or institutional control.'
    );
    deploymentReasoning.push(
      `Private Cloud isolates your ${storageGB} GB of data inside dedicated campus-controlled infrastructure.`
    );
  } else if (sharesWithInstitutions) {
    deploymentModel = 'Community Cloud';
    deploymentRuleId = 'D3';
    deploymentReasoning.push(
      'Your workload is shared among multiple institutions or partner organisations with aligned requirements.'
    );
    deploymentReasoning.push(
      'Community Cloud distributes infrastructure cost and governance across participating organisations.'
    );
  } else {
    deploymentModel = 'Public Cloud';
    deploymentRuleId = 'D4';
    deploymentReasoning.push(
      'No campus data-residency constraint is required, so Public Cloud is the default cost-effective choice.'
    );
    deploymentReasoning.push(
      `You avoid upfront hardware expenditure and get elastic capacity for ${trafficProfile.peakRps} peak req/s and ${dataTransferGB} GB/month transfer.`
    );
  }

  const alternativeOptions = Object.entries(SERVICE_MODEL_NOTES)
    .filter(([model]) => model !== serviceModel)
    .map(([model, info]) => ({
      model,
      ...info,
    }));

  return {
    serviceModel,
    serviceModelLabel: SERVICE_MODEL_NOTES[serviceModel].label,
    serviceRuleId,
    serviceReasoning,
    deploymentModel,
    deploymentRuleId,
    deploymentReasoning,
    trafficProfile,
    summary: `Recommended ${serviceModel} on ${deploymentModel} (rules ${serviceRuleId} & ${deploymentRuleId}) for "${workload.name || 'Unnamed Workload'}".`,
    alternativeOptions,
  };
}

function getDecisionRules() {
  return DECISION_RULES;
}

module.exports = {
  generateRecommendation,
  analyseTrafficProfile,
  getDecisionRules,
};
