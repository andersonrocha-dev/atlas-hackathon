> **SYNTHETIC — fictional demo content.** The Pharmacy Operations Portal (demo) is invented for the
> Atlas hackathon. It does not describe CVS architecture, policy or operations. All users, pharmacies,
> regions and requests are fictional identifiers with no real-world meaning.

# API and data contracts — Pharmacy Operations Portal (demo)

This file lists only contracts that exist in the baseline code. Source of truth: `shared/contracts/`.

## HTTP

### `POST /api/requests/:requestId/submit`

Defined as `SUBMIT_REQUEST_ROUTE` (`shared/contracts/api.ts`). Implemented by `handleSubmitRequest`
(`apps/pharmacy-api-demo/requestController.ts`); called by `submitRequestApi`
(`apps/pharmacy-portal-demo/api/requestsClient.ts`).

- **Actor:** resolved server-side from the synthetic session header `x-demo-user-id`. The body is
  never used to identify the actor (BR-08).
- **Success:** `200` with a `RequestDTO` whose `status` is `SUBMITTED`.
- **Errors:** body is `ApiErrorBody { error, message }`.

| HTTP | `error` | When |
| --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No known synthetic user in the session header |
| 404 | `NOT_FOUND` | Unknown request ID |
| 409 | `INVALID_STATE` | Request is not a draft (BR-04) |
| 403 | `FORBIDDEN` | Actor may not submit for the target pharmacy, or the pharmacy/region is unknown (BR-01/02/03) |

## DTOs and domain types

- **`RequestDTO`** (`shared/contracts/request.ts`): `id`, `title`, `category`
  (`SUPPLY_ORDER` | `STAFFING_CHANGE` | `FACILITY_MAINTENANCE`), `targetPharmacyId`, `status`.
- **`RequestStatus`**: `DRAFT` → `SUBMITTED` → `APPROVED` (`REQUEST_STATUSES`).
- **`AdminRequest`**: the DTO plus `createdBy`, and `submittedBy` / `submittedAt` once submitted.
- **`Actor`** (`shared/contracts/roles.ts`): `userId`, `displayName`, `role`
  (`EMPLOYEE` | `REGIONAL_ADMIN`), `homePharmacyId`, `assignedRegionId` (regional admins only).
- **`PermissionContext`**: `{ actor, targetPharmacyId }`.
- **`Pharmacy`** / **`Region`** (`shared/contracts/pharmacy.ts`): `id`, `name`, and `regionId` for a
  pharmacy.

## Events

**`RequestSubmittedEvent`** (`shared/contracts/events.ts`, BR-05): `type: 'RequestSubmitted'`,
`requestId`, `targetPharmacyId`, `submittedBy`, `submittedAt`. Consumers key off `targetPharmacyId`.

## Audit

**`AuditEvent`** (`shared/contracts/audit.ts`, BR-06): `auditId`, `action` (`REQUEST_SUBMITTED`),
`actorId`, `targetPharmacyId`, `requestId`, `occurredAt`.

**`AuditRecord`**: the persisted form, `AuditEvent` plus `schemaVersion: 1`. `toAuditRecord` copies
only these fields; anything else on the input is dropped. There is no delegation / on-behalf-of
field.

## Notifications and reporting (internal shapes)

- **`PharmacyNotification`** (`services/notification-service/routeNotification.ts`):
  `recipientInbox` (`inbox:<pharmacyId>:operations`), `pharmacyId`, `requestId`, `message`.
- **`RegionalReportRow`** (`services/reporting-service/aggregateRequests.ts`): `regionId`
  (or `UNKNOWN`), `pharmacyId`, `submittedCount`.
