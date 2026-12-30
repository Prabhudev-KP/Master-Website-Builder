# M2-T Advanced Editing Toolbox — v0.0.40 acceptance

31 December 2026 · Original editor interface, core feature pack, not a plugin.

## Scope and coverage
The original M2 and composition extension have separate historical acceptance documents. This review covers the nineteen release implementations v0.0.22–v0.0.40, not the entire future PRD.

| Release range | Implemented scope | Representative evidence |
|---|---|---|
| v0.0.22–24 | Contextual inspector, size/transform, left workspace navigation, ribbon and right-click clipboard commands | Preview selection/batch/reset, transforms, clipboard and release marker journeys |
| v0.0.25–27 | Advanced type/range styles, lists, paragraph structure, find/replace, links, text visual effects | Semantic HTML and CSS export, nested lists, Unicode, curve and clear/reset |
| v0.0.28–29 | Crop, image-only transforms, replacement, filter presets, pixel adjustments, shadows | Image render, source preservation, actual adjusted pixels, independent export |
| v0.0.30–31 | Basic/advanced shapes, line properties, connectors | Typed vector geometry, gradients, endpoints, connector routing |
| v0.0.32–33 | Multi-selection/marquee, atomic drag, arrangement/painter, keyboard and rulers/guides | Marquee, additive selection, arrangement, guide zoom and authoring-only overlays |
| v0.0.34–36 | Page backgrounds, tables and charts | Responsive backgrounds, semantic editable table, chart data and accessible exports |
| v0.0.37–39 | Drawing, free text box, local font upload, image frames and masks | Editable drawing/text export, actual uploaded font loading, custom visual clipping |
| v0.0.40 | Direct canvas text editing and named paragraph styles | Unit validation, preview integration and scoped export assertions |

## Final implementation
Direct canvas text editing for selected unlocked Paragraph and Footer objects via Text > Edit text on canvas: in-place text entry, selected-range bold/italic/underline/clear, plain-text paste, bounded draft undo/redo (50 entries), Apply/Cancel as one validated transaction, stale edit and lock checks. Existing inspector retains full range formatting, structured paragraph editing, links and find/replace. Project-local named paragraph templates (up to 30, case-insensitive unique names) capture paragraph role, list depth, alignment, spacing, indentation and tab size, apply as independent copies to selected lines, support explicit replacement and deletion, and round-trip in project JSON and backups. Direct editing uses a formatted draft surface; heading/list structure is rendered semantically after Apply, not within the active editing field. No arbitrary pasted HTML, full Word-like editing of all compound blocks, linked global style updates, or exhaustive cross-browser/IME certification. Keep older-version backups; optional project field is rejected by older strict portable schemas.

## Automated evidence
91 unit tests (2 new), 37 browser journeys across seven suites, 252 responsive checks, typecheck/lint, production and standalone builds, pinned rollback/re-upgrade and demo passed. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/db7424bf5b4eae299191759c8ad7386cca7dfc0d) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52851696288) · [Marked preview](https://chatgpt.com/library?file_id=libfile_d23ecc4619608191bb917b0419f7e229&account_id=personal), 1,964,471 bytes, SHA-256 3aa64e084bcd16fb82cb9fe8acc548ae88fa47ed31d90aa36704cffa6b3b3e4a. M2-T 19/19, M2 family 39/39 verified release implementations (counts, not effort). User acceptance pending; M3 v0.1.0 remains gated.

Initial candidate runs failed at the direct canvas formatting interaction; the corrected scoped interaction and selection handlers passed the full CI run. Representative unit and browser journeys passed; no regression suite was skipped.

## Acceptance boundary
The automated suites use Chromium and synthetic projects. They exercise representative journeys and regression checks, not every control permutation, device, assistive technology, touch and IME combination. This does not claim feature-for-feature parity with Word or Canva. The full advanced mask uses bounded straight polygon geometry, not arbitrary SVG/Bezier or AI segmentation; wrapping uses the documented fallback for edited masks. External fonts are project-local and subject to documented file/size limits. Photo adjustments are non-destructive, not AI-powered background removal. No native print system or globally linked style editing is included. Actual application performance across devices is not certified by the existing quality budgets or preview file size. Keep previous compatible backups for rollback.

## User acceptance
Dev should open the marked real-app preview, create a blank or sample project, insert a text box, select Text > Edit text on canvas, format a range and apply. Use the inspector's Selected text formatting > Paragraph structure to save a named style and apply it to another paragraph. Confirm keyboard/mouse interactions, undo, reload, export, and the prior layout/media controls. Red/blue release markers are for the standalone preview only. Send any defects; M3 pilot v0.1.0 remains held until Dev accepts the scoped toolbox implementation and remaining limitations.
