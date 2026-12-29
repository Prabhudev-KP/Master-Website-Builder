# Development progress · 29 December 2026

Version 0.0.21 verified; M2 extension automated acceptance passed. M2-T is next. Foundation, portable export, IndexedDB storage, multi-page editing and scoped M2 visual studio verified. M3 pilot not started.

| Task | State | Evidence |
|---|---|---|
| M0 | Verified planning | PRD, catalogue, architecture, roadmap and approved additions. |
| M1.1 | Verified | TypeScript/pnpm workspace, Zod v1 schema, strict validation, synthetic fixtures and locked dependencies. |
| M1.2 | Verified | Pure feature resolver, reason chains, alternative providers, exclusions, conflicts, pruning and stable order. |
| M1.3 | Verified static proof | Three independent static outputs. Browser verifies basket totals, no unexpected requests, 320/390/768/1440 layouts, and removal of unused code. |
| M1.4 | Verified trial | Controlled snapshot history, explicit keyboard-accessible sibling movement, nested editing, pointer reorder, mobile header override and local restore passed. |
| M1.5 | Verified | Passing CI recorded in Notion and ROADMAP.md. Puck retained provisionally for M2 with the command adapter. |
| M2 | Verified · v0.0.16 | All 15 planned releases passed; [acceptance report](M2-ACCEPTANCE.md) records 48 unit tests, 13 browser journeys/7 suites, 248 responsive checks, and backup/rollback. M3 held for the extension. |

## v0.0.2 scope and limits (historical)

- [Dashboard screenshot](evidence/v0.0.2-dashboard.png) and [brand setup screenshot](evidence/v0.0.2-branding.png).
- Café, portfolio, landing and blank are editable visual starter examples; other types remain planned. A café represents a menu starter, not all hospitality functionality.
- PNG/JPEG/WebP up to 5 MB are decoded locally, resized to 256px maximum dimension and encoded to PNG. Palette suggestions use sampled opaque coloured pixels; name suggestions are deterministic. Colour contrast is computed, with manual override permitted.
- Updates to brand settings preserve content unless the exact old brand text is still used. The preview includes illustrative content; generated code is still the independent CLI proof.
- The editor uses the separate trial format. M2 must integrate it with the portable Project schema and selective export, introduce IndexedDB, migrations, quotas and backup/recovery, and extend device fields, shared components and asset editing. LocalStorage is not a production backup. Undo history is local to the editor session. Native Puck undo is hidden; explicit commands provide tested behaviour.
- `pnpm check` covers typecheck/lint and 18 unit tests. `pnpm test:browser` and `pnpm test:studio` cover static exports and the new UI, respectively. No production deployment, payment or paid AI connection.

## v0.0.3 — portable project and selective export (historical)

- Builder-owned single-page café, portfolio, landing and blank projects convert into the validated, versioned Project schema and can be imported as a new local draft.
- Brand colours, type, logo, nested navigation, menu items, mobile header settings and component order flow into generated HTML/CSS. Used logo assets are included as PNG; unused assets are omitted.
- Review shows selected dependencies, a generated desktop/mobile preview, file inventory, standalone website ZIP, hashed build report and separately downloadable editable JSON. Café basket and WhatsApp enquiry are optional, and enquiry selection requires basket and a valid destination. Preview blocks external enquiry navigation.
- Vite production build, 22 unit tests, static export browser suite and studio browser suite cover edited projects, ZIP inspection, actual generated-site interactions, mobile width, logo, feature removal and project reimport.
- Scope remains single-page static output and supported block types. LocalStorage draft storage and in-session history remain. No broad code import, live payments, multi-page authoring, IndexedDB recovery or production hosting yet. Legacy v1 fixtures remain supported.

## v0.0.4 — local storage and recovery (historical)

- Native IndexedDB v1 stores individual validated projects. A migration transaction imports older LocalStorage drafts once and records completion atomically; older raw data is retained.
- Changes queue asynchronous saves and display saving, saved or error status. Version-checked writes and deletes reject stale edits from another tab; different projects do not overwrite a shared list. Failed edits remain in memory with retry and backup controls, and closing a tab with unsaved data triggers a browser warning when supported.
- Dashboard includes per-project backup, duplicate and confirmed deletion, plus a versioned full workspace JSON backup. Restore validates the complete input, creates fresh IDs, and commits all copies in one transaction. Includes original editor data, brand/logo and incomplete export choices. No private backup data enters the deployment ZIP.
- Corrupt legacy data or blocked database startup leaves original storage intact and enables raw recovery download. Workspace backup limit 50 MB per file and 500 projects; larger workspaces can use individual backup files. Backup is origin-specific, not cloud sync.
- Verification: 24 unit tests, studio and static browser regression suites, and storage browser suite covering migration, saved edits after reload, cross-tab conflict, simulated quota failure and successful retry, clean-profile backup restore, deletion without migration resurrection, and raw corrupt-data recovery.

