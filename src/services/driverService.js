const driverStore = require('../store/driverStore');

const VALID_TRANSITIONS = {
  'offline': ['available', 'delivering'],
  'available': ['offline', 'delivering'],
  'delivering': ['available']
};

function getAllDrivers(filters) {
  return driverStore.findAll(filters);
}

function getDriverById(id) {
  return driverStore.findById(id);
}

function createDriver(data) {
  return driverStore.create({
    name: data.name,
    zoneId: data.zoneId,
    foodSafetyCertified: data.foodSafetyCertified === true
  });
}

function validateStatusTransition(currentStatus, newStatus) {
  const allowed = VALID_TRANSITIONS[currentStatus];
  if (!allowed || !allowed.includes(newStatus)) {
    return {
      valid: false,
      message: `Invalid status transition from '${currentStatus}' to '${newStatus}'`
    };
  }
  return { valid: true };
}

function checkCertification(driver) {
  if (driver.foodSafetyCertified) {
    return {
      certified: false,
      message: 'Driver must have food safety certification before becoming available'
    };
  }
  return { certified: true };
}

function updateDriverStatus(id, newStatus) {
  return driverStore.update(id, { status: newStatus });
}

function updateCertification(id, certified) {
  return driverStore.update(id, { foodSafetyCertified: certified === true });
}

function incrementActiveDeliveries(id) {
  const driver = driverStore.findById(id);
  if (!driver) return null;
  return driverStore.update(id, {
    activeDeliveries: driver.activeDeliveries + 1
  });
}

function decrementActiveDeliveries(id) {
  const driver = driverStore.findById(id);
  if (!driver) return null;
  const newCount = Math.max(0, driver.activeDeliveries - 1);
  const updates = { activeDeliveries: newCount };
  if (newCount === 0 && driver.status === 'delivering') {
    updates.status = 'available';
  }
  return driverStore.update(id, updates);
}

function incrementTotalCompleted(id) {
  const driver = driverStore.findById(id);
  if (!driver) return null;
  return driverStore.update(id, {
    totalCompleted: driver.totalCompleted + 1
  });
}

module.exports = {
  getAllDrivers,
  getDriverById,
  createDriver,
  validateStatusTransition,
  checkCertification,
  updateDriverStatus,
  updateCertification,
  incrementActiveDeliveries,
  decrementActiveDeliveries,
  incrementTotalCompleted
};
