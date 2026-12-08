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


### Authentication cookie security

The refresh token is stored only in an HttpOnly cookie scoped to `/api/auth`; it is never returned in JSON. Configure `CLIENT_ORIGIN` with the exact browser application origins. The refresh and logout endpoints reject browser requests whose `Origin` is not in that allowlist. Requests without an `Origin` header remain supported for non-browser API clients, which should use their normal authenticated API flow. Keep `REFRESH_COOKIE_SAME_SITE=lax` unless a cross-site deployment has a reviewed need for `none`; `none` is accepted only in production, where cookies are Secure. Cross-site deployments must also configure HTTPS and a deliberate CSRF strategy before release.
