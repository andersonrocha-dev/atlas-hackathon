# config

Setup and configuration — env vars, flags, how to run the project.

## The Atlas spec isn't in the repo; it lives at ~/Downloads/ATLAS_IMPLEMENTATION_SPEC.md (§…

What: The Atlas spec isn't in the repo; it lives at ~/Downloads/ATLAS_IMPLEMENTATION_SPEC.md (§4.2 layout, §7.2 edge semantics, §7.5 modes, §8 types, §8.1 validation, §10.3 security) · Why: — · Learned: read it from there when implementing later tracks. <!-- id: 2026-12-02T01:36:32.996Z-15 -->

## Work-order status can't be moved from the session because the work-order tracker (darkpla…

What: Work-order status can't be moved from the session because the work-order tracker (darkplanner MCP server) failed to connect (CONNECTION_CLOSED); the work order id is 1e032e0e-e226-4827-890f-649fd612d4e4 (from work/1e032e/.chiron-run.json) · Why: — · Learned: to move the work order to in review, the user must retry the darkplanner connection or move it manually. <!-- id: 2026-12-02T01:36:32.996Z-17 -->

## Workspace commands: `pnpm install`, `pnpm dev` (filters to @atlas/web), `pnpm test` (sing…

What: Workspace commands: `pnpm install`, `pnpm dev` (filters to @atlas/web), `pnpm test` (single root Vitest config), `pnpm typecheck` (`pnpm -r typecheck`), `pnpm lint` (`eslint .`), `pnpm build` · Why: one command per task is a work-order requirement · Where: root package.json, vitest.config.ts · Learned: pnpm 12.6, Node 24 (.nvmrc) with engines floor Node 20; Vitest includes `packages/*/test/**/*.test.ts` and `apps/*/test/**/*.test.ts`. <!-- id: 2026-12-02T01:36:32.996Z-8 -->

## Origin pushes through the github-taller SSH alias

What: `origin` is `git@github-taller:andersonrocha-dev/atlas-hackathon.git`, not a plain `github.com` URL · Why: this machine carries three GitHub identities and the default `Host github.com` in ~/.ssh/config maps to a different (employer) account, so a plain URL authenticates as the wrong user and the push is rejected · Where: .git/config (remote origin), ~/.ssh/config (Host github-taller → id_ed25519_taller) · Learned: never normalize origin to a github.com URL — the alias is what selects the right key.

## Commit author email is set per-repo, never globally

What: `user.email` is set repo-locally to the owning GitHub account's `users.noreply.github.com` address (its numeric id plus login); the machine's global identity, a personal address, is deliberately left untouched · Why: commits must link to the andersonrocha-dev profile that owns this public repo, without publishing a personal address in public history or changing authorship for other projects on the machine · Where: .git/config [user] · Learned: on a machine with several GitHub identities, set user.email per repo — the global default silently misattributes commits.

## The completion audit is data plus an executable check, not prose

What: the four scaffold Work Orders' requirements and acceptance criteria live in `scripts/audit/work-orders.ts` as items with checkable evidence (file, contains, test, command, commit, note); `pnpm check:audit` evaluates them and derives the per-Work-Order verdict, and `--markdown` regenerates the tables in docs/completion-audit.md · Why: WO-E551AA requires that deleting required evidence flip a requirement to `not met` and that every `met` cite a path, test, command or commit — prose cannot do either · Where: scripts/check-audit.ts, scripts/audit/, scripts/test/audit.test.ts · Learned: a `note` probe never proves `met`, so an item evidenced only by human judgement reports `not_verifiable` by construction; after changing the repo, re-run `pnpm check:audit` and regenerate the tables rather than editing the markdown.

## `repositoryRevision` is a content hash of the fixture root, and the reports are stamped with it

What: `input.repositoryRevision` and every evidence entry's `revision` carry `demo-target@<12 hex of sha256>`, computed over the path and bytes of every file under `demo-target/` in sorted path order; `pnpm check:evidence` reports `stale-revision` when the stored hash no longer matches the root and `revision-mismatch` when an entry disagrees with its report · Why: spec §8.1 asks that excerpts be checked against the stored revision, and the contract package deliberately leaves that to the analysis layer because `integrity.ts` is pure and has no file access; a placeholder string could not detect a report anchored against different code · Where: scripts/check-evidence.ts (`fixtureRevision`, `restampRevision`), packages/demo-fixtures/reports/ · Learned: editing anything under `demo-target/` — even a comment — invalidates every report; the fix is `pnpm check:evidence --write`, which rewrites only the revision strings and keeps the file's hand-formatting, never editing the check to agree with a stale report.
