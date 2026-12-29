# M2 visual studio exit review — v0.0.16

Date: 29 December 2026. Scope: local-first visual studio on the existing static MPA target. This is an engineering milestone/release candidate, not a production launch or full PRD sign-off.

## Acceptance checklist

| Gate | Verification |
|---|---|
| P01 Projects / A01 autosave | Create all starters, reopen after refresh, duplicate/rename/archive/restore, revision checks, legacy migration, conflicting tab and simulated quota failure, raw recovery. |
| A03 backup/restore | Clean profile restores workspace including pages, media, nested groups, visibility/locks, export preferences and section links. Separate reusable-library backup restores linked templates and brand kits. Invalid backup rejected. |
| P04 design / A23 | 29 aesthetics, 14 layouts, 10 lighting themes; independent brand tokens, responsive overrides, saved styles and bounded motion/reduced motion. 62 catalogue categories: 55 ready, one partial, six planned. |
| P05 editor / A02 | Pointer and keyboard reorder, cross-slot keyboard moves, grouping, lock/visibility, invalid nesting, stable IDs, session transaction history, shared-header edit/undo/redo, shared-layout detach. |
| P06 content | Edit menu items and prices, reorder, hide/show records (native duplicate control is not a separately exercised journey), empty menu state, image alt/caption and CTA destinations. General post schema and arbitrary collection binding are deferred. |
| A05/A11 reuse | Save/insert/detach/refresh sections with fresh IDs; brand kits preserve target identity; explicit inclusion of approved text/logo; template backup separately. |
| A12 clone | Structure-only clone strips identifying content/media/destinations and creates fresh IDs, explicit full copy. |
| A06 responsive | 62 synthetic scenarios × 4 widths (320, 390, 768, 1440), actual Chromium document overflow and main landmark checks; prior interactive editor/mobile override tests. |
| A04/A07/A08 export | Resolver constraints, selected-only ZIP/manifest, independent static route serving, optional basket/message, deterministic repeat build, hidden data/media excluded, same portable schema/catalogue versions. |
| Rollback | Pinned v0.0.15 previous app built from actual release commit; restore v0.0.16 backup into clean v0.0.15 profile, export, back up, restore into fresh v0.0.16 profile, compare project content and reusable library. Do not downgrade further without pre-upgrade backup. |
| Full regression | Clean checkout frozen install, TypeScript, ESLint, unit tests, production build, all browser suites, standalone HTML, demo, pinned previous build. |

## Remaining boundaries

- Four visual starters, static HTML/CSS/JS, offline local drafts, INR/en-IN portable UI. Data dashboards, arbitrary positioning, breakpoint-specific visibility, full CMS/blog and post binding, general cross-project media, shared-layout template refresh, collaborative hosting, and persistent/named project snapshots are not implemented. Same-page compatible slot moves only; project history is session-bounded.
- Thumbnail is a brand/logo tile, not a page screenshot. Contrast and layout checks are targeted, not WCAG certification. Keyboard tests cover supported operations, not an exhaustive screen-reader/manual usability study. The responsive matrix tests individual dimensions on synthetic samples, not every Cartesian combination or arbitrary user content.
- Chromium only for automated browser testing; Safari/Firefox/mobile hardware, full pilot usability acceptance, hosting headers, live payments, provider accounts, deployment adapters and real production rollback remain outside M2. M3 handles pilot and staging; later milestones handle independent capabilities. No deployment authorized or performed.
- Performance: static build audit and one synthetic 100-block Node benchmark are not an end-to-end browser input latency guarantee. No paid dependencies or external asset requests in the matrix.

## Reproduce

`pnpm install --frozen-lockfile` then `pnpm check`, `pnpm exec playwright install --with-deps chromium`, `pnpm test:browser`, `pnpm build`, `pnpm test:studio`, `pnpm test:storage`, `pnpm test:pages`, `pnpm test:design`, `pnpm preview:html`, `pnpm test:preview`, `pnpm test:m2` (set MWB_ROLLBACK_PREVIEW to pinned v0.0.15 standalone HTML, see CI workflow), `pnpm demo`.

## Results — verified
- Application [commit 6cfe0e2](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/6cfe0e2db2ce1a85340d1bdfc5c9220759348bae), [passing CI run](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52484854090), workflow job 162368166882. All steps succeeded on clean Ubuntu CI checkout with Node 24 and pinned pnpm 11.25.0.
- 48/48 unit tests; 13/13 Chromium journeys in seven suites (export, studio, storage, pages, design, standalone preview, M2 exit); 248/248 responsive checks across 62 synthetic scenarios at four widths. No document overflow or external HTTP requests on the tested matrix. Actual previous app build and separate clean-browser profile restore/rollback/re-upgrade passed, including media, locks, linked section and brand kit. Existing quota test uses simulated quota failure and real recovery transactions, not an actual full disk.
- Both builds and demo passed. CI synthetic 100-block move + portable conversion + render + audit: 11.7 ms, not browser input latency. Production build reports upstream bundler directive warnings but succeeds.
- Local default-brand fixture metrics measured against v0.0.16 (no uploaded media, one route; actual numbers depend on project content):

| Fixture | ZIP bytes | Gzip JavaScript bytes | Blocking errors | Advisories |
|---|---:|---:|---:|---:|
| Blank | 2,010 | 0 | 0 | 2 |
| Portfolio | 2,226 | 0 | 0 | 1 |
| Landing | 2,222 | 0 | 0 | 1 |
| Café, menu only | 2,322 | 0 | 0 | 1 |
| Café, basket + message | 4,029 | 1,017 | 0 | 1 |

Advisories: missing page descriptions on default fixtures; blank has no main heading intentionally. Do not interpret zero blocking findings as full accessibility or security certification.
- [Standalone preview](https://chatgpt.com/library?file_id=libfile_5a8233b037208191a2ff531871925ed3&account_id=personal), SHA-256 `0baa2b7a8093072a11cbd90244af24edff1f19f99f97d00b907c55e720e85589`. Back up project and reusable library separately before upgrade/downgrade. No schema/catalogue upgrade in v0.0.16.
- Scoped M2 gate: VERIFIED / 15 of 15 releases. P01/P04/P05/P06 broader aspirations remain tracked: M3 review includes actual visual snapshot thumbnails/per-field resets, full keyboard/manual accessibility and content collection improvements; blog/custom presets v0.1.0, named snapshots v0.1.4; broader shared template/media and breakpoint-specific visibility remain backlog, advanced positioning and dashboards later. These are not silently declared implemented. M3 v0.1.0 is next, not started. User manual review remains welcome; reopen M2 if a regression is reported.
