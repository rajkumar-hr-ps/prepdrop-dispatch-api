const { expect } = require('chai');
const request = require('supertest');
const app = require('../src/index');
const { resetAllStores, randomString, randomInt } = require('./helpers/testUtils');

describe('PrepDrop API', function () {
  beforeEach(function () {
    resetAllStores();
  });

  it('should reject invalid status transitions from offline directly to delivering', async function () {
    const zoneName = randomString('Zone');
    const driverName = randomString('Driver');

    // Create a zone
    const zoneRes = await request(app)
      .post('/api/zones')
      .send({ name: zoneName, maxCapacity: randomInt(5, 20) })
      .expect(201);
    const zoneId = zoneRes.body.data.id;

    // Create a certified driver (starts offline)
    const driverRes = await request(app)
      .post('/api/drivers')
      .send({ name: driverName, zoneId: zoneId, foodSafetyCertified: true })
      .expect(201);
    const driverId = driverRes.body.data.id;
    expect(driverRes.body.data.status).to.equal('offline');

    // Attempt invalid transition: offline -> delivering
    const invalidRes = await request(app)
      .put(`/api/drivers/${driverId}/status`)
      .send({ status: 'delivering' })
      .expect(400);
    expect(invalidRes.body.error).to.be.a('string');
    expect(invalidRes.body.error.toLowerCase()).to.include('invalid');

    // Valid path: offline -> available
    await request(app)
      .put(`/api/drivers/${driverId}/status`)
      .send({ status: 'available' })
      .expect(200);

    // Valid path: available -> delivering
    const deliveringRes = await request(app)
      .put(`/api/drivers/${driverId}/status`)
      .send({ status: 'delivering' })
      .expect(200);
    expect(deliveringRes.body.data.status).to.equal('delivering');
  });

  it('should require food safety certification before allowing driver to become available', async function () {
    const zoneName = randomString('Zone');
    const driverName = randomString('Driver');

    // Create a zone
    const zoneRes = await request(app)
      .post('/api/zones')
      .send({ name: zoneName, maxCapacity: randomInt(5, 20) })
      .expect(201);
    const zoneId = zoneRes.body.data.id;

    // Create a driver WITHOUT food safety certification
    const driverRes = await request(app)
      .post('/api/drivers')
      .send({ name: driverName, zoneId: zoneId, foodSafetyCertified: false })
      .expect(201);
    const driverId = driverRes.body.data.id;
    expect(driverRes.body.data.foodSafetyCertified).to.equal(false);

    // Attempt to become available without certification -> 403
    const forbiddenRes = await request(app)
      .put(`/api/drivers/${driverId}/status`)
      .send({ status: 'available' })
      .expect(403);
    expect(forbiddenRes.body.error).to.be.a('string');
    expect(forbiddenRes.body.error.toLowerCase()).to.include('certification');

    // Update certification to true
    const certRes = await request(app)
      .put(`/api/drivers/${driverId}/certification`)
      .send({ foodSafetyCertified: true })
      .expect(200);
    expect(certRes.body.data.foodSafetyCertified).to.equal(true);

    // Now becoming available should succeed
    const availRes = await request(app)
      .put(`/api/drivers/${driverId}/status`)
      .send({ status: 'available' })
      .expect(200);
    expect(availRes.body.data.status).to.equal('available');
  });

  it('should decrement activeDeliveries and increment totalCompleted when delivery is completed', async function () {
    const zoneName = randomString('Zone');
    const driverName = randomString('Driver');
    const itemCount = randomInt(1, 10);

    // Create zone
    const zoneRes = await request(app)
      .post('/api/zones')
      .send({ name: zoneName, maxCapacity: randomInt(5, 20) })
      .expect(201);
    const zoneId = zoneRes.body.data.id;

    // Create certified driver
    const driverRes = await request(app)
      .post('/api/drivers')
      .send({ name: driverName, zoneId: zoneId, foodSafetyCertified: true })
      .expect(201);
    const driverId = driverRes.body.data.id;

    // Get initial state
    const initialDriver = (await request(app).get(`/api/drivers/${driverId}`).expect(200)).body.data;
    const initialCompleted = initialDriver.totalCompleted;
    expect(initialDriver.activeDeliveries).to.equal(0);

    // Set driver to available
    await request(app)
      .put(`/api/drivers/${driverId}/status`)
      .send({ status: 'available' })
      .expect(200);

    // Create a delivery
    const deliveryRes = await request(app)
      .post('/api/deliveries')
      .send({ driverId: driverId, dropOffZoneId: zoneId, itemCount: itemCount })
      .expect(201);
    const deliveryId = deliveryRes.body.data.id;

    // Verify driver now has 1 active delivery
    const midDriver = (await request(app).get(`/api/drivers/${driverId}`).expect(200)).body.data;
    expect(midDriver.activeDeliveries).to.equal(1);
    expect(midDriver.status).to.equal('delivering');

    // Complete the delivery
    await request(app)
      .put(`/api/deliveries/${deliveryId}/complete`)
      .expect(200);

    // Verify driver state after completion
    const finalDriver = (await request(app).get(`/api/drivers/${driverId}`).expect(200)).body.data;
    expect(finalDriver.activeDeliveries).to.equal(0);
    expect(finalDriver.totalCompleted).to.equal(initialCompleted + 1);
    expect(finalDriver.status).to.equal('available');
  });

  it('should update zone availableDriverCount when driver status changes', async function () {
    const zoneName = randomString('Zone');
    const driverName = randomString('Driver');

    // Create zone
    const zoneRes = await request(app)
      .post('/api/zones')
      .send({ name: zoneName, maxCapacity: randomInt(5, 20) })
      .expect(201);
    const zoneId = zoneRes.body.data.id;

    // Verify initial zone count is 0
    const initialZone = (await request(app).get(`/api/zones/${zoneId}`).expect(200)).body.data;
    expect(initialZone.availableDriverCount).to.equal(0);

    // Create certified driver
    const driverRes = await request(app)
      .post('/api/drivers')
      .send({ name: driverName, zoneId: zoneId, foodSafetyCertified: true })
      .expect(201);
    const driverId = driverRes.body.data.id;

    // Change driver to available -> zone count should increment
    await request(app)
      .put(`/api/drivers/${driverId}/status`)
      .send({ status: 'available' })
      .expect(200);

    const zoneAfterAvailable = (await request(app).get(`/api/zones/${zoneId}`).expect(200)).body.data;
    expect(zoneAfterAvailable.availableDriverCount).to.equal(1);

    // Change driver to delivering -> zone count should decrement
    await request(app)
      .put(`/api/drivers/${driverId}/status`)
      .send({ status: 'delivering' })
      .expect(200);

    const zoneAfterDelivering = (await request(app).get(`/api/zones/${zoneId}`).expect(200)).body.data;
    expect(zoneAfterDelivering.availableDriverCount).to.equal(0);
  });

  it('should validate driver availability and zone membership when creating a delivery', async function () {
    const zoneName1 = randomString('Zone');
    const zoneName2 = randomString('Zone');
    const driverName = randomString('Driver');
    const itemCount = randomInt(1, 10);

    // Create two zones
    const zone1Res = await request(app)
      .post('/api/zones')
      .send({ name: zoneName1, maxCapacity: randomInt(5, 20) })
      .expect(201);
    const zone1Id = zone1Res.body.data.id;

    const zone2Res = await request(app)
      .post('/api/zones')
      .send({ name: zoneName2, maxCapacity: randomInt(5, 20) })
      .expect(201);
    const zone2Id = zone2Res.body.data.id;

    // Create certified driver in zone1
    const driverRes = await request(app)
      .post('/api/drivers')
      .send({ name: driverName, zoneId: zone1Id, foodSafetyCertified: true })
      .expect(201);
    const driverId = driverRes.body.data.id;

    // Attempt delivery with offline driver -> 400
    const offlineRes = await request(app)
      .post('/api/deliveries')
      .send({ driverId: driverId, dropOffZoneId: zone1Id, itemCount: itemCount })
      .expect(400);
    expect(offlineRes.body.error).to.be.a('string');

    // Set driver to available
    await request(app)
      .put(`/api/drivers/${driverId}/status`)
      .send({ status: 'available' })
      .expect(200);

    // Attempt delivery with zone mismatch -> 400
    const mismatchRes = await request(app)
      .post('/api/deliveries')
      .send({ driverId: driverId, dropOffZoneId: zone2Id, itemCount: itemCount })
      .expect(400);
    expect(mismatchRes.body.error).to.be.a('string');

    // Valid delivery creation with matching zone and available driver -> 201
    const validRes = await request(app)
      .post('/api/deliveries')
      .send({ driverId: driverId, dropOffZoneId: zone1Id, itemCount: itemCount })
      .expect(201);
    expect(validRes.body.data).to.have.property('id');
    expect(validRes.body.data.driverId).to.equal(driverId);
    expect(validRes.body.data.dropOffZoneId).to.equal(zone1Id);
    expect(validRes.body.data.itemCount).to.equal(itemCount);
  });

  it('should return only available drivers belonging to the specified zone', async function () {
    const zoneName1 = randomString('Zone');
    const zoneName2 = randomString('Zone');
    const driverNameA = randomString('DriverA');
    const driverNameB = randomString('DriverB');
    const driverNameC = randomString('DriverC');
    const driverNameD = randomString('DriverD');

    // Create two zones
    const zone1Res = await request(app)
      .post('/api/zones')
      .send({ name: zoneName1, maxCapacity: randomInt(10, 20) })
      .expect(201);
    const zone1Id = zone1Res.body.data.id;

    const zone2Res = await request(app)
      .post('/api/zones')
      .send({ name: zoneName2, maxCapacity: randomInt(10, 20) })
      .expect(201);
    const zone2Id = zone2Res.body.data.id;

    // Driver A: zone1, certified, will be available
    const driverARes = await request(app)
      .post('/api/drivers')
      .send({ name: driverNameA, zoneId: zone1Id, foodSafetyCertified: true })
      .expect(201);
    const driverAId = driverARes.body.data.id;

    // Driver B: zone1, certified, will stay offline
    await request(app)
      .post('/api/drivers')
      .send({ name: driverNameB, zoneId: zone1Id, foodSafetyCertified: true })
      .expect(201);

    // Driver C: zone2, certified, will be available (different zone)
    const driverCRes = await request(app)
      .post('/api/drivers')
      .send({ name: driverNameC, zoneId: zone2Id, foodSafetyCertified: true })
      .expect(201);
    const driverCId = driverCRes.body.data.id;

    // Driver D: zone1, certified, will be available
    const driverDRes = await request(app)
      .post('/api/drivers')
      .send({ name: driverNameD, zoneId: zone1Id, foodSafetyCertified: true })
      .expect(201);
    const driverDId = driverDRes.body.data.id;

    // Set Driver A to available
    await request(app)
      .put(`/api/drivers/${driverAId}/status`)
      .send({ status: 'available' })
      .expect(200);

    // Set Driver C to available (zone2)
    await request(app)
      .put(`/api/drivers/${driverCId}/status`)
      .send({ status: 'available' })
      .expect(200);

    // Set Driver D to available
    await request(app)
      .put(`/api/drivers/${driverDId}/status`)
      .send({ status: 'available' })
      .expect(200);

    // Query zone1 drivers
    const zone1DriversRes = await request(app)
      .get(`/api/zones/${zone1Id}/drivers`)
      .expect(200);

    const zone1Drivers = zone1DriversRes.body.data;

    // Should contain exactly 2 drivers (A and D) - both available and in zone1
    expect(zone1Drivers).to.have.lengthOf(2);

    const returnedIds = zone1Drivers.map(d => d.id);
    expect(returnedIds).to.include(driverAId);
    expect(returnedIds).to.include(driverDId);

    // All returned drivers should be available and in zone1
    zone1Drivers.forEach(driver => {
      expect(driver.status).to.equal('available');
      expect(driver.zoneId).to.equal(zone1Id);
    });

    // Driver B (offline) and Driver C (zone2) should NOT be in the results
    expect(returnedIds).to.not.include(driverCId);
  });
});
