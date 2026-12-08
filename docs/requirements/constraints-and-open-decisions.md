# Constraints, Business Rules and Open Decisions

## Technology and project constraints
- Primary architecture: MERN (MongoDB, Express.js, React.js, Node.js).
- Frontend: React.js, JavaScript, HTML5/CSS3, Tailwind CSS, React Router, Axios or Fetch, Recharts.
- Backend: Node.js, Express.js, REST APIs, Mongoose, JWT and bcrypt.
- Database: MongoDB Atlas or local MongoDB.
- Real-time notifications: Socket.IO.
- Git/GitHub for version control; Postman for API testing.
- Multer may be used where file uploads are required.
- Never commit passwords, API keys, database credentials or other secrets.
- Visitor tracking is an educational simulation; commercial-grade IP-based company identification is not required.
- Email delivery and advertising-platform integrations are not mandatory.
- AI capabilities are deferred until mandatory core modules are complete.
- Proposed repository policy: work on branches and merge through reviewed PRs; do not develop directly on main.

## Business rules
| ID | Rule |
|---|---|
| BR-01 | One company may have multiple contacts. |
| BR-02 | A lead belongs to a company and may reference a contact. |
| BR-03 | Representatives work assigned leads; managers can view team leads. |
| BR-04 | Lead stages: New, Contacted, Qualified, Proposal, Negotiation, Converted, Lost. |
| BR-05 | Activity weights: homepage +5; product +10; pricing +20; brochure +15; contact enquiry +30; repeated visit +10. |
| BR-06 | Intent score is capped at 100; Low 0–39, Medium 40–69, High 70–100. |
| BR-07 | A duplicate event must not be scored twice. |
| BR-08 | Campaign states: Draft, Active, Completed. |
| BR-09 | Task states: Pending, In Progress, Completed, Overdue. |
| BR-10 | Dashboard metrics are database-backed and authorization-scoped. |
| BR-11 | Notifications are persisted even when delivered in real time. |
| BR-12 | Visitor association can use simulated identities or a demo form; commercial IP enrichment is not required. |

## Open decisions — approval required before affected implementation
| ID | Question | Recommended starting point |
|---|---|---|
| OD-01 | Single workspace or multi-tenant SaaS? | Start single-workspace; keep data model tenant-ready only if future multi-tenancy is approved. |
| OD-02 | Public self-registration or admin invitation? | Do not permit self-selected Admin role; decide invitation/approval policy. |
| OD-03 | JWT storage, expiry, refresh and revocation? | Prefer secure HttpOnly SameSite cookies where deployment supports them; define CSRF protection if cookies are used. |
| OD-04 | Exact record visibility for each role? | Approve a role-permission matrix and enforce it in backend queries/services. |
| OD-05 | What counts as a repeated visit? | Define visitor/session identity and repeat time window. |
| OD-06 | Does intent score decay/reset? | Initial proposal: cumulative unique accepted events, capped at 100; confirm decay policy. |
| OD-07 | Does a contact enquiry automatically create a lead? | Decide configurable auto-create vs manual conversion. |
| OD-08 | What is the revenue pipeline source? | Define opportunity amount and currency before showing a numeric pipeline. |
| OD-09 | What triggers a campaign target milestone? | Define target metric and threshold. |
| OD-10 | Is Overdue persisted or computed? | Prefer derived from dueDate and incomplete status to avoid stale state. |
| OD-11 | What are notification read/deduplication semantics? | Define recipient, event type, readAt and dedupe key. |
| OD-12 | What numeric quality targets apply? | Agree performance, availability, retention, backup and accessibility targets before production. |

## Important scoring ambiguity
The source gives a +10 repeated-visit weight but does not define the repeat window. Do not implement a repeat rule until OD-05 is approved. Event idempotency is mandatory regardless.
