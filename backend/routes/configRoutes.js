const express = require('express');
const { getConfig } = require('../controllers/configController');

const router = express.Router();

// GET /api/config
router.get('/', getConfig);

module.exports = router;
