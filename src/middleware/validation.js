function validateDriverCreation(req, res, next) {
  const { name, zoneId } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string') {
    errors.push({ field: 'name', message: 'Name is required and must be a string' });
  } else if (name.trim().length < 2 || name.trim().length > 50) {
    errors.push({ field: 'name', message: 'Name must be between 2 and 50 characters' });
  }

  if (!zoneId || typeof zoneId !== 'string') {
    errors.push({ field: 'zoneId', message: 'Zone ID is required and must be a string' });
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', errors });
  }

  req.body.name = name.trim();
  next();
}

function validateZoneCreation(req, res, next) {
  const { name, maxCapacity } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    errors.push({ field: 'name', message: 'Zone name is required' });
  }

  if (maxCapacity === undefined || maxCapacity === null) {
    errors.push({ field: 'maxCapacity', message: 'Max capacity is required' });
  } else if (!Number.isInteger(maxCapacity) || maxCapacity < 1) {
    errors.push({ field: 'maxCapacity', message: 'Max capacity must be a positive integer' });
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', errors });
  }

  req.body.name = name.trim();
  next();
}

function validateDeliveryCreation(req, res, next) {
  const { driverId, dropOffZoneId, itemCount } = req.body;
  const errors = [];

  if (!driverId || typeof driverId !== 'string') {
    errors.push({ field: 'driverId', message: 'Driver ID is required' });
  }

  if (!dropOffZoneId || typeof dropOffZoneId !== 'string') {
    errors.push({ field: 'dropOffZoneId', message: 'Drop-off zone ID is required' });
  }

  if (itemCount === undefined || itemCount === null) {
    errors.push({ field: 'itemCount', message: 'Item count is required' });
  } else if (!Number.isInteger(itemCount) || itemCount < 1) {
    errors.push({ field: 'itemCount', message: 'Item count must be a positive integer' });
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', errors });
  }

  next();
}

function validateStatusUpdate(req, res, next) {
  const { status } = req.body;
  const validStatuses = ['offline', 'available', 'delivering'];

  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({
      error: 'Validation failed',
      errors: [{ field: 'status', message: `Status must be one of: ${validStatuses.join(', ')}` }]
    });
  }

  next();
}

module.exports = {
  validateDriverCreation,
  validateZoneCreation,
  validateDeliveryCreation,
  validateStatusUpdate
};
