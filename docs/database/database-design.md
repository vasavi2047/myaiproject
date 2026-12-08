# MarketPulse — MongoDB Database Design

## 1. Collections
The project documentation identifies nine core collections.

| Collection | Proposed fields | Important indexes / notes |
|---|---|---|
| users | name, email, passwordHash, role, active, timestamps | unique email; role; active |
| companies | name, website, industry, location, employeeCount, annualRevenue, companySize, status, intentScore, intentLevel, timestamps | industry, location, size, status, intentScore; search index strategy |
| contacts | firstName, lastName, email, phone, designation, companyId, timestamps | companyId; normalized email |
| leads | title/name, companyId, contactId, assignedTo, status, notes, timestamps | companyId, contactId, assignedTo, status |
| activities | companyId (nullable), visitorId, eventId, eventType, page, occurredAt, sessionId, metadata, pointsApplied | unique eventId/idempotency; companyId+occurredAt; sessionId |
| campaigns | name, description, target criteria, dates, status, createdBy, timestamps | status; createdBy; date range |
| campaignAccounts | campaignId, companyId, addedAt, optional engagement/enquiry/conversion fields | unique campaignId+companyId; companyId |
| tasks | title, description, assignedTo, optional companyId/leadId, dueDate, status, createdBy, timestamps | assignedTo+status; dueDate; leadId; companyId |
| notifications | recipientId, type, title/message, related entity, createdAt, readAt, dedupeKey | recipientId+createdAt; recipientId+readAt; dedupe key |

## 2. Relationships
- User 1-to-many Leads through assignedTo.
- User 1-to-many Tasks through assignedTo.
- User 1-to-many Notifications through recipientId.
- User 1-to-many Campaigns through createdBy.
- Company 1-to-many Contacts, Leads and Activities.
- Campaign 1-to-many CampaignAccounts.
- Company 1-to-many CampaignAccounts.
- Contact may be associated with many Leads.
- Lead and Company may optionally be referenced by Tasks.

## 3. ER diagram
```mermaid
erDiagram
  USERS ||--o{ LEADS : assigned_to
  USERS ||--o{ TASKS : assigned_to
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ CAMPAIGNS : creates
  COMPANIES ||--o{ CONTACTS : has
  COMPANIES ||--o{ LEADS : has
  COMPANIES ||--o{ ACTIVITIES : records
  COMPANIES ||--o{ CAMPAIGN_ACCOUNTS : targeted_in
  CAMPAIGNS ||--o{ CAMPAIGN_ACCOUNTS : includes
  CONTACTS o|--o{ LEADS : associated_with
  LEADS o|--o{ TASKS : follow_up
  COMPANIES o|--o{ TASKS : follow_up
```

## 4. Data integrity
- Use Mongoose schema validation for required fields, enums, ranges and references.
- Validate ObjectIds and confirm referenced records exist where needed.
- Normalize email addresses before uniqueness checks.
- Enforce unique campaign-company association.
- Enforce event idempotency with a unique event key.
- Store timestamps in UTC.
- Decide deletion policy explicitly; archiving/soft-delete is recommended where historical reporting must remain.
- Prefer deriving Overdue from dueDate and incomplete status rather than persisting a mutable Overdue state.

## 5. Design caveats
Exact schema types, retention policies, tenant keys and cascade/archive behaviour are not fully specified. Resolve the corresponding open decisions before production schema migrations.
