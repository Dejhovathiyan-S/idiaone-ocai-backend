# OCAI Awards 2026 — System Architecture

## 1. Architectural Overview

The **OCAI Awards 2026 — Nomination & Management System** is built on a decoupled **MERN + 3D TypeScript** architecture separated cleanly into three root directories:

- **`/frontend`** — React 18 + TypeScript + Vite SPA styled with Tailwind CSS, featuring a real-time Three.js (`@react-three/fiber` / `@react-three/drei`) 3D trophy stage synchronized with **Lenis** inertial scrolling and **GSAP ScrollTrigger**.
- **`/backend`** — Modular Node.js + Express + TypeScript REST API backed by MongoDB & Mongoose, secured with JWT, `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, and `zod` schema validation.
- **`/docs`** — Complete technical documentation, Mermaid ERD, Postman v2.1 collection, and print-ready PDF export template.

```mermaid
flowchart LR
    U["Customer / Nominee Browser"] -->|"HTTPS / REST JSON"| FE["React + Three.js Frontend (Vite)"]
    A["Admin Browser"] -->|"HTTPS / REST JSON"| FE
    FE -->|"Axios + Bearer JWT (/api/*)"| API["Express.js TypeScript API"]
    API -->|"Zod Validation + RBAC Middleware"| SVC["Business Logic Services"]
    SVC -->|"Mongoose ODM + Compound Indexes"| DB[("MongoDB 8.x")]
```

---

## 2. Backend Layered Architecture (`/backend`)

| Layer | Directory | Responsibility |
| :--- | :--- | :--- |
| **Serverless Entry** | `api/` | `index.ts` Vercel Serverless Function handler initializing MongoDB connection & Express app |
| **Domain Modules** | `modules/` | Modular `controllers/`, `routes/`, `services/`, `validators/`, and `seeds/` |
| **Configuration** | `config/` | Environment loading (`env.ts`) and MongoDB connection lifecycle (`database.ts`) |
| **Middlewares** | `middlewares/` | JWT authentication (`authenticate`), RBAC (`authorize`), Zod `validate`, NoSQL/XSS `security.middleware.ts`, and `errorHandler` |
| **Models** | `model/` | Mongoose schemas (`User`, `AwardCategory`, `Nomination`, `Counter`) and unique compound indexes |
| **Utilities** | `utils/` | `AppError`, standardized `apiResponse`, `asyncHandler`, `jwt`, and `sanitizeNoSqlPayload` |
| **Tests** | `tests/` | Jest + Supertest integration, security, and business-rule test suite |

---

## 3. Core Business Logic & Enforcement

1. **Maximum 2 Distinct Categories per User**:
   Enforced in `nomination.service.ts` by querying distinct `awardCategory` IDs for `submittedBy`. Any attempt to submit in a 3rd distinct category returns `400 Bad Request` (`MAX_CATEGORIES_EXCEEDED`).
2. **Duplicate Prevention (Application + Database)**:
   - Same user + same award category (`{ submittedBy, awardCategory }` unique index)
   - Same nominee email in same category (`{ awardCategory, email }` unique index)
   - Same normalized nominee name in same category (`{ awardCategory, nomineeNameNormalized }` unique index)
3. **Conditional Minor Guardian Validation (`ageGroup === "8-17"`)**:
   Both the Zod validator (`createNominationSchema`) and Mongoose pre-validate hook + service layer strictly require `guardianInfo` (`name`, `relationship`, `mobile`, `email`) whenever `ageGroup` is `"8-17"`.
4. **Collision-Free Nomination ID**:
   An atomic MongoDB `Counter` document increments `ocai_2026_nomination` via `findOneAndUpdate(..., { $inc: { seq: 1 } })` to guarantee unique sequential identifiers (`OCAI-2026-000001`, `OCAI-2026-000002`, ...).
5. **Role-Based Access Control (RBAC)**:
   - `user`: Register, login, browse awards, submit nominations (max 2), view own nominations.
   - `admin`: Full access to analytics, nomination adjudication (`Pending`/`Accepted`/`Rejected` + scorecard + remarks), award category CRUD, CSV export, and user management.

---

## 4. Frontend 3D & Scroll Choreography (`/frontend/src`)

- **3D Stage (`TrophyStage.tsx`)**: Procedural sculpted 24k Gold OCAI Golden Heart-Bearer Statuette on a glossy black pedestal with inlaid ruby play-button chest crest and optional curved `CanvasTexture` engraving plaque.
- **Scroll Sync (`CeremonyExperience.tsx`)**: `Lenis` smooth scrolling drives `GSAP ScrollTrigger` chapter markers, updating `scrollStateRef` consumed inside Three.js `useFrame` at 60+ FPS with zero React re-render overhead.
- **Graceful Degradation**: Includes DPR clamping (`[1, 2]`), `prefers-reduced-motion` detection, and a React `WebGLErrorBoundary` fallback emblem.
