# Development progress · 28 December 2026

Initial version 0.0.1. M1 foundation in progress.

| Task | State | Evidence |
|---|---|---|
| M0 | Verified planning | PRD, catalogue, architecture, roadmap and approved additions. |
| M1.1 | Verified | TypeScript/pnpm workspace, Zod v1 schema, strict validation, migration entry, synthetic café/portfolio, locked dependencies, lint/type checks. |
| M1.2 | Verified | Pure feature resolver, reason chain, alternatives, exclusion and conflict checks, unavailable targets, pruning and deterministic ordering. |
| M1.3 | Verified static proof | Three independent static outputs, deterministic file inventory and hashes, equivalent menu after removal, browser test confirms basket totals, safe enquiry link, no unsolicited external requests, 320/390/768/1440 layouts. No production hosting or ZIP export yet. |
| M1.4 | In progress | Puck trial builds, field edit/reorder/restore tested, mobile viewport renders. Undo and keyboard movement did not pass. See [editor trial](EDITOR-TRIAL.md). |
| M1.5 | Planned | Full editor decision and milestone review remain open. |

## Commands and evidence

- `pnpm install --frozen-lockfile` — reproducible workspace install.
- `pnpm check` — TypeScript checks for foundation and studio, ESLint, 15 passing unit tests.
- `pnpm demo` — portfolio, café and café with optional message basket.
- `pnpm test:browser` — one browser suite across four projects/states and 16 viewport checks, verifies ₹240 then ₹120 and empty basket, and no script in minimal exports.
- `pnpm build` and `pnpm test:studio` — production studio build and one passing browser suite. Two outstanding tests marked TODO, rather than counted as passed.
- `pnpm audit` — no known vulnerabilities reported when checked; repeat for future releases.

Playwright's normal Chromium CDN download was blocked in the execution environment. Tests were executed with an isolated packaged Chromium 158.0.1 via the executable override; GitHub Actions is configured to use Playwright's normal Chromium installation. The studio build warns about large chunks and upstream client directives. The first export is a Node CLI proof, with browser export, asset support, layout parity, ZIP packaging and hosting adapters still planned.

## Next task

Finish M1.4 editor comparison with a command/history adapter and explicit keyboard movement. Review bugs, preserve fixtures and static export contracts. Only finalize the editor choice once the comparison passes. Then finish M1.5.
