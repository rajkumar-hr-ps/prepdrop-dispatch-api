const { v4: uuidv4 } = require('uuid');

let zones = [];

function findAll() {
  return zones.map(z => ({ ...z }));
}

function findById(id) {
  const zone = zones.find(z => z.id === id);
  return zone ? { ...zone } : null;
}

function create(data) {
  const zone = {
    id: uuidv4(),
    name: data.name,
    maxCapacity: data.maxCapacity,
    availableDriverCount: data.availableDriverCount || 0,
    createdAt: new Date().toISOString()
  };
  zones.push(zone);
  return { ...zone };
}

function update(id, updates) {
  const index = zones.findIndex(z => z.id === id);
  if (index === -1) return null;
  const allowed = ['name', 'maxCapacity', 'availableDriverCount'];
  for (const key of allowed) {
    if (updates[key] !== undefined) {
      zones[index][key] = updates[key];
    }
  }
  zones[index].updatedAt = new Date().toISOString();
  return { ...zones[index] };
}

function incrementAvailable(zoneId) {
  const index = zones.findIndex(z => z.id === zoneId);
  if (index === -1) return null;
  zones[index].availableDriverCount += 1;
  zones[index].updatedAt = new Date().toISOString();
  return { ...zones[index] };
}

function decrementAvailable(zoneId) {
  const index = zones.findIndex(z => z.id === zoneId);
  if (index === -1) return null;
  if (zones[index].availableDriverCount > 0) {
    zones[index].availableDriverCount -= 1;
  }
  zones[index].updatedAt = new Date().toISOString();
  return { ...zones[index] };
}

function reset() {
  zones = [];
}

module.exports = { findAll, findById, create, update, incrementAvailable, decrementAvailable, reset };
