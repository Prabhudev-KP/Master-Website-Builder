# Delivery plan and model handoff

**30 December 2026 · Current verified application release v0.0.34 · M1 and original scoped M2 verified · M2 extension automated acceptance verified; M2-T Advanced Editing Toolbox approved and required before M3.** See [approved additions](ADDONS.md) for expansion scope and [progress](PROGRESS.md) for current verification evidence. Decisions remain subject to implementation tests. Use one scoped change per task and preserve unrelated work.

## Milestones

Estimates are rough focused developer-days for one experienced full-stack developer, excluding review delays, third-party onboarding and custom brand work. Re-estimate after M1. M1–M3 total 18–34 days for a pilot, not the full platform.

| ID | Outcome | PRD | Needs | Scope | Exit evidence | Days |
|---|---|---|---|---|---|---|
|M1|Foundation proof|P02–03, P08|M0|Build a headless resolver and static exporter for portfolio and café. Compare a nested Puck prototype against the editing contract.|Clean builds pass basket add/remove, exclusion and cycle tests. Record editor choice and limitations.|4–7|
|M2|Visual studio|P01, P04–06|M1|Add project storage, pages, layers, drag and keyboard moves, inspector, theme overrides, media and catalogue editing.|Reopen after refresh, undo a shared header change, restore backup on a clean profile and recover from quota failure.|8–15|
|M2-T|Advanced Editing Toolbox|P04–06, A24|M2 extension accepted|Selection-aware commands and inspector, universal resize, context menu, text, image, shapes, guides, multi-edit, backgrounds, tables, charts, drawing and masks.|All toolbox features pass responsive/persistence/export/accessibility gates; user review before M3.|Re-estimate after v0.0.22|
|M3|Pilot release|P02–08|M2-T|Add landing, blog, custom mix and blank. Finish message basket, source and deploy ZIP, responsive review and local preset editor.|Pass the static catalogue cases, clean build and accessibility gates. Test a staging upload and rollback before claiming hosting support.|6–12|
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

> Work on Prabhudev-KP/Master-Website-Builder. Read README.md and docs/PRD.md, CATALOG.md, ARCHITECTURE.md, ADDONS.md, PROGRESS.md and ROADMAP.md. Check current GitHub main/tree and Notion tracker. The latest verified application release is v0.0.34. M1 and the original scoped M2 milestone are verified. Dev requested a visual-compositing extension and two fixes before M3. Read docs/M2-ACCEPTANCE.md and M2-EXTENSION.md; read docs/M2-EXTENSION-ACCEPTANCE.md and resume v0.0.35 editable table block; retain open v0.0.26 direct canvas rich text and named paragraph style enhancements before M3; implement the approved M2-T toolbox in docs/ADVANCED-TOOLBOX.md (v0.0.22–v0.0.39) before M3. Never mark planned controls ready. Preserve recorded deferred scope; do not assume future capabilities work. Preserve existing projects, portable schema compatibility, offline operation and selected-only exports. Use synthetic fixtures and implement one scoped release at a time. Run typecheck, lint, unit tests, production build, browser regression suites, standalone preview and demo. At every release update the version, feature delta, tests/CI, source commit, release preview and checksum, decisions, limits, rollback notes and next milestone in PROGRESS.md and the Notion tracker; keep ROADMAP.md's release rows current. Build the standalone HTML preview directly from the app; provide the lightweight file link at each release, avoiding separate generated screenshot/UI recreations. If tests or user verification fail, mark the release blocked and fix before proceeding. Never silently enable paid providers, production deployment, accounts or keys. If Notion or Library is unavailable, report the unsynced item explicitly.

## Operating record

- Use IDs in branch names, commits and tracker entries. GitHub records code, tests, decisions and release notes. Notion records scope, status, evidence, blockers and handoff. There is no automatic sync yet.
- Status moves from planned → in progress → review → verified, or blocked with a reason. Verification requires a commit and reproducible evidence. Reopen on failed regression.
- For each release record schema and catalogue versions, changed features, migration and rollback steps, exported artifact checksums and known limitations. Never put secrets or confidential client material in logs.
- Review gates before hosted work: operating budget, hosting region, data ownership, retention, support expectations and incident owner. Before public plugins: distribution licenses, moderation, revocation and maintenance responsibilities.

