# MarketPulse Multi-Tenant Authentication UML

These diagrams describe the approved target design. They are architecture artifacts, not evidence that runtime code already implements these flows.

## 1. Domain class diagram

```mermaid
classDiagram
    class User {
      +ObjectId id
      +string name
      +string emailNormalized
      +string passwordHash
      +UserStatus status
    }
    class Organization {
      +ObjectId id
      +string name
      +string slug
      +OrganizationStatus status
    }
    class OrganizationMembership {
      +ObjectId id
      +ObjectId organizationId
      +ObjectId userId
      +OrganizationRole role
      +MembershipStatus status
    }
    class Invitation {
      +ObjectId id
      +ObjectId organizationId
      +string emailNormalized
      +string tokenHash
      +OrganizationRole role
      +InvitationStatus status
      +Date expiresAt
    }
    class RefreshSession {
      +ObjectId id
      +ObjectId userId
      +string tokenHash
      +string tokenFamilyId
      +Date expiresAt
      +Date revokedAt
    }
    class Company {
      +ObjectId id
      +ObjectId organizationId
      +string name
    }
    class Lead {
      +ObjectId id
      +ObjectId organizationId
      +ObjectId companyId
      +ObjectId assignedToMembershipId
    }
    Organization "1" --> "many" OrganizationMembership
    User "1" --> "many" OrganizationMembership
    Organization "1" --> "many" Invitation
    User "1" --> "many" RefreshSession
    Organization "1" --> "many" Company
    Organization "1" --> "many" Lead
    Company "1" --> "many" Lead
    OrganizationMembership "1" --> "many" Lead : assigned
```

## 2. Organization signup sequence

```mermaid
sequenceDiagram
    actor Visitor
    participant Web as React Frontend
    participant API as Express Auth API
    participant DB as MongoDB
    Visitor->>Web: Submit organization + user details
    Web->>API: POST /api/auth/register-organization
    API->>API: Validate input; normalize email; hash password
    API->>DB: Begin transaction
    API->>DB: Create Organization
    API->>DB: Create User identity
    API->>DB: Create ACTIVE ADMIN membership
    API->>DB: Create refresh session hash
    API->>DB: Commit transaction
    API-->>Web: Access token + refresh cookie + organization context
    Web-->>Visitor: Open organization workspace
    Note over API,DB: Roll back all writes if any transaction step fails
```

## 3. Tenant-scoped request sequence

```mermaid
sequenceDiagram
    actor User
    participant UI as React App
    participant API as Express Middleware
    participant DB as MongoDB
    User->>UI: Select an organization
    UI->>API: GET /api/companies (Authorization + X-Organization-Id)
    API->>API: Verify access JWT
    API->>DB: Load active User
    API->>DB: Find ACTIVE membership for User + selected Organization
    alt Membership is valid
        API->>API: Attach trusted tenant and role context
        API->>DB: Query companies with organizationId filter
        DB-->>API: Only matching organization records
        API-->>UI: Authorized response
    else Membership missing or suspended
        API-->>UI: 403/404; no tenant data
    end
```

## 4. Authorization activity flow

```mermaid
flowchart TD
    A[Incoming tenant API request] --> B{Valid access JWT?}
    B -- No --> X[401 Unauthorized]
    B -- Yes --> C[Load active user]
    C --> D{User active?}
    D -- No --> Y[403 Forbidden]
    D -- Yes --> E[Read selected organization]
    E --> F[Resolve active membership]
    F --> G{Membership active?}
    G -- No --> Z[403 or tenant-safe 404]
    G -- Yes --> H[Attach trusted tenant and role]
    H --> I{Role permits action?}
    I -- No --> Z
    I -- Yes --> J[Execute tenant-scoped repository query]
    J --> K{All referenced records same tenant?}
    K -- No --> Z
    K -- Yes --> L[Return authorized data]
```

## 5. Organization invitation sequence

```mermaid
sequenceDiagram
    actor Admin
    actor Invitee
    participant UI as React App
    participant API as Express API
    participant DB as MongoDB
    Admin->>UI: Enter invitee email and organization role
    UI->>API: POST organization invitation
    API->>API: Verify active Admin membership and allowed role grant
    API->>API: Generate random token; hash token
    API->>DB: Store invitation hash, expiry, organization, role
    API-->>Admin: Invitation created (delivery integration may be added)
    Invitee->>UI: Submit invitation token
    UI->>API: POST /api/invitations/accept
    API->>DB: Validate token hash, expiry, status, email identity
    API->>DB: Transaction: create membership + mark invitation accepted
    API-->>Invitee: Membership activated; organization available
```
