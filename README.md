# PrepDrop — Meal Prep Delivery Driver Management API

Fix the bugs in this REST API that manages delivery drivers, drop-off zones, and batch meal prep deliveries for a meal prep delivery startup.

## Context

PrepDrop is a meal prep delivery platform where drivers toggle their availability status and accept batch deliveries across multiple drop-off zones. The API manages driver state transitions (offline → available → delivering), enforces food safety certification requirements, tracks delivery assignments, and maintains zone capacity counters.

The application has been built but contains **6 bugs** across multiple layers. Each bug causes one test to fail. Your task is to identify and fix all 6 bugs so that every test passes.

## Functionality Requirements

The following behaviors are expected but currently broken:

1. **State Machine Enforcement**: Drivers must follow a strict status progression. A driver cannot jump from `"offline"` directly to `"delivering"` — they must first become `"available"`. Invalid transitions should return a `400` error.

2. **Food Safety Certification Gate**: A driver must have their `foodSafetyCertified` field set to `true` before they can transition to `"available"` status. Uncertified drivers attempting to go available should receive a `403` error.

3. **Delivery Completion Bookkeeping**: When a delivery is marked as completed, the assigned driver's `activeDeliveries` count must be decremented and their `totalCompleted` count must be incremented. If no active deliveries remain, the driver should return to `"available"` status.

4. **Zone Capacity Synchronization**: When a driver becomes `"available"`, their zone's `availableDriverCount` must increase. When they leave `"available"` status, it must decrease. Zone counts should always reflect reality.

5. **Delivery Creation Validation**: Creating a delivery must verify that the assigned driver is `"available"` and belongs to the same zone as the delivery's drop-off zone. Mismatched zones should be rejected with a `400` error.

6. **Zone Driver Listing Accuracy**: Querying for drivers in a specific zone should return only drivers who are both assigned to that zone AND currently `"available"` — not all drivers regardless of status.

## Data Model

### Driver
| Field | Type | Description |
|-------|------|-------------|
| id | string | UUID, auto-generated |
| name | string | Display name (2-50 chars) |
| status | string | `"offline"` \| `"available"` \| `"delivering"` (default: `"offline"`) |
| foodSafetyCertified | boolean | Food safety cert status (default: `false`) |
| zoneId | string | Assigned drop-off zone ID |
| activeDeliveries | integer | Current active delivery count (default: `0`) |
| totalCompleted | integer | Lifetime completed deliveries (default: `0`) |

### Zone
| Field | Type | Description |
|-------|------|-------------|
| id | string | UUID, auto-generated |
| name | string | Zone display name |
| maxCapacity | integer | Max available drivers allowed (min: `1`) |
| availableDriverCount | integer | Current available driver count (default: `0`) |

### Delivery
| Field | Type | Description |
|-------|------|-------------|
| id | string | UUID, auto-generated |
| driverId | string | Assigned driver ID |
| dropOffZoneId | string | Target drop-off zone ID |
| status | string | `"pending"` \| `"in_progress"` \| `"completed"` |
| itemCount | integer | Meal prep items in batch (min: `1`) |

## API Examples

```
POST /api/zones
Body: { "name": "Downtown Core", "maxCapacity": 5 }

Response (201):
{ "data": { "id": "z-abc123", "name": "Downtown Core", "maxCapacity": 5, "availableDriverCount": 0 } }
```

```
POST /api/drivers
Body: { "name": "Alex Rivera", "zoneId": "z-abc123", "foodSafetyCertified": true }

Response (201):
{ "data": { "id": "d-xyz789", "name": "Alex Rivera", "status": "offline", "foodSafetyCertified": true, "zoneId": "z-abc123", "activeDeliveries": 0, "totalCompleted": 0 } }
```

```
PUT /api/drivers/d-xyz789/status
Body: { "status": "available" }

Response (200):
{ "data": { "id": "d-xyz789", "name": "Alex Rivera", "status": "available", "foodSafetyCertified": true, "zoneId": "z-abc123", "activeDeliveries": 0, "totalCompleted": 0 } }
```

```
PUT /api/drivers/d-xyz789/status
Body: { "status": "delivering" }
(when driver is currently "offline")

Response (400):
{ "error": "Invalid status transition from offline to delivering" }
```

```
POST /api/deliveries
Body: { "driverId": "d-xyz789", "dropOffZoneId": "z-abc123", "itemCount": 12 }

Response (201):
{ "data": { "id": "del-001", "driverId": "d-xyz789", "dropOffZoneId": "z-abc123", "status": "in_progress", "itemCount": 12 } }
```

```
PUT /api/deliveries/del-001/complete

Response (200):
{ "data": { "id": "del-001", "driverId": "d-xyz789", "dropOffZoneId": "z-abc123", "status": "completed", "itemCount": 12 } }
```

```
GET /api/zones/z-abc123/drivers

Response (200):
{ "data": [{ "id": "d-xyz789", "name": "Alex Rivera", "status": "available", ... }], "count": 1 }
```

## Setup

```
npm install && npm test
```

## Notes

- Handle all edge test cases written in `tests/*.test.js`
- All data is stored in-memory — no database setup required
- The application uses Express.js with CommonJS modules
- Focus on tracing data flow across service and controller layers to find the bugs
- Each bug is independent — fixing one will not affect other tests
