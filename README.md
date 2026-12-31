# Master Website Builder

**v0.1.1 · 31 December 2026** · M3 pilot in progress (2/7 verified)

Build a site by choosing its purpose, adding only the features it needs, editing real components and exporting an independent project. Start from a preset, a blank canvas or an approved reference. Reopen the same project without an AI account.

## Reading order

1. [Product requirements and user journeys](docs/PRD.md)
2. [Category and feature catalogue](docs/CATALOG.md)
3. [Architecture, security and verification](docs/ARCHITECTURE.md)
4. [Delivery plan, complete sub-version roadmap and next-session instructions](docs/ROADMAP.md)
5. [Approved additional features](docs/ADDONS.md)
6. [Development progress and evidence](docs/PROGRESS.md)
7. [Editor evaluation and screenshot](docs/EDITOR-TRIAL.md)

**First proof** — export a portfolio and a café menu using the same editor. Add a basket to the café, remove it, and prove the basket disappeared from the exported source and build. A visual toggle alone does not pass.

## Multi-page editing

Open a draft and choose **Pages & layout**. Create pages with unique URLs (including nested paths), titles and SEO descriptions. Use **Active page** to switch between independently editable page bodies. Page settings allow duplicate, rename, URL editing and confirmed deletion; deleting a page clears links targeting its stable ID. The home route cannot be deleted or moved.

Enable shared header and footer to move the first home header into a dedicated shared layout and create a footer if missing. Edit the shared layout in its own scope; **Add missing page links** inserts links to all pages without overwriting existing items. Nav items can target specific page IDs, so URL changes update the generated links automatically. Page bodies do not display shared components in the visual editor; the full generated preview displays them. Undo/redo applies within the currently selected editor scope and resets when switching scopes. The generated static ZIP includes one index.html per route; serve it with a static HTTP server. Shared header/footer, page routes and per-page SEO are included in portable JSON and workspace backups. Keep v0.0.5 backups separate from older builder versions, which do not understand the new page fields.

## Project storage and backups

The studio saves drafts to IndexedDB on the current browser origin. On first run it atomically migrates existing v0.0.2/v0.0.3 LocalStorage drafts (or the legacy editor lab), keeping the original recovery data untouched. Changes autosave with explicit saving/saved/error status. If a second tab has committed a newer draft, the stale tab cannot overwrite it; keep its in-memory edits by duplicating or downloading a backup. Reload to see changes from other tabs.

Use **Download workspace backup** or **Backup** on an individual project to download versioned editable draft data including logos and incomplete settings. **Restore workspace backup** imports validated projects as independent copies; it never overwrites existing projects. Portable project JSON import and deployable ZIP remain separate. The workspace supports up to 500 projects and 50 MB per backup file; use individual backups for larger workspaces. Browser storage can be cleared or evicted, and changing port, host or browser profile creates a different origin. Store backup files separately and privately.

If storage is full, download a backup, free space without deleting the builder's data, and retry. If startup data is unreadable, the builder offers a raw recovery download and memory-only editing rather than replacing stored data. Raw recovery is for manual inspection, not directly restorable as a normal backup.

## Working agreement

GitHub holds versioned specifications, implementation, tests and release evidence. The private Notion tracker holds working notes, priorities and decisions. Use milestone IDs in both. Keep customer material, private references, tokens and project snapshots containing personal data out of this public repository. Use synthetic fixtures.

## Run locally

Requires Node 24 and pnpm 11.25.0. From the repository root:

```sh
corepack enable
corepack prepare pnpm@11.25.0 --activate
pnpm install --frozen-lockfile
pnpm check
pnpm demo
pnpm dev
```

Open the localhost address printed by Vite to access the new dashboard, choose a starter, upload a logo, customize the brand palette and open the visual workspace. Save, edit and reorder components, then choose **Review & export**. Select shopping basket or WhatsApp enquiry only when required by your café. Preview the generated site, download a standalone website ZIP, build report or editable project JSON. Extract the ZIP and serve it with a static HTTP server. Use **Import project JSON** on the dashboard to restore a supported builder project into a new local copy. The JSON may include private brand assets and contact details; keep it separate from public hosting files. To explore independent generated websites, the demo command writes three directories under `demo-output/`; serve one with any local static HTTP server. The adjacent manifest JSON contains feature explanations and file hashes. Use the demo message basket only as a simulation. Do not send enquiries to the synthetic number.

