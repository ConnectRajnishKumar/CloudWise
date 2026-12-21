const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');

const app = require('../server');
const {
  SYSTEM_PARAMETERS,
  RATE_CARD,
  TRAFFIC_TEMPLATES,
} = require('../config/cloudConfig');
const pricingHelpers = require('../utils/pricingHelpers');
const { generateRecommendation } = require('../services/recommendationService');
const { calculateMonthlyCosts } = require('../services/costService');
const { simulateAutoScaling } = require('../services/scalingService');

describe('CloudWise Central Config & Pricing Helpers', () => {
  it('enforces exact ABES Cloud system parameters', () => {
    assert.equal(SYSTEM_PARAMETERS.targetUtilisation, 0.7);
    assert.equal(SYSTEM_PARAMETERS.minInstances, 1);
    assert.equal(SYSTEM_PARAMETERS.scaleUpDelayHours, 1);
    assert.equal(SYSTEM_PARAMETERS.billingPeriodDays, 30);
    assert.equal(SYSTEM_PARAMETERS.totalBillingHours, 720);
  });

  it('enforces exact ABES Cloud rate card values', () => {
    assert.equal(RATE_CARD.iaas.small.hourlyRate, 4);
    assert.equal(RATE_CARD.iaas.medium.hourlyRate, 8);
    assert.equal(RATE_CARD.iaas.large.hourlyRate, 16);
    assert.equal(RATE_CARD.iaas.reservedDiscount, 0.4);
    assert.equal(RATE_CARD.paas.hourlyRate, 6);
    assert.equal(RATE_CARD.paas.capacityRps, 150);
    assert.equal(RATE_CARD.saas.monthlyRatePerUser, 150);
    assert.equal(RATE_CARD.onPremise.oneTimeServerCost, 240000);
    assert.equal(RATE_CARD.onPremise.amortisationMonths, 36);
    assert.equal(RATE_CARD.onPremise.monthlyPowerAndMaintenance, 3000);
    assert.equal(RATE_CARD.storage.monthlyRatePerGB, 2);
    assert.equal(RATE_CARD.dataTransfer.ratePerGB, 5);
  });

  it('respects minimum instance count and exact ceiling thresholds', () => {
    assert.equal(pricingHelpers.calculateRequiredInstances(0, 100), 1);
    assert.equal(pricingHelpers.calculateRequiredInstances(70, 100), 1);
    assert.equal(pricingHelpers.calculateRequiredInstances(71, 100), 2);
    assert.equal(pricingHelpers.calculateRequiredInstances(105, 150), 1);
    assert.equal(pricingHelpers.calculateRequiredInstances(106, 150), 2);
  });

  it('selects appropriate VM sizes automatically and supports overrides', () => {
    assert.equal(pricingHelpers.selectIaasVm(60).id, 'small');
    assert.equal(pricingHelpers.selectIaasVm(120).id, 'medium');
    assert.equal(pricingHelpers.selectIaasVm(250).id, 'large');
    assert.equal(pricingHelpers.selectIaasVm(50, 'large').id, 'large');
  });
});

