const express = require('express');
const { runSimulation } = require('../controllers/estimateController');
const { validateSimulationInput } = require('../middleware/validateWorkload');

const router = express.Router();

// POST /api/simulate
router.post('/', validateSimulationInput, runSimulation);

module.exports = router;
