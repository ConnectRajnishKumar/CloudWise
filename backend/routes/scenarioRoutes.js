const express = require('express');
const {
  createScenario,
  getScenarios,
  getScenarioById,
  updateScenario,
  deleteScenario,
  compareScenarios,
} = require('../controllers/scenarioController');
const {
  validateWorkloadInput,
  validateObjectIdParams,
} = require('../middleware/validateWorkload');

const router = express.Router();

// NOTE: Keep /compare/:id1/:id2 BEFORE /:id so Express doesn't match "compare" as an :id
router.get(
  '/compare/:id1/:id2',
  validateObjectIdParams('id1', 'id2'),
  compareScenarios
);

router.post('/', validateWorkloadInput, createScenario);
router.get('/', getScenarios);
router.get('/:id', validateObjectIdParams('id'), getScenarioById);
router.put(
  '/:id',
  validateObjectIdParams('id'),
  validateWorkloadInput,
  updateScenario
);
router.delete('/:id', validateObjectIdParams('id'), deleteScenario);

module.exports = router;
