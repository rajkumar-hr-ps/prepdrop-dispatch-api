# PrepDrop — Solution Guide

## Challenge Summary

| ID | Type | File | Test | Description |
|----|------|------|------|-------------|
| CHAL-001 | bug | src/services/driverService.js | should reject invalid status transitions from offline directly to delivering | State transition map allows offline→delivering (should only allow offline→available) |
| CHAL-002 | bug | src/services/driverService.js | should require food safety certification before allowing driver to become available | Food safety certification check has inverted condition (blocks certified drivers instead of uncertified) |
| CHAL-003 | bug | src/services/deliveryService.js | should decrement activeDeliveries and increment totalCompleted when delivery is completed | Delivery completion does not decrement driver's activeDeliveries count (only increments totalCompleted) |
| CHAL-004 | bug | src/controllers/driverController.js | should update zone availableDriverCount when driver status changes | Driver controller missing zone count updates for offline→available and delivering→available transitions |
| CHAL-005 | bug | src/controllers/deliveryController.js | should validate driver availability and zone membership when creating a delivery | Delivery controller passes driverId instead of dropOffZoneId to service layer |
| CHAL-006 | bug | src/controllers/zoneController.js | should return only available drivers belonging to the specified zone | Zone controller returns all drivers in zone without filtering by 'available' status |

## Detailed Fix Descriptions

### CHAL-001: Invalid State Transition Map (Driver Service Layer)

**File:** `src/services/driverService.js`  
**Location:** VALID_TRANSITIONS constant definition  
**Complexity:** Medium  
**Pattern:** Business Logic

**Bug Description:**  
The state transition validation map incorrectly allows the 'offline' status to transition directly to 'delivering'. The valid transitions from 'offline' should only include 'available', but 'delivering' has been added to the allowed list. This violates the business rule that drivers must go through the 'available' state before accepting deliveries.

**Original Code:**
```javascript
const VALID_TRANSITIONS = {
  'offline': ['available'],
  'available': ['offline', 'delivering'],
  'delivering': ['available']
};
```

**Buggy Code:**
```javascript
const VALID_TRANSITIONS = {
  'offline': ['available', 'delivering'],
  'available': ['offline', 'delivering'],
  'delivering': ['available']
};
```

**Fix:**  
Remove 'delivering' from the offline transitions array. Change:
```javascript
'offline': ['available', 'delivering'],
```
to:
```javascript
'offline': ['available'],
```

The corrected map should enforce:
- `offline` → `available` only
- `available` → `offline`, `delivering`
- `delivering` → `available`

**Why This Matters:**  
The state machine ensures drivers cannot skip the 'available' state. This is critical for zone availability tracking and driver readiness validation.

---

### CHAL-002: Inverted Certification Check (Driver Service Layer)

**File:** `src/services/driverService.js`  
**Location:** checkCertification function  
**Complexity:** Medium  
**Pattern:** Validation Logic

**Bug Description:**  
The food safety certification check uses an inverted condition — it blocks certified drivers from becoming available while allowing uncertified drivers through. The condition checks `if (driver.foodSafetyCertified)` and returns a failure, instead of checking `if (!driver.foodSafetyCertified)`.

**Original Code:**
```javascript
function checkCertification(driver) {
  if (!driver.foodSafetyCertified) {
    return {
      certified: false,
      message: 'Driver must have food safety certification before becoming available'
    };
  }
  return { certified: true };
}
```

**Buggy Code:**
```javascript
function checkCertification(driver) {
  if (driver.foodSafetyCertified) {
    return {
      certified: false,
      message: 'Driver must have food safety certification before becoming available'
    };
  }
  return { certified: true };
}
```

**Fix:**  
Invert the condition by adding the negation operator:
```javascript
if (!driver.foodSafetyCertified) {
  return {
    certified: false,
    message: 'Driver must have food safety certification before becoming available'
  };
}
```

**Why This Matters:**  
Only uncertified drivers should be blocked from becoming available. The inverted logic creates a security issue where certified drivers are rejected and uncertified ones are allowed.

---

### CHAL-003: Missing activeDeliveries Decrement (Delivery Service Layer)

