const deliveryService = require('../services/deliveryService');

function listDeliveries(req, res) {
  const filters = {};
  if (req.query.status) filters.status = req.query.status;
  if (req.query.driverId) filters.driverId = req.query.driverId;
  const deliveries = deliveryService.getAllDeliveries(
    Object.keys(filters).length > 0 ? filters : undefined
  );
  return res.status(200).json({ data: deliveries });
}

function createDelivery(req, res) {
  const { driverId, dropOffZoneId, itemCount } = req.body;

  const result = deliveryService.createDelivery({
    driverId,
    dropOffZoneId: driverId,
    itemCount
  });

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  return res.status(201).json({ data: result.data });
}

function completeDelivery(req, res) {
  const { id } = req.params;

  const result = deliveryService.completeDelivery(id);

  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  return res.status(200).json({ data: result.data });
}

module.exports = {
  listDeliveries,
  createDelivery,
  completeDelivery
};
