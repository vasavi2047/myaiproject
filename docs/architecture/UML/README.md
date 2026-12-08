# MarketPulse UML Models

The following Mermaid models are architecture-level views. Detailed method signatures and transition guards will be refined during implementation.

## Use-case overview
```mermaid
flowchart LR
  Admin[Admin]
  SM[Sales Manager]
  SR[Sales Representative]
  MM[Marketing Manager]
  subgraph MP[MarketPulse]
    U[User and Role Management]
    C[Company Management]
    L[Contact and Lead Management]
    A[Visitor Activity Tracking]
    I[Intent Scoring]
    M[Campaign Management]
    D[Analytics Dashboard]
    T[Tasks and Notifications]
  end
  Admin --> U
  Admin --> C
  Admin --> D
  SM --> C
  SM --> L
  SM --> D
  SR --> L
  SR --> T
  SR --> C
  MM --> M
  MM --> D
  A --> I
  I --> T
```

## Domain class diagram
```mermaid
classDiagram
  class User {
    ObjectId id
    String name
    String email
    String passwordHash
    Role role
    Boolean active
  }
  class Company {
    ObjectId id
    String name
    String website
    String industry
    String location
    Number employeeCount
    Number annualRevenue
    CompanySize size
    CompanyStatus status
    Number intentScore
    IntentLevel intentLevel
  }
  class Contact {
    ObjectId id
    String firstName
    String lastName
    String email
    String phone
    String designation
    ObjectId companyId
  }
  class Lead {
    ObjectId id
    ObjectId companyId
    ObjectId contactId
    ObjectId assignedTo
    LeadStatus status
  }
  class Activity {
    ObjectId id
    ObjectId companyId
    String visitorId
    String eventId
    ActivityType eventType
    String page
    Date occurredAt
    String sessionId
  }
  class Campaign {
    ObjectId id
    String name
    Object targetCriteria
    CampaignStatus status
    ObjectId createdBy
  }
  class CampaignAccount {
    ObjectId id
    ObjectId campaignId
    ObjectId companyId
  }
  class Task {
    ObjectId id
    String title
    ObjectId assignedTo
    ObjectId companyId
    ObjectId leadId
    Date dueDate
    TaskStatus status
  }
  class Notification {
    ObjectId id
    ObjectId recipientId
    String type
    String message
    Date createdAt
    Date readAt
  }
  Company "1" --> "*" Contact
  Company "1" --> "*" Lead
  Contact "0..1" --> "*" Lead
  Company "1" --> "*" Activity
  Campaign "1" --> "*" CampaignAccount
  Company "1" --> "*" CampaignAccount
  User "1" --> "*" Lead : assignedTo
  User "1" --> "*" Task : assignedTo
  User "1" --> "*" Notification : recipient
```

## Sequence — visitor activity and intent
```mermaid
sequenceDiagram
  participant V as Demo Visitor
  participant F as Tracker
  participant API as Express API
  participant S as Activity/Intent Service
  participant DB as MongoDB
  participant N as Notification Service
  participant U as Authenticated User Client
  V->>F: Visit / download / enquiry
  F->>API: POST activity (eventId, sessionId)
  API->>S: Validate and record
  S->>DB: Check unique eventId
  alt New event
    S->>DB: Persist activity and score outcome
    S->>DB: Persist notification if trigger met
    S->>N: Emit domain notification
    N-->>U: Real-time notification to authorized user client
    API-->>F: Accepted
  else Duplicate event
    API-->>F: Already processed; no score change
  end
```

## Sequence — login and protected request
```mermaid
sequenceDiagram
  actor User
  participant UI as React
  participant Auth as Auth API
  participant DB as MongoDB
  participant API as Protected API
  User->>UI: Submit credentials
  UI->>Auth: POST /auth/login
  Auth->>DB: Find active user
  Auth->>Auth: bcrypt password verification
  Auth-->>UI: Authenticated session/token
  UI->>API: Protected request
  API->>API: Verify identity, role and record scope
  API-->>UI: Authorized response or 401/403
```

## Activity — lead lifecycle
```mermaid
flowchart TD
  A([Lead created]) --> B[New]
  B --> C[Contacted]
  C --> D[Qualified]
  D --> E[Proposal]
  E --> F[Negotiation]
  F --> G[Converted]
  B --> X[Lost]
  C --> X
  D --> X
  E --> X
  F --> X
  G --> H([End])
  X --> H
```
