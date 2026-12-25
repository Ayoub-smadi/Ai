# Project memory

## Product intent & audience

- Web project (details not yet specified by user); user communicates in Arabic.
- User's immediate goal: get the site running and viewable via the Preview button.

## Brand personality & voice

- Not yet established.

## Visual design & UX direction

- Not yet established; no styling or layout details surfaced this turn.

## Decisions, constraints & rationale

- Dependency management uses pnpm; installs rely on the existing lockfile rather than fetching newer versions (a protection setting blocks very recent package versions).
- Project passes type/lint checking and build after dependency install.
- Dev server runs in the background; Preview button is the primary way the user opens the site.

## Open questions & assumptions

- What the product actually is and who it targets — unknown.
- Whether all pages render correctly — user asked to report any page issues.
- Assumption: lockfile-based installs are the reliable path for this environment; fresh/loose version installs may fail.