```sh
pnpm build
pnpm exec playwright install chromium
pnpm test:browser
pnpm test:studio
pnpm test:storage
pnpm test:pages
pnpm test:design
```

Optional: set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to an existing compatible Chromium executable. See progress for remaining gates. No database, paid AI account, production deployment or payment service is required.

### Design studio (v0.0.7)
Select an aesthetic after Brand identity and before Colour system. All 29 aesthetic names have functional visual token presets (spacing, radius, border, shadow, typography and optional decorative patterns). Layout, colour/lighting and motion categories keep their separate implementation roadmap. These presets are interpretations of the visual styles, not complete custom illustration, 3D or layout engines. The original style remains available.

Blend two aesthetics, adjust intensity, customise tokens, compare side-by-side samples and use the live brand preview. Save up to 12 named presets per project, lock the chosen aesthetic and restore up to 10 previous style changes. The lock protects aesthetic edits, not individual component override fields. Authoring metadata is stored in IndexedDB drafts, workspace backups and editable project JSON, never in generated site assets. Older releases cannot import the new optional design fields. Existing v0.0.6 designs and previous projects remain readable.

Create a standalone release preview with `pnpm preview:html` and verify it with `pnpm test:preview` (Chromium required). The HTML is written to `apps/studio/preview-dist/`; it includes the real application and requires no external bundle URL.

### Layout, colour and responsive dimensions (v0.0.8)
13 layout pattern presets for the existing component catalogue and 10 colour/lighting presets operate independently of the aesthetic. Layouts reinterpret existing hero/menu/content structures; sidebar/dashboard remains planned until the structural editor supports it. Colour presets override the effective palette, while original brand colours stay in the editable document. Gradient, texture and neon add safe CSS effects. The component inspector offers Desktop/base, Tablet (≤1023px), Mobile (≤767px) overrides with cascading inheritance. These controls support padding, radius, border, text alignment and foreground/background. Editor and static export share token and breakpoint rules.

### Project creation hotfix (v0.0.9)

Create & open editor and Save brand & open editor now run directly from their buttons rather than relying on native form submission, which restricted embedded previews may block. Brand name and tagline also support Enter. Motion remains the next development milestone.

### Motion and interaction studio (v0.0.10)

The brand setup adds entrance (fade, rise, gentle zoom, kinetic headline), hover/press/underline feedback and optional CSS view-timeline card entry. Replay the entrance in the brand preview. All effects honor prefers-reduced-motion and unsupported scroll timelines remain static. The same bounded CSS runs in the editor and static export, without motion JavaScript or third-party requests. Palette contrast checks and the motion CSS size are visible; these are limited checks, not full accessibility or performance certification. Advanced parallax, WebGL, gamification and full scrollytelling remain planned.

### Project media library (v0.0.11)

Open Media library from the editor. Upload PNG/JPEG/WebP locally (10 MB input, 40 megapixels); canvas re-encodes as WebP or PNG fallback, at most 1600 px and a 1 MB encoded asset. Each project supports up to 40 images / 6 MB encoded. Duplicate optimised images reuse an existing asset. Search, rename, reuse and delete unused media; deletion clears component undo history. Add images with per-placement alternative text or decorative flag, aspect ratio, fit, caption and component styling. Informative images require alternative text before website export. Only referenced assets are included in the ZIP; portable JSON and workspace backups preserve the full media library. No remote asset uploads, SVG, video or global cross-project media library.

### Quality validation (v0.0.12)

