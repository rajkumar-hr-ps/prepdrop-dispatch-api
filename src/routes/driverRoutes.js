const express = require('express');
const router = express.Router();
const driverController = require('../controllers/driverController');
const { validateDriverCreation, validateStatusUpdate } = require('../middleware/validation');

router.get('/', driverController.listDrivers);
router.post('/', validateDriverCreation, driverController.createDriver);
router.get('/:id', driverController.getDriver);
router.put('/:id/status', validateStatusUpdate, driverController.updateStatus);
router.put('/:id/certification', driverController.updateCertification);

module.exports = router;
