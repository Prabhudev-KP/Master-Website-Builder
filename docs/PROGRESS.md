# Development progress · 28 December 2026

Version 0.0.2. Foundation reviewed; initial visual workspace development underway.

| Task | State | Evidence |
|---|---|---|
| M0 | Verified planning | PRD, catalogue, architecture, roadmap and approved additions. |
| M1.1 | Verified | TypeScript/pnpm workspace, Zod v1 schema, strict validation, synthetic fixtures and locked dependencies. |
| M1.2 | Verified | Pure feature resolver, reason chains, alternative providers, exclusions, conflicts, pruning and stable order. |
| M1.3 | Verified static proof | Three independent static outputs. Browser verifies basket totals, no unexpected requests, 320/390/768/1440 layouts, and removal of unused code. |
| M1.4 | Verified trial | Controlled snapshot history, explicit keyboard-accessible sibling movement, nested editing, pointer reorder, mobile header override and local restore passed. |
| M1.5 | Review | All local checks passed; independent CI confirms publication once complete. Puck retained provisionally for M2 with the command adapter. |
| M2 | Started | Redesigned dashboard, four starter choices, searchable planned catalogue, brand-first setup, per-project local drafts, brand settings and visual workspace. |

## v0.0.2 scope and limits

- [Dashboard screenshot](evidence/v0.0.2-dashboard.png) and [brand setup screenshot](evidence/v0.0.2-branding.png).
- Café, portfolio, landing and blank are editable visual starter examples; other types remain planned. A café represents a menu starter, not all hospitality functionality.
- PNG/JPEG/WebP up to 5 MB are decoded locally, resized to 256px maximum dimension and encoded to PNG. Palette suggestions use sampled opaque coloured pixels; name suggestions are deterministic. Colour contrast is computed, with manual override permitted.
- Updates to brand settings preserve content unless the exact old brand text is still used. The preview includes illustrative content; generated code is still the independent CLI proof.
- The editor uses the separate trial format. M2 must integrate it with the portable Project schema and selective export, introduce IndexedDB, migrations, quotas and backup/recovery, and extend device fields, shared components and asset editing. LocalStorage is not a production backup. Undo history is local to the editor session. Native Puck undo is hidden; explicit commands provide tested behaviour.
- `pnpm check` covers typecheck/lint and 18 unit tests. `pnpm test:browser` and `pnpm test:studio` cover static exports and the new UI, respectively. No production deployment, payment or paid AI connection.

## Next task

M2: connect the visual workspace and brand document to the portable project schema with validated conversions, then use the selective exporter on a real created project. Expand project storage and backup.
