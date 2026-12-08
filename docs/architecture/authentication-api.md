# MarketPulse Authentication and Organization API Design

**Status:** Proposed API contract for implementation planning.  
**Base path:** `/api`.

## 1. Conventions

- JSON request/response except refresh/logout cookie handling.
- Access JWT sent as `Authorization: Bearer <accessToken>`.
- Tenant API requests include `X-Organization-Id: <organizationId>`; server validates membership.
- Never accept a role from public registration.
- Never treat organization ID as authorization evidence.
- Return a consistent error shape: `{ "error": { "code": "...", "message": "...", "requestId": "..." } }`.

## 2. Endpoint catalogue

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | /auth/register-organization | Public | Create organization and first Admin |
| POST | /auth/login | Public | Authenticate identity |
| POST | /auth/refresh | Refresh cookie | Rotate refresh session and issue access token |
| POST | /auth/logout | Auth + refresh cookie | Revoke current session and clear cookie |
| POST | /auth/logout-all | Auth | Revoke all user's sessions |
| GET | /auth/me | Auth | Return identity and available memberships |
| GET | /me/organizations | Auth | List active organization memberships |
| POST | /organizations | Auth | Create another organization; creator becomes Admin |
| POST | /organizations/:organizationId/invitations | Tenant Admin | Create invitation |
| POST | /invitations/accept | Public/identity-aware | Accept invitation |
| GET | /organizations/:organizationId/members | Tenant Admin | List organization members |
| PATCH | /organizations/:organizationId/members/:membershipId | Tenant Admin | Change role/status under policy |
| POST | /auth/change-password | Auth | Change password and revoke sessions |

## 3. Registration

### POST /auth/register-organization
Request:
```json
{
  "organizationName": "Acme Analytics",
  "name": "Alex Example",
  "email": "alex@example.com",
  "password": "user-supplied-password"
}
```
Server behavior:
- Validate and normalize all fields.
- Reject role and organizationId fields if supplied as unsupported input.
- Create Organization, User, ADMIN membership, and initial refresh session atomically.
- If email already exists, return a safe conflict response and direct the user to login, then create an organization from the authenticated session. Do not create a duplicate identity.
- Issue short-lived access JWT and refresh cookie only after transaction success.

## 4. Login and refresh

### POST /auth/login
Accept email/password. Verify bcrypt hash and active user status. Return access token and available active memberships. Do not return passwordHash or refresh token in JSON.

### POST /auth/refresh
Read refresh token from HttpOnly cookie. Hash and find session; verify not expired/revoked; rotate token in a transaction; invalidate prior session and create replacement session. Detect reuse of a rotated token and revoke the token family. Return a new access token and set replacement cookie.

### POST /auth/logout
Revoke the current refresh session and clear cookie. Logout should be idempotent.

## 5. Tenant context

For tenant-scoped endpoints:
- Validate JWT and active user.
- Read `X-Organization-Id`.
- Resolve an ACTIVE OrganizationMembership for that user and organization.
- Attach `organizationId`, `membershipId`, and `role` to trusted server request context.
- Deny if no active membership exists.
- All service and repository methods receive tenant context explicitly.

## 6. Invitation behavior

- Only organization Admin may invite and grant roles, subject to role policy.
- Invitation token is cryptographically random, single-use, expires, and is stored hashed.
- Acceptance must verify invitation status/expiry and the normalized email identity.
- Membership creation and invitation acceptance are atomic.
- Existing User identity is reused; new invitee identity may complete registration before acceptance.
- Email delivery provider is not selected; delivery integration is outside this API contract.

## 7. Error semantics

- 400: malformed input or validation failure.
- 401: missing/invalid/expired access credential.
- 403: authenticated but lacks required membership/role.
- 404: missing resource or tenant-safe concealment of cross-tenant resource.
- 409: duplicate identity, duplicate membership, or conflicting invitation.
- 429: rate limit exceeded.
- 500: generic unexpected error; do not leak stack traces or secrets.

## 8. Security and test requirements

- Validate JWT issuer, audience, expiry, algorithm, and token type.
- Refresh cookie: Secure, HttpOnly, SameSite policy; production cookie path/domain configured narrowly.
- CSRF protection and strict CORS origin allowlist for cookie-authenticated endpoints.
- Rate-limit registration, login, refresh, and invitation acceptance.
- Never log credentials, raw access/refresh tokens, or invitation tokens.
- Test role escalation attempts, cross-tenant ID substitution, inactive memberships, refresh replay, session revocation, duplicate email, and transaction rollback.
