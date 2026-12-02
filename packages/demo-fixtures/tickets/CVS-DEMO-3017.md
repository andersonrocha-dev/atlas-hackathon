> **SYNTHETIC — fictional demo content.** This change ticket is invented for the Atlas hackathon. It is
> not a real CVS ticket and does not describe CVS systems, people or policy. All identifiers are fictional.
> Machine-readable source: the JSON file with the same name. AC IDs and texts must match it.

# CVS-DEMO-3017 — Add a NEEDS_INFORMATION request status

**Priority:** OPTIONAL — **not in P0.** Do not implement until P0 and P1 are stable. · **Revision:** 1 ·
**Rules:** BR-04, BR-05, BR-07

**Title:** Add a NEEDS_INFORMATION request status.

## Current behavior

Requests move DRAFT → SUBMITTED → APPROVED. There is no status for requests awaiting more information.

## Proposed behavior

Introduce a NEEDS_INFORMATION status for submitted requests that need more detail before approval.
The shared status enum, the transition policy, the UI status badge and filter, the reporting mapping
and possibly notification behavior are affected.

## Acceptance criteria

- **ac-3017-01** — NEEDS_INFORMATION is a value of the shared request status enum.
- **ac-3017-02** — The transition policy defines which transitions enter and leave NEEDS_INFORMATION; all other transitions into or out of it are rejected.
- **ac-3017-03** — The portal shows a status badge for NEEDS_INFORMATION and the request filter can select it.
- **ac-3017-04** — Every exhaustive status mapping (including reporting) handles NEEDS_INFORMATION explicitly, verified by a contract test.
- **ac-3017-05** — Notification behavior for NEEDS_INFORMATION is decided and documented before any notification change is recommended.

## Open questions (must be answered before recommending changes)

- Which transitions are allowed (for example SUBMITTED → NEEDS_INFORMATION and NEEDS_INFORMATION → SUBMITTED)? Not decided.
- Must the target pharmacy be notified when a request enters NEEDS_INFORMATION? Not decided (spec §5.3).
- Is a NEEDS_INFORMATION request editable through the draft editor (BR-04)? Not decided.
