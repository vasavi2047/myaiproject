# MarketPulse — Software Requirements Specification

**Version:** 1.0  
**Status:** Draft baseline for review  
**Product:** AI-Powered B2B Sales & Marketing Intelligence Platform

## 1. Purpose and scope
MarketPulse centralizes target-company information, contacts, sales leads, website activity, buying-intent scoring, marketing campaigns, analytics, follow-up tasks and notifications. The initial release implements the mandatory platform modules. AI-powered account summaries, AI sales assistant, natural-language search, advanced AI scoring and AI campaign generation are deferred.

## 2. Actors and roles
- **Admin:** manages users and roles, company/account records, system settings and application-wide analytics.
- **Sales Manager:** manages/assigns sales representatives and leads, monitors team performance and sales analytics.
- **Sales Representative:** works assigned companies and leads, updates lead status and records notes/follow-ups.
- **Marketing Manager:** creates campaigns, defines target audiences and monitors campaign analytics.

The exact record-level visibility matrix is an open decision; see [constraints and open decisions](constraints-and-open-decisions.md).

## 3. Functional requirements
Priority: **MUST** = initial release; **COULD** = optional later enhancement.

### Authentication and user management
- **FR-AUTH-01 (MUST):** The system shall allow users to register with validated account details.
- **FR-AUTH-02 (MUST):** The system shall authenticate valid credentials and issue a JWT-based authenticated session.
- **FR-AUTH-03 (MUST):** The system shall store passwords as bcrypt hashes, never plaintext.
- **FR-AUTH-04 (MUST):** The system shall protect authenticated frontend routes and backend APIs.
- **FR-AUTH-05 (MUST):** The system shall enforce Admin, Sales Manager, Sales Representative and Marketing Manager permissions on the server.
- **FR-AUTH-06 (MUST):** The system shall support logout, profile management and password change.

### Company management
- **FR-COMP-01 (MUST):** Authorized users shall create, view, update and delete or archive company records.
- **FR-COMP-02 (MUST):** A company shall support name, website, industry, location, employee count, annual revenue, company size, status, intent score and timestamps.
- **FR-COMP-03 (MUST):** Company listing shall support search, filtering, sorting and pagination.

### Contacts and leads
- **FR-CON-01 (MUST):** Authorized users shall create, edit, delete and search contacts associated with a company.
- **FR-CON-02 (MUST):** A contact shall support first name, last name, email, phone, designation, company reference and timestamps.
- **FR-LEAD-01 (MUST):** Users shall create leads associated with a company and optionally a contact.
- **FR-LEAD-02 (MUST):** Authorized users shall assign leads to representatives and update lead status.
- **FR-LEAD-03 (MUST):** Lead stages shall include New, Contacted, Qualified, Proposal, Negotiation, Converted and Lost.
- **FR-LEAD-04 (MUST):** Users shall add notes and schedule follow-ups; representatives shall see assigned leads and managers shall see team leads.

### Visitor tracking and activity
- **FR-ACT-01 (MUST):** The demonstration website shall provide Home, Product, Pricing, About and Contact pages and a brochure download option.
- **FR-ACT-02 (MUST):** Tracking shall record homepage visits, product visits, pricing visits, brochure downloads, contact submissions and repeated visits.
- **FR-ACT-03 (MUST):** An activity shall store company/visitor association, event type, page, timestamp, session identifier and optional metadata.
- **FR-ACT-04 (MUST):** Activities shall appear in the associated company's activity timeline.
- **FR-ACT-05 (MUST):** A contact enquiry may optionally create a lead.

### Intent scoring
- **FR-INT-01 (MUST):** The backend shall calculate intent score from accepted activity events using the defined weights.
- **FR-INT-02 (MUST):** Scores shall be capped at 100 and classified Low (0–39), Medium (40–69) or High (70–100).
- **FR-INT-03 (MUST):** Company intent score and its breakdown shall be available to authorized users.
- **FR-INT-04 (MUST):** Duplicate activity events shall not be scored more than once.

### Campaigns
- **FR-CAMP-01 (MUST):** Marketing Managers shall create, edit, delete/archive campaigns and define target-audience criteria.
- **FR-CAMP-02 (MUST):** Campaign criteria shall support industry, location, minimum intent score and company size.
- **FR-CAMP-03 (MUST):** Users shall view companies associated with campaigns and campaign status Draft, Active or Completed.
- **FR-CAMP-04 (MUST):** Campaign analytics shall include targeted companies, targeted contacts, enquiries, converted leads and conversion rate.

### Analytics dashboard
- **FR-DASH-01 (MUST):** Dashboard shall show total companies, contacts, leads, high-intent accounts, active campaigns, converted leads, conversion rate and revenue pipeline.
- **FR-DASH-02 (MUST):** Dashboard shall include leads by status, companies by industry, monthly lead generation, campaign performance, high-intent companies and representative performance charts.
- **FR-DASH-03 (MUST):** Dashboard metrics and chart data shall be fetched from backend/database records, not hardcoded.
- **FR-DASH-04 (MUST):** Analytics shall respect the requesting user's authorization scope.

### Tasks and notifications
- **FR-TASK-01 (MUST):** Users shall create and assign tasks, associate them with companies or leads, set due dates and update status.
- **FR-TASK-02 (MUST):** Task states shall include Pending, In Progress, Completed and Overdue.
- **FR-NOT-01 (MUST):** Notifications shall cover high-intent accounts, new lead assignments, approaching task due dates, lead status changes and campaign target milestones.
- **FR-NOT-02 (MUST):** Notifications shall be persisted in MongoDB and delivered in real time using Socket.IO.

### Frontend
- **FR-UI-01 (MUST):** The frontend shall provide Login, Register, Dashboard, Companies, Company Details, Contacts, Leads, Campaigns, Campaign Details, Tasks, Notifications, User Management and Profile pages.
- **FR-UI-02 (MUST):** The frontend shall use reusable components, React Router, validated forms, loading/error/success states, responsive layouts and shared state where required.

### Optional AI extensions
- **FR-AI-01 (COULD):** The platform may generate AI-powered account summaries after the core release.
- **FR-AI-02 (COULD):** The platform may provide an AI sales assistant and natural-language company search after the core release.
- **FR-AI-03 (COULD):** The platform may provide advanced intent scoring and AI campaign generation after the core release.

## 4. Non-functional requirements
- **NFR-PERF-01:** Use server-side pagination for large lists and avoid unnecessary frontend requests/re-renders.
- **NFR-PERF-02:** Index frequently queried MongoDB fields and optimize aggregation queries.
- **NFR-SEC-01:** Hash passwords, validate inputs and enforce role/record-level authorization server-side.
- **NFR-SEC-02:** Keep secrets in environment variables and exclude them from source control.
- **NFR-REL-01:** Use centralized error handling and consistent HTTP status codes.
- **NFR-REL-02:** Validate IDs and references; handle missing records and unauthorized operations safely.
- **NFR-USE-01:** Provide consistent navigation, responsive layouts, meaningful errors and loading states.
- **NFR-MAINT-01:** Separate routes, controllers, services, models, middleware, configuration and utilities.
- **NFR-TEST-01:** Provide repeatable unit, integration, API and frontend workflow tests.

Numeric SLAs, availability, retention, backup RPO/RTO and accessibility targets are not specified and remain to be agreed.

## 5. Acceptance and traceability
Every requirement must have an ID, priority, source, acceptance criteria, verification method and links to design, implementation issue, test and PR. See [requirement rules](requirement-rules.md).