## v0.0.5 — multi-page authoring and shared layout

- Page workspace adds, edits, duplicates and removes up to 50 pages with stable IDs, unique canonical routes, SEO page title and description. Existing home data and older workspace backups remain supported.
- Shared header and footer edit in a dedicated scope. Enabling it transfers the first existing home header/footer (or creates defaults). Shared layout changes propagate to every generated route. Explicit page-target navigation survives route changes and deletion disables dangling links.
- Portable schema v1 has backward-compatible optional page descriptions and shared header/footer references. Nodes in different page scopes have distinct exported IDs; shared nodes are rendered once per route. New portable documents are not supported by earlier studio versions.
- Generated preview supports internal route navigation and same-page anchors with no external requests. Independently served ZIP routes use relative CSS, logo and navigation paths. Basket and enquiry scripts are emitted only when selected and only loaded by menu pages; basket state is page-local.
- Tests: 26 unit tests and four browser suites, including shared layout undo/redo, page edit and duplication/deletion, nested-route navigation, SEO metadata, mobile viewport, selected-feature ZIP, portable round trip, storage and legacy regression checks.
- Limits: shared layout authoring is a dedicated scope; page body editor does not render shared components until generated preview. Undo history resets on scope switches. Only existing supported visual blocks plus footer, single shared header/footer, static output and 50-page cap. No general linked component library, cross-page basket state, production hosting or dynamic services yet.

## Next task

M2 next: v0.0.15 structural layout and inspector gaps, v0.0.16 M2 completion assessment. Future numbering is provisional; do not mark milestones complete until acceptance gates pass.

## v0.0.6 — design engine foundation
- 62 entries across four catalogue dimensions; six implemented aesthetic presets.
- Brand setup style selection, recommendation, intensity, original-style fallback and live sample.
- Four reusable content blocks: Feature, Testimonial, FAQ, CTA (page destination or top).
- Per-component style overrides, validated portable fields, static CSS generation and contrast warning.
- Native FAQ disclosure and CTA page navigation; no new runtime JS or payment/auth dependencies.
- Advanced design dimensions, hybrid, saved styles, locks, responsive overrides, admin registry and motion are future work.

- Resume verification (29 December): typecheck, lint, all 28 unit tests, production build and demo passed. Local browser launch blocked by missing Chromium binary in the restored workspace. CI must confirm browser regression suites before release is marked verified. Build retains existing large-chunk and upstream directive warnings.
- Initial CI run passed prior four browser suites but the new design test read an empty computed style during the canvas update. The test now polls the specific dish and requires both radius and padding live, after reload and in the generated preview. CI rerun required.

- Follow-up CI run 52437583396 passed all five browser suites, frozen install, unit checks, production build and demo. v0.0.6 verified.

## v0.0.7 — aesthetic studio
- 29 distinct token-based aesthetics, searchable featured/full picker, primary and secondary blending, intensity, bounded custom tokens and comparison samples. Richer heading styles and decorative patterns use shared editor/export token computation.
- Project-scoped saved styles (12), aesthetic lock and rollback history (10). Draft and editable portable JSON preserve authoring metadata; static site assets do not include it. Lock protects aesthetic changes, not component overrides.
- Reproducible self-contained HTML preview via pnpm preview:html, and browser test of the standalone file via pnpm test:preview, integrated into CI.
- Local typecheck, lint, 30 unit tests, production build, single-file preview build and demo pass. Local Chromium binary unavailable; CI must verify browser suites. No production hosting, global style library, full layout/colour or motion engine yet.

- v0.0.7 CI run 52438794848 passed all six browser suites and standalone preview; verified.

