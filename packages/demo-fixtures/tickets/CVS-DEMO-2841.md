> **SYNTHETIC — fictional demo content.** This change ticket is invented for the Atlas hackathon. It is
> not a real CVS ticket and does not describe CVS systems, people or policy. All identifiers are fictional.
> Machine-readable source: the JSON file with the same name. AC IDs and texts must match it.

# CVS-DEMO-2841 — Delegated regional submissions

**Priority:** P0 · **Revision:** 1 · **Rules:** BR-01 to BR-08 (`demo-target/docs/business-rules.md`)

**Title:** Allow regional administrators to submit administrative requests on behalf of pharmacies
within their assigned region.

## Current behavior

A regional administrator can view other pharmacies' requests but can submit only for their home
pharmacy.

## Proposed behavior

A regional administrator may submit a draft for another pharmacy within the assigned region. Standard
employee restrictions remain unchanged. Cross-region submission must remain forbidden. Audit records
must distinguish the actor from the target pharmacy and capture delegated submission. Notifications
and reports must continue to use the target pharmacy.

## Acceptance criteria

- **ac-2841-01** — Standard employee + own pharmacy: allowed (unchanged).
- **ac-2841-02** — Standard employee + other pharmacy: denied (unchanged).
- **ac-2841-03** — Regional admin + own pharmacy: allowed (unchanged).
- **ac-2841-04** — Regional admin + other pharmacy in assigned region: allowed (new).
- **ac-2841-05** — Regional admin + pharmacy outside assigned region: denied (unchanged).
- **ac-2841-06** — Submitted/non-draft request: rejected according to existing transition rules.
- **ac-2841-07** — Delegated successful submission: audit records actor and target correctly and flags delegation.
- **ac-2841-08** — Successful submission routes notification and reporting to target pharmacy.
- **ac-2841-09** — Missing/unknown pharmacy or region: fail closed.

## Open questions

- The shape of the delegation attribute in the audit record (for example a boolean flag or an
  on-behalf-of pharmacy field) is not specified. ac-2841-07 only requires that delegation is flagged.

## Baseline versus proposed scenarios

Source: `scenarios/cvs-demo-2841.json`. The **current result** column is verified by executing the
demo-target baseline code (`test/scenarios.test.ts`). Rows marked **yes** are where the expected
result changes. U-RADM-SOUTH is the unrelated-region user for NORTH-DEMO pharmacies, and U-RADM-NORTH
for SOUTH-DEMO pharmacies. PH-999 / REQ-9001 are deliberately unknown identifiers.

| ID | Actor (role) | Home | Target | Region relation | Request (state) | Current result | Expected new result | Changes | Rules | Criteria |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| sc-2841-01 | U-EMP-101 (EMPLOYEE) | PH-101 | PH-101 | home-pharmacy | REQ-1001 (DRAFT) | Allowed | Allowed | no | BR-01 | ac-2841-01 |
| sc-2841-02 | U-EMP-101 (EMPLOYEE) | PH-101 | PH-102 | same-region | REQ-1002 (DRAFT) | Denied (FORBIDDEN) | Denied (FORBIDDEN) | no | BR-01, BR-03 | ac-2841-02 |
| sc-2841-03 | U-EMP-201 (EMPLOYEE) | PH-201 | PH-202 | same-region | REQ-1005 (DRAFT) | Denied (FORBIDDEN) | Denied (FORBIDDEN) | no | BR-01, BR-03 | ac-2841-02 |
| sc-2841-04 | U-EMP-201 (EMPLOYEE) | PH-201 | PH-102 | cross-region | REQ-1002 (DRAFT) | Denied (FORBIDDEN) | Denied (FORBIDDEN) | no | BR-01, BR-03 | ac-2841-02 |
| sc-2841-05 | U-RADM-NORTH (REGIONAL_ADMIN) | PH-101 | PH-101 | home-pharmacy | REQ-1001 (DRAFT) | Allowed | Allowed | no | BR-02 | ac-2841-03 |
| sc-2841-06 | U-RADM-NORTH (REGIONAL_ADMIN) | PH-101 | PH-102 | same-region | REQ-1002 (DRAFT) | Denied (FORBIDDEN) | Allowed (delegated submission) | **yes** | BR-02 | ac-2841-04 |
| sc-2841-07 | U-RADM-SOUTH (REGIONAL_ADMIN) | PH-201 | PH-202 | same-region | REQ-1005 (DRAFT) | Denied (FORBIDDEN) | Allowed (delegated submission) | **yes** | BR-02 | ac-2841-04 |
| sc-2841-08 | U-RADM-SOUTH (REGIONAL_ADMIN) | PH-201 | PH-102 | cross-region | REQ-1002 (DRAFT) | Denied (FORBIDDEN) | Denied (FORBIDDEN) | no | BR-02, BR-03 | ac-2841-05 |
| sc-2841-09 | U-RADM-NORTH (REGIONAL_ADMIN) | PH-101 | PH-202 | cross-region | REQ-1005 (DRAFT) | Denied (FORBIDDEN) | Denied (FORBIDDEN) | no | BR-02, BR-03 | ac-2841-05 |
| sc-2841-10 | U-RADM-NORTH (REGIONAL_ADMIN) | PH-101 | PH-101 | home-pharmacy | REQ-1003 (SUBMITTED) | Rejected (INVALID_STATE) | Rejected (INVALID_STATE) | no | BR-04 | ac-2841-06 |
| sc-2841-11 | U-RADM-SOUTH (REGIONAL_ADMIN) | PH-201 | PH-201 | home-pharmacy | REQ-1004 (APPROVED) | Rejected (INVALID_STATE) | Rejected (INVALID_STATE) | no | BR-04 | ac-2841-06 |
| sc-2841-12 | U-RADM-NORTH (REGIONAL_ADMIN) | PH-101 | PH-999 | unknown-pharmacy | REQ-9001 (DRAFT) | Denied (FORBIDDEN, fails closed) | Denied (FORBIDDEN, fails closed) | no | BR-03 | ac-2841-09 |
| sc-2841-13 | U-RADM-NORTH (REGIONAL_ADMIN) | PH-101 | PH-102 | same-region | REQ-1002 (DRAFT) | Not reachable: submission is denied, and the audit contract has no delegation attribute | Audit record with actorId U-RADM-NORTH, targetPharmacyId PH-102 and delegation flagged | **yes** | BR-06 | ac-2841-07 |
| sc-2841-14 | U-RADM-NORTH (REGIONAL_ADMIN) | PH-101 | PH-102 | same-region | REQ-1002 (DRAFT) | Not reachable: submission is denied | Notification to inbox:PH-102:operations; reporting counted under NORTH-DEMO / PH-102 (target, not home PH-101) | **yes** | BR-05, BR-07 | ac-2841-08 |
| sc-2841-15 | U-EMP-101 (EMPLOYEE) | PH-101 | PH-101 | home-pharmacy | REQ-1001 (DRAFT) | Audit actor U-EMP-101 / target PH-101; notification to inbox:PH-101:operations; reporting under NORTH-DEMO / PH-101 | Unchanged (regression check) | no | BR-05, BR-06, BR-07 | ac-2841-08 |
