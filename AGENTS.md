# Repository Guidelines

## Sources of Truth and Skills

Use `SPECSDOC.md` for MVP scope, patient fields, statuses, and role intent. Load the applicable instructions from `.agents/skills/`: `medora-git-and-pr` for ticket branches and PRs, and `medora-backend-clean-arch` for API, domain, validation, and RBAC work. Keep one Jira ticket per `feature/med-<id>-<slug>` branch; never work directly on `main`.

## Architecture and Layout

The API uses TypeScript, Express, Prisma, and Clean Architecture. Keep domain entities, errors, and repository interfaces in `src/domain/`; DTOs and use cases in `src/application/`; Prisma adapters and configuration in `src/infrastructure/`; and routes, controllers, Zod validators, and middleware in `src/presentation/`. Dependencies point inward: domain/application must not import Express or Prisma. `src/main.ts` wires concrete repositories and services.

Patient routes require a bearer token. `ADMIN` and `ADMIN_STAFF` can create patients; `ADMIN`, `MEDICAL`, `ADMIN_STAFF`, and `SUPERVISOR` can read/search them. Preserve the standard error envelope `{ error: { code, message, details? } }`: validation `400 VALIDATION_ERROR`, authentication `401 UNAUTHENTICATED`, role denial `403 FORBIDDEN`, missing resource `404 NOT_FOUND`, uniqueness conflict `409 CONFLICT`, and unexpected errors `500 INTERNAL_ERROR`.

`PATCH /api/patients/:id/status` is limited to `ADMIN` and `MEDICAL`. Keep the MED-5 transition policy in `src/domain/value-objects/patient-status.vo.ts`: WAITING progresses to IN_PROGRESS, TRANSFERRED, or CANCELLED; active care statuses may advance among IN_PROGRESS, IN_EXAMINATION, and WAITING_RESULT, then to READY_FOR_DISCHARGE, TRANSFERRED, or CANCELLED; READY_FOR_DISCHARGE may return to IN_PROGRESS or end as DISCHARGED/TRANSFERRED; DISCHARGED, TRANSFERRED, and CANCELLED are terminal. Invalid transitions return `409 INVALID_STATUS_TRANSITION`. Persist the previous status, next status, actor, and timestamp atomically with the patient update in the Prisma repository.

Configure browser origins with `CORS_ORIGINS` (comma-separated; local Angular default `http://localhost:4200`). Keep CORS middleware before JSON parsing and routes so preflight `OPTIONS` requests are answered before authentication. CORS is not authorization; protected routes still require JWT and role checks.

`/api/users` management is ADMIN-only. Keep management mutations and their `UserAuditLog` entries in one Prisma transaction, store only safe metadata, and return `UserSummary` projections without password hashes. Authentication must use the current database `isActive` and `role` values so deactivation/role changes apply to existing JWTs. Protect against self-demotion/deactivation and removal of the last active administrator.

Reservation routes are mounted only when `ApiDependencies.reservations` is supplied, preserving app compositions without that port. `ADMIN`, `ADMIN_STAFF`, and `MEDICAL` may create/update/cancel; all four roles may read. Keep the single-service reservation model and status transition policy in `src/domain/value-objects/reservation-status.vo.ts`. Use UTC day ranges for the `date` filter, return `400 VALIDATION_ERROR` for invalid/past schedule inputs, `404 NOT_FOUND` for missing patients/reservations, and `409 INVALID_RESERVATION_TRANSITION` for terminal or disallowed status changes. `DELETE` is a soft cancellation.

Unit and bed routes mount only when both `ApiDependencies.units` and `ApiDependencies.beds` are supplied. Units are Urgence (`EMERGENCY`), Bloc (`OR`), and ICU. Beds carry `code`, `type` (`STANDARD`/`MONITORING`/`ISOLATION`), and `status` (`FREE`/`OCCUPIED`/`CLEANING`/`MAINTENANCE`/`RESERVED`). `ADMIN`/`ADMIN_STAFF` create units and beds; `ADMIN`/`ADMIN_STAFF`/`MEDICAL` assign, transfer, release, and update status; all four roles read beds/units and history. Occupied beds return `409 BED_NOT_AVAILABLE` on reassignment; patients already in a bed return `409 PATIENT_ALREADY_ASSIGNED`. Manual status rules live in `src/domain/value-objects/bed-status.vo.ts` (`409 INVALID_BED_STATUS_TRANSITION`). Assignment history (`ASSIGNED`/`TRANSFERRED`/`RELEASED`) is written in the same Prisma transaction as the bed mutation.

For MED-22, use the Jira acceptance criteria and this section as the scope; `SPECSDOC.md` does not define this feature. Operating rooms are separate from `Unit(kind=OR)` and `Bed`. Mount `/api/operating-rooms` and `/api/interventions` only when both optional ports are supplied. All four roles may read; `ADMIN`, `ADMIN_STAFF`, and `MEDICAL` may manage. Room statuses are `AVAILABLE`, `OCCUPIED`, `PREPARING`, `CLEANING`, and `MAINTENANCE`; creation accepts an optional initial status and defaults to `AVAILABLE`. Intervention statuses are `PLANNED`, `IN_PROGRESS`, `COMPLETED`, and `CANCELLED`; only `PLANNED -> IN_PROGRESS|CANCELLED` and `IN_PROGRESS -> COMPLETED|CANCELLED` are allowed. `DELETE` is a soft cancellation. Day filters use UTC; schedule intervals are half-open, so adjacent bookings are allowed. `PLANNED` and `IN_PROGRESS` interventions prevent overlaps. Lock the room row and intervention row, then write the intervention plus history in one Prisma transaction; conflicts return `409 ROOM_SCHEDULE_CONFLICT`, invalid status transitions `409 INVALID_INTERVENTION_TRANSITION`. History records actor, action, timestamp, and an intervention snapshot.

## Development and Validation

- `npm run dev` starts the API in watch mode; `npm run build` compiles `src/`; `npm start` runs `dist/main.js`.
- `npm test -- --runInBand` runs unit and PostgreSQL integration suites. `npm run test:unit` and `npm run test:integration` target each group.
- Set `TEST_DATABASE_URL` to the isolated test database (`localhost:5433/medora_test`) before integration tests. Apply its migrations with `npm run db:migrate:test`; never point destructive test setup at development data.
- Run focused HTTP specs with `npm exec -- jest tests/e2e/<feature>.e2e.spec.ts --runInBand`. Auth and patient E2E tests use in-memory repositories and Supertest.
- `npm run db:generate`, `npm run db:migrate`, and `npm run db:studio` generate the Prisma client, migrate development, and open Prisma Studio.

## Style, Tests, and Security

Use strict TypeScript, two-space indentation, hyphenated filenames, PascalCase types/classes, and camelCase values. Name Jest tests `*.spec.ts`; cover use-case decisions with unit tests, Prisma behavior with integration tests, and HTTP contracts, validation, and role permissions with E2E tests. Keep `.env` and all credentials out of Git; update `.env.example` when adding environment variables. Use concise Conventional Commit messages and describe behavior, tests, and migration/configuration changes in PRs.