## v0.0.8 — layout, colour and breakpoint dimensions
- 13 executable layout patterns on existing content, 10 colour schemes, CSS gradient/texture/neon effects. Sidebar/dashboard is explicitly disabled pending structural authoring. Original palette remains unchanged; selected colour scheme is resolved for display/export.
- Per-component base/tablet/mobile styling with cascading media rules and validated portable JSON. Fresh project creation uses explicit brand validation rather than browser form constraints from nested styling controls. Standalone preview CI tests new project creation, chosen layout/palette and mobile override.
- Local checks and browser CI required; no arbitrary styles, advanced motion, new content types, general page layout canvas or production hosting.

## v0.0.9 — project creation hotfix
- Brand setup uses an explicit validated action, independent of native form submission. Keyboard Enter in identity fields invokes the same action. Existing presets and local drafts are preserved.
- Regression tests cover blank and all visual starters with logo upload, style and layout controls, brand re-editing, and embedded preview with native form submissions disallowed.

## v0.0.10 — motion and interaction foundation
- Dev confirmed the v0.0.9 creation fix works. Four CSS entrance effects, three interaction effects, scroll-linked card entry and bounded entrance duration are independent of design, layout and lighting. Replay in brand preview; shared editor and export rendering.
- Reduced motion disables all effects; scroll features progressively enhance supported browsers; no extra JS or external assets. Effective-palette contrast review and generated motion CSS byte count provide targeted accessibility/performance checks. Not a full audit.
- Kinetic typography and micro-interaction catalogue categories ready, basic scroll entry partial, advanced motion categories remain planned. Next media asset management and advanced accessibility/performance review before M2 exit.

## v0.0.11 — project media assets
- Project-scoped validated raster library with local optimisation, duplicate detection, search, rename and reference-safe deletion. Reusable Image block supports descriptive alternative text/decorative selection, crop/fit, caption, responsive size and existing styling. Empty/unlabelled informative images block publish but remain editable drafts.
- Portable schema and backups preserve assets once; static exporter emits referenced images only, with relative routes and offline data-URI preview. No outside network or new script. Limits: 40 images, 6 MB encoded/project, 1600 px maximum, 10 MB single source. No global library or video/SVG yet.
- Next v0.0.12 performance/security/accessibility validation, (historical; see v0.0.12 below).

## Roadmap documentation revision — 29 December 2026
- Dev requested a complete release-by-release history and prospective sub-version plan for all milestones, plus the recordkeeping workflow. ROADMAP.md now includes M0/M1, verified M2 v0.0.2–v0.0.11 with commits and CI, five provisionally planned M2 releases v0.0.12–v0.0.16, and planned M3–M8 version series.
- The future count is a planning choice, not an agreed fixed release count or proof of implementation. The M2 queue now explicitly covers reusable brand kits/sections, structure-only cloning, shared detach and structural layout gaps before exit review.
- Documentation-only change: application version remains v0.0.11; existing HTML preview and application bytes are unchanged. Record each future release and its working preview in GitHub, Notion and Library.

## v0.0.12 — quality validation
- Added deterministic static build audit, compressed JS/CSS and total file/media metrics, route/anchor/asset integrity, duplicate IDs, header policy configuration and inline markup checks. Blocking findings gate build ZIP; advisory heading, description, estimated contrast and budget findings are listed. Download separate JSON or manifest.
- Preview-only resize observer reports actual viewport and overflow; Narrow/Mobile/Tablet/Desktop choices, no production probe JS. Build reused for viewport/page switches. Export skip-to-content link and reserved /assets route checks. Page creation uses direct button action in restricted embedded preview.
- Tests include 100-block move/convert/render/audit timing (Node, not UI latency), static keyboard skip link and responsive viewport, malformed output detection, offline preview measurements and prior regression tests. Header configuration is not evidence of actual hosting enforcement; accessibility checks are limited and do not certify WCAG compliance. Next v0.0.13 reusable sections and brand kits.

- Initial CI run [52460777618](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52460777618) passed the first five browser suites and two of three standalone preview journeys, but failed the new fixed 320px assertion. Corrected the probe to use document client width (excluding scrollbar), compare scroll width over the same box, and assert the measured width and overflow against the rendered iframe rather than assuming a border-free width. Verification passed in follow-up CI.

