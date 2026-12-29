# Product requirements · v0.1 proposal

## Outcome

A developer building client sites should be able to reuse a proven design or feature without carrying the last client's content, dependencies or accounts into a new project. A site owner should be able to change tomorrow's menu price without breaking the layout. A platform maintainer should be able to publish a new variant without changing existing projects.

**Product boundary.** The studio creates projects. A project describes one site. The exporter creates a standalone deliverable. A site administration panel is an optional feature of that deliverable. The studio's own catalogue administration never ships to visitors.

## First release and success tests

Local-first, single creator, desktop editing with mobile preview. Pilot four presets (café, portfolio, landing page, static blog) and blank/custom. Deliver an editable backup, portable source and built static ZIP. Support a local basket and message handoff, with no claim that orders are accepted. Hosted accounts, payment processing, live URL capture, video inference, arbitrary code execution and collaborative editing are outside this release. Show future capabilities as planned, never as working checkboxes.

Proposed measures, collected in observed tests without default telemetry:

- Four of five first-time testers publish a preview-ready ZIP in 15 minutes using supplied content, without a developer.
- Reopening a backup on a clean device restores all pages, styles and assets. No data loss after refresh once save is confirmed.
- Every pilot export builds in a clean directory without the studio or private packages. Zero unselected feature modules or credentials in source and output.
- No horizontal overflow at 320, 390, 768 and 1440 CSS pixels. Keyboard users can complete the main flow. Check WCAG 2.2 AA manually and with automated tools.
- Record reference hardware. Target under 200 ms for ordinary insert/move feedback on a 100-block page and under 100 KB compressed first-party client JS for a basic static preset. Measure before revising.

## Journey and screen requirements

| ID | Screen | Behaviour | Failure or recovery |
| --- | --- | --- | --- |
| P01 | Projects | New, clone, reopen, import, rename, archive, restore. Show thumbnail, revision and last save. Clone structure alone by default. | Detect storage quota, private browsing failures and conflicting tabs. Offer backup and read-only recovery. |
| P02 | Start | Choose guided, custom mix, blank canvas or reference. Pick industry, subtype, visitor goal, locale, currency, brand and site name. Show sample pages before committing. | Back keeps choices. Changing subtype previews added and removed blocks, preserves edits and creates a restore point. |
| P03 | Feature store | Search a tree of categories, pages and capabilities. Show recommended, optional, required by, conflicts, provider costs, hosting and availability. Allow add/remove and explain each effect. | Block unresolved prerequisites. Offer compatible alternatives. No silent upgrades to paid services. |
| P04 | Design | Choose a starter layout separately from a theme. Set colours, font scale, spacing, radii, shadows, motion and light/dark tokens. Save as a reusable theme. | Warn on low contrast. Preview theme swap, preserve local overrides and offer per-field reset. |
| P05 | Studio | Left panel contains pages, layers, components and assets. Centre shows isolated preview with viewport controls. Right panel edits selected content, style, layout, interactions and accessibility. Top bar shows undo, redo, save, preview and export. | Reject invalid nesting with a reason. Keyboard and move buttons cover every drag operation. Show hidden nodes in layers. |
| P06 | Content | Define repeatable records such as menu items and posts. Add, edit, reorder, duplicate, archive and bind fields. Seed sample data clearly. | Validate slugs, prices and references. Confirm removal of bound data. Handle empty collections explicitly. |
| P07 | Review | Preview real routes, focus order, forms, reduced motion, empty/loading/error states and mobile widths. Show links, SEO, missing media, sample content and cost report. | Gate export on broken routes, unsafe settings, missing required fields or unavailable providers. Warnings link to the affected control. |
| P08 | Export | Choose backup, editable source, built ZIP or compatible deployment adapter. Show manifest, excluded options, setup steps and version diff. | Preserve last good build. On failure show actionable build errors. Deployment is separate and explicit. |
| P09 | Platform admin | Manage categories, variants, blocks, themes, feature rules, adapters, permissions, availability and versions. Draft, preview, test, approve, publish, retire and roll back. | Protect built-in security rules. Refuse hard deletion while referenced. Emergency disable unsafe versions and identify affected projects. |
| P10 | AI workspace | Select scope, preview redacted context, copy text or export JSON. Import suggested changes, inspect diff, apply or reject, undo. | Reject stale, invalid or privileged changes. Keep the manual workflow available without an AI connection. |
| P11 | Inspiration | Compare observed structure with proposed blocks, source evidence, confidence and unsupported behaviour. Approve selected sections into a new draft. | Keep original unchanged. Request missing evidence instead of guessing hidden screens or backend behaviour. |