**File:** `src/services/deliveryService.js`  
**Location:** completeDelivery method  
**Complexity:** Medium  
**Pattern:** Business Logic

**Bug Description:**  
In the completeDelivery method, after marking a delivery as completed, the code increments totalCompleted but does not decrement activeDeliveries. The buggy code reads the driver state and conditionally updates status, but never calls decrementActiveDeliveries. This leaves activeDeliveries unchanged and the driver stuck in 'delivering' status because the condition `activeDeliveries === 0` is never true.

**Original Code:**
```javascript
driverService.incrementTotalCompleted(delivery.driverId);
const updatedDriver = driverService.decrementActiveDeliveries(delivery.driverId);

if (updatedDriver && updatedDriver.activeDeliveries === 0 && updatedDriver.status === 'available') {
  zoneService.incrementAvailableCount(updatedDriver.zoneId);
}
```

**Buggy Code:**
```javascript
driverService.incrementTotalCompleted(delivery.driverId);

const driver = driverService.getDriverById(delivery.driverId);
if (driver && driver.activeDeliveries === 0 && driver.status === 'delivering') {
  driverService.updateDriverStatus(delivery.driverId, 'available');
  zoneService.incrementAvailableCount(driver.zoneId);
}
```

**Fix:**  
Call `decrementActiveDeliveries` instead of just reading the driver state:
```javascript
driverService.incrementTotalCompleted(delivery.driverId);
const updatedDriver = driverService.decrementActiveDeliveries(delivery.driverId);

if (updatedDriver && updatedDriver.activeDeliveries === 0 && updatedDriver.status === 'available') {
  zoneService.incrementAvailableCount(updatedDriver.zoneId);
}
```

The `decrementActiveDeliveries` method should handle both decrementing the counter and transitioning the driver back to 'available' status when activeDeliveries reaches 0.

**Why This Matters:**  
Accurate tracking of active deliveries is essential for driver workload management and zone capacity planning. Without decrementing, drivers appear perpetually busy even after completing deliveries.

---

### CHAL-004: Missing Zone Counter Sync (Driver Controller Layer)

**File:** `src/controllers/driverController.js`  
**Location:** updateStatus handler  
**Complexity:** Medium  
**Pattern:** Integration & Cross-Layer

**Bug Description:**  
In the driver controller's updateStatus handler, the zone count update for the offline→available transition is missing. The code handles delivering→available, available→delivering, and available→offline transitions correctly, but does not call zoneService methods when a driver transitions from offline to available or from delivering to available. This causes the zone's availableDriverCount to become out of sync with the actual number of available drivers.

**Original Code:**
```javascript
if (newStatus === 'delivering' && driver.status === 'available') {
  zoneService.decrementAvailableCount(driver.zoneId);
}

if (newStatus === 'available' && driver.status === 'offline') {
  zoneService.incrementAvailableCount(driver.zoneId);
}

if (newStatus === 'available' && driver.status === 'delivering') {
  zoneService.incrementAvailableCount(driver.zoneId);
}

if (newStatus === 'offline' && driver.status === 'available') {
  zoneService.decrementAvailableCount(driver.zoneId);
}
```

**Buggy Code:**
```javascript
if (newStatus === 'delivering' && driver.status === 'available') {
  zoneService.decrementAvailableCount(driver.zoneId);
}

if (newStatus === 'offline' && driver.status === 'available') {
  zoneService.decrementAvailableCount(driver.zoneId);
}
```

**Fix:**  
Add the missing zone count updates for the offline→available and delivering→available transitions:
```javascript
if (newStatus === 'delivering' && driver.status === 'available') {
  zoneService.decrementAvailableCount(driver.zoneId);
}

if (newStatus === 'available' && driver.status === 'offline') {
  zoneService.incrementAvailableCount(driver.zoneId);
}

if (newStatus === 'available' && driver.status === 'delivering') {
  zoneService.incrementAvailableCount(driver.zoneId);
}

if (newStatus === 'offline' && driver.status === 'available') {
  zoneService.decrementAvailableCount(driver.zoneId);
}
```

**Why This Matters:**  
Zone availability counts are used for load balancing and delivery assignment. If the count is inaccurate, the system may incorrectly reject valid delivery requests or assign deliveries to zones with no available drivers.