- Verified application [commit 0cb57bf](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/0cb57bf421a0bb31f7515174b5eda38fd822a943) and [CI run 52461110956](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52461110956): frozen install, typecheck, lint, 38 unit tests, all six browser suites, production and standalone HTML builds, and demo passed. 100-block benchmark locally 12.3 ms (single synthetic Node run, not browser latency).
- [Interactive v0.0.12 preview](https://chatgpt.com/library?file_id=libfile_52d2820550d481918d7ce672bfbedb15&account_id=personal), Library version 1, SHA-256 `5c8596f0e648c6713f59ae5cea01b165e09f027785d6dc2f24217f5f85b7d21e`. Previous releases retained. No schema or catalog version change; back up drafts before rollback to v0.0.11. Old projects with /assets routes must rename those paths before exporting. No production hosting configured; static checks do not prove deployed security or full WCAG compliance. Next v0.0.13.

## v0.0.13 — reusable sections and brand kits
- Local cross-project library stored in IndexedDB metadata with revision checks, 60-item/6 MB encoded cap. Save supported top-level sections including nested header/menu structure. Use placeholders by default; explicit approval can preserve text/prices, but assets and route destinations are stripped. Insert fresh IDs, update the saved template without changing instances, explicitly refresh (replace local section edits), detach without changing content. Library deletion leaves instances intact. Shared layout insert/refresh is not supported; general structural grouping and transaction history remain planned.
- Brand kits capture palette, typography, layout, motion and aesthetic selection; optionally approved logo. Source name/tagline and design history are omitted. Applying a kit preserves target name/tagline and content; replaces style settings. Separate validated library backup/restore preserves non-conflicting IDs; colliding templates are imported with fresh IDs. Project backup retains link metadata; portable/deployment output excludes it. Library actions reset page undo history; save a draft backup before applying or refreshing. No cloud sync or arbitrary asset sharing.
- Dev requested a lightweight HTML preview only, not expensive standalone visual recreations. Build app bundle and link it, with no extra screenshot generation. Next v0.0.14 safe cloning and authoring transactions once verified.

- Verified application [commit 59fa406](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/59fa4061db288d308aae90c249f40cce9cce6da8) and [CI run 52463435780](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52463435780): frozen installation, typecheck, lint, 41 unit tests, all six browser suites including 4 standalone preview journeys, production build, standalone build and demo passed. [Interactive v0.0.13 preview](https://chatgpt.com/library?file_id=libfile_814bb8c12b2881919cb46a17a6932310&account_id=personal), SHA-256 `ebd7631b4b68085e2e109f3f7a1a48b181c706e8cc2c86904fe6a2ccfe1b5848`. Prior previews retained. Portable schema/catalog versions unchanged; project backup contains optional section links, library backup is separate. Backup both before rollback; older editor does not preserve linked metadata. No production hosting. Next v0.0.14.

## v0.0.14 — safe cloning and authoring transactions
- Dashboard Duplicate now offers privacy-safe structure-only clone as the primary action, and explicit full copy for approved local content/recovery. Structure clone preserves supported component shapes/styles/internal page topology, strips original brand, content, logo, media, prices, page names/URLs/descriptions, library links, source IDs and ordering/contact options; placeholders and fresh IDs. Full copy intentionally retains content and options. Project display name is independent of website branding.
- Archive/restore is a revision-checked IndexedDB metadata update; archived projects are hidden from active list, remain in project backups, count toward the 500-project cap, and can be restored. Permanent deletion retains explicit confirmation. No change to DB version or portable/catalog schema.
- Duplicated pages have fresh component IDs. Shared layout detach materializes independent local header/footer copies on each page, preserving existing page content and links. Compound operations validate the complete project before committing. Undo/redo across page scopes covers page creation/deletion/rename, shared detach, linked sections, brand kits, media and export preferences, within the open editor session. Up to 50 snapshots per stack / 24M serialized characters per stack; older history evicted, oversized states clear affected history. Library-wide template edits and dashboard operations are not editor history; archive is independently reversible. History does not persist across reopening/refresh.
- Local tests cover privacy preservation, internal route remapping, clone export, metadata/backup and layout detach. Browser regression covers undo page deletion, redo, detach/undo, rename, archival recovery after reload and safe clone. Next v0.0.15 structural layout and inspector after verification.

- Verified application [commit 9777b3a](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/9777b3a060a8b2281126fda234c074060b06a1ba) and [CI run 52465746366](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52465746366): frozen install, typecheck, lint, 44 unit tests, all six browser suites (including five standalone preview journeys), production and standalone builds, demo passed. [Interactive v0.0.14 preview](https://chatgpt.com/library?file_id=libfile_496aed76e9188191935e19bba3f606d7&account_id=personal), SHA-256 `dcb089170d62b3b9ce941a3f104b8eb1bcfd51adf0bf101202004dbca40070aa`. Prior previews retained. Project backups now contain optional archive/display-name metadata; older editors may discard this metadata, so export a new backup before downgrade. Separate library backup remains required. No production hosting. Next v0.0.15.

## v0.0.15 — structural layout and layer editing
- Added layout containers with stack, responsive 2–4 column grid, flex wrap and sidebar arrangements; spacing and alignment inspector. Three nested containers maximum, regular body components only. Group/ungroup adjacent top-level body layers through the layer panel or add containers from the component catalogue. Existing IDs, nested media references, reusable sections and navigation are preserved.
- Layer tree includes nested header/menu slots, show/hide, lock/unlock and keyboard-accessible sibling moves. Lock guards validate project mutations; locked components cannot be edited, removed or repositioned until unlocked. Global brand styling remains independent. Hide dims the editable layer and excludes its subtree from static output, feature selection and used media; authoring JSON/backups intentionally retain hidden content. If no menu is visible, ordering is omitted; full workspace backups retain ordering preferences.
- Sidebar preset supports shared/local navigation layouts and mobile stacking; static visual arrangement only, not interactive dashboards. Sidebar brand preview is approximate; review the generated website for actual responsive layout. Schema version remains 1 with optional fields, older releases cannot import new groups or flags; retain pre-upgrade backup. No production hosting or new paid dependency.
- Added structural and hidden-content unit regression and standalone browser journey. Next v0.0.16 M2 exit review.

- Verified application [commit 64bf550](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/64bf550f6a89f536da5eddc4fe4d0ce8ee502532) and [CI run 52482706112](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52482706112): frozen install, typecheck, lint, 46 unit tests, six browser suites including six standalone preview journeys, production and standalone builds, and demo passed. [Interactive v0.0.15 preview](https://chatgpt.com/library?file_id=libfile_b8eeb1ffa0ec8191bae7bf5e87b57139&account_id=personal), SHA-256 `fd424274962c828528c25d82359c6c71359d0084d2a750d4779a2f6fb9e8b087`. All previous previews retained. M2: 14/15 provisional releases verified; v0.0.16 remains. No deployment or full milestone completion claimed.

## v0.0.16 — M2 release candidate and exit review
- Audit expanded cross-slot keyboard moves within supported page slots, protected ancestor movement for locked descendants, saved revision/time on project cards, and explicit empty menu output. No schema or catalogue version change.
- Added comprehensive synthetic responsive matrix, full workspace and reusable library recovery in clean profiles, prior-release build/restore and re-upgrade, plus deterministic export checks. [M2 acceptance report](M2-ACCEPTANCE.md) maps the gates to tests and scope boundaries. Verification passed; see evidence below.

- Verified application [commit 6cfe0e2](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/6cfe0e2db2ce1a85340d1bdfc5c9220759348bae) / [CI run 52484854090](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52484854090). Clean checkout, frozen dependency install, typecheck/lint, 48/48 unit tests, 13/13 browser journeys across 7 suites, 248/248 synthetic responsive checks, actual pinned v0.0.15 build and clean-profile rollback/re-upgrade, production and standalone builds, and demo all passed. Node 100-block move+conversion+render+audit: 11.7 ms in CI (not browser latency). No production deployment.
- [Interactive v0.0.16 preview](https://chatgpt.com/library?file_id=libfile_5a8233b037208191a2ff531871925ed3&account_id=personal), SHA-256 `0baa2b7a8093072a11cbd90244af24edff1f19f99f97d00b907c55e720e85589`; previous previews retained. M2 scoped exit complete (15/15). Next v0.1.0 guided pilot presets, custom mix and static blog/posts; do not claim deferred/hosted features.

## M2 extension · User request after v0.0.16
- Original M2 scoped exit passed and remains historical. Dev requested overlapping elements, free-to-move positioning, front/back layering, group blending and seven text-wrap options, plus two reported issues before M3. Added [extension specification](M2-EXTENSION.md) and v0.0.17–v0.0.21 to roadmap. New work not marked complete. M3 held.
- v0.0.17: the ready catalogue was a read-only inventory; style controls existed separately. Ready rows now choose the actual aesthetic, layout, lighting or supported motion and reflect current selection; planned rows remain unavailable; partial scroll entry explicitly limited. Media insertion targets a chosen regular page directly from validated project data, uses one project-wide asset store, commits atomically and opens the target page. Errors remain actionable rather than closing the panel on rejection. New browser regression covers upload on a new page, cross-page destination/reuse, reload and route ZIP. CI 52492704376 passed: 48 unit tests, 14 browser journeys across 7 suites, 248 responsive checks and v0.0.15 rollback. Initial test caught an invisible destination selector before upload, corrected before passing.

- v0.0.18: independent free positioning canvas with drag, bounded X/Y, box size, stacking and nudging, persistent metadata and export CSS. Mobile falls back to document flow. Shared layout roots stay in flow; nested blocks use their own surface, and cross-parent movement uses existing reparent controls. Full wrap, blend and responsive overrides remain future extension steps. 49 unit tests, 15 browser journeys across 7 suites, 248 responsive checks, builds and rollback passed in [CI 52493845481](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52493845481). Test verifies actual text drag, persistent stack order, absolute desktop positioning and narrow flow fallback. Text/media combination tests remain extension acceptance scope.

- v0.0.17 preview SHA-256 a11b2bb6347e7bfb87245feeabb9fdea9bf0c279eb40027352fd94a7f325bf60; [Library](https://chatgpt.com/library?file_id=libfile_b98761eadf4c819182bdcce7b265cda9&account_id=personal). v0.0.18 preview SHA-256 1eea58d34ca40484f1b62a05f4de5580c79105b9ab3b071ebb1d986e31f66c44; [Library](https://chatgpt.com/library?file_id=libfile_9df07923abe081918e34c859646dcebd&account_id=personal). Keep pre-upgrade backups; older versions reject new placement metadata. Next v0.0.19.

- v0.0.19 verified: seven wrap modes via the Free positioning panel, side and gap controls, root-block floating, top/bottom clearance, desktop overlay stacking and narrow flow fallback. Tight uses convex hull of normalized alpha samples; Through uses scanline-edge concavities from the same actual image. Only original-aspect uncaptained images are eligible for contour modes. Replaced/cropped/captioned images fall back to square; moved floats inside flex/grid fall back to inline. Browser floats do not wrap inside enclosed holes or independently flow text on both sides; preceding root element and following normal-flow text required. No arbitrary CSS or external media requests. Persist and export bounded geometry. CI 52496111174 passed all checks: 51 unit tests, 16 browser journeys across seven suites, 248 responsive checks, builds, demo and pinned v0.0.15 rollback. New browser test measures text line fragments entering an open transparent C-shaped recess in Through mode, compares convex Tight, verifies all seven modes, persistence and generated narrow fallback. Reusable sections and structure-only clones strip source image IDs and sampled contours. [Preview](https://chatgpt.com/library?file_id=libfile_dec13402afdc8191a096940011f68b27&account_id=personal), SHA-256 f77bc904d2afc0d34a760b06c5520f46c2a67ef19407dfee37988e36fd029088. [Verified CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52496111174). Next v0.0.20. Back up before downgrade: v0.0.18 or earlier cannot read new wrap metadata.

- v0.0.20 verified: 16 validated blend modes, opacity, isolation, a block-flow composition canvas group, nested adjacent sibling grouping and compatible cross-container moves from positioning inspector. Coordinates remain relative to destination. Explicit tablet/mobile geometry overrides, mobile safe flow default, desktop/tablet/mobile sizing in composition preview, grid/peer snapping and drag guides, center/edge alignment. Wrapping presets retain existing behavior and are now supported in composition canvas groups; selecting a wrap replaces responsive overrides. Shared header/footer roots remain in flow, children can position in slots. No cross-container arbitrary drag or enclosed-hole wrapping; guides indicate snapped origin, not full collision detection. Preview simulates positioning breakpoints; generated website renders actual responsive stylesheet. Initial CI 52497771127 passed all nine previous standalone journeys but the new nested test encountered a transient empty computed position during rerender. Test now polls actual settled styles without skipping assertions. CI 52498157043 passed 54 unit tests, 17 browser journeys in seven suites, 248 responsive checks, builds, demo and pinned v0.0.15 rollback. New browser test verifies actual overlapping image/text geometry, blend and opacity, group isolation, cross-slot reparent, snapped drag, distinct breakpoint coordinates after reload and generated export. [Passing CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52498157043). [Preview](https://chatgpt.com/library?file_id=libfile_3b9de0a5b76c8191b61f016294934dd7&account_id=personal), SHA-256 2ce89fec6dd364d02f7a32f38e5fded71d39157b8a9244d07e111e4995d46225. Next v0.0.21 full extension acceptance; older versions cannot import new geometry or composition group data.


## 29 December 2026 — A24 / M2-T scope expansion (documentation only)

Dev requested a core professional editing toolbox based on supplied Word Home/Insert/Layout/View/context-menu screenshots and Canva feature inventory. Audited existing v0.0.20 schema, studio and roadmap; preserved currently verified layer/wrap/placement features, identified missing and partial editing capabilities. [Detailed feature audit, functional mapping, all 18 provisional versions and acceptance criteria](ADVANCED-TOOLBOX.md). Current app remains v0.0.20, previous CI still the baseline; no application code changed and no new application test result claimed. Next v0.0.21 existing M2 extension acceptance; then M2-T v0.0.22–v0.0.39, before M3 v0.1.0. All A24 new capabilities planned. Original M2 acceptance preserved. 19 of 38 M2-family subversions verified at this baseline (19/38 by release count, not effort estimate). No preview generated for documentation-only update.


## v0.0.21 — M2 extension acceptance verified

29 December 2026 · automated acceptance verified; user preview review welcome. No production deployment.

Application commit: [e04a63f31a327d9904aaccdfbb2210f71dd38bae](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/e04a63f31a327d9904aaccdfbb2210f71dd38bae). Passing [clean GitHub CI #52557431868](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52557431868).

| Verification | Result |
|---|---|
| Typecheck and lint | Pass |
| Unit tests | 54 passed |
| Browser journeys | 18 passed across seven suites |
| Responsive matrix | 63 scenarios × 4 viewports = 252 checks |
| All existing standalone journeys | 10 passed including sample/blank/all starters, cross-page media, catalogue, wrap, geometry and blending |
| Integrated fixture | Nested composition, text over image, square wrapping, blend/opacity, tablet/mobile override, shared layout, multi-page export, used-only media, library and workspace restoration |
| Actual rollback/re-upgrade | Compatible legacy fixture v0.0.15 and full compositing fixture v0.0.20 with current v0.0.21 using pinned builds; content and references preserved |
| Static export and production/standalone build; demo | Pass |

Fixed outdated dashboard footer (previously hard-coded v0.0.18), now derived from the studio package version. Browser asserts actual current version. No new editor capabilities added; M2-T controls remain planned.

CI 52556882380 and 52557246985 failed the new combined geometry assertion because the 1440 outer viewport left a tablet-width embedded preview exercising tablet coordinates rather than desktop. Corrected test uses an outer 1920 width and asserts actual desktop iframe width >=1024 before comparing coordinates. It then asserts mobile geometry and float fallback. All tests passed in 52557431868. Local typecheck/lint/unit/build/demo succeeded; local Chromium launcher was present but executable missing, so browser evidence is clean CI, not local. Bundler reported dependency module-level directive warnings; builds succeeded. No app code modified except release version display and package versions.

Preview: [Master-Website-Builder-v0.0.21-preview.html](https://chatgpt.com/library?file_id=libfile_5685186fa34881919f7bcd31cac7eb89&account_id=personal) · 1,713,962 bytes · SHA-256 6985f04e7aebec014059b4dc220703fe0c076226663da25feb5f03224d7df46b. Built directly from app, not a mock.

Limits retained: nested compatible containers and explicit destination for cross-container move, no unrestricted cross-parent drag or collision engine, only applicable image contours and no enclosed-hole wrap, narrow flow fallback for non-overridden layers, responsive geometry preview versus actual website CSS. Retain pre-upgrade backups; versions before 0.0.20 cannot validate all new geometry/group metadata. Passing v0.0.15 recovery is for compatible fixture only. Schema/catalogue version 1 unchanged. No hosted production release.

M2 extension automated gate passed. M2-T v0.0.22 contextual editing architecture next (subject to user review of v0.0.21); M3 held until M2-T final acceptance. Full toolbox plan [ADVANCED-TOOLBOX.md](ADVANCED-TOOLBOX.md). Reopen M2 if user finds regression. 