## Editing contract

1. Every authored element has a stable ID, including logo, navigation link, button, image, heading and repeatable child. Drag within permitted slots, move across sections, duplicate with new IDs, group, lock, hide per breakpoint, delete or restore. Header and footer are movable shared components. Editing one shows affected pages and offers detach.
2. Default to grid, flex and normal document flow. Optional free positioning is limited to bounded artboards with accessible reading order and mobile fallback. Style precedence is theme → component → instance → breakpoint → state. Expose hover, focus, active, disabled and reduced-motion alternatives.
3. Interaction choices are typed actions such as navigate, open drawer, filter, add item and submit. Do not accept arbitrary scripts. Provider-controlled checkout fields expose only supported customisation. Preserve semantic landmarks and keyboard focus.
4. Save edits as reversible transactions. Undo an entire preset change or AI patch in one step. Allow named snapshots, reusable sections and project duplication without private assets. Warn before replacing externally modified generated files. Initial round trip uses the project backup, not arbitrary edits to exported code.

## Two acceptance journeys

**Restaurant operator.** Food → restaurant → dine-in menu. Add a ₹120 dish, edit image alt text, choose a compact mobile header. Preview with no cart. Turn on takeaway by message, add two dishes and verify ₹240 before handoff. Remove takeaway and confirm the menu survives. No payment script, user table or order endpoint remains.

**Designer.** Portfolio → photographer → gallery and contact link. Import only a reference's spacing and section order, replace all imagery, detach the project-page header, switch palette and undo. Export without an account. Later add a blog by composition without installing commerce.

## Additional recommendations

- **First release:** local backup reminders, reusable brand kits, image optimisation, alt text, accessible typography, SEO metadata, sitemap and broken-link checks. Support Unicode and test Kannada text at narrow widths.
- **Next:** side-by-side revision comparison, bilingual routes, client review links with expiry, reusable content models and a cost estimate before enabling providers.
- **Later:** team permissions, staging, domain management, plugin marketplace with review, migration assistant and visual regression snapshots. Avoid marketplace work until the internal plugin contract survives upgrades.

## Decisions to revisit

Assume personal use first, portable outputs and no mandatory recurring service. Before hosted use decide who owns tenant data, retention, backup recovery and provider spend. Before public release choose a repository license and review third-party redistribution terms. Before dynamic commerce select region, provider, tax and fulfilment rules with the operator. These decisions do not block the static proof.

## Approved additions

All 22 recommended features are now included in the [approved feature register](ADDONS.md), with milestone assignments and acceptance evidence. Their scope expands the roadmap without changing the first proof or making future provider accounts mandatory.

## Brand-first setup (approved 28 December 2026)

P02 and P04 now include a guided identity step before the visual editor. Choose an available starter, enter a brand name and optional tagline, and optionally upload a raster logo. Extract dominant colours locally from the processed logo, or derive a deterministic palette suggestion from the name. Offer independently editable accent, secondary, background and text colours, light/dark appearances, two typography choices, logo sizing, a live sample preview and a contrast warning. Reopening brand settings must preserve unrelated edited content. Existing explicitly edited logo and hero text should not be overwritten by a brand change. Show unavailable catalogue entries as planned. No external image lookup or AI account required.

## Design Style Engine (approved expansion)
The wizard introduces a design selection step between brand identity and colour configuration. Aesthetic styles control visual tokens, not business features. All 62 options must remain discoverable, but unfinished entries cannot be represented as functional. Global choices must preserve brand palette and content, while local component overrides take precedence. Style metadata and validated values must survive local storage, backup, portable context and static export. Long-term requirements include independent layout, colour and motion layers, user presets, custom/hybrid styles, responsive variants, locks, comparison, history, accessibility and performance checks, and admin registry management.


### P05 extension — A24 professional web editing toolbox (approved; planned)

A distinct contextual editor, rich text/typography, universal sizing and transforms, right-click commands, keyboard/touch alternatives, image editing, shapes/connectors/masks, multi-element operations, canvas rulers/guides, per-page backgrounds, tables/charts and drawing are core studio requirements. Use [A24/M2-T](ADVANCED-TOOLBOX.md) for precise supported semantics, feature-gap audit, version gates and export compatibility. Do not replicate a competitor interface or silently enable external services. M3 depends on M2-T acceptance.
