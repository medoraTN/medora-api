# Medora API

Backend Node.js / Express / TypeScript / Prisma / PostgreSQL for the Medora hospital emergency platform. Clean Architecture keeps domain rules independent of Express and the database.

## Quick start

```bash
cp .env.example .env
# Edit DATABASE_URL and JWT_SECRET (>= 32 characters)

npm install
npm run db:generate
npm run db:migrate
npm run db:seed:demo
npm run dev
```

API listens on `http://localhost:3000` (see `PORT`). CORS allows `http://localhost:4200` by default (`CORS_ORIGINS`).

### Environment

| Variable | Purpose |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection (dev) |
| `TEST_DATABASE_URL` | Isolated DB for integration tests (port `5433`) |
| `JWT_SECRET` | Required; min 32 characters |
| `JWT_EXPIRES_IN` | Token lifetime (default `1h`) |
| `PORT` | HTTP port (default `3000`) |
| `CORS_ORIGINS` | Comma-separated allowed origins |
| `SEED_*` | Optional overrides for admin seed |

Never commit `.env` or real patient data. Schema and migrations live under `src/infrastructure/database/prisma/`.

### Seed scripts

| Command | What it creates |
| :--- | :--- |
| `npm run db:seed` | Admin user only |
| `npm run db:seed:patients` | Sample patients |
| `npm run db:seed:demo` | Full demo: users, patients, beds/units, ICU, OR/interventions, reservations, exams, medical records, pharmacy |

Demo logins (password `password-123` unless overridden):

- `admin@medora.test` — `ADMIN`
- `medical@medora.test` — `MEDICAL`
- `staff@medora.test` — `ADMIN_STAFF`
- `supervisor@medora.test` — `SUPERVISOR`

## Architecture

```text
Client (Angular)
      │  HTTP JSON + Bearer JWT
      ▼
Presentation (routes → middlewares → controllers → Zod validators)
      ▼
Application (use cases + PatientCareSyncService)
      ▼
Domain (entities, value objects, repository ports)
      ▼
Infrastructure (Prisma repositories, JWT, scrypt)
      ▼
PostgreSQL
```

| Layer | May depend on | Must not depend on |
| :--- | :--- | :--- |
| `domain` | Pure domain helpers | Express, Prisma, HTTP |
| `application` | `domain` | Express, Prisma |
| `infrastructure` | `domain`, `application` ports | Business rules in controllers |
| `presentation` | `application`, `domain` | Direct DB access |
| `main.ts` / composition | All layers | — |

```text
medora-api/
├── src/
│   ├── domain/                 # Entities, VOs, repository interfaces, errors
│   ├── application/            # Use cases, DTOs, ports, care-sync service
│   ├── infrastructure/         # Prisma, auth, config, logging
│   ├── presentation/http/      # Controllers, routes, middlewares, validators
│   ├── app.ts
│   └── main.ts
├── scripts/                    # seed-admin, seed-patients, seed-demo
├── tests/                      # unit, integration, e2e (Jest / Playwright)
├── .env.example
├── docker-compose.test.yml
└── package.json
```

## Auth and roles

JWT HS256 in `Authorization: Bearer <token>`. Passwords hashed with scrypt (never returned). Roles: `ADMIN`, `MEDICAL`, `ADMIN_STAFF`, `SUPERVISOR`.

| Route | Access |
| :--- | :--- |
| `POST /api/auth/login` | Public → `{ token, user }` |
| `GET /api/auth/me` | Authenticated active user |

Protect routes with `authenticate` then `requireRole(...)`. Errors always look like `{ "error": { "code", "message", "details"? } }`. Emails are compared lowercase. Role/status changes apply immediately because each request reloads the user.

## Modules (API surface)

All routes under `/api` unless noted. Detailed contracts: see `medora-web/API_CONTRACT.md`.

| Area | Prefix | Highlights |
| :--- | :--- | :--- |
| Users | `/users` | ADMIN only: list, create, role, active, password reset + audit |
| Patients | `/patients` | Create, list, get; status transitions + history |
| Medical record | `/patients/:patientId/medical-record` | Get/update record, clinical notes |
| Reservations | `/reservations` | CRUD-ish, reschedule, reminders, slots, history |
| Units / beds | `/units`, `/beds` | Create units/beds; assign, transfer, release, status, history |
| ICU | `/icu/stays` | Admit, condition, notes, discharge, history |
| OR / surgery | `/operating-rooms`, `/interventions` | Rooms + interventions with schedule conflicts and history |
| Pharmacy | `/pharmacy/items` | Catalog, deactivate, stock levels, alerts, IN/OUT movements |
| Exams | `/exams` | Request lifecycle, results, comments |

### Patient status (MED-5)

Statuses: `WAITING`, `IN_PROGRESS`, `IN_EXAMINATION`, `WAITING_RESULT`, `READY_FOR_DISCHARGE`, `DISCHARGED`, `TRANSFERRED`, `CANCELLED`. Terminal: discharged / transferred / cancelled. Invalid transitions → `409 INVALID_STATUS_TRANSITION`.

### Patient care sync

`PatientCareSyncService` keeps care coherent across modules:

- Bed assign / ICU admit can promote `WAITING` → `IN_PROGRESS`
- Exam create / progress can move patients toward examination / waiting result
- Closing all pending exams can move `WAITING_RESULT` → `READY_FOR_DISCHARGE`
- Pending exams block ready-for-discharge (`409 PENDING_EXAMS_BLOCK_DISCHARGE`)
- Terminal patient status discharges active ICU stay, releases occupied bed, and completes/cancels open reservations

### Pharmacy stock

Levels are derived: `OUT_OF_STOCK` (qty 0), `LOW_STOCK` (qty ≤ alert threshold), else `IN_STOCK`. Quantity changes only via movements (`IN` / `OUT`); insufficient stock → `409 INSUFFICIENT_STOCK`. Alerts: `GET /api/pharmacy/items/alerts`.

### Reservations / OR

Reservations support advanced statuses (including `IN_PROGRESS`, `POSTPONED`), reminders and slot queries. Interventions use half-open intervals `[start, end)`; conflicts → `409 ROOM_SCHEDULE_CONFLICT`.

## Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | API with watch (`tsx`) |
| `npm run build` / `npm start` | Compile and run `dist` |
| `npm run db:generate` | Prisma client |
| `npm run db:migrate` | Dev migrations |
| `npm run db:migrate:test` | Deploy migrations on test DB |
| `npm run db:seed` / `db:seed:patients` / `db:seed:demo` | Seed data |
| `npm run db:studio` | Prisma Studio |
| `npm run test` | Unit + integration |
| `npm run test:unit` / `test:integration` / `test:e2e` | Scoped Jest suites |
| `npm run test:e2e:ui` | Playwright |

### Test database

```bash
docker compose -f docker-compose.test.yml up -d
npm run db:migrate:test
```

Auth e2e can run against an in-memory user repository (no DB required for that suite).

## Dependency notes

- Express 5, Zod validation, Prisma 7 (`prisma7` CLI)
- JWT via `jsonwebtoken`; password hashing in `infrastructure/auth`