---

### CHAL-005: Wrong Field Comparison in Zone Validation (Delivery Controller Layer)

**File:** `src/controllers/deliveryController.js`  
**Location:** createDelivery handler  
**Complexity:** Medium  
**Pattern:** Validation Logic

**Bug Description:**  
In the delivery controller's createDelivery handler, the dropOffZoneId field is incorrectly set to the driverId value instead of the actual dropOffZoneId from the request body. This causes the zone membership check in the service layer to compare the driver's zoneId against the driverId (which is never a zone ID), making valid requests fail and potentially allowing invalid ones.

**Original Code:**
```javascript
const result = deliveryService.createDelivery({
  driverId,
  dropOffZoneId,
  itemCount
});
```

**Buggy Code:**
```javascript
const result = deliveryService.createDelivery({
  driverId,
  dropOffZoneId: driverId,
  itemCount
});
```

**Fix:**  
Pass the correct dropOffZoneId from the request body:
```javascript
const result = deliveryService.createDelivery({
  driverId,
  dropOffZoneId,
  itemCount
});
```

Ensure that `dropOffZoneId` is extracted from `req.body.dropOffZoneId` at the beginning of the handler.

**Why This Matters:**  
Zone membership validation ensures drivers are only assigned deliveries within their service zone. Passing the wrong field breaks this critical safety check.

---

### CHAL-006: Missing Status Filter in Zone Drivers Query (Zone Controller Layer)

**File:** `src/controllers/zoneController.js`  
**Location:** getZoneDrivers handler  
**Complexity:** Medium  
**Pattern:** Business Logic

**Bug Description:**  
In the zone controller's getZoneDrivers handler, the filtering logic retrieves all drivers in the zone but does not filter by status. It passes only `{ zoneId: id }` to getAllDrivers instead of `{ zoneId: id, status: 'available' }`, returning offline and delivering drivers alongside available ones. This violates the business requirement that zone driver listings should only show drivers ready to accept deliveries.

**Original Code:**
```javascript
const drivers = driverService.getAllDrivers({ zoneId: id, status: 'available' });
```

**Buggy Code:**
```javascript
const drivers = driverService.getAllDrivers({ zoneId: id });
```

**Fix:**  
Add the status filter to the query:
```javascript
const drivers = driverService.getAllDrivers({ zoneId: id, status: 'available' });
```

**Why This Matters:**  
The zone driver list is used for capacity planning and delivery assignment. Including offline or busy drivers in the count gives an inaccurate picture of zone availability and may lead to poor routing decisions.

---

## Grading Criteria

| Criteria | Points | Description |
|----------|--------|-------------|
| Test 1: State machine transitions | 8 | Correctly restricts offline→delivering transition in VALID_TRANSITIONS map |
| Test 2: Certification gate | 8 | Properly inverts the condition to block uncertified drivers from availability |
| Test 3: Delivery completion counters | 9 | Calls decrementActiveDeliveries and properly updates driver status after completion |
| Test 4: Zone capacity sync | 9 | Zone availableDriverCount updates on all driver status transitions (offline↔available, available↔delivering) |
| Test 5: Delivery creation validation | 8 | Passes correct dropOffZoneId to service layer for zone membership validation |
| Test 6: Zone driver filtering | 8 | Includes status: 'available' filter when querying zone drivers |
| **Total** | **50** | |

## Evaluation Notes

- **Cross-Layer Tracing:** Each bug requires understanding the interaction between at least two layers (controller↔service or service↔store). Candidates should demonstrate ability to trace data flow through the application.
- **Localized Fixes:** All fixes are localized — typically 1-3 lines of code change per bug. No architectural refactoring is required.
- **Test-Driven Debugging:** Candidates should use failing test expectations to guide their investigation and form hypotheses about where the bug might be.
- **AI Assistant Usage:** The AI assistant available to candidates can help navigate the codebase structure and explain how different layers interact, but should not reveal specific bug locations or provide direct fixes. Candidates should learn to ask targeted questions like "How does the zone service track available drivers?" or "What happens when a delivery is completed?"
- **Independence:** Fixing one bug does not affect any other test. Each challenge targets a unique code path and can be resolved independently.

