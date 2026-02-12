const driverService = require('../services/driverService');
const zoneService = require('../services/zoneService');

function listDrivers(req, res) {
  const filters = {};
  if (req.query.zoneId) filters.zoneId = req.query.zoneId;
  if (req.query.status) filters.status = req.query.status;
  const drivers = driverService.getAllDrivers(Object.keys(filters).length > 0 ? filters : undefined);
  return res.status(200).json({ data: drivers });
}

function getDriver(req, res) {
  const driver = driverService.getDriverById(req.params.id);
  if (!driver) {
    return res.status(404).json({ error: 'Driver not found' });
  }
  return res.status(200).json({ data: driver });
}

function createDriver(req, res) {
  const { name, zoneId, foodSafetyCertified } = req.body;

  if (!zoneService.validateZoneExists(zoneId)) {
    return res.status(400).json({ error: 'Specified zone does not exist' });
  }

  const driver = driverService.createDriver({
    name,
    zoneId,
    foodSafetyCertified: foodSafetyCertified === true
  });

  return res.status(201).json({ data: driver });
}

function updateStatus(req, res) {
  const { id } = req.params;
  const { status: newStatus } = req.body;

  const driver = driverService.getDriverById(id);
  if (!driver) {
    return res.status(404).json({ error: 'Driver not found' });
  }

  const transitionResult = driverService.validateStatusTransition(driver.status, newStatus);
  if (!transitionResult.valid) {
    return res.status(400).json({ error: transitionResult.message });
  }

  if (newStatus === 'available') {
    const certResult = driverService.checkCertification(driver);
    if (!certResult.certified) {
      return res.status(403).json({ error: certResult.message });
    }
  }

  if (newStatus === 'delivering' && driver.status === 'available') {
    zoneService.decrementAvailableCount(driver.zoneId);
  }

  if (newStatus === 'available' && driver.status === 'offline') {
    zoneService.incrementAvailableCount(driver.zoneId);
  }

  if (newStatus === 'available' && driver.status === 'delivering') {
    zoneService.incrementAvailableCount(driver.zoneId);
  }

  if (newStatus === 'offline' && driver.status === 'available') {
    zoneService.decrementAvailableCount(driver.zoneId);
  }

  const updatedDriver = driverService.updateDriverStatus(id, newStatus);
  return res.status(200).json({ data: updatedDriver });
}

function updateCertification(req, res) {
  const { id } = req.params;
  const { foodSafetyCertified } = req.body;

  const driver = driverService.getDriverById(id);
  if (!driver) {
    return res.status(404).json({ error: 'Driver not found' });
  }

  if (typeof foodSafetyCertified !== 'boolean') {
    return res.status(400).json({
      error: 'Validation failed',
      errors: [{ field: 'foodSafetyCertified', message: 'Must be a boolean value' }]
    });
  }

  const updatedDriver = driverService.updateCertification(id, foodSafetyCertified);
  return res.status(200).json({ data: updatedDriver });
}

module.exports = {
  listDrivers,
  getDriver,
  createDriver,
  updateStatus,
  updateCertification
};
