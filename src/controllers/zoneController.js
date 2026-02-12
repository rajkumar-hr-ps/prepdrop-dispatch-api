const zoneService = require('../services/zoneService');
const driverService = require('../services/driverService');

function listZones(req, res) {
  const zones = zoneService.getAllZones();
  return res.status(200).json({ data: zones });
}

function getZone(req, res) {
  const zone = zoneService.getZoneById(req.params.id);
  if (!zone) {
    return res.status(404).json({ error: 'Zone not found' });
  }
  return res.status(200).json({ data: zone });
}

function createZone(req, res) {
  const { name, maxCapacity } = req.body;
  const zone = zoneService.createZone({ name, maxCapacity });
  return res.status(201).json({ data: zone });
}

function getZoneDrivers(req, res) {
  const { id } = req.params;

  const zone = zoneService.getZoneById(id);
  if (!zone) {
    return res.status(404).json({ error: 'Zone not found' });
  }

  const drivers = driverService.getAllDrivers({ zoneId: id, status: 'available' });

  return res.status(200).json({
    data: drivers,
    zone: {
      id: zone.id,
      name: zone.name,
      availableDriverCount: zone.availableDriverCount
    }
  });
}

module.exports = {
  listZones,
  getZone,
  createZone,
  getZoneDrivers
};
