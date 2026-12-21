/**
 * CloudWise Central Configuration (Single Source of Truth)
 *
 * All system parameters, fictional ABES Cloud rate card values, and default
 * 24-hour traffic templates live here so no numbers are hardcoded across files.
 *
 * Problem Statement 2 — Fundamental Cloud Computing (25VA302), ABES Engineering College.
 */

const SYSTEM_PARAMETERS = Object.freeze({
  targetUtilisation: 0.7, // 70%
  minInstances: 1,
  scaleUpDelayHours: 1, // New instances requested in hour t become available in hour t+1
  billingPeriodDays: 30,
  totalBillingHours: 720, // 30 * 24
});

const CURRENCY = Object.freeze({
  code: 'INR',
  symbol: '₹',
  locale: 'en-IN',
});

const RATE_CARD = Object.freeze({
  iaas: Object.freeze({
    small: Object.freeze({
      id: 'small',
      name: 'IaaS VM Small',
      vcpu: 2,
      ramGB: 4,
      hourlyRate: 4, // ₹4/hour
      capacityRps: 100, // 100 requests/second
    }),
    medium: Object.freeze({
      id: 'medium',
      name: 'IaaS VM Medium',
      vcpu: 4,
      ramGB: 8,
      hourlyRate: 8, // ₹8/hour
      capacityRps: 200, // 200 requests/second
    }),
    large: Object.freeze({
      id: 'large',
      name: 'IaaS VM Large',
      vcpu: 8,
      ramGB: 16,
      hourlyRate: 16, // ₹16/hour
      capacityRps: 400, // 400 requests/second
    }),
    reservedDiscount: 0.4, // 40% discount, billed for all 720 hours
  }),
  paas: Object.freeze({
    name: 'PaaS App Instance',
    hourlyRate: 6, // ₹6/hour per instance
    capacityRps: 150, // 150 requests/second
  }),
  saas: Object.freeze({
    name: 'SaaS Subscription',
    monthlyRatePerUser: 150, // ₹150/user/month
    capacityRps: null, // Unlimited request capacity
  }),
  onPremise: Object.freeze({
    name: 'On-Premise Server',
    oneTimeServerCost: 240000, // ₹2,40,000 one-time
    amortisationMonths: 36, // 36 months
    monthlyPowerAndMaintenance: 3000, // ₹3,000/month
  }),
  storage: Object.freeze({
    monthlyRatePerGB: 2, // ₹2/GB/month
  }),
  dataTransfer: Object.freeze({
    ratePerGB: 5, // ₹5/GB outgoing
  }),
});

/**
 * Realistic 24-hour traffic curves (requests per second for hours 00 to 23).
 * Used as quick-select templates on the Workload Input form.
 */
const TRAFFIC_TEMPLATES = Object.freeze({
  college_erp: Object.freeze({
    id: 'college_erp',
    name: 'College ERP',
    description: 'Morning attendance, daytime LMS & labs, quiet nights.',
    // Hours:    0   1   2   3   4   5   6   7   8    9   10   11   12   13   14   15   16  17  18  19  20  21  22  23
    hourlyRps: [10, 8, 6, 5, 6, 12, 25, 55, 110, 165, 180, 170, 120, 150, 160, 140, 105, 70, 50, 45, 55, 40, 25, 15],
  }),
  food_delivery: Object.freeze({
    id: 'food_delivery',
    name: 'Food Delivery',
    description: 'Sharp lunch (12–14h) and dinner (19–22h) ordering spikes.',
    hourlyRps: [25, 15, 10, 8, 8, 12, 20, 45, 70, 65, 80, 130, 240, 260, 170, 95, 85, 120, 195, 290, 320, 250, 130, 55],
  }),
  ecommerce: Object.freeze({
    id: 'ecommerce',
    name: 'E-commerce',
    description: 'Steady daytime browsing with strong evening flash-sale peaks.',
    hourlyRps: [30, 20, 15, 12, 15, 25, 45, 75, 110, 140, 175, 190, 205, 185, 195, 210, 220, 250, 285, 340, 360, 290, 160, 70],
  }),
  social_media: Object.freeze({
    id: 'social_media',
    name: 'Social Media',
    description: 'Always-on engagement with heavy late-evening viral traffic.',
    hourlyRps: [120, 75, 45, 30, 28, 40, 85, 140, 190, 210, 230, 245, 260, 255, 240, 265, 290, 330, 380, 420, 450, 390, 280, 190],
  }),
  custom: Object.freeze({
    id: 'custom',
    name: 'Custom Traffic',
    description: 'Flat baseline ready for manual hourly editing.',
    hourlyRps: Array(24).fill(50),
  }),
});

module.exports = {
  SYSTEM_PARAMETERS,
  CURRENCY,
  RATE_CARD,
  TRAFFIC_TEMPLATES,
};
