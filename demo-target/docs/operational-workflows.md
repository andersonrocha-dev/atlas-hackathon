> **SYNTHETIC — fictional demo content.** The Pharmacy Operations Portal (demo) is invented for the
> Atlas hackathon. It does not describe CVS architecture, policy or operations. All users, pharmacies,
> regions and requests are fictional identifiers with no real-world meaning.

# Operational workflows — Pharmacy Operations Portal (demo)

## Who does what

| Role | Home pharmacy | Can view | Can submit for |
| --- | --- | --- | --- |
| Standard employee (`EMPLOYEE`) | one | home pharmacy | home pharmacy (BR-01) |
| Regional administrator (`REGIONAL_ADMIN`) | one, inside the assigned region | every pharmacy in the assigned region | home pharmacy only (BR-02) |

Nobody can view or submit for a pharmacy outside their scope, or for a pharmacy the directory does
not know (BR-03).

## 1. Draft and submit an administrative request

1. A user opens a **draft** request for a pharmacy in the request list.
2. In the draft editor they may change the title. The "Submit for pharmacy" selector offers only the
   pharmacies the current policy allows (today: the home pharmacy).
3. They press **Submit request**. The server re-checks everything (BR-08):
   - non-draft → rejected, "This request has already been submitted." (BR-04);
   - pharmacy out of scope or unknown → rejected (BR-01/02/03);
   - otherwise the request becomes `SUBMITTED`.
4. On success the system writes an audit record (BR-06), then announces the submission
   (`RequestSubmitted`, BR-05).

Submitted and approved requests are read-only in the editor (BR-04).

## 2. Notify the pharmacy

Each `RequestSubmitted` event produces one notification for the **target** pharmacy's operations
inbox (`inbox:<pharmacyId>:operations`), regardless of who submitted it (BR-05).

## 3. Regional reporting

Each submission becomes a reporting fact. Regional reports count submissions per target pharmacy,
grouped by that pharmacy's region and sorted by region then pharmacy (BR-07). Unknown pharmacies are
reported under `UNKNOWN`.

## 4. Approval

`SUBMITTED` requests move to `APPROVED`. The approval transition exists in the request policy
(`canTransition`), but the baseline has no approval endpoint or screen; approved requests in the
synthetic dataset are historical.

## 5. Audit review

The audit log is append-only. Each record answers who acted (`actorId`), on which pharmacy
(`targetPharmacyId`), what they did (`action`) and when (`occurredAt`, synthetic). It cannot answer
whether the actor was acting on behalf of a pharmacy other than their own (BR-06).
