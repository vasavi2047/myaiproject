# Companies API

All endpoints require a valid Bearer access token and an active organization membership selected through `X-Organization-Id`. Tenant ownership is derived from verified membership middleware, never from the request body.

Base path: `/api/v1/companies`

| Method | Path | Roles | Purpose |
|---|---|---|---|
| POST | `/` | ADMIN, SALES_MANAGER | Create company |
| GET | `/` | All four organization roles | List/search/filter/paginate |
| GET | `/:id` | All four organization roles | Read company |
| PATCH | `/:id` | ADMIN, SALES_MANAGER | Update editable fields |
| DELETE | `/:id` | ADMIN, SALES_MANAGER | Soft archive |

## Company fields

- `name` (required), `website`, `industry`, `location`, `employeeCount`, `annualRevenue`, `companySize`, `status`.
- `intentScore` is server-managed and defaults to 0; clients cannot set it.
- `organizationId`, creator/updater membership IDs, timestamps and `archivedAt` are server-managed.
- `companySize`: STARTUP, SMALL, MEDIUM, LARGE, ENTERPRISE.
- `status`: ACTIVE or INACTIVE. Archiving sets `archivedAt`; it does not hard-delete.

## List query

Supports `page` (default 1), `limit` (default 20, maximum 100), `search`, `industry`, `companySize`, `status`, `sortBy`, `sortOrder`. Sort fields are allow-listed. Results and count are always scoped to the verified organization and exclude archived records.

Response includes `data` and `pagination: { page, limit, total, totalPages }`.

## Security and indexes

- All database reads, updates, and counts include `organizationId`.
- Cross-tenant IDs return not found.
- Client-supplied `organizationId` and `intentScore` are rejected.
- Website uniqueness is scoped to an organization when a normalized website is present.
- Compound indexes support tenant/name, tenant/status/archive/date, tenant/industry/size, tenant/intent score, and tenant/website lookup.

## Errors

Validation errors return 400; unauthenticated requests 401; role or membership denial 403; missing or cross-tenant companies 404; duplicate tenant website 409.