Review & export now checks generated local routes, anchors and assets, duplicate IDs, generated header policies, unexpected inline markup, basic accessibility and gzip size budgets. Blocking file/security findings prevent ZIP export; heading, description, estimated contrast and size findings are advisory. Download the quality JSON or build report. The preview measures actual viewport width and horizontal overflow in its isolated frame; Narrow, Mobile, Tablet and Desktop choices fit available space. Generated pages include a keyboard skip link. Page creation works even in previews that disallow native form submission. No external scanning or telemetry. This is not a full WCAG, security, Core Web Vitals or hosting audit.

### Reusable library (v0.0.13)
Open **Reusable library** in the editor. Save a section or brand kit, then choose it from another project. Structure-only is the default; opt in only for approved text/prices or brand logo. Page links and image references are removed. Linked sections can be explicitly refreshed or detached. Refreshing replaces local section edits; applying a kit replaces styling without renaming the target. Download a separate library backup in addition to your project backup. The library is local and does not enter exported websites.

### Safe cloning and project recovery (v0.0.14)
Choose **Duplicate → Clone structure only** to reuse layout without source content, identifiers, media or order/contact settings. **Confirm full copy** explicitly copies the local draft and all its content/settings. Rename changes the workspace label, not public branding. Archive hides an editable draft from active projects; use Archived projects to restore it. Permanent deletion still requires confirmation. Undo/redo within an open editor now restores complete project snapshots across page scopes, including page deletion and detached layouts. It is bounded and session-only; download backups for durable recovery.

### Structural layouts and layers (v0.0.15)
- Open **Layers & layout** to group adjacent top-level body sections, ungroup them without losing children, move layers within their own slot, hide/show and lock/unlock them. Drag **Layout container** into the editor for nested composition (maximum three levels). Choose stack, grid (2–4 columns), flex wrap or sidebar/dashboard, gap and alignment in its inspector.
- Hidden layers remain editable in the workspace and portable project JSON; they are omitted from generated websites and unused media are not exported. Locks protect local component content and position, not project-wide brand styling. Unlock before moving or deleting a locked layer or its parent.
- Grid, flex and sidebar arrangements stack on narrow viewports. The sidebar preset is a static layout, not a data dashboard. Older releases cannot read the new group/flag fields; keep a pre-upgrade backup before downgrading.

### M2 release candidate (v0.0.16)
Open Layers & layout to move an unlocked layer into a compatible root/container slot using the keyboard, then reorder with arrows. Locked descendants protect ancestor position. Project cards show last saved time (revision in its tooltip). See [M2 exit review](docs/M2-ACCEPTANCE.md) for regression, backup and rollback instructions and remaining boundaries.

### M2 extension (v0.0.21 automated acceptance verified)
Choose ready entries directly in the 62-option design catalogue. In Media library, select the destination page before inserting an uploaded/reused image; assets are shared project-wide. Free positioning opens a dedicated drag canvas with X/Y, width, height, and stacking for supported desktop blocks. Mobile returns to document flow; use existing layer reparenting for cross-container moves. Back up projects before upgrading: older releases cannot validate new placement metadata. See [M2 extension roadmap](docs/M2-EXTENSION.md) for independent positioning, stacking, wrapping and blending work before M3.

In Free positioning, choose Text wrapping: Inline, Square, Behind text, In front of text, Tight, Through, or Top and bottom. For floats, move the element before the text to wrap and choose left/right, width and gap. Tight/Through derive contours from an original-ratio image without a caption; Through permits open recesses, not enclosed holes. Floats/top-bottom operate at page root or a composition canvas group. Narrow views return to document flow by default. Choose custom positioning to independently enable tablet/mobile geometry, align, snap while dragging, set opacity/blend mode/isolation, and move to a compatible container. Choosing a wrap preset resets breakpoint overrides.


### Approved Advanced Editing Toolbox (M2-T, planned)

The v0.0.21 visual-composition extension passed automated acceptance. Next build [A24 / Advanced Editing Toolbox](docs/ADVANCED-TOOLBOX.md) in v0.0.22–v0.0.40 before M3. This is core editor functionality, not an optional plugin. Follow the documented original interface, compatibility and acceptance gates. M2-T is verified; Dev authorized proceeding to M3. Current verified app is v0.1.1.


