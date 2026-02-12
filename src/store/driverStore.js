const { v4: uuidv4 } = require('uuid');

let drivers = [];

function findAll(filters) {
  let result = drivers.map(d => ({ ...d }));
  if (filters) {
    if (filters.zoneId) {
      result = result.filter(d => d.zoneId === filters.zoneId);
    }
    if (filters.status) {
      result = result.filter(d => d.status === filters.status);
    }
  }
  return result;
}

function findById(id) {
  const driver = drivers.find(d => d.id === id);
  return driver ? { ...driver } : null;
}

function create(data) {
  const driver = {
    id: uuidv4(),
    name: data.name,
    status: data.status || 'offline',
    foodSafetyCertified: data.foodSafetyCertified === true,
    zoneId: data.zoneId,
    activeDeliveries: data.activeDeliveries || 0,
    totalCompleted: data.totalCompleted || 0,
    createdAt: new Date().toISOString()
  };
  drivers.push(driver);
  return { ...driver };
}

function update(id, updates) {
  const index = drivers.findIndex(d => d.id === id);
  if (index === -1) return null;
  const allowed = ['name', 'status', 'foodSafetyCertified', 'zoneId', 'activeDeliveries', 'totalCompleted'];
  for (const key of allowed) {
    if (updates[key] !== undefined) {
      drivers[index][key] = updates[key];
    }
  }
  drivers[index].updatedAt = new Date().toISOString();
  return { ...drivers[index] };
}

function remove(id) {
  const index = drivers.findIndex(d => d.id === id);
  if (index === -1) return false;
  drivers.splice(index, 1);
  return true;
}

function reset() {
  drivers = [];
}

module.exports = { findAll, findById, create, update, remove, reset };
