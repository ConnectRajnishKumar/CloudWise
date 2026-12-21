const {
  SYSTEM_PARAMETERS,
  CURRENCY,
  RATE_CARD,
  TRAFFIC_TEMPLATES,
} = require('../config/cloudConfig');
const { getDecisionRules } = require('../services/recommendationService');

/**
 * GET /api/config
 * Exposes central system parameters, ABES Cloud fictional rate card,
 * predefined 24-hour traffic templates, and recommendation decision rules.
 */
function getConfig(_req, res) {
  res.status(200).json({
    success: true,
    data: {
      note: 'All prices are fictional ABES Cloud rates for academic simulation only. No real billing occurs.',
      currency: CURRENCY,
      systemParameters: SYSTEM_PARAMETERS,
      rateCard: RATE_CARD,
      trafficTemplates: Object.values(TRAFFIC_TEMPLATES),
      decisionRules: getDecisionRules(),
    },
  });
}

module.exports = { getConfig };
