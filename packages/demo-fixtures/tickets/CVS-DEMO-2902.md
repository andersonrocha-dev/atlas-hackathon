> **SYNTHETIC — fictional demo content.** This change ticket is invented for the Atlas hackathon. It is
> not a real CVS ticket and does not describe CVS systems, people or policy. All identifiers are fictional.
> Machine-readable source: the JSON file with the same name. AC IDs and texts must match it.

# CVS-DEMO-2902 — Rename "View details" to "Open request"

**Priority:** P1 · **Revision:** 1 · **Rules:** none affected

**Title:** Rename the request-list action from "View details" to "Open request".

## Current behavior

Each row of the request list has an action button labeled "View details".

## Proposed behavior

The button reads "Open request". This is a presentation-only change to a string local to the request
list component. Shared translations, business logic, routes, permissions and contracts do not change.

## Acceptance criteria

- **ac-2902-01** — Each request row exposes an action button whose accessible name is "Open request" instead of "View details".
- **ac-2902-02** — Activating the action still opens the same request (same request ID passed to the existing handler); the empty state is unchanged.
- **ac-2902-03** — No change to shared translations, business rules, routes, permissions, API or event contracts.
