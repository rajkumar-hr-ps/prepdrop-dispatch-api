const deliveryStore = require('../store/deliveryStore');
const driverService = require('./driverService');
const zoneService = require('./zoneService');

function getAllDeliveries(filters) {
  return deliveryStore.findAll(filters);
}

function getDeliveryById(id) {
  return deliveryStore.findById(id);
}

function createDelivery(data) {
  const driver = driverService.getDriverById(data.driverId);
  if (!driver) {
    return { error: 'Driver not found', status: 404 };
  }

  if (driver.status !== 'available') {
    return { error: 'Driver is not available for deliveries', status: 400 };
  }

  if (driver.zoneId !== data.dropOffZoneId) {
    return { error: 'Driver does not belong to the specified drop-off zone', status: 400 };
  }

  const zone = zoneService.getZoneById(data.dropOffZoneId);
  if (!zone) {
    return { error: 'Drop-off zone not found', status: 404 };
  }

  const delivery = deliveryStore.create({
    driverId: data.driverId,
    dropOffZoneId: data.dropOffZoneId,
    itemCount: data.itemCount
  });

  driverService.updateDriverStatus(driver.id, 'delivering');
  driverService.incrementActiveDeliveries(driver.id);
  zoneService.decrementAvailableCount(driver.zoneId);

  return { data: delivery };
}

function completeDelivery(id) {
  const delivery = deliveryStore.findById(id);
  if (!delivery) {
    return { error: 'Delivery not found', status: 404 };
  }

  if (delivery.status === 'completed') {
    return { error: 'Delivery is already completed', status: 400 };
  }

  const updatedDelivery = deliveryStore.update(id, {
    status: 'completed',
    completedAt: new Date().toISOString()
  });

  driverService.incrementTotalCompleted(delivery.driverId);

  const driver = driverService.getDriverById(delivery.driverId);
  if (driver && driver.activeDeliveries === 0 && driver.status === 'delivering') {
    driverService.updateDriverStatus(delivery.driverId, 'available');
    zoneService.incrementAvailableCount(driver.zoneId);
  }

  return { data: updatedDelivery };
}

module.exports = {
  getAllDeliveries,
  getDeliveryById,
  createDelivery,
  completeDelivery
};
