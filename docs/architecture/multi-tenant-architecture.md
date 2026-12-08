# MarketPulse Multi-Tenant Architecture

**Status:** Proposed detailed design based on decisions approved in Issue #10  
**Scope:** Organization isolation, multi-organization membership, onboarding, authentication context, and authorization boundaries.

## 1. Approved decisions

- Public signup creates a new organization.
- The signup creator becomes the first organization Admin.
- A user identity can belong to multiple organizations.
- A membership has its own role and status; roles are not global user attributes.
- Access JWT lifetime is 15 minutes. Refresh sessions last 7 days and rotate.
- Access JWTs stay in frontend memory. Refresh tokens are sent using Secure, HttpOnly, SameSite cookies in production and stored only as hashes server-side.
- Roles: Admin, Sales Manager, Sales Representative, Marketing Manager.
- AI features remain deferred until core modules are complete.

## 2. Core design principles

1. **Tenant isolation by default:** Every tenant-owned entity is scoped by `organizationId`.
2. **Identity is not membership:** A User represents a person/login identity. OrganizationMembership represents that person's relationship with one organization.
3. **Role is membership-scoped:** A person can be Admin in Organization A and Sales Representative in Organization B.
4. **Server decides tenant context:** Never trust an arbitrary organization ID supplied in a body, query, or route parameter as proof of membership.
5. **Authorization at every layer:** Route middleware checks authentication and membership; service/repository queries apply organization and record-level filters.
6. **No global Admin:** Admin authority is limited to one organization membership.
7. **Fail closed:** Missing tenant context, missing membership, suspended membership, or mismatched resource tenant returns an authorization failure.

## 3. Logical components

- **Identity service:** registration, login, password verification, user status, access token creation.
- **Organization service:** organization creation and organization profile.
- **Membership service:** membership lookup, active organization selection, role and membership status.
- **Invitation service:** invite creation, secure token generation, hashed token storage, expiry, acceptance and revocation.
- **Session service:** refresh token rotation, session revocation, logout, password-change revocation.
- **Authorization middleware:** validates JWT, resolves requested organization against active memberships, loads role context.
- **Tenant-aware repositories:** enforce organizationId on every data access and aggregation.
- **Audit service:** records security-sensitive events without recording passwords, raw tokens, or secrets.

## 4. Signup and organization creation

`POST /api/auth/register-organization` accepts organization name, user name, email, and password. It does not accept a role or trusted organizationId.

Within a MongoDB transaction:
1. Normalize and validate the email.
2. Check for an existing user identity.
3. If the normalized email already exists, stop and return a safe conflict response; the existing user must authenticate and use the separate create-organization endpoint.
4. Create the Organization.
5. Create the new User identity.
6. Create an active OrganizationMembership with role `ADMIN`.
7. Create a refresh session and issue access/refresh credentials.
8. Commit all writes together; on failure, roll back all writes.

**Open technical constraint:** MongoDB transactions require a replica set or sharded cluster. Local development must use a replica-set-enabled MongoDB instance or a supported Atlas deployment. Do not silently fall back to partially atomic writes.

### Existing email
A user with an existing account should authenticate first, then use the explicit `POST /api/organizations` flow. Do not create a second User for the same normalized email. That flow creates a new Organization and an Admin membership for the authenticated identity in one transaction.

## 5. Multi-organization membership and active organization

- A User can have zero or more OrganizationMembership records.
- An active membership is required to access tenant APIs.
- After login, the API returns the user's available organizations and membership roles.
- The user selects an organization in the frontend.
- The client sends the selected organization identifier in a dedicated header (proposed: `X-Organization-Id`) on tenant API calls.
- The backend verifies that the authenticated user has an active membership for that organization, then creates a trusted request context: `req.tenant = { organizationId, membershipId, role }`.
- The header is only a selector, not authorization. An unrecognized or unauthorized organization is rejected.
- Switching organizations changes the request context; it never upgrades a user's role.

## 6. Request authorization pipeline

1. Validate access JWT signature, issuer, audience, expiry and token type.
2. Load active User and verify account status.
3. Read requested organization selector.
4. Find active membership for the authenticated user and selected organization.
5. Attach trusted tenant and role context to the request.
6. Apply route-level permission checks.
7. Apply record-level constraints in the service/repository query.
8. Verify referenced related records belong to the same organization.
9. Return only tenant-scoped data.

