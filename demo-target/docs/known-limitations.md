> **SYNTHETIC — fictional demo content.** The Pharmacy Operations Portal (demo) is invented for the
> Atlas hackathon. It does not describe CVS architecture, policy or operations. All users, pharmacies,
> regions and requests are fictional identifiers with no real-world meaning.

# Known limitations — Pharmacy Operations Portal (demo)

## Behavioral limitations (by design in the baseline)

- **No delegated submission.** Regional administrators can view their whole region but submit only
  for their home pharmacy (BR-02).
- **Audit cannot express delegation.** `AuditEvent` records actor and target pharmacy but has no
  on-behalf-of attribute (BR-06, GAP-02 in `business-rules.md`).
- **Selector mirrors the policy.** `PharmacySelector` offers only the home pharmacy, and the editor's
  403 message reads "You can only submit requests for your own pharmacy." Both would need to follow
  any policy change. The selector is not a security boundary (BR-08).
- **No regional delegated-submission tests.** See GAP-01 in `business-rules.md`.

## Scope of the demo baseline

The baseline is intentionally small. These parts of the domain model are **not implemented**:

- An approval endpoint or screen (the `SUBMITTED → APPROVED` transition exists only in the policy).
- A regional dashboard (`RegionalDashboard`, `DashboardController`) and a report screen; reporting
  exists only as the `aggregateRequests` service function.
- Request creation and editing endpoints; drafts come from the synthetic seed.
- Real authentication. The session is the synthetic header `x-demo-user-id`.
- Persistence. Repositories, the audit store and the event bus are in-memory.

## Data

- All identifiers (users `U-…`, pharmacies `PH-…`, regions `…-DEMO`, requests `REQ-…`, audit
  records `AUD-…`) are fictional.
- All timestamps, request volumes and report counts are **synthetic**. They don't describe any real
  operation and must not be presented as operational metrics.
- The canonical synthetic dataset lives in `packages/demo-fixtures/data/dataset.json`.
