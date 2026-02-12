const express = require('express');
const cors = require('cors');
const driverRoutes = require('./routes/driverRoutes');
const zoneRoutes = require('./routes/zoneRoutes');
const deliveryRoutes = require('./routes/deliveryRoutes');
const driverStore = require('./store/driverStore');
const zoneStore = require('./store/zoneStore');
const deliveryStore = require('./store/deliveryStore');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/drivers', driverRoutes);
app.use('/api/zones', zoneRoutes);
app.use('/api/deliveries', deliveryRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

function initializeSeedData() {
  if (zoneStore.findAll().length === 0) {
    zoneStore.create({ name: 'Downtown', maxCapacity: 10 });
    zoneStore.create({ name: 'Midtown', maxCapacity: 8 });
    zoneStore.create({ name: 'Uptown', maxCapacity: 6 });
  }

  if (driverStore.findAll().length === 0) {
    const zones = zoneStore.findAll();
    const d1 = driverStore.create({ name: 'Alex Rivera', zoneId: zones[0].id, foodSafetyCertified: true });
    driverStore.update(d1.id, { status: 'available' });
    zoneStore.incrementAvailable(zones[0].id);

    driverStore.create({ name: 'Jordan Lee', zoneId: zones[0].id, foodSafetyCertified: false });
    const d3 = driverStore.create({ name: 'Sam Chen', zoneId: zones[1].id, foodSafetyCertified: true });
    driverStore.update(d3.id, { status: 'available' });
    zoneStore.incrementAvailable(zones[1].id);
  }
}

initializeSeedData();

const PORT = process.env.PORT || 3000;
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`PrepDrop API running on port ${PORT}`);
  });
}

module.exports = app;
