> **SYNTHETIC — fictional demo content.** The Pharmacy Operations Portal (demo) is invented for the
> Atlas hackathon. It does not describe CVS architecture, policy or operations. All users, pharmacies,
> regions and requests are fictional identifiers with no real-world meaning.

# Architecture — Pharmacy Operations Portal (demo)

A deliberately small TypeScript system for **administrative** pharmacy operations (supply orders,
staffing changes, facility maintenance). It has no clinical function and holds no personal or health data.
Everything runs in-process; there is no database, broker or network service.

## Domains

| Domain | Responsibility | Where (relative to `demo-target/`) |
| --- | --- | --- |
| Portal Web | Request list, draft editor, submission-target selector | `apps/pharmacy-portal-demo/` |
| API Gateway | HTTP routing, actor resolution, error mapping | `apps/pharmacy-api-demo/` |
| Identity & Access | Roles, pharmacy scope, view/submit permissions | `services/identity-access/` |
| Request Service | Administrative requests and status transitions | `services/request-service/` |
| Pharmacy Directory | Pharmacy and region lookups | `services/pharmacy-directory/` |
| Audit Service | Append-only administrative action records | `services/audit-service/` |
| Notification Service | Routes submission notifications to pharmacy inboxes | `services/notification-service/` |
| Reporting Service | Regional submission summaries | `services/reporting-service/` |
| Shared Contracts | API routes and DTOs, events, audit contract, roles | `shared/contracts/` |

`shared/runtime/eventBus.ts` is a synchronous in-process event bus standing in for a message broker.

## Submission flow

`POST /api/requests/:requestId/submit` is the one write path in the baseline.

1. **Portal Web** — `RequestEditor` calls `submitRequestApi` (`api/requestsClient.ts`). The
   `PharmacySelector` only offers targets allowed by the current policy (convenience, BR-08).
2. **API Gateway** — `handleSubmitRequest` resolves the actor server-side with `resolveActor` and
   maps domain errors to HTTP statuses (404, 409, 403, 401).
3. **Request Service** — `submitRequest`, in this order:
   1. load the request (`NOT_FOUND` if missing);
   2. validate state with `isSubmittable` (`INVALID_STATE`, BR-04);
   3. authorize with `canSubmitRequest` (`FORBIDDEN`, BR-01/02/03/08);
   4. save status `SUBMITTED`;
   5. write the audit event (BR-06);
   6. publish `RequestSubmitted` (BR-05).

   A failed check leaves the repository, the audit log and the event bus untouched.
4. **Consumers of `RequestSubmitted`** (declared in `atlas-manifest.json`, not visible as imports):
   - Notification Service — `subscribeNotificationRouter` → `routeNotification`, routed to the
     **target** pharmacy inbox (BR-05).
   - Reporting Service — `subscribeReportingProjection` → reporting facts keyed by **target**
     pharmacy, aggregated by `aggregateRequests` (BR-07).

## Authorization model

- `canViewPharmacy`: home pharmacy for everyone; whole assigned region for regional administrators.
- `canSubmitRequest`: home pharmacy only, for every role.
- Both resolve the target's region first through the Pharmacy Directory and deny when it is unknown.

## Declared links

Relationships that imports cannot show (event publish/consume, HTTP route use, rule enforcement,
test coverage) are declared in `demo-target/atlas-manifest.json` and checked by
`pnpm check:manifest`.
