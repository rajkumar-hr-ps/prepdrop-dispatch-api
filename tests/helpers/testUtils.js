const driverStore = require('../../src/store/driverStore');
const zoneStore = require('../../src/store/zoneStore');
const deliveryStore = require('../../src/store/deliveryStore');

function resetAllStores() {
  driverStore.reset();
  zoneStore.reset();
  deliveryStore.reset();
}

function randomString(prefix) {
  const suffix = Math.random().toString(36).substring(2, 10);
  return `${prefix}_${suffix}`;
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

module.exports = { resetAllStores, randomString, randomInt };
