# MarketPulse — Low-Level Design

## 1. Proposed repository layout
```text
myaiproject/
├── docs/
├── frontend/
│   └── src/
│       ├── app/ components/ features/ hooks/ layouts/
│       ├── pages/ routes/ services/ utils/
│       └── assets/
├── backend/
│   ├── src/
│   │   ├── config/ models/ routes/ controllers/
│   │   ├── services/ middleware/ validators/
│   │   ├── sockets/ utils/ app.js server.js
│   └── tests/
├── demo-website/
├── postman/
├── .github/workflows/
├── .env.example
└── .gitignore
```
This is a target structure, not the current repository structure.

## 2. Backend request flow
1. Route matches method and path.
2. Authentication middleware verifies identity.
3. Authorization middleware checks role and permitted action.
4. Validator checks params, query and body.
5. Controller calls a domain service.
6. Service enforces business rules and data scope.
7. Mongoose model reads/writes MongoDB.
8. Controller returns a consistent response.
9. Central error handler maps expected errors to safe HTTP responses.

## 3. API conventions
Base path: `/api/v1`. Use JSON, standard HTTP methods/status codes, server-side pagination, validated filters and a consistent error response.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/register | Register; role assignment restricted by policy |
| POST | /auth/login | Authenticate |
| POST | /auth/logout | End authenticated session |
| GET | /users | Admin user list |
| GET/POST | /companies | List/create companies |
| GET/PATCH/DELETE | /companies/:id | Read/update/delete or archive |
| GET/POST | /contacts | List/create contacts |
| GET/POST | /leads | List/create leads |
| PATCH | /leads/:id | Update lead, stage or assignment |
| GET/POST | /activities | List/record activity |
| GET/POST | /campaigns | List/create campaigns |
| GET/PATCH | /campaigns/:id | Read/update campaign |
| GET/POST | /tasks | List/create tasks |
| PATCH | /tasks/:id | Update task |
| GET | /notifications | List recipient's notifications |
| PATCH | /notifications/:id/read | Mark notification read (proposed) |
| GET | /analytics/dashboard | Dashboard aggregates |

## 4. Authentication and authorization
- Never trust a role submitted by the client.
- Never rely on frontend route guards as the only security boundary.
- Do not return passwordHash or secrets.
- Apply record/team scope in backend service/query logic.
- JWT storage, expiry, refresh and revocation require an approved policy (see OD-03).

## 5. Intent scoring service
Weights: homepage +5; product +10; pricing +20; brochure +15; contact enquiry +30; repeated visit +10. Score cap: 100. Classification: Low 0–39, Medium 40–69, High 70–100.

Proposed processing:
1. Validate event type, source and payload.
2. Require unique eventId/idempotency key.
3. Reject or return already-processed for duplicate event.
4. Persist accepted activity and apply the approved weight once.
5. Cap score at 100 and calculate classification.
6. Persist score outcome and score breakdown.
7. Create high-intent notification on the approved transition/trigger.

Do not implement repeated-visit counting until OD-05 is resolved. Use a MongoDB transaction where supported or an idempotent reconciliation strategy to prevent activity/score divergence.

## 6. Socket.IO notification flow
1. Domain event occurs (lead assignment, high intent, task due, status change or campaign milestone).
2. Notification service validates recipient and deduplication key.
3. Persist notification in MongoDB.
4. Emit event to the authenticated recipient room.
5. Client updates badge/list; read state is updated through an authorized API if enabled.

Authenticate the socket handshake. Derive room identity from verified claims; never let a client join another user's room by arbitrary user ID.

## 7. Dashboard
Dashboard APIs return aggregated, role-scoped metrics and chart-ready datasets. Recharts renders the returned data. Do not hardcode business metrics. Revenue pipeline requires an approved opportunity value/currency definition (OD-08).

## 8. Error response (proposed)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please correct the highlighted fields.",
    "details": [{ "field": "email", "message": "Enter a valid email address." }]
  }
}
```

## 9. Testing layers
Unit tests for services and validation; integration tests for API/database workflows; authorization tests per role; frontend tests for route/forms/loading/error states; end-to-end tests for lead lifecycle, activity scoring, campaigns and notifications.
