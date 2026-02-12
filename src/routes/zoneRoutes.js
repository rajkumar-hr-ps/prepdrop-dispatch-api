const express = require('express');
const router = express.Router();
const zoneController = require('../controllers/zoneController');
const { validateZoneCreation } = require('../middleware/validation');

router.get('/', zoneController.listZones);
router.post('/', validateZoneCreation, zoneController.createZone);
router.get('/:id', zoneController.getZone);
router.get('/:id/drivers', zoneController.getZoneDrivers);

module.exports = router;