## Sub-version release plan and history

**Version convention.** M0 was unversioned planning. M1 and M2 share the initial 0.0.x release series. M3 onward use separate minor-release series. This is a proposed planning convention, not a published version guarantee; additional bug fixes and splits can change future release counts. Do not bump the app version for documentation-only changes. Checked items below indicate implementation and recorded verification, not production release or completion of every related add-on.

### M0 / M1 — planning and foundation (complete)

| Release | State | Features delivered | Evidence |
|---|---|---|---|
| M0 (no app version) | Complete | Product requirements, structure, category/feature catalogue, architecture, roadmap, approved additions | [Planning baseline](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/930d6498b0dcae59af4cd7d67f0b64332ed71e30) |
| v0.0.1 · M1 | Verified | TypeScript foundation, portable schema v1, dependency resolver, selective static portfolio/café export, editor trial, manifest, tests | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/453cddf283696bea3681d2a802ca9f3e74cf29d8) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52330333376) |

### M2 — visual studio (original scope verified; extension automated acceptance verified)

**Original scoped baseline: v0.0.16.** All 15 scoped M2 releases (v0.0.2–v0.0.16 inclusive) verified. M2 exit evidence passed; [acceptance report](M2-ACCEPTANCE.md) records test results, limitations and deferred requirements. Dev requested an additional visual-compositing extension before M3; see the new rows below. M3 has not started.

| Release | State | Features delivered / planned | Verification or exit gate |
|---|---|---|---|
| v0.0.2 | Verified | Dashboard, four starters, brand setup, logo, palette, typography, nested visual editor, keyboard reorder, undo/redo | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/cbca0478d2f4945586254ff53b760bbbae64d0ec) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52338160359) |
| v0.0.3 | Verified | Portable JSON import/export, desktop/mobile generated preview, static ZIP, build manifest, optional basket and WhatsApp enquiry | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/36f07cd2cda12e4b1ce3f786d8e3199f0593b1fa) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52341730416) |
| v0.0.4 | Verified | IndexedDB autosave, migration, backup/restore, duplicate/delete, cross-tab write protection, quota recovery | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/5d5c3baae017fb81d555314d0e01fce5f3ae8f14) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52345685239) |
| v0.0.5 | Verified | Multi-page authoring, route/SEO metadata, shared header/footer, route-linked navigation, relative assets | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/6da7020d25a9ae40c0e722af5c693c9994a53774) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52347859685) |
| v0.0.6 | Verified | A23 design catalogue and six aesthetic presets, Feature/Testimonial/FAQ/CTA blocks, component overrides | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/a398bdbf0a723ecd13f582cf28aa210a01fa1303) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52437583396) |
| v0.0.7 | Verified | 29 aesthetics, hybrid/custom, intensity, saved styles, lock, comparison and restore history | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/4a66cd7ecc502da69160296a54f16fe5778dc880) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52438794848) |
| v0.0.8 | Verified | 13 layout presets, 10 colour/lighting presets, component desktop/tablet/mobile overrides; sidebar/dashboard planned | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/f28e264e48a83b57cc3c087353366c37fac14cf5) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52444176059) |
| v0.0.9 | Verified | Creation hotfix for blank/all starters and brand re-edit in restricted preview | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/acd63f7883f4e1ce497893cc209c419cee3074ae) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52446083266) · Dev confirmed |
| v0.0.10 | Verified | Four CSS entrance animations, three micro-interactions, basic scroll entry, reduced motion and palette/size checks | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/58444899e76d72ea3b69e404d80894bc68838e58) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52447012344) |
| v0.0.11 | Verified | Project media library, optimisation, asset reuse, image block, alt/caption/fit, reference-safe delete, selected assets export | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/10fca7b72cf811ce1315ad50eb3ee489e4bc86ba) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52448278670) |
| v0.0.12 | Verified | Static quality report and export gate, compressed budgets, route/asset checks, contrast, keyboard skip link, measured viewport overflow | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/0cb57bf421a0bb31f7515174b5eda38fd822a943) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52461110956) |
| v0.0.13 | Verified | Reusable sections and brand style kits, save, insert, detach, explicit refresh, update templates, IndexedDB persistence and library backup | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/59fa4061db288d308aae90c249f40cce9cce6da8) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52463435780) |
| v0.0.14 | Verified | Privacy-safe structure clone, explicit full copy, rename/archive/restore, shared layout detach, project-wide session undo/redo | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/9777b3a060a8b2281126fda234c074060b06a1ba) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52465746366) |
| v0.0.15 | Verified | Sidebar/dashboard preset, nested grid/flex/stack/sidebar containers, gap/align inspector, layer tree, show/hide, lock/unlock, keyboard sibling moves, group/ungroup | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/64bf550f6a89f536da5eddc4fe4d0ce8ee502532) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52482706112) |
| v0.0.16 | Verified · baseline | M2 exit review, compatible cross-slot keyboard moves, ancestor lock protection, saved revision/time, empty menu, responsive matrix and actual previous-version recovery | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/6cfe0e2db2ce1a85340d1bdfc5c9220759348bae) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52484854090) · [Acceptance report](M2-ACCEPTANCE.md) |