describe('Recommendation Engine', () => {
  it('recommends IaaS + Private Cloud for OS control + campus residency', () => {
    const rec = generateRecommendation({
      name: 'Legacy Exam Node',
      users: 200,
      hourlyRps: TRAFFIC_TEMPLATES.college_erp.hourlyRps,
      storageGB: 500,
      dataTransferGB: 50,
      requiresOsControl: true,
      mustRemainOnCampus: true,
    });
    assert.equal(rec.serviceModel, 'IaaS');
    assert.equal(rec.serviceRuleId, 'S1');
    assert.equal(rec.deploymentModel, 'Private Cloud');
    assert.equal(rec.deploymentRuleId, 'D2');
  });

  it('recommends SaaS + Public Cloud for small low-traffic group', () => {
    const rec = generateRecommendation({
      name: 'Club Notes',
      users: 10,
      hourlyRps: Array(24).fill(8),
      storageGB: 5,
      dataTransferGB: 2,
      requiresOsControl: false,
      mustRemainOnCampus: false,
    });
    assert.equal(rec.serviceModel, 'SaaS');
    assert.equal(rec.deploymentModel, 'Public Cloud');
  });

  it('recommends PaaS + Hybrid Cloud for bursty high-egress campus app', () => {
    const rec = generateRecommendation({
      name: 'Result Portal',
      users: 1000,
      hourlyRps: [...Array(22).fill(10), 120, 120],
      storageGB: 100,
      dataTransferGB: 300,
      requiresOsControl: false,
      mustRemainOnCampus: true,
    });
    assert.equal(rec.serviceModel, 'PaaS');
    assert.equal(rec.deploymentModel, 'Hybrid Cloud');
    assert.equal(rec.deploymentRuleId, 'D1');
  });

  it('recommends Community Cloud when shared across institutions', () => {
    const rec = generateRecommendation({
      name: 'AKTU Shared Portal',
      users: 500,
      hourlyRps: TRAFFIC_TEMPLATES.college_erp.hourlyRps,
      storageGB: 100,
      dataTransferGB: 100,
      requiresOsControl: false,
      mustRemainOnCampus: false,
      sharesWithInstitutions: true,
    });
    assert.equal(rec.deploymentModel, 'Community Cloud');
    assert.equal(rec.deploymentRuleId, 'D3');
  });

  it('handles zero-traffic curve without NaN or Infinity', () => {
    const rec = generateRecommendation({
      name: 'Idle App',
      users: 5,
      hourlyRps: Array(24).fill(0),
      storageGB: 0,
      dataTransferGB: 0,
      requiresOsControl: false,
      mustRemainOnCampus: false,
    });
    assert.ok(Number.isFinite(rec.trafficProfile.peakToAverageRatio));
  });
});

describe('Cost Calculation Engine', () => {
  it('computes exact monthly costs across all 5 models', () => {
    const cost = calculateMonthlyCosts({
      users: 100,
      hourlyRps: [...Array(20).fill(50), ...Array(4).fill(150)],
      storageGB: 100,
      dataTransferGB: 50,
    });
    const map = Object.fromEntries(cost.options.map((o) => [o.id, o]));
    assert.equal(map.iaas_on_demand.totalMonthlyCost, 11970);
    assert.equal(map.iaas_reserved.totalMonthlyCost, 7362);
    assert.equal(map.paas.totalMonthlyCost, 5490);
    assert.equal(map.saas.totalMonthlyCost, 15450);
    assert.equal(map.on_premise.totalMonthlyCost, 10116.67);
    assert.equal(cost.cheapestOption.id, 'paas');
    assert.equal(cost.potentialSavings.amount, 9960);
  });

  it('detects On-Premise break-even month for heavy constant traffic', () => {
    const heavy = calculateMonthlyCosts({
      users: 2000,
      hourlyRps: Array(24).fill(400),
      storageGB: 100,
      dataTransferGB: 50,
    });
    assert.ok(Number.isInteger(heavy.breakEvenAnalysis.breakEvenMonth));
    assert.ok(heavy.breakEvenAnalysis.breakEvenMonth > 0);
    assert.ok(heavy.breakEvenAnalysis.breakEvenMonth <= 48);
  });

  it('finds a cheaper mixed Reserved + On-Demand IaaS plan for spiky workloads', () => {
    const bursty = calculateMonthlyCosts({
      users: 500,
      hourlyRps: [...Array(20).fill(100), ...Array(4).fill(500)],
      storageGB: 50,
      dataTransferGB: 20,
    });
    const map = Object.fromEntries(bursty.options.map((o) => [o.id, o]));
    assert.ok(bursty.optimalMixedIaas.totalMonthlyCost < map.iaas_on_demand.totalMonthlyCost);
    assert.ok(bursty.optimalMixedIaas.totalMonthlyCost < map.iaas_reserved.totalMonthlyCost);
  });
});