Never rely solely on frontend route guards or a role claim embedded in a long-lived token. Membership and role changes must take effect without waiting for an access token to expire; reload membership state during request authorization or use a carefully invalidated cache.

## 7. Data ownership

Tenant-owned: Companies, Contacts, Leads, Activities, Campaigns, CampaignAccounts, Tasks, Notifications, and organization-level settings.

Identity/session scoped: Users and RefreshSessions.

Tenant membership scoped: OrganizationMemberships and Invitations.

Every tenant-owned record includes required `organizationId`. References such as `companyId`, `contactId`, `leadId`, `campaignId`, and `assignedToMembershipId` must be checked against the same organization.

## 8. Authorization matrix (baseline)

| Capability | Admin | Sales Manager | Sales Representative | Marketing Manager |
|---|---|---|---|---|
| Manage organization profile | Yes | No | No | No |
| Invite members / manage roles | Yes | No | No | No |
| View all organization companies | Yes | Yes | Assigned only | Campaign-related |
| Manage companies | Yes | Team scope | Assigned scope | Campaign-related selection |
| View contacts | Yes | Team scope | Assigned scope | Campaign-related |
| Manage leads | Yes | Team scope | Assigned scope | No (read campaign attribution only) |
| Assign sales reps / leads | Yes | Yes | No | No |
| Manage campaigns | Yes | No | No | Yes |
| View organization analytics | Yes | Sales/team analytics | Own pipeline | Campaign/marketing analytics |
| Manage all tasks | Yes | Team scope | Own/assigned | Campaign-related tasks |

This matrix is the approved baseline; detailed endpoint actions must map to it before implementation. Deny by default.

## 9. API conventions

- Public: `POST /api/auth/register-organization`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`.
- Authenticated identity: `GET /api/auth/me`, `GET /api/me/organizations`.
- Organization selection: `X-Organization-Id` header on tenant-scoped routes.
- Organization creation for existing identity: `POST /api/organizations` (authenticated; creator receives Admin membership).
- Membership and invites: `GET/POST /api/organizations/:organizationId/members`, `POST /api/organizations/:organizationId/invitations`, `POST /api/invitations/accept`.
- Tenant business endpoints remain under `/api/...` and require verified tenant context.

Use consistent JSON error envelopes. Return 401 for missing/invalid authentication, 403 for authenticated but unauthorized access, and avoid revealing whether another tenant's resource exists (404 may be used for cross-tenant resource lookups).

## 10. Security controls

- bcrypt password hashing with calibrated work factor and input size limits.
- Rate-limit registration, login, refresh and invitation acceptance.
- Refresh tokens are high-entropy random values; store only cryptographic hashes.
- Rotate refresh tokens on every successful refresh; detect reuse and revoke the affected token family/session.
- Use Secure, HttpOnly, SameSite cookies in production; configure trusted origins and CSRF protection for cookie-authenticated refresh/logout routes.
- Validate issuer, audience, expiry, algorithm and token type for JWTs.
- Do not put sensitive personal data in JWT claims.
- Protect against object-level authorization failures by checking organizationId on every referenced object.
- Audit organization creation, invitations, role changes, membership suspension, login failures, refresh reuse, and session revocation.
- Never log passwords, access tokens, refresh tokens, invitation tokens, or secrets.

## 11. Operational constraints and risks

- MongoDB transaction support is mandatory for atomic organization bootstrap and membership-sensitive multi-document changes.
- All tenant indexes and aggregation pipelines must be reviewed for organization scoping.
- Background jobs must carry a trusted organizationId and must not infer a tenant from user input.
- Socket.IO connections must authenticate and join organization/user rooms only after membership validation. Do not broadcast tenant data globally.
- Exports, uploads, search, reports, notifications, and analytics are tenant-scoped.
- Caches must include organizationId in their keys.
- Backups and restore procedures must preserve tenant consistency.

## 12. Acceptance tests

- User A cannot read, modify, delete, aggregate, export, or infer User B's tenant records.
- Changing `X-Organization-Id` to a non-member organization returns 403/404 and no data.
- A user can switch between two organizations only when both memberships are active.
- A user's role in Organization A does not grant permissions in Organization B.
- Suspended membership blocks access even if the user account is active.
- Revoked refresh token cannot be reused; refresh token reuse revokes the token family.
- Signup creates Organization + User + Admin membership atomically.
- Failed signup leaves no partial organization or membership.
- Cross-tenant references (e.g. lead linked to another tenant's company) are rejected.
