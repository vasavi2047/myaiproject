# Contacts API

All endpoints require a Bearer access token and active organization selected with `X-Organization-Id`. Organization ownership is derived from verified membership middleware.

Base path: `/api/v1/contacts`

| Method | Path | Roles | Purpose |
|---|---|---|---|
| POST | `/` | ADMIN, SALES_MANAGER | Create contact |
| GET | `/` | All four organization roles | Search/filter/list contacts |
| GET | `/:id` | All four organization roles | Read contact |
| PATCH | `/:id` | ADMIN, SALES_MANAGER | Update contact |
| DELETE | `/:id` | ADMIN, SALES_MANAGER | Soft archive |

## Fields and rules

Required: `firstName`, `lastName`, `email`, `companyId`. Optional: `phone`, `designation`, `status` (ACTIVE/INACTIVE).
Email is normalized to lowercase and unique within an organization, even when the contact is associated with different companies. Duplicate email returns 409.
A referenced company must be active (not archived) and belong to the same organization. Company details in responses are populated only when they match the active organization.
Client-supplied `organizationId` and audit fields are rejected. Archive is soft-delete via `archivedAt`.

## List query

Supports `page` (default 1), `limit` (default 20, max 100), `search` (name/email/designation), `companyId`, `status`, `sortBy` and `sortOrder`. Every query and count is tenant-scoped and excludes archived contacts.