[M2 extension acceptance evidence](docs/M2-EXTENSION-ACCEPTANCE.md). Next v0.0.22; user preview review welcome before proceeding.


**v0.0.22 verified:** Select an element on canvas to use the contextual toolbar and Advanced properties inspector. Expand Selection & batch edit to choose compatible unlocked elements; mixed values and individual reset are supported. Select a style breakpoint to edit overrides. Existing native fields and Free positioning remain accessible; v0.0.23 adds universal resize/transform. [Progress](docs/PROGRESS.md).


**v0.0.23 verified:** Select an element and expand Size & transform in Advanced properties, or open Free positioning and choose a layer for eight resize handles, rotation handle, keyboard resizing and a drag outline. Flow dimensions use px, %, rem or supported CSS sizing keywords; existing free geometry uses percent width and pixel height. Set a breakpoint and use the aspect lock for handle resizing. Rotation, scale, flips and direct-text font size are independent. [Progress](docs/PROGRESS.md) documents limitations and verification. Next v0.0.24.


**v0.0.24 verified:** The five workspace tools now appear inside Blocks/Outline, and the top ribbon groups Edit, Appearance, Arrange and View. Right-click a canvas element or open Context menu from the ribbon. Use project-local clipboard commands and shortcut help. Standalone previews highlight new features and parent controls with red/blue rings; normal app and exported sites are unmarked. The final version-scoped marker refinement and additional normal-build/keyboard/lock browser checks passed [full follow-up CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52568308466) at [application commit 84c3c461](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/84c3c46119b1f30394beec5521cf2b5fa928e33f). The marked preview was built from this verified source. Next v0.0.25 typography. [Progress](docs/PROGRESS.md).


**v0.0.25 verified:** Text ribbon offers local fonts, typography, semantic paragraph/heading/list roles and selected character-range formatting for paragraph/footer in the inspector. [Progress](docs/PROGRESS.md) documents the limitations, acceptance and marked preview. Next v0.0.26 rich text and paragraph structure.


**v0.0.26 verified:** Structured paragraph editing, nested semantic lists, find/replace and validated text links. Direct canvas rich-text editing and named paragraph style templates remain open. [Progress](docs/PROGRESS.md) documents acceptance and marked preview. Next v0.0.27 text visual effects.


**v0.0.27 verified:** Whole-element shadow, outline, glow, background, echo, splice and curve presets; validated mode-specific intensity, colour, direction, offset, blur, stroke and curve strength; independent reset. Text toolbox launcher and inspector controls have preview-only red/blue rings. Existing text, range formatting and layout are retained. See [Progress](docs/PROGRESS.md) for scope, limits and marked preview. Next v0.0.28 image transform and crop.


**v0.0.28 verified:** Project-library image replacement, normalized non-destructive crop rectangle with pointer move/resize and numeric controls, crop aspect lock, focal alignment, 90° image-only rotation, horizontal/vertical flip, use original source pixel width, existing fit/cover and fixed aspect ratio controls, independent crop/transform/all reset. Original asset bytes and other image placements stay unchanged; replacement preserves normalized crop and transform but clears informative alt text for review. Preview-only rings on Appearance tab, crop launcher, inspector and controls. See [Progress](docs/PROGRESS.md) for evidence and limitations. Next v0.0.29 image adjustment and filters.


**v0.0.29 verified:** Original photo workspace with nine visual filter thumbnails (Original, Vivid, Warm, Cool, Cinema, Fade, Mono, Sepia, Dramatic), preset intensity, brightness, contrast, saturation, temperature, tint, highlights, shadows, blur and sharpen, before/after toggle and split source preview, adjustable image shadow colour/opacity/offset/softness, individual/manual/preset/shadow/all-photo reset. Slider drags update the inspector preview immediately and commit one edit on release/keyboard completion. CSS filter chains and validated generated SVG colour matrix, tone curve and convolution are shared by editor and static export; crop and transform are independent, source bytes and repeated placements remain unchanged. Preview-only red/blue rings mark launcher, inspector and controls. See [Progress](docs/PROGRESS.md) for scope and evidence. Next v0.0.30 shape and line editor.


