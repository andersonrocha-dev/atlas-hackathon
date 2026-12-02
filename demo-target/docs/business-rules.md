> **SYNTHETIC — fictional demo content.** The Pharmacy Operations Portal (demo) is invented for the
> Atlas hackathon. It does not describe CVS architecture, policy or operations. All users, pharmacies,
> regions and requests are fictional identifiers with no real-world meaning.

# Business rules — Pharmacy Operations Portal (demo)

These are the baseline rules of the portal **as it behaves today**. Rule IDs are stable: code
(`@rule BR-0x` tags), the architecture manifest (`atlas-manifest.json`), change tickets and test
scenarios all refer to them by ID. Never renumber a rule; retire it instead.

Roles: `EMPLOYEE` (standard employee, one home pharmacy) and `REGIONAL_ADMIN` (home pharmacy plus one
assigned region). Regions: `NORTH-DEMO` (PH-101, PH-102) and `SOUTH-DEMO` (PH-201, PH-202).

## BR-01

**Statement:** A standard employee can view and submit administrative requests for their assigned
(home) pharmacy only.

- **Applies to:** `EMPLOYEE`
- **Enforced by:** Identity & Access — `canViewPharmacy`, `canSubmitRequest`
  (`services/identity-access/permissions.ts`). Mirrored, not enforced, by Portal Web —
  `selectableSubmissionTargets` (`apps/pharmacy-portal-demo/components/PharmacySelector.tsx`).
- **Baseline status:** implemented as stated.

## BR-02

**Statement:** A regional administrator can view requests across all pharmacies in their assigned
region, but the current submission policy permits submissions only for their own home pharmacy.

- **Applies to:** `REGIONAL_ADMIN`
- **Enforced by:** Identity & Access — `canViewPharmacy` (regional view scope), `canSubmitRequest`
  (home-pharmacy-only submission). Mirrored by Portal Web — `selectableSubmissionTargets`.
- **Baseline status:** implemented as stated. This is the rule CVS-DEMO-2841 proposes to change.

## BR-03

**Statement:** A user cannot access pharmacies outside their authorized scope. A pharmacy or region
that cannot be resolved is treated as out of scope (fail closed).

- **Applies to:** all roles
- **Enforced by:** Identity & Access — `canViewPharmacy`, `canSubmitRequest`; Pharmacy Directory —
  `resolvePharmacyRegion` (`services/pharmacy-directory/regionLookup.ts`) returns no region for an
  unknown pharmacy so callers can deny.
- **Baseline status:** implemented as stated.

## BR-04

**Statement:** Draft requests may be edited and submitted. Submitted and approved requests cannot be
edited or re-submitted through the normal draft editor.

- **Applies to:** all roles
- **Enforced by:** Request Service — `isSubmittable`, `isEditableDraft`
  (`services/request-service/requestPolicy.ts`) and `submitRequest`
  (`services/request-service/submitRequest.ts`, returns `INVALID_STATE`). Mirrored by Portal Web —
  `RequestEditor` disables editing for non-drafts.
- **Baseline status:** implemented as stated.

## BR-05

**Statement:** A successful submission emits a `RequestSubmitted` event. Notification routing uses
the request's **target** pharmacy, not necessarily the actor's home pharmacy.

- **Applies to:** all roles (system behavior after submission)
- **Enforced by:** Request Service — `submitRequest` publishes the event; Shared Contracts —
  `RequestSubmittedEvent` (`shared/contracts/events.ts`); Notification Service — `routeNotification`
  (`services/notification-service/routeNotification.ts`).
- **Baseline status:** implemented as stated.

## BR-06

**Statement:** Every successful submission records an audit event with the actor ID, the target
pharmacy ID and the action. The existing audit contract does **not** capture delegated submission
(acting on behalf of another pharmacy) as a separate attribute.

- **Applies to:** all roles (system behavior after submission)
- **Enforced by:** Shared Contracts — `AuditEvent` (`shared/contracts/audit.ts`); Audit Service —
  `toAuditRecord`, `createAuditWriter` (`services/audit-service/writeAuditEvent.ts`); Request
  Service — `submitRequest` writes the audit before emitting the event.
- **Baseline status:** implemented as stated. The missing delegation attribute is a by-design
  limitation of the baseline, not a defect (see below).

## BR-07

**Statement:** Regional reports group submitted requests by target pharmacy and by that pharmacy's
region. A pharmacy whose region cannot be resolved is reported under `UNKNOWN`, never guessed.

- **Applies to:** reporting consumers (regional administrators read the reports)
- **Enforced by:** Reporting Service — `aggregateRequests`
  (`services/reporting-service/aggregateRequests.ts`).
- **Baseline status:** implemented as stated.

## BR-08

**Statement:** The server is authoritative for authorization. UI visibility and filtering are
conveniences, never a security boundary.

- **Applies to:** all roles
- **Enforced by:** API Gateway — `resolveActor` (`apps/pharmacy-api-demo/authMiddleware.ts`, actor is
  resolved server-side, never from the body) and `handleSubmitRequest`
  (`apps/pharmacy-api-demo/requestController.ts`); Request Service — `submitRequest` authorizes
  before any side effect.
- **Baseline status:** implemented as stated.

## Known seeded defects and gaps

**Seeded defects (baseline code intentionally contradicting a rule): none.** The baseline implements
BR-01 to BR-08 as written. Any contradiction found between this file and the code is an accidental
inconsistency and should be reported, not treated as part of the demo.

**Seeded gaps (intentional, part of the demo story):**

| ID | Gap | Related rules |
| --- | --- | --- |
| GAP-01 | No test covers a regional administrator submitting for another pharmacy in their region, positive or negative. Existing authorization tests cover only standard-employee home and cross-pharmacy cases. | BR-01, BR-02, BR-03 |
| GAP-02 | The audit contract has no attribute to record that a submission was made on behalf of another pharmacy. Under the baseline policy this cannot happen, so nothing is lost today. | BR-06 |
