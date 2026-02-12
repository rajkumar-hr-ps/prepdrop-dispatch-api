const { v4: uuidv4 } = require('uuid');

let deliveries = [];

function findAll(filters) {
  let result = deliveries.map(d => ({ ...d }));
  if (filters) {
    if (filters.status) {
      result = result.filter(d => d.status === filters.status);
    }
    if (filters.driverId) {
      result = result.filter(d => d.driverId === filters.driverId);
    }
  }
  return result;
}

function findById(id) {
  const delivery = deliveries.find(d => d.id === id);
  return delivery ? { ...delivery } : null;
}

function create(data) {
  const delivery = {
    id: uuidv4(),
    driverId: data.driverId,
    dropOffZoneId: data.dropOffZoneId,
    status: 'in_progress',
    itemCount: data.itemCount,
    createdAt: new Date().toISOString()
  };
  deliveries.push(delivery);
  return { ...delivery };
}

function update(id, updates) {
  const index = deliveries.findIndex(d => d.id === id);
  if (index === -1) return null;
  const allowed = ['status', 'completedAt'];
  for (const key of allowed) {
    if (updates[key] !== undefined) {
      deliveries[index][key] = updates[key];
    }
  }
  deliveries[index].updatedAt = new Date().toISOString();
  return { ...deliveries[index] };
}

function reset() {
  deliveries = [];
}

module.exports = { findAll, findById, create, update, reset };