**v0.0.30 verified:** Seven editable vector shapes (rectangle, rounded rectangle, ellipse, triangle, polygon, line and arrow), direct Insert ribbon, solid/gradient/no fill, stroke width/colour/styles, corner radius, polygon sides, arrowheads, shadow, normalized endpoint controls with pointer handles and keyboard editing, decorative or accessible label. Existing Arrange tools handle object geometry and rotation. Validated SVG shared by editor/static export; group, layers, clipboard and reusable shapes supported. Line endpoints are edited in the inspector mini-preview, not on the main canvas; attached connectors and expanded library remain v0.0.31. See [Progress](docs/PROGRESS.md) for evidence. Next v0.0.31 advanced shape library and connectors. Multi-element marquee and group dragging explicitly scheduled v0.0.32.


**v0.0.31 verified:** Twenty original editable vector types total: seven earlier types plus diamond, star, hexagon, chevron, burst, speech callout, badge, heart, check mark, plus, divider, document and connector. Insert library, existing fill/stroke/shadow/arrowhead and accessible label controls, straight/elbow/curved paths, start/end attachment to freely positioned sibling objects on page or canvas group surfaces, five anchor sides, responsive geometry resolution, saved endpoint fallback for absent/hidden/moved-out-of-surface or normal-flow targets. Portable IDs are mapped by page, clipboard remaps copied internal references and removes external references, reusable snapshots omit links. Original bounded SVG, no external SVG ingestion or new assets. Actual connector positioning is shown in Free positioning and generated website preview; main structural editor shows the independently editable shape, not a live attachment overlay. Connections use unrotated placement bounds, not rotated contours; large spans over 1600 px use fallback, no obstacle avoidance or prebuilt diagram templates. Mobile flow fallback remains intentional. See [Progress](docs/PROGRESS.md) for evidence. Next v0.0.32 multi-element marquee, collective movement and format painter.


**v0.0.32 verified:** Arrange > Multi-select & arrange opens the existing Free positioning canvas in multi mode. Drag a visible marquee from empty space, Shift/Ctrl/Cmd-click to toggle, checklist and select surface/clear controls, selected count and outlines. Drag multiple custom freely positioned siblings together, with common boundary clamping, stable relative offsets, one history action and breakpoint isolation; nudge and canvas keyboard alternatives. Six edge/center alignments, two center distributions, two equal-gap arrangements, equal width/height using first selected as reference. Compatible shared property updates and mixed value feedback, group/ungroup/duplicate/delete/lock controls, one-shot or persistent Format Painter for compatible component appearance and shape vector styling; preserve contents, IDs, links, geometry, assets, attachment endpoints and accessible labels. Existing layer protection enforced. Selection uses axis-aligned rendered boxes; same page or selected group surface only, no cross-surface or main structural Puck marquee. Flow elements may be selected and formatted/grouped, not forcibly made absolute; direct movement/arrangement requires custom free placement and attached connectors follow targets rather than being independently moved. Format Painter does not copy individual text runs, image pixel adjustments or media/source geometry. Grouping retains existing adjacency requirements; unlock through existing Layers panel. See [Progress](docs/PROGRESS.md) for evidence. Next v0.0.33 rulers, guides and canvas views.


**v0.0.33 verified:** Horizontal/vertical pixel rulers, custom numeric and draggable guides, column/gutter presets, custom grids, margins and safe-area overlays, guide lock/unlock/hide/clear, guide snapping, 25–200% zoom, fit-width, focus and outline navigation. Guides and view settings are session-only and per viewport, and never exported; page-root guide snapping only. Rulers overlay the canvas, not sticky external rulers. Nested groups retain existing alignment snapping. See [Progress](docs/PROGRESS.md). Next v0.0.34 page backgrounds and web layout controls.


