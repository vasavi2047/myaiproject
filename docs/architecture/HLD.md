# MarketPulse — High-Level Design

## 1. Purpose
Describe the logical architecture and major components for the MarketPulse B2B sales and marketing intelligence platform.

## 2. Architecture decisions
- MERN web application.
- React.js + Tailwind CSS frontend.
- Recharts for dashboard charts.
- Node.js + Express.js REST backend.
- MongoDB + Mongoose persistence.
- JWT and bcrypt authentication.
- Socket.IO for real-time notifications.
- AI extensions deferred until core modules are complete.

## 3. System context
Four user roles (Admin, Sales Manager, Sales Representative, Marketing Manager) use the React application over HTTPS. The frontend calls Express REST APIs and connects to authenticated Socket.IO. A separate demonstration website sends validated visitor activity events to the backend.

## 4. Logical architecture
```mermaid
flowchart TB
  U[Admin / Sales Manager / Sales Rep / Marketing Manager]
  U --> WEB[React + Tailwind Frontend]
  WEB --> ROUTER[React Router / Protected Routes]
  ROUTER --> API[Express REST API]
  WEB <--> SOCKET[Authenticated Socket.IO]
  API --> MW[AuthN / RBAC / Validation / Error Handling]
  MW --> SVC[Domain Services]
  SVC --> DB[(MongoDB via Mongoose)]
  SVC --> NOTIF[Notification Service]
  NOTIF --> DB
  NOTIF --> SOCKET
  DEMO[Demo Website / Tracker] --> API
  SVC --> ANALYTICS[Analytics Aggregation]
  ANALYTICS --> DB
```

## 5. Backend layers
| Layer | Responsibility |
|---|---|
| Routes | HTTP method/path mapping and middleware chain |
| Middleware | Authentication, authorization, validation, request context and error handling |
| Controllers | HTTP input/output translation; avoid business logic |
| Services | Business rules, orchestration and transaction/idempotency handling |
| Models | Mongoose schemas, validation, references and indexes |
| Utilities | Shared helpers, constants and error types |
| Configuration | Environment and database connection |

## 6. Frontend layers
| Layer | Responsibility |
|---|---|
| App shell | Layout, navigation and global providers |
| Routes | Page routing and route guards |
| Pages | Page-level composition |
| Feature modules | Domain-specific components, hooks and API calls |
| Shared components | Tables, forms, modals, badges, charts and feedback states |
| Services | HTTP client and API modules |
| State | Authentication and shared application state |
| Styling | Tailwind utility classes and design tokens |

## 7. Major domain modules
Authentication/user management; companies; contacts; leads; visitor activities; intent scoring; campaigns; analytics dashboard; tasks; notifications.

## 8. Data stores and external services
MongoDB is the system of record. Socket.IO provides live delivery, but notifications are persisted first. File upload support may use Multer; the storage provider is not prescribed. Hosting provider is not prescribed.

## 9. Cross-cutting concerns
- Server-side authorization including record/team scope.
- Input validation and centralized errors.
- Environment-based secrets and explicit CORS origins.
- Rate limiting on authentication and public tracking endpoints.
- MongoDB indexes and paginated queries.
- Idempotent activity ingestion.
- Audit-friendly timestamps and status changes.

## 10. Deployment view
Frontend static hosting → Express/Node service → MongoDB Atlas or local MongoDB. HTTPS is required in deployed environments. Configure allowed origins, database URI, token/session secrets and runtime environment through environment variables.

## 11. Architecture boundaries
The system is an educational implementation, not a clone of a commercial platform. Commercial-grade IP-to-company resolution, email delivery, ad integrations and AI features are not in the initial mandatory scope.
