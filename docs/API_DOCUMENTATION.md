# OCAI Awards 2026 — REST API Documentation

**Production Base URL:** `https://idiaone-ocai-backend.vercel.app/api`  
**Local Dev Base URL:** `http://localhost:5001/api`  
**Authentication:** Bearer JWT (`Authorization: Bearer <token>`)

All responses conform to the standardized wrapper:

```json
{
  "success": true,
  "message": "Human-readable status message",
  "data": {},
  "meta": {}
}
```

Error responses include `"success": false`, `"code": "MACHINE_CODE"`, and optional `"errors": [{ "field", "message" }]`.

---

## 1. Health Check

### `GET /api/health`
Returns service operational status.

---

## 2. Authentication Endpoints

### `POST /api/auth/register`
Registers a new nominee (`role: "user"`), hashes the password with `bcryptjs`, and issues a JWT.

**Request Body:**
```json
{
  "name": "Elena Vance",
  "email": "elena.vance@example.org",
  "password": "Password123!",
  "mobile": "+1 415 555 0199",
  "organization": "Horizon Labs"
}
```

**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Account registered successfully.",
  "data": {
    "token": "<jwt>",
    "user": {
      "id": "67a...",
      "name": "Elena Vance",
      "email": "elena.vance@example.org",
      "mobile": "+1 415 555 0199",
      "organization": "Horizon Labs",
      "role": "user"
    }
  }
}
```

### `POST /api/auth/login`
Authenticates an existing user, admin, or jury member.

**Request Body:**
```json
{
  "email": "admin@ocaiawards2026.org",
  "password": "Admin@2026!"
}
```

### `GET /api/auth/me` *(Protected)*
Returns the authenticated user's profile.

---

## 3. Public Award Categories

### `GET /api/awards`
Fetches award categories with search, discipline badge filter, active filter, and pagination.

**Query Parameters:**
- `search` (string, optional) — Searches title, description, eligibilityCriteria, badgeLabel
- `active` (`true` | `false` | `all`, default `true`)
- `badge` (string, optional) — Filter by discipline badge label
- `page` (number, default `1`)
- `limit` (number, default `20`)

---

## 4. Customer Nomination Endpoints *(Protected)*

### `POST /api/nominations`
Submits a new nomination while enforcing:
1. Award category exists and `isActive === true`.
2. **Maximum 2 distinct award categories** per registered user (`400 MAX_CATEGORIES_EXCEEDED`).
3. **Duplicate prevention** (user+category, nominee email+category, nominee name+category -> `409 Conflict`).
4. **Guardian validation** (`guardianInfo` strictly required when `ageGroup === "8-17"`).
5. **Auto-generated unique Nomination ID** (`OCAI-2026-XXXXXX`).

**Request Body (Minor `8-17` Example):**
```json
{
  "nominateFor": "Someone",
  "nomineeName": "Ananya Rao",
  "awardCategory": "67a...",
  "ageGroup": "8-17",
  "mobile": "+91 98201 99412",
  "email": "ananya.rao@example.org",
  "socialMediaUrl": "https://github.com/ananya-rao-demo",
  "biography": "Built a low-cost solar water quality sensor kit adopted by 18 rural schools.",
  "guardianInfo": {
    "name": "Kavita Rao",
    "relationship": "Mother",
    "mobile": "+91 98201 99410",
    "email": "kavita.rao@example.org"
  }
}
```

### `GET /api/nominations/me`
Returns all nominations submitted by the logged-in user along with remaining slot metadata (`meta.slots: { used, max, remaining }`).

### `GET /api/nominations/verify/:nominationId` *(Public)*
Verifies an OCAI 2026 Nomination ID (`OCAI-2026-XXXXXX`) and returns **strictly non-PII fields**: `nominationId`, `nomineeName`, `awardTitle`, `badgeLabel`, `accentColor`, `ageGroup`, `status`, and `submittedAt`. Private PII (`email`, `mobile`, `guardianInfo`, `adminRemarks`) is strictly excluded.

### `GET /api/nominations/pulse` *(Public)*
Returns the 10 most recent anonymized nomination activities (`categoryTitle`, `badgeLabel`, `ageGroup`, `status`, `relativeTime`) for the live ceremony ticker. Zero personal names or emails are returned.

---

## 5. Admin Endpoints *(Protected: `admin`)*

### `GET /api/admin/dashboard` *(Admin Only)*
Returns KPI counts (`totalUsers`, `totalNominations`, `pendingNominations`, `acceptedNominations`, `rejectedNominations`, `totalAwards`, `activeAwards`), category breakdown, age-group breakdown, and 5 most recent nominations.

### `GET /api/admin/nominations` *(Admin Only)*
Server-side paginated, searchable, and filterable list of all nominations.
- Query params: `search`, `status` (`Pending`|`Accepted`|`Rejected`|`all`), `awardCategory`, `ageGroup` (`8-17`|`18-25`|`26-40`|`41+`|`all`), `page`, `limit`.

### `GET /api/admin/nominations/export` *(Admin Only)*
Streams a formula-injection-safe **CSV file** (`text/csv`) of filtered nominations matching `search`, `status`, `awardCategory`, and `ageGroup`.

### `PATCH /api/admin/nominations/:id/status` *(Admin Only)*
Updates nomination adjudication status (`Pending` | `Accepted` | `Rejected`), attaches `adminRemarks`, optionally accepts `juryScore` (`innovation`, `impact`, `clarity` on a 1–10 scale) to compute `composite`, and appends an entry to `auditTrail`.

```json
{
  "status": "Accepted",
  "adminRemarks": "Unanimous shortlist approval from Grand Jury.",
  "juryScore": {
    "innovation": 9,
    "impact": 10,
    "clarity": 9
  }
}
```

### `POST /api/admin/awards` *(Admin Only)*
Creates a new award category.

### `PATCH /api/admin/awards/:id` *(Admin Only)*
Updates award category details, eligibility criteria, or `isActive` status.

### `GET /api/admin/users` *(Admin Only)*
Server-side paginated and searchable directory of registered users with aggregated nomination stats.

### `GET /api/admin/users/:id` *(Admin Only)*
Returns detailed user profile and all associated nominations submitted by that user.