describe('Auto-Scaling Simulation Engine', () => {
  it('models 1-hour scale-up delay, SLA breaches, and immediate scale-down', () => {
    const sim = simulateAutoScaling({
      hourlyRps: [50, 200, 350, 350, ...Array(20).fill(50)],
      model: 'paas',
    });
    assert.equal(sim.summary.peakInstances, 4);
    assert.equal(sim.summary.slaBreachHours, 2);
    assert.deepEqual(sim.summary.breachedHours, ['01:00', '02:00']);
    assert.equal(sim.hourlyData[3].availableInstances, 4);
    assert.equal(sim.hourlyData[4].scaleEvent, 'scaled_down');
    assert.equal(sim.summary.fixedMonthlyCost, 17280);
    assert.equal(sim.summary.elasticMonthlyCost, 5040);
  });

  it('safely handles spike at hour 23 and all-zero traffic', () => {
    const endSpike = simulateAutoScaling({
      hourlyRps: [...Array(23).fill(20), 400],
      model: 'paas',
    });
    assert.equal(endSpike.hourlyData[23].isSlaBreach, true);

    const zeroSim = simulateAutoScaling({
      hourlyRps: Array(24).fill(0),
      model: 'paas',
    });
    assert.equal(zeroSim.summary.peakInstances, 1);
    assert.equal(zeroSim.summary.slaBreachHours, 0);
    assert.equal(zeroSim.hourlyData[0].utilisationPct, 0);
  });
});

describe('REST API Integration', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('GET /health returns exact required schema', async () => {
    const res = await fetch(`${baseUrl}/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.status, 'ok');
    assert.equal(body.project, 'CloudWise');
    assert.equal(body.problem, 2);
    assert.ok(typeof body.roll_no === 'string');
    assert.ok(typeof body.commit === 'string');
  });

  it('GET /api/config returns rate card, 5 templates, and decision rules', async () => {
    const res = await fetch(`${baseUrl}/api/config`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.data.trafficTemplates.length, 5);
    assert.equal(body.data.decisionRules.serviceModels.length, 3);
    assert.equal(body.data.decisionRules.deploymentModels.length, 4);
  });

  it('POST /api/estimate auto-mirrors IaaS simulation when OS control is required', async () => {
    const res = await fetch(`${baseUrl}/api/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Custom VM App',
        users: 300,
        hourlyRps: TRAFFIC_TEMPLATES.college_erp.hourlyRps,
        storageGB: 100,
        dataTransferGB: 50,
        requiresOsControl: true,
        mustRemainOnCampus: false,
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.data.recommendation.serviceModel, 'IaaS');
    assert.equal(body.data.simulationResults.profile.model, 'IaaS');
  });

  it('rejects invalid inputs, bad ObjectIds, blocked origins, and malformed JSON', async () => {
    const badEstimate = await fetch(`${baseUrl}/api/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '', users: 1.5, hourlyRps: [10] }),
    });
    assert.equal(badEstimate.status, 400);

    const badId = await fetch(`${baseUrl}/api/scenarios/invalid-id`);
    assert.equal(badId.status, 400);

    const badCompare = await fetch(`${baseUrl}/api/scenarios/compare/bad1/bad2`);
    assert.equal(badCompare.status, 400);

    const noDb = await fetch(`${baseUrl}/api/scenarios`);
    assert.equal(noDb.status, 503);

    const badOrigin = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'https://blocked.example.com' },
    });
    assert.equal(badOrigin.status, 403);

    const badJson = await fetch(`${baseUrl}/api/estimate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid',
    });
    assert.equal(badJson.status, 400);

    const missing = await fetch(`${baseUrl}/api/nonexistent`);
    assert.equal(missing.status, 404);
  });
});
