# MarketPulse Multi-Tenant Database Design

**Status:** Proposed detailed schema; aligned with approved Issue #10 decisions.  
**Database:** MongoDB with Mongoose.

## 1. Modeling strategy

Use separate User and OrganizationMembership collections. A User is a login identity and may join multiple organizations. Each membership carries the user's role and status for that organization.

All tenant-owned business documents require `organizationId: ObjectId`. Every query, update, delete, aggregation, and relationship validation must include the organization scope.

## 2. Collections

### organizations
- `_id`
- `name` (required)
- `slug` (required; unique)
- `status` (ACTIVE, SUSPENDED)
- `createdByUserId` (User reference)
- `createdAt`, `updatedAt`

Indexes: unique `slug`; status index.

### users
- `_id`
- `name` (required)
- `emailNormalized` (required, lowercase, trimmed, globally unique identity)
- `passwordHash` (required)
- `status` (ACTIVE, DISABLED)
- `emailVerifiedAt` (optional; verification policy to be specified before production launch)
- `createdAt`, `updatedAt`, `lastLoginAt`

Indexes: unique `emailNormalized`; status index.

### organizationmemberships
- `_id`
- `organizationId` (required Organization ref)
- `userId` (required User ref)
- `role` (ADMIN, SALES_MANAGER, SALES_REPRESENTATIVE, MARKETING_MANAGER)
- `status` (INVITED, ACTIVE, SUSPENDED, LEFT)
- `invitedByMembershipId` (optional Membership ref)
- `joinedAt`, `createdAt`, `updatedAt`

Indexes: unique compound `{ organizationId: 1, userId: 1 }`; `{ userId: 1, status: 1 }`; `{ organizationId: 1, role: 1, status: 1 }`.

### invitations
- `_id`
- `organizationId`
- `emailNormalized`
- `role` (role assigned on acceptance; only roles inviter is permitted to grant)
- `tokenHash` (unique; never store raw invitation token)
- `status` (PENDING, ACCEPTED, REVOKED, EXPIRED)
- `expiresAt`
- `invitedByMembershipId`
- `acceptedByUserId` (optional)
- `createdAt`, `acceptedAt`

Indexes: unique `tokenHash`; `{ organizationId: 1, emailNormalized: 1, status: 1 }`; TTL index on `expiresAt` only if application logic also validates status/expiry (TTL cleanup is not authorization).

### refreshsessions
- `_id`
- `userId`
- `tokenHash` (unique)
- `tokenFamilyId`
- `expiresAt`
- `revokedAt` (nullable)
- `replacedBySessionId` (nullable)
- `userAgent` / `ipMetadata` (optional, minimized)
- `createdAt`, `lastUsedAt`

Indexes: unique `tokenHash`; `{ userId: 1, revokedAt: 1 }`; TTL on `expiresAt` for cleanup, while validation always checks expiry and revocation.

### Tenant-owned business collections
Add required `organizationId` to:
- companies
- contacts
- leads
- activities
- campaigns
- campaignaccounts
- tasks
- notifications

References between tenant-owned records must be validated to ensure all referenced records have the same `organizationId`.

## 3. Compound indexes and uniqueness

Examples:
- Companies: `{ organizationId: 1, name: 1 }` (non-unique unless business rules later require unique names); `{ organizationId: 1, website: 1 }`.
- Contacts: `{ organizationId: 1, companyId: 1, email: 1 }`.
- Leads: `{ organizationId: 1, status: 1, assignedToMembershipId: 1 }`.
- Activities: `{ organizationId: 1, companyId: 1, createdAt: -1 }`.
- Campaigns: `{ organizationId: 1, status: 1, createdAt: -1 }`.
- Tasks: `{ organizationId: 1, assignedToMembershipId: 1, status: 1, dueDate: 1 }`.
- Notifications: `{ organizationId: 1, recipientMembershipId: 1, readAt: 1, createdAt: -1 }`.

Avoid globally unique constraints on tenant-specific business fields unless the product explicitly requires global uniqueness.

## 4. Relationship rules

- OrganizationMembership references exactly one User and one Organization.
- A user has at most one membership per organization.
- Business records reference membership IDs (not just User IDs) for tenant-scoped assignment where a role/team context is needed.
- A membership referenced as owner/assignee must be ACTIVE and belong to the same organization as the business record.
- Lead.companyId and Lead.contactId must resolve inside the same organization.
- CampaignAccount references both Campaign and Company within the same organization.
- Notification recipient membership must belong to the notification's organization.

## 5. Transaction boundaries

Use MongoDB transactions for:
- Organization signup: create Organization, User (if new), initial Admin membership, and refresh session as one transaction.
- Invitation acceptance: validate invitation and create/activate membership atomically, then mark invitation accepted.
- Membership role/status changes and audit record creation where atomicity is required.
- Refresh token rotation and session-family state changes.

Transactions require a replica set or sharded cluster. Document local development setup accordingly.

## 6. Tenant query contract

Repository functions should require tenant context explicitly, e.g. `findCompanyById({ organizationId, companyId })`. Avoid unscoped generic lookups in request handlers.

For every operation:
- Reads: filter by `organizationId`.
- Updates/deletes: filter by both `_id` and `organizationId`.
- Aggregations: first stage must constrain `organizationId` (and each $lookup must preserve tenant scope).
- Population/joins: verify referenced document's `organizationId` matches.
- Unique checks: include organization scope where uniqueness is tenant-local.

## 7. Migration strategy

Before adding tenant enforcement to existing business data:
1. Determine whether any non-demo records exist.
2. Back up the database.
3. Create or designate an initial organization.
4. Backfill organizationId and membership references for every existing record.
5. Validate there are no missing tenant keys or cross-tenant references.
6. Add required validators and compound indexes.
7. Deploy tenant-aware code only after backfill validation.

Do not assign existing records to an arbitrary organization without an explicit migration decision.
