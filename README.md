# MarketPulse

MarketPulse is an educational multi-tenant B2B sales and marketing intelligence platform.

## Technology
- React + Vite + Tailwind CSS
- Node.js + Express REST API
- MongoDB + Mongoose
- JWT access tokens, rotating refresh sessions, bcrypt password hashing
- Organization-scoped role-based access control

## Local setup

Requirements: Node.js 20.19+ and MongoDB running as a replica set (or MongoDB Atlas). Transactions are required for organization signup, organization creation, invitation acceptance and refresh rotation.

1. Copy `.env.example` to `.env` in the repository root.
2. Set `MONGODB_URI` to a replica-set-enabled connection string.
3. Replace `JWT_ACCESS_SECRET` with a cryptographically random secret of at least 32 characters.
4. Install dependencies: `npm install`.
5. Start the API: `npm run dev:backend`.
6. Start the frontend in another terminal: `npm run dev:frontend`.
7. Open the Vite URL (normally http://localhost:5173).

## Authentication and organization model

- Public signup creates a new Organization, User and first ADMIN membership atomically.
- Existing users create additional organizations after signing in.
- A User may belong to multiple organizations; role is stored on each OrganizationMembership.
- Access JWT expires after 15 minutes and remains in frontend memory.
- Refresh sessions last 7 days, rotate on use, and store only token hashes. The raw refresh token is delivered in an HttpOnly cookie.
- Select an organization in the header. Tenant APIs require `X-Organization-Id`; the server verifies active membership before processing.
- Invitation acceptance requires an authenticated user whose normalized email matches the invitation.
- Admin permissions are scoped to an organization. No platform-wide Admin role exists.

## Implemented API endpoints

- `POST /api/auth/register-organization`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `POST /api/auth/logout-all`
- `GET /api/auth/me`
- `POST /api/auth/change-password`
- `GET /api/organizations/me/organizations`
- `POST /api/organizations`
- `POST /api/organizations/:organizationId/invitations`
- `POST /api/organizations/invitations/accept`
- `GET /api/organizations/:organizationId/members`
- `PATCH /api/organizations/:organizationId/members/:membershipId`
- `GET /api/v1/tenant/context` (tenant middleware smoke-test endpoint)

Business modules (companies, contacts, leads, campaigns, tasks, analytics) remain future implementation work. Socket.IO tenant authentication/rooms and invitation email delivery are not yet implemented.

## Tests
- `npm test`
- `npm run build`

Never commit `.env`, credentials, database URIs containing passwords, or production secrets.