**v0.0.34 verified:** Independent per-page body styling: inherited brand color, solid color, two-color gradients, image background (project media, cover/contain/auto, position, repeat, color/opacity overlay) and grid/dot/stripe patterns. Desktop base with tablet/mobile overrides, reset to inherited defaults, vertical margin/padding, percentage width, max width, 1–4 columns and gap; explicit stack/grid section append and existing shared header/footer reuse. Page styling persists through portable JSON and duplication, structure-only cloning omits page surfaces, referenced background assets protected from deletion and selectively exported. Responsive columns default to one on mobile; floated text wraps retain flow. Landscape/portrait affects the settings sample only, not the browser/device orientation. Existing body components can cover the background; image contrast requires manual inspection. No print page breaks. Back up before downgrading: old strict schema readers cannot parse surface metadata. See [Progress](docs/PROGRESS.md). Next v0.0.35 editable table block.


**v0.0.35 verified:** Editable table block in Insert ribbon, blocks drawer and selected-table inspector. Dedicated table editor with draft Apply/Cancel, 1–30 rows/1–12 columns, insert before/after, delete, adjacent reorder; rectangular merge/split (merged text retained in top-left, split creates blank cells), keyboard arrows/Tab/Enter and range selection; validated rectangular occupancy and header boundaries. Per-cell plain text, fill/text/border color, border width/style, padding, bold/italic, font size, horizontal/vertical alignment; column widths and row heights (minimum sizing), table caption, row/column header scope, width/alignment. CSV/TSV quoted text import with explicit replacement, 100,000-character paste and 1,000-character cell limit, no formula execution/HTML; static semantic table with keyboard-scroll region, mobile stack for unmerged header-row tables and scroll fallback otherwise. Actual browser tested both narrow policies. Portable JSON, duplication, reusable sections, grouping and free placement via existing component infrastructure; structure-only reuse strips text/caption. Column/row reorder through merged spans requires splitting; no Excel formula engine, sorting or spreadsheet data binding. Backup before downgrade to earlier strict schema readers. See [Progress](docs/PROGRESS.md). Next v0.0.36 editable chart block.


**v0.0.36 verified:** Editable chart block in Insert, blocks drawer and selected-chart properties. Six chart types: grouped bar, line, pie, donut, non-stacked area and scatter; 1–30 rows and 1–6 series, editable categories, numeric X, finite numbers, missing values, series and slice colors, title, axis names, legend, grid, value labels, width and height. CSV/TSV with explicit replacement (up to 29 data rows plus header on import); invalid numbers rejected, missing values are gaps; pie/donut plot first series only and warn for negative/all-zero data. No external chart library, formulas or live spreadsheet connection. Original SVG rendering, accessible data table and static export, portable JSON, grouping, duplication and structure-only reuse with placeholder labels and cleared values. Compact original SVG icons for common editing actions, chart type buttons and shape previews; tooltips and accessible names retain commands. Continue symbol-first tool design; labels for ambiguous actions and value inputs. Backup before downgrade to older strict schema versions. See [Progress](docs/PROGRESS.md). Next v0.0.37 drawing and annotation.


**Approved scope update (30 December 2026):** Dev approved a standalone text-box insertion tool and external font upload. v0.0.37 adds Insert/Text ribbon text box with editable text, built-in family and size (8–160 px), normal flow or independently positioned overlay on page or layout, coordinates, stacking and existing responsive placement. User-supplied font files are a separate core release v0.0.38: validate bounded supported font files, project-local asset registry and upload/delete/reference handling, accessible font family picker, typeface preview, portable JSON / backup and selected-only offline static export with safe @font-face and licensing notice. Build real functionality before marking ready. Previously planned masking shifts to v0.0.39, final acceptance to v0.0.40. M3 remains gated. New total 19 M2-T releases / 39 M2-family releases. At scope approval, verified app was v0.0.36 (15/19, 35/39).


