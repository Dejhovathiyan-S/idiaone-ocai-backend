# OCAI Awards 2026 — Database Schema & ERD

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    USER {
        ObjectId _id PK
        string name
        string email UK
        string password
        string mobile
        string organization
        enum role "user | admin"
        date createdAt
        date updatedAt
    }

    AWARD_CATEGORY {
        ObjectId _id PK
        string title UK
        string slug UK
        string badgeLabel
        string description
        string eligibilityCriteria
        string accentColor
        number displayOrder
        boolean isActive
        ObjectId createdBy FK
        date createdAt
        date updatedAt
    }

    NOMINATION {
        ObjectId _id PK
        string nominationId UK "OCAI-2026-XXXXXX"
        ObjectId submittedBy FK
        ObjectId awardCategory FK
        enum nominateFor "Self | Someone"
        string nomineeName
        string nomineeNameNormalized
        enum ageGroup "8-17 | 18-25 | 26-40 | 41+"
        string mobile
        string email
        string socialMediaUrl
        string biography
        object guardianInfo "Required when ageGroup is 8-17"
        object juryScore "innovation, impact, clarity, composite"
        array auditTrail "status, changedBy, remarks, timestamp"
        enum status "Pending | Accepted | Rejected"
        string adminRemarks
        ObjectId reviewedBy FK
        date reviewedAt
        date createdAt
        date updatedAt
    }

    COUNTER {
        ObjectId _id PK
        string key UK "ocai_2026_nomination"
        number seq
    }

    USER ||--o{ NOMINATION : "submits (max 2 categories)"
    USER ||--o{ NOMINATION : "reviews (admin)"
    USER ||--o{ AWARD_CATEGORY : "creates (admin)"
    AWARD_CATEGORY ||--o{ NOMINATION : "receives"
```

---

## 2. Collection Details & Indexes

### `users`
- `email`: `{ unique: true, lowercase: true, index: true }`
- `password`: `{ select: false }` (hashed with `bcryptjs`, 12 salt rounds)
- `role`: `{ enum: ['user', 'admin'], default: 'user', index: true }`

### `awardcategories`
- `title`: `{ unique: true }`
- `slug`: `{ unique: true, index: true }` (auto-generated from `title`)
- `isActive`: `{ default: true, index: true }`
- Text index: `{ title: 'text', description: 'text', badgeLabel: 'text' }`

### `nominations`
- `nominationId`: `{ unique: true, index: true }` (e.g., `OCAI-2026-000001`)
- `guardianInfo` (embedded subdocument, mandatory when `ageGroup === '8-17'`):
  - `name: String`
  - `relationship: String`
  - `mobile: String`
  - `email: String`
- `juryScore` (optional embedded subdocument):
  - `innovation: Number (1-10)`, `impact: Number (1-10)`, `clarity: Number (1-10)`, `composite: Number`
- `auditTrail` (embedded timeline array):
  - `status`, `changedBy (ObjectId -> User)`, `remarks`, `timestamp`
- **Compound Unique Indexes**:
  1. `{ submittedBy: 1, awardCategory: 1 }` (`unique: true`) — Prevents the same user from nominating twice in the same category.
  2. `{ awardCategory: 1, email: 1 }` (`unique: true`) — Prevents duplicate nominee email within the same award category.
  3. `{ awardCategory: 1, nomineeNameNormalized: 1 }` (`unique: true`) — Prevents duplicate normalized nominee names within the same award category.
- **Query Index**: `{ status: 1, createdAt: -1 }` — Optimizes admin pagination and filtering.

### `counters`
- `key`: `{ unique: true }`
- `seq`: `Number` — Atomically incremented via `findOneAndUpdate(..., { $inc: { seq: 1 } })`.