| v0.0.17 | Verified · CI 52492704376 | User-reported media multi-page upload/insertion and actionable 62-option design catalogue; record free positioning requirements | Cross-page upload/reuse/export and ready catalogue action regression |
| v0.0.18 | Verified · CI 52493845481 | Independent free-to-move canvas, X/Y placement, size, drag/nudge, bring forward/back/front/back | Bounded editable page/section stacking; preview, persistent JSON and static export parity |
| v0.0.19 | Verified · CI 52496111174 | Wrap modes: inline, square, behind/in front, top/bottom, tight and through; keyboard/reading-order and transparent-media outline handling | Each mode verified against web behavior; clearly mark limitations or unsupported cases |
| v0.0.20 | Verified · CI 52498157043 | Blending and group compositing, independent nested elements, responsive breakpoint placement, snapping/precision and locks | Stable IDs, group isolation, responsive fallbacks, undo/redo and export |
| v0.0.21 | Verified · CI 52557431868 | Extension exit review, integrated recovery, version label fix, regression and rollback | [Acceptance report](M2-EXTENSION-ACCEPTANCE.md) · [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/e04a63f31a327d9904aaccdfbb2210f71dd38bae) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52557431868) |

Original M2 acceptance remains historical evidence, not erased. Expanded M2 count is provisionally 20 sub-versions (v0.0.2–v0.0.21) with 15 verified at the start of this extension. Counts can change if new fixes are needed. M3 is held until both v0.0.21 extension and M2-T toolbox acceptance (v0.0.39) are verified.

A05/A11 core library scope is verified; shared layout reuse, broader asset sharing and transaction history are limited. A12 privacy-safe cloning and A02 compound editor history are verified within supported components and the current session. Structural editing is verified in the bounded supported scopes. M2 exit review passed. The scoped M2 milestone is complete; this is not full PRD sign-off. Advanced 3D/WebGL, full scrollytelling, rich dashboards, experimental navigation and gamification are separately scheduled for later capability packs, not claimed complete. Admin-managed catalogue is M5.

### M2-T — Advanced Editing Toolbox (approved; planned v0.0.22–v0.0.39)

18 provisional core releases after v0.0.21. See [A24 detailed scope, gap audit, Word/Canva mapping and acceptance contract](ADVANCED-TOOLBOX.md). Existing M2 scope and version history remain unchanged; app is v0.0.34. Combined original + extension + toolbox M2 family has 38 planned subversions (v0.0.2–v0.0.39), 33 verified release implementations at current baseline. v0.0.22–v0.0.34 verified within documented scope; v0.0.35–v0.0.39 planned. Direct canvas rich-text editing and named reusable paragraph styles remain open before M3. M3 remains gated.

