const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/deliveryController');
const { validateDeliveryCreation } = require('../middleware/validation');

router.get('/', deliveryController.listDeliveries);
router.post('/', validateDeliveryCreation, deliveryController.createDelivery);
router.put('/:id/complete', deliveryController.completeDelivery);

module.exports = router;
