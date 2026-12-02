# Pharmacy Operations Portal (demo) — analyzed baseline

A small, fictional, **synthetic** TypeScript codebase that Atlas analyzes. It handles
administrative pharmacy requests only: no clinical data, no patient data, no real identifiers.
Inspired by enterprise pharmacy software; it does not represent any real architecture or policy.

**This is a read-only baseline.** Atlas reads it to collect evidence (paths, line ranges,
excerpts) and never modifies it. Changes here change every downstream finding, so treat them as
fixture changes and re-check `pnpm check:manifest`.

## Layout

| Path | Domain (spec §4.1) |
| --- | --- |
| `shared/contracts/` | Shared Contracts: roles, pharmacy, request, audit, events, API route |
| `shared/runtime/eventBus.ts` | In-process event bus standing in for a broker |
| `services/identity-access/` | Identity & Access: synthetic users, `canViewPharmacy`, `canSubmitRequest` |
| `services/pharmacy-directory/` | Pharmacy Directory: NORTH-DEMO (PH-101, PH-102), SOUTH-DEMO (PH-201, PH-202) |
| `services/request-service/` | Request Service: repository, status policy, `submitRequest` |
| `services/audit-service/` | Audit Service: `writeAuditEvent` |
| `services/notification-service/` | Notification Service: `routeNotification` |
| `services/reporting-service/` | Reporting Service: `aggregateRequests` |
| `apps/pharmacy-api-demo/` | API Gateway: auth middleware, submit controller |
| `apps/pharmacy-portal-demo/` | Portal Web: `PharmacySelector`, `RequestEditor`, `RequestList` |
| `tests/` | The existing test suite (part of what Atlas analyzes) |
| `atlas-manifest.json` | Declared links imports can't show: events, HTTP, rule enforcement, test coverage |

## Current behavior

- Submission runs: validate state → authorize → update status → write audit → emit `RequestSubmitted`.
- A regional administrator can **view** every pharmacy in the assigned region but can **submit**
  only for the home pharmacy (BR-02). Unknown pharmacies or regions fail closed (BR-03).
- The audit contract records actor and target pharmacy; it has no on-behalf attribute (BR-06).
- Notification routing and reporting use the target pharmacy (BR-05, BR-07).
- The existing suite covers employee home/cross-pharmacy behavior and has no regional-administrator
  cases. That gap is intentional. Baseline regional-administrator behavior is pinned by
  `scripts/test/demo-baseline.test.ts`, outside this root.

## Conventions

- Business rules are referenced with a JSDoc `@rule BR-0x` tag on the enforcing symbol. Every
  tag needs an `enforces` entry in `atlas-manifest.json`, and every test file a `covers` entry;
  `pnpm check:manifest` fails otherwise.
- Rule ids and summaries follow ATLAS_IMPLEMENTATION_SPEC §4.3; the business-rules track owns
  their canonical text.
