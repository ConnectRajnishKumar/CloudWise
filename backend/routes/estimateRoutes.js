const express = require('express');
const { estimateWorkload } = require('../controllers/estimateController');
const { validateWorkloadInput } = require('../middleware/validateWorkload');

const router = express.Router();

// POST /api/estimate
router.post('/', validateWorkloadInput, estimateWorkload);

module.exports = router;
