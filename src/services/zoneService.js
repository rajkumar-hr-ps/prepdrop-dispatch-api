const zoneStore = require('../store/zoneStore');

function getAllZones() {
  return zoneStore.findAll();
}

function getZoneById(id) {
  return zoneStore.findById(id);
}

function createZone(data) {
  return zoneStore.create({
    name: data.name,
    maxCapacity: data.maxCapacity
  });
}

function updateZone(id, updates) {
  return zoneStore.update(id, updates);
}

function incrementAvailableCount(zoneId) {
  const zone = zoneStore.findById(zoneId);
  if (!zone) return null;
  return zoneStore.incrementAvailable(zoneId);
}

function decrementAvailableCount(zoneId) {
  const zone = zoneStore.findById(zoneId);
  if (!zone) return null;
  return zoneStore.decrementAvailable(zoneId);
}

function isZoneAtCapacity(zoneId) {
  const zone = zoneStore.findById(zoneId);
  if (!zone) return false;
  return zone.availableDriverCount >= zone.maxCapacity;
}

function validateZoneExists(zoneId) {
  const zone = zoneStore.findById(zoneId);
  return zone !== null;
}

module.exports = {
  getAllZones,
  getZoneById,
  createZone,
  updateZone,
  incrementAvailableCount,
  decrementAvailableCount,
  isZoneAtCapacity,
  validateZoneExists
};
