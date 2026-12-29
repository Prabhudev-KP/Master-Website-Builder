# Delivery plan and model handoff

**28 December 2026 · M0 complete, M1 foundation verified, M2 portable export, local storage and multi-page editing verified.** See [approved additions](ADDONS.md) for expansion scope and [progress](PROGRESS.md) for current verification evidence. Decisions remain subject to implementation tests. Use one scoped change per task and preserve unrelated work.

## Milestones

Estimates are rough focused developer-days for one experienced full-stack developer, excluding review delays, third-party onboarding and custom brand work. Re-estimate after M1. M1–M3 total 18–34 days for a pilot, not the full platform.

| ID | Outcome | PRD | Needs | Scope | Exit evidence | Days |
|---|---|---|---|---|---|---|
|M1|Foundation proof|P02–03, P08|M0|Build a headless resolver and static exporter for portfolio and café. Compare a nested Puck prototype against the editing contract.|Clean builds pass basket add/remove, exclusion and cycle tests. Record editor choice and limitations.|4–7|
|M2|Visual studio|P01, P04–06|M1|Add project storage, pages, layers, drag and keyboard moves, inspector, theme overrides, media and catalogue editing.|Reopen after refresh, undo a shared header change, restore backup on a clean profile and recover from quota failure.|8–15|
|M3|Pilot release|P02–08|M2|Add landing, blog, custom mix and blank. Finish message basket, source and deploy ZIP, responsive review and local preset editor.|Pass the static catalogue cases, clean build and accessibility gates. Test a staging upload and rollback before claiming hosting support.|6–12|
|M4|AI bridge|P10|M2|Ship redacted text and JSON, response validation, diff and undo.|Offline manual editing still works. Reject stale or privileged patches. Verify no fixture secrets leave the project.|3–6|
|M5|Platform administration|P09|M3|Version the catalogue, add plugin registration, impact reports, migration, retirement and rollback.|Add a bakery subtype without application edits. Block invalid dependencies and preserve an old project.|5–10|
|M6|Reference lab|P11|M3, M4|Start with inert single-file HTML and prose, then isolated URL analysis, then timestamped video interpretation.|Approve a header only from each input. No scripts execute from imported code. Flag uncertain states. Verify source deletion.|12–25|
|M7|Hosted and transactional modules|P03, P06–09|M5|Add tenant roles, protected storage, forms, guest checkout, room holds and one hosted payment sandbox in separate releases.|Cross-tenant denial, duplicate callback, last-room race, refund and restore tests pass before live operation.|Separate estimate|
|M8|Catalogue expansion|P02–11|Per capability|Add remaining presets and SPA, PWA and dynamic targets in tested batches. Prioritise nonprofit, hotel, consulting and store.|Each advertised preset has fixtures, responsive checks, exclusions, setup docs, ownership and a verified export.|Per pack|

## M1 work queue in order

1. **M1.1 Contract.** Inspect repository instructions and current branch. Scaffold the smallest TypeScript workspace with lint, type check, unit tests and documented setup. Define schema v1, migrations entry point, feature manifests and synthetic portfolio and café fixtures. Assert duplicate IDs, invalid paths and invalid prices fail. Keep incomplete drafts separate from publishable documents.
2. **M1.2 Resolver.** Implement pure dependency resolution with explicit roots, exclusions, alternative providers, cycles, conflicts and deterministic output. Unit-test shared dependencies and removal. Print a human-readable reason for each inclusion. No UI dependencies.
3. **M1.3 Export proof.** Generate portable files and a build manifest from the two fixtures. Test three states of the same café: menu only, message basket, then menu only again. Compare normalised file hashes, imports and network requests. Check portfolio isolation. Run the exported files from a clean static server.
4. **M1.4 Editor decision.** Prototype a header containing logo and nested navigation plus a reorderable menu. Test keyboard moves, mobile overrides, undo, duplicate IDs and persistence through the adapter. Record pass/fail, screenshots and tradeoffs in an architecture decision record. If the trial fails, evaluate the smallest alternative against the same tests.
5. **M1.5 Review.** Run checks from a clean checkout. Record commit, test commands, results, limitations and next task in Notion. Separate verified work from planned work. Do not deploy to production.

## Model handoff prompt

> Work on Prabhudev-KP/Master-Website-Builder. Read README.md and docs/PRD.md, CATALOG.md, ARCHITECTURE.md, ADDONS.md, PROGRESS.md and ROADMAP.md. Check the current GitHub branch, repository instructions and latest Notion status. Continue from the current progress record. The branded editor now converts to portable Project JSON and selective static ZIP. IndexedDB project storage, migration, quota handling and backup/restore are integrated. Multi-page authoring and shared header/footer are integrated. Next expand reusable section compositions, per-component styling/spacing and media asset management in M2. Use synthetic fixtures. Preserve the portable document and selected-only export requirements. Implement and test one task at a time. Record the commit, commands, results, remaining risks and next task in the tracker. Do not introduce payments, cloud accounts, AI keys or production deployments in M1. If Notion is unavailable, report the unsynced update explicitly.

## Operating record

- Use IDs in branch names, commits and tracker entries. GitHub records code, tests, decisions and release notes. Notion records scope, status, evidence, blockers and handoff. There is no automatic sync yet.
- Status moves from planned → in progress → review → verified, or blocked with a reason. Verification requires a commit and reproducible evidence. Reopen on failed regression.
- For each release record schema and catalogue versions, changed features, migration and rollback steps, exported artifact checksums and known limitations. Never put secrets or confidential client material in logs.
- Review gates before hosted work: operating budget, hosting region, data ownership, retention, support expectations and incident owner. Before public plugins: distribution licenses, moderation, revocation and maintenance responsibilities.

### Approved M2 extension — design engine
- v0.0.6: component library expansion and style foundation (six presets, all 62 catalogue names).
- v0.0.7: expand aesthetic engine, custom/hybrid, presets and comparison.
- v0.0.8: layout and colour/lighting dimensions, responsive overrides.
- v0.0.9: project creation hotfix for restricted embedded previews.
- v0.0.10: CSS motion foundation, micro-interactions, reduced motion, targeted palette contrast and CSS budget.
- v0.0.11: project media library and reusable image blocks.
- v0.0.12+: broader performance/accessibility validation and M2 exit review; advanced rendering plugins and admin-managed design catalogue remain planned.
Existing M2 storage, page and export capabilities remain in scope; the add-on does not replace subsequent functional-feature phases.