**v0.0.37 verified:** Drawing block with original data-driven SVG paths, pencil, pen, highlighter, line, quadratic curve, stroke width/color/opacity, stroke-level eraser, numeric coordinate entry and selected path point editing, bounded local undo/redo and clear, accessible drawing label and responsive width. Mouse/touch or keyboard coordinate workflow, bounded 40 strokes/2,000 points and safe markup. Draft Apply/Cancel; editor canvas, inspector, portable project, duplicate, structure-only clone clears sketch content, static SVG export. Independent editable text box uses native paragraph component through Insert and Text toolbar icon; choose page or layout, normal flow or free overlay, x/y/width/height, front stack, built-in font family and size 8–160 px, existing composition tools and responsive flow fallback. Text annotations stay editable as separate text layers. Eraser removes whole strokes, no pressure sensitivity or partial pixel erasing. Font upload is pending v0.0.38 (a separate validated asset feature); no nonfunctional upload control. Back up before downgrading strict-schema readers. See [Progress](docs/PROGRESS.md). Next v0.0.38 external font upload and library.


**v0.0.38 verified:** Project-local custom font library with original upload icon, TTF/OTF/WOFF/WOFF2 support, file signature and size validation, browser-native decoding on upload, license confirmation, deduplicated IDs, display names, editable sample, usage counts and deletion protection. Font family selectors in the ribbon, inspector and independent text box; existing 8–160 px sizing and responsive overrides retained. Portable JSON and backups preserve assets; structure-only reuse omits custom fonts and resets affected families. Static export includes only referenced visible fonts as local assets with safe @font-face and font-src 'self'; generated preview uses data URLs. Limits: 1 MiB per font, 4 MiB total, 12 fonts; one uploaded file per family, no remote downloads or automatic weight grouping. Font data in imported projects receives structural validation; browser parsing provides native runtime validation. See [Progress](docs/PROGRESS.md). Next v0.0.39 advanced image masking and frames.


**v0.0.39 verified:** Non-destructive visual image masks with eight icon-based presets (rectangle, rounded rectangle, circle, ellipse, triangle, diamond, hexagon and star) plus editable custom polygons (3–24 distinct normalized X/Y points, bounded area). Insert empty image frames from the ribbon; fill or replace from the project media library, choose cover/contain and original/square/4:3/16:9 aspect ratios, set horizontal/vertical focal point and center, adjust rounding, toggle or remove mask. Uses a validated data-only mask on the existing image edit schema and CSS clipping of the crop frame, keeping caption, alt text, original source bytes, image filters and rotation/crop geometry independent. Portable JSON and project backups retain masks. Reusable structure keeps mask geometry but drops source media, crop and photo adjustments. Existing sampled wrap contour is distinct from visual mask; active masks use the existing edited-image wrap fallback rather than tracing the visible mask. Empty frames require an image and accessible text/decorative setting before export. Custom masks use straight polygon edges; arbitrary SVG/path import, Bezier curves, alpha masks and automatic subject segmentation are not included. See [Progress](docs/PROGRESS.md). Next v0.0.40 toolbox integration and acceptance.


