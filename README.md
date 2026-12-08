# OCAI Awards 2026 — Backend REST API

Modular **Node.js + Express + TypeScript + MongoDB/Mongoose** API powering the **OCAI Awards 2026 — Nomination & Management System**, deployed as a Vercel Serverless Function and covered by an automated Jest + Supertest integration suite.

- **Live Backend API (Vercel):** https://idiaone-ocai-backend.vercel.app
- **Health Check:** https://idiaone-ocai-backend.vercel.app/api/health
- **Live Frontend (Vercel):** https://ideione-ocai-frontend.vercel.app
- **Frontend Repository:** https://github.com/Dejhovathiyan-S/Ideione-ocai-frontend.git

---

## Tech Stack
- **Runtime & Framework:** Node.js, Express 4, TypeScript 5
- **Database:** MongoDB 8 / MongoDB Atlas + Mongoose ODM
- **Validation & Security:** Zod schemas, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, NoSQL/XSS payload sanitizer, RFC-6238 TOTP 2FA (`utils/totp.ts`)
- **Testing:** Jest + Supertest + `mongodb-memory-server` (`17/17` tests passing)

---

## Folder Structure

```text
backend/
├── api/
│   └── index.ts                # Vercel Serverless Function handler (connects DB + runs Express app)
├── modules/
│   ├── controllers/            # auth, award, nomination, admin HTTP handlers
│   ├── routes/                 # Modular Express routers (/auth, /awards, /nominations, /admin)
│   ├── services/               # Enforced business logic & MongoDB queries
│   ├── validators/             # Strict Zod request body/query schemas
│   └── seeds/seed.ts           # Fictional seed script (Admin, Jury, Users, Awards, Nominations)
├── config/
│   ├── env.ts                  # Typed environment variables
│   └── database.ts             # Cached MongoDB connection lifecycle
├── middlewares/                # authenticate, authorize (RBAC), validate, sanitizeInputs, errorHandler
├── model/                      # User, AwardCategory, Nomination, Counter Mongoose models
├── utils/                      # AppError, apiResponse, asyncHandler, jwt, sanitize, totp
├── tests/                      # Jest + Supertest integration suite (tests/api.test.ts)
├── docs/                       # Architecture, API Reference, DB Schema ERD, Postman Collection, PDF HTML
├── app.ts                      # Express application setup
├── server.ts                   # Standalone HTTP server entrypoint (local dev / Node hosting)
└── vercel.json                 # Vercel outputDirectory & serverless routing
```

---

## Core Business Rules (Server-Enforced)
1. **Maximum 2 Distinct Categories per User:** Verified in `nomination.service.ts`; submitting a 3rd category returns `400 MAX_CATEGORIES_EXCEEDED`.
2. **3-Layer Duplicate Prevention:** Enforced both in service logic and MongoDB compound unique indexes on `(submittedBy, awardCategory)`, `(awardCategory, email)`, and `(awardCategory, nomineeNameNormalized)`.
3. **Mandatory Minor Guardian Info (`8–17`):** Selecting `ageGroup: "8-17"` requires `guardianInfo` (`name`, `relationship`, `mobile`, `email`) in both Zod validation and Mongoose hooks.
4. **Sequential Collision-Free IDs:** Atomic MongoDB `Counter` issues `OCAI-2026-000001`, `OCAI-2026-000002`, etc.
5. **Role-Based Access Control (RBAC):** Distinct `user`, `jury`, and `admin` permissions across all routes.

---

## REST API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Operational status & timestamp |
| `POST` | `/api/auth/register` | Public | Register account (`user` role) & return JWT |
| `POST` | `/api/auth/login` | Public | Login (supports optional TOTP 2FA challenge) |
| `POST` | `/api/auth/2fa/verify-login` | Public | Complete 2FA verification using TOTP/backup code |
| `GET` | `/api/auth/me` | Protected | Fetch authenticated user profile |
| `PATCH` | `/api/auth/profile` | Protected | Update profile details (`name`, `mobile`, `organization`) |
| `PATCH` | `/api/auth/password` | Protected | Update account password |
| `POST` | `/api/auth/2fa/setup` | Protected | Generate TOTP secret & `otpauth://` URI |
| `POST` | `/api/auth/2fa/enable` | Protected | Enable 2FA & return one-time backup codes |
| `POST` | `/api/auth/2fa/disable` | Protected | Disable 2FA with password confirmation |
| `GET` | `/api/awards` | Public | List active/all awards with search, badge & pagination |
| `POST` | `/api/nominations` | Protected | Submit nomination with strict business rules |
| `GET` | `/api/nominations/me` | Protected | Fetch caller's nominations & quota slots (`used`, `remaining`) |
| `GET` | `/api/nominations/verify/:nominationId` | Public | Safe verification lookup (strictly excludes PII) |
| `GET` | `/api/nominations/pulse` | Public | Anonymized 10 most recent ceremony entries |
| `GET` | `/api/admin/dashboard` | Admin | KPI stats, category & age-group breakdown |
| `GET` | `/api/admin/nominations` | Admin | Server-side paginated, searchable & filterable list |
| `GET` | `/api/admin/nominations/export` | Admin | Stream filtered CSV export |
| `PATCH` | `/api/admin/nominations/:id/status` | Admin | Accept/Reject, save `juryScore`, push `auditTrail` & `adminRemarks` |
| `POST` | `/api/admin/awards` | Admin | Create new award category |
| `PATCH` | `/api/admin/awards/:id` | Admin | Edit award details, criteria, or toggle active status |
| `GET` | `/api/admin/users` | Admin | List registered users with nomination counts |
| `GET` | `/api/admin/users/:id` | Admin | Inspect user profile & associated nominations |

---

## Environment Variables

Configure these in `.env` (local) or Vercel Project Settings (production):

- `PORT=5001`
- `NODE_ENV=development` (set `production` on Vercel)
- `MONGODB_URI=mongodb://127.0.0.1:27017/ocai_awards_2026` (or MongoDB Atlas connection string)
- `JWT_SECRET=<strong-random-secret>`
- `JWT_EXPIRES_IN=7d`
- `CORS_ORIGIN=https://ideione-ocai-frontend.vercel.app,http://localhost:5173`
- `RATE_LIMIT_WINDOW_MS=900000`
- `RATE_LIMIT_MAX=300`
- `AUTH_RATE_LIMIT_MAX=25`

---

## Installation, Seed & Automated Tests

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env

# 3. Seed fictional sample data
npm run seed

# 4. Run development server (http://localhost:5001)
npm run dev

# 5. Typecheck & build TypeScript
npm run typecheck
npm run build

# 6. Run Jest + Supertest integration suite (17/17 tests)
npm test
```

---

## Documentation (`/docs`)
- [Architecture Overview](docs/ARCHITECTURE.md)
- [REST API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema & ERD](docs/DATABASE_SCHEMA.md)
- [Postman v2.1 Collection](docs/postman_collection.json)
- [Print-Ready Technical Dossier (HTML -> PDF)](docs/OCAI_2026_Documentation.html)

---

## Seeded Sample Credentials (Fictional Only)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@ocaiawards2026.org` | `Admin@2026!` |
| **User (Nominee)** | `user@ocaiawards2026.org` | `User@2026!` |