| Release | State / priority | Planned features | Gate |
|---|---|---|---|
| v0.0.22 | Verified · CI 52559995780 | Contextual toolbar, categorized selection-aware inspector, validated command registry, batch edits/mixed values, per-property reset and responsive style editing | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/a61c05639ff0ce994cb1911d849d1c5206597c34) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52559995780) |
| v0.0.23 | Verified · CI 52564367431 | Universal size and transform; composition handles, responsive size controls, rotation/scale/flip, keyboard resize | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/ac26ade89a77e0adde212e9ed90d53ca5ca63431) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52564367431) · scope/limits in PROGRESS.md |
| v0.0.24 | Verified · CI 52568308466 | Left workspace navigation, task ribbon, context menu, clipboard and shortcut system; preview-only double rings | [Commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/05bcce198a95a3807cf2390221324d64d98a265b) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52567848882) · see PROGRESS.md for limitations and final verification |
| v0.0.25 | Verified · CI 52573230213 | Typography and text object controls | Text ribbon, local font controls, selected-text formatting in inspector, semantic text roles and lists. [Verified application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/030e008ce5183cb54212eb5b27649001ae97d63b) · [CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52573230213) · [Marked preview](https://chatgpt.com/library?file_id=libfile_337af69fb7f08191afb3e3d3cc8af5e1&account_id=personal), 1,777,034 bytes, SHA-256 2b85ebb3617d7bff54c2d10bf7e8fbe61d00b5a44a76a89c21fc65a729b5ea38. |
| v0.0.26 | Verified scoped implementation · CI 52667674715 | Rich text and paragraph structure | Nested lists, line roles and spacing, find/replace, validated links, Unicode; direct canvas editing and named styles tracked as open. [Verified application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/6775febcf8755e8d473635f3a61c6c537ce6a52e) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52667674715) · [Marked preview](https://chatgpt.com/library?file_id=libfile_36a2d0635fe881918cd3a43ef4a8c3ad&account_id=personal), 1,788,858 bytes, SHA-256 4d63101ff26e683ace4870aa2be4c1773abf692014cb29af153cded792c74e87. |
| v0.0.27 | Verified scoped implementation · CI 52671195300 | Text visual effects | Seven effect presets, validated controls, reset and safe generated accessible curve; curves restricted to plain single-line paragraph/heading roles. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/9f925f04d2488770af79694d3c84a2718f9be989) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52671195300) · [Marked preview](https://chatgpt.com/library?file_id=libfile_13c0dbd0a38c8191992d2beff6ca0049&account_id=personal), 1,794,799 bytes, SHA-256 89568cb4ce9cd1bd1b28fc81136357d7eefa237a6c6ee460a0123832b92a978c. |
| v0.0.28 | Verified scoped implementation · CI 52693712174 | Image transform and crop | Non-destructive crop, focal alignment, quarter-turn rotation and flip, aspect lock, replacement and reset; original asset unchanged. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/50026e281ee415093100ff450720a0b05d92dd86) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52693712174) · [Marked preview](https://chatgpt.com/library?file_id=libfile_9c2fe813adb48191b9e25971001dcaf1&account_id=personal), 1,803,228 bytes, SHA-256 336bd7e7a38c05d23a65fc329b4e68b2e693ec0709f6909430c97354552b477b. |
| v0.0.29 | Verified scoped implementation · CI 52695104072 | Image adjustment and filters | Visual presets, light/colour/detail sliders, comparison, shadow and non-destructive CSS/SVG static export. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/069fd94035e21fd30d7974c07dc94b28a37c4efa) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52695104072) · [Marked preview](https://chatgpt.com/library?file_id=libfile_7e2789fcb9a48191a6c096083c4d443e&account_id=personal), 1,814,511 bytes, SHA-256 977c50278769a4dd2453ac8552a5b849b093ef871b0e0a09d1d10a640043d34f. |
| v0.0.30 | Verified scoped implementation · CI 52698311811 | Shape and line editor | Seven editable vectors, direct insertion, fill/gradient, stroke, arrowheads, endpoint inspector, shadow, labels and SVG export. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/45e56c30d5bd1c0ffa65ad64b8d49eac58af25f0) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52698311811) · [Marked preview](https://chatgpt.com/library?file_id=libfile_651588a33954819180edab622245c81e&account_id=personal), 1,827,130 bytes, SHA-256 6a3b91db33bf37e004146443be1b06d86c70f230b7567e1826e0a259d5decda3. |
| v0.0.31 | Verified scoped implementation · CI 52700736379 | Advanced shape library and connectors | 20 vectors, 3 routes, free sibling attachments with fallback, responsive SVG and portable remapping. Limits in PROGRESS.md. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/d6bee218048367aba62aa46eafe05307330e2373) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52700736379) · [Marked preview](https://chatgpt.com/library?file_id=libfile_b507757716fc8191812255bad53a47f1&account_id=personal), 1,834,576 bytes, SHA-256 ec5bc203d085791e37b252b891c858f8f5fb20534e0f1ccc9f6470ad5ae89ee7. |
| v0.0.32 | Verified scoped implementation · CI 52703362951 | Multi-element marquee drag selection, collective movement and format painter | Visible marquee and additive selection on Free positioning canvas, atomic movement, alignment/distribution/equal gaps/sizes, compatible batch properties, painter, protected layers. Limits in PROGRESS.md. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/92a4c4afb5839be196c3d2544f9ee56b70d48c88) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52703362951) · [Marked preview](https://chatgpt.com/library?file_id=libfile_a79ad8ed60488191b736c612d945066a&account_id=personal), 1,849,984 bytes, SHA-256 78e1d8fcc3276c5c79774ff97dcccc32181d1c997851eb6143f63075676af3e4. |
| v0.0.33 | Verified scoped implementation · CI 52704410673 | Rulers, guides and canvas views | Horizontal/vertical pixel rulers, custom numeric and draggable guides, column/gutter presets, custom grids, margins and safe-area overlays, guide lock/unlock/hide/clear, guide snapping, 25–200% zoom, fit-width, focus and outline navigation. Guides and view settings are session-only and per viewport, and never exported; page-root guide snapping only. Rulers overlay the canvas, not sticky external rulers. Nested groups retain existing alignment snapping. 77 unit tests, 30 browser journeys across seven suites, 252 responsive checks, typecheck/lint, production build, standalone preview, pinned recovery/re-upgrade and demo passed. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/f3b454cfc4eeb839541976070351d8e4e9dffb34) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52704410673) · [Marked preview](https://chatgpt.com/library?file_id=libfile_7f77261e1bd88191999b498e1359e422&account_id=personal), 1,860,056 bytes, SHA-256 568e9a9c452c563f51c300b832d50c9a669ddcdeb41dcdef05b1fa6bb200a300. M2-T 12/18, M2 family 32/38 verified implementations. Next v0.0.34 page backgrounds and web layout controls. |
| v0.0.34 | Verified scoped implementation · CI 52753063026 | Page backgrounds and web layout controls | Independent per-page body styling: inherited brand color, solid color, two-color gradients, image background (project media, cover/contain/auto, position, repeat, color/opacity overlay) and grid/dot/stripe patterns. Desktop base with tablet/mobile overrides, reset to inherited defaults, vertical margin/padding, percentage width, max width, 1–4 columns and gap; explicit stack/grid section append and existing shared header/footer reuse. Page styling persists through portable JSON and duplication, structure-only cloning omits page surfaces, referenced background assets protected from deletion and selectively exported. Responsive columns default to one on mobile; floated text wraps retain flow. Landscape/portrait affects the settings sample only, not the browser/device orientation. Existing body components can cover the background; image contrast requires manual inspection. No print page breaks. Back up before downgrading: old strict schema readers cannot parse surface metadata. 79 unit tests (2 new), 31 browser journeys across seven suites, 252 existing responsive checks, typecheck/lint, production and standalone builds, pinned rollback/re-upgrade and demo passed. Initial CI [52705424788](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52705424788) failed only because the intentionally empty second page main landmark had zero height and the test waited for visibility; changed to attached-state check, preserving the computed background assertion. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/1cf3218c46c9fcf0a13d238446167d8b16d1788d) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52753063026) · [Marked preview](https://chatgpt.com/library?file_id=libfile_27043680049881919e14023ca4d9394e&account_id=personal), 1,870,408 bytes, SHA-256 6b828a7c6c6eb5afbf1ff632b2b7b39bbf7c9283698c8fbf0a0c6f5ff90bc31b. M2-T 13/18, M2 family 33/38 verified implementations (counts, not effort). Next v0.0.35 editable table block. |
| v0.0.35 | Planned · High | Editable table block | Semantic table, keyboard navigation, valid merges, narrow layout and CSV/TSV sanitization. |
| v0.0.36 | Planned · Medium | Editable chart block | Correct values including invalid/missing data handling; no external library unless selected; keyboard and export parity. |
| v0.0.37 | Planned · Medium | Drawing and annotation tools | Bounded path complexity, touch/keyboard alternatives, export no active markup. |
| v0.0.38 | Planned · Medium | Advanced image masking and frames | Mask renders in editor and export, accessible image, no unsafe asset import; separate wrap contour vs visual mask. |
| v0.0.39 | Planned · Gate | Advanced Editing Toolbox acceptance | Passing reproducible CI, real standalone preview, explicit residual limits and user acceptance before M3 v0.1.0. |

### M3 — pilot release (proposed v0.1.x; depends on M2-T)

| Release | Planned features | Gate |
|---|---|---|
| v0.1.0 · after M2-T | Guided pilot presets and custom mix, static blog/posts, improve café/portfolio/landing/blank | Independent fixtures for five starter paths |
| v0.1.1 | Feature store and local preset editor; required/optional/conflicting capabilities, provider/cost notices | Selected-only dependency add/remove and no silent paid services |
| v0.1.2 | SEO and multilingual foundation: semantic headings, sitemap, canonical setting, Kannada/Unicode and locale routes | Unique metadata, narrow-width language fixtures |
| v0.1.3 | Review panel: link, missing media, sample content, accessible navigation, responsive image variants and performance reports | Responsive/keyboard/review gates |
| v0.1.4 | Export workflow: independent source/build ZIP, named snapshots, visual version compare and restore | Clean external serve/build, manifest and rollback |
| v0.1.5 | Opt-in GitHub integration and Cloudflare staging adapter, setup/cost report | User-approved target, actual staging headers/routes, rollback; never production by default |
| v0.1.6 | Pilot acceptance tests and release | Test both PRD journeys, first-time user workflow, record blockers and validated scope |

### M4 — AI bridge (proposed v0.2.x; requires M2; may run after M3 in this working sequence)

| Release | Planned features | Gate |
|---|---|---|
| v0.2.0 | Scoped text/JSON context export, redaction and explicit consent | No private assets or secrets by default |
| v0.2.1 | Typed suggested-change import, schema and stale revision validation | Reject unsupported or privileged operations |
| v0.2.2 | Diff, approve/reject, transaction apply and undo | Manual control and reversible patches |
| v0.2.3 | Optional local AI adapter; optional provider connection only with approval | Offline manual workflow remains usable; cost/privacy controls |
| v0.2.4 | AI bridge acceptance and recovery tests | Invalid changes rejected, no fixture secrets sent |

### M5 — platform administration (proposed v0.3.x; requires M3)

| Release | Planned features | Gate |
|---|---|---|
| v0.3.0 | Versioned category/subtype/preset catalogue and administrator workspace | New subtype without code edit |
| v0.3.1 | Reviewed block/theme/feature registration and bounded plugin manifests | Dependency/conflict and permission validation |
| v0.3.2 | Draft, preview, test, approve, publish, retire and rollback | Existing projects pinned to compatible versions |
| v0.3.3 | Impact reports, migration, emergency disable and reference protection | Preserve previous projects and forbid unsafe removal |
| v0.3.4 | Administration acceptance and audit trail | Reproducible catalogue upgrade/rollback |

### M6 — reference lab (proposed v0.4.x; requires M3 and M4)

| Release | Planned features | Gate |
|---|---|---|
| v0.4.0 | Inert HTML/prose intake, structure detection and source provenance | No imported script execution |
| v0.4.1 | Safe isolated URL analysis and evidence/confidence display | Permission-aware, no credential capture |
| v0.4.2 | Time-stamped video observations and uncertain-state handling | Only observed behaviour described |
| v0.4.3 | Selective component blueprint, original-theme adaptation, approve into new draft | No unapproved copying, original source unchanged |
| v0.4.4 | Reference acceptance and deletion lifecycle | Test each supported input, remove source on request |

### M7 — hosted and transactional modules (proposed v0.5.x; requires M5 and explicit provider/hosting decisions)

| Release | Planned features | Gate |
|---|---|---|
| v0.5.0 | Tenant identity, roles, protected storage and policy decisions | Cross-tenant denial, private recovery, operating budget |
| v0.5.1 | Secure forms, consent and abuse controls | Validation, rate limits, restricted data access |
| v0.5.2 | Hosted guest checkout/order workflow; no live payment yet | Idempotency, inventory/fulfilment validation |
| v0.5.3 | Room/booking holds and expiry | Last-room race and cancellation tests |
| v0.5.4 | One payment sandbox with verified callbacks and refunds | Sandbox only, duplicate callback/rollback, provider approval |
| v0.5.5 | Expiring client preview links, team roles and collaboration foundation | Access, expiry, revoke and conflict tests |
| v0.5.6 | Domain management, DNS/TLS, hosting/staging and recovery | Verified ownership, actual staged rollback |
| v0.5.7 | Hosted acceptance and operational review | No live transactions or production launch without explicit readiness/approval |

### M8 — catalogue and advanced capability packs (proposed v0.6.x; per-capability prerequisites)

| Release | Planned features | Gate |
|---|---|---|
| v0.6.0 | Nonprofit and consulting/service packs | Responsive fixtures, accessible/selected-only exports |
| v0.6.1 | Hotel/hospitality and store packs (static first, hosted modules only if verified) | Subtype-specific acceptance tests |
| v0.6.2 | Broader category expansion and multilingual content variants | Each preset has fixtures and documentation |
| v0.6.3 | SPA and PWA delivery adapters | Independent builds, offline/update behaviour |
| v0.6.4 | Dynamic delivery adapter and compatible backend selections | Auth/storage requirements and cost decisions |
| v0.6.5 | Advanced design plugins: parallax/scrollytelling, 3D/WebGL, interactive dashboards, experimental navigation and gamification | Progressive and accessible fallback, measured performance, explicit supported features |
| v0.6.6 | Reviewed plugin marketplace foundation | Licensing, permissions, review, revocation and rollback |
| v0.6.7 | Catalogue release review and expansion backlog | Each advertised capability verified separately |

**Beyond these proposed releases:** additional category packs, user feedback, bug fixes and production readiness may require more versions. A final v1.0.0 is not scheduled and must not be declared solely by reaching v0.6.7.

## Maintaining the release records

- GitHub ROADMAP.md is the durable plan and ordering; PROGRESS.md is the technical record. Notion is the readable milestone tracker, decision and work log. ChatGPT Library contains versioned interactive HTML previews retained separately from source code.
- Each release row must show the delta, state (planned / in progress / blocked / verified), source commit, passing CI and any limits. Add new rows for unplanned fixes, shift provisional future numbers rather than overwrite history.
- At the end of every scoped implementation, update PROGRESS.md and Notion with the release number, changed features, tests/outcomes, preview filename/link and SHA-256, schema/catalogue compatibility, limitations and next task. Preserve past records and include the user's preview confirmation when received.
- Verification requires the actual tests and usable preview; a model's statement or a checklist alone is not sufficient. Changes to plan alone do not create a new application version.


**Mandatory release-preview convention (Dev, 29 December 2026):** In every upcoming sub-version and major milestone standalone preview, mark new or moved controls with two concentric red/blue rings, including every parent tab, collapsed section, menu or launcher that reveals a new sub-feature. Use the preview-build flag, release-version tags and user-visible Show red/blue release rings toggle. Never include the highlights in ordinary editor builds, saved project data, or generated websites. Tag each changed control with its actual version; when adding a hidden descendant tag its ancestor for that version too. Only current release markers normally appear; v0.0.24 also includes recent v0.0.23 size/transform markers for comparison. Add normal-build and export marker-absence checks and marked-preview presence checks to acceptance when applicable. Build HTML directly from the real app, not a separately generated mock.

The final version-scoped marker refinement and additional normal-build/keyboard/lock browser checks passed [full follow-up CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52568308466) at [application commit 84c3c461](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/84c3c46119b1f30394beec5521cf2b5fa928e33f). The marked preview was built from this verified source. Next v0.0.25 typography.