**v0.0.40 verified:** Direct canvas text editing for selected unlocked Paragraph and Footer objects via Text > Edit text on canvas: in-place text entry, selected-range bold/italic/underline/clear, plain-text paste, bounded draft undo/redo (50 entries), Apply/Cancel as one validated transaction, stale edit and lock checks. Existing inspector retains full range formatting, structured paragraph editing, links and find/replace. Project-local named paragraph templates (up to 30, case-insensitive unique names) capture paragraph role, list depth, alignment, spacing, indentation and tab size, apply as independent copies to selected lines, support explicit replacement and deletion, and round-trip in project JSON and backups. Direct editing uses a formatted draft surface; heading/list structure is rendered semantically after Apply, not within the active editing field. No arbitrary pasted HTML, full Word-like editing of all compound blocks, linked global style updates, or exhaustive cross-browser/IME certification. Keep older-version backups; optional project field is rejected by older strict portable schemas. 91 unit tests (2 new), 37 browser journeys across seven suites, 252 responsive checks, typecheck/lint, production and standalone builds, pinned rollback/re-upgrade and demo passed. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/db7424bf5b4eae299191759c8ad7386cca7dfc0d) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52851696288) · [Marked preview](https://chatgpt.com/library?file_id=libfile_d23ecc4619608191bb917b0419f7e229&account_id=personal), 1,964,471 bytes, SHA-256 3aa64e084bcd16fb82cb9fe8acc548ae88fa47ed31d90aa36704cffa6b3b3e4a. M2-T 19/19, M2 family 39/39 verified release implementations (counts, not effort). User acceptance pending; M3 v0.1.0 remains gated. See [M2-T acceptance report](docs/M2-T-ACCEPTANCE.md).


## Pilot starters · v0.1.0

Six starting paths: café, portfolio, landing, blank, static blog and custom mix. Guided café/portfolio/landing expose optional editable starter sections; blank remains empty. Custom mix composes the checked header, hero, introduction, menu/prices, feature/project, FAQ, CTA, footer and/or blog; the setup lists the actual initial content. Blog starts with an index CTA linked to /blog/welcome and shared header/footer; mix can combine menu with article pages and shares selected header/footer, without adding unselected commerce or paid services. Pages & layout > Page type > Static article creates a validated nested /blog/ route, editable article hero/body, home link and linked index card atomically. Existing page controls edit, duplicate and delete routes; deletion unlinks links, but index cards can be edited/removed manually. Post titles/index card labels are independent editable content, not automatically synchronized. Portable JSON and backup retain the new starter IDs and page records without a portable schema version change; older visual studio cannot import new preset IDs. Static output requires no CMS/backend and remains selected-only. Scheduling, comments, feeds, tags, dynamic publishing, automatic index synchronization, and full feature-store/preset editing are not included; v0.1.1 is next.

93 unit tests, 38 browser journeys, 260 responsive checks, typecheck/lint, production and standalone builds, pinned rollback/re-upgrade and demo passed. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/a4c0151da7823a3fd3a3392841ca28adb09c2311) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52889082875) · [Marked preview](https://chatgpt.com/library?file_id=libfile_ab64e47cc3f8819187e1cc91d56f8a06&account_id=personal), 1,971,130 bytes, SHA-256 `5f8899a07f6ac5c9db8757d7455c5e598f1984e56ab92ce8cc2a778c26482db1`. M3 1/7 verified release implementations (count, not effort); no hosted deployment. Dev authorized proceeding from M2-T; separate manual acceptance was not recorded. Next v0.1.1 feature store and local preset editor.


## Feature Store and local presets · v0.1.1

Feature Store is available in Overview and brand setup and shares the export ordering controls. Local named presets (up to 50 on the current browser origin, names unique case-insensitively) support create/edit/delete/reuse using the custom-mix sections and optional basket/message selection; existing projects remain independent. No logo, brand content or destination is retained in a preset. Choosing message enables basket; removing basket removes message; removing the menu during setup clears dependent choices. Capability details use the real static resolver to display required/selected/not selected/unavailable, dependency reasons and provider/cost/target notices. The shipped static catalogue has no mutually conflicting available pairs; conflict validation remains in the resolver; payments/accounts remain unavailable and no paid services are enabled. Website output retains only selected assets. Local presets are stored separately from IndexedDB project backups in localStorage; no sync, preset backup/import, cross-origin migration or server provider configuration yet. Existing portable project schema unchanged. Preview-only red/blue markers highlight the new sidebar entry, store, setup and export controls. Mobile navigation wraps after the first browser regression; obsolete release marker tests now use explicit versions.

95 unit tests (2 new), 39 browser journeys across seven suites (1 new), 260 responsive matrix checks plus 390px dashboard regression, typecheck/lint, production and standalone builds, pinned rollback/re-upgrade and demo passed. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/a6f919e71f64651483bafcb7ce86c6d2eddb27aa) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52998818568) · [Marked preview](https://chatgpt.com/library?file_id=libfile_db0563ddf1408191847133ef988e5258&account_id=personal), 1,980,890 bytes, SHA-256 `0152a00d9f55c1cd31a7eea65a0f3545b387eeae3eddfd40634b15318330a973`. M3 2/7 verified implementations (count, not effort); no hosted deployment. Next v0.1.2 SEO and multilingual foundation.
