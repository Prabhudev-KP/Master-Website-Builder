# M2 extension — visual compositing and user-reported fixes

Requested by Dev after v0.0.16, before M3. The builder should preserve responsive structured layout as the default while allowing a genuinely optional, independent free-to-move mode inspired by common office and design application use cases. Implement original controls, not a copy of either interface.

## Requirements

- Overlay text over text, image over text, text over image, and other supported block combinations. Position any supported element independently, including link, media, section, layout, and nested supported components. Keep logical ownership/reading order and stable IDs even when visual position changes.
- Layer order: bring forward, send backward, bring to front, send to back; group and ungroup, visual blending and isolated group composition. Do not confuse visual stack order with document/keyboard reading order. Honor hide, locks and undo.
- Wrap options: inline, square, behind text, in front of text, tight, through, top and bottom. Web layout is not Word pagination: inline/float/stack/overlay map naturally to CSS; tight and through around transparent shapes require distinct, tested behavior, not mislabeled square wrapping. Do not claim unsupported wrap behavior works. Keep readable text and accessible links; report geometry/collision limitations.
- Free-to-move toggles normal flow off for that element in its composition surface. Provide drag, numeric placement, keyboard nudging, size and stacking controls, including page and section contexts. Support bounded responsive placement and per-breakpoint alternatives, preserve normal responsive fallback rather than silently creating broken mobile pages. Validate coordinates, z-order and blend values, avoid arbitrary CSS/JS. Existing projects stay in flow until explicitly enabled.
- User bugs: media across new pages and non-selectable ready catalogue entries. Reproduce and verify in standalone and produced outputs. Project media is shared; insertion is page-specific.

## Implementation and gates

| Release | Work |
|---|---|
| v0.0.17 | Fix media destination, atomic insert into selected page, direct catalogue actions, new regression journey. |
| v0.0.18 | Core free positioning and visual stacking, actual draggable/persistent composition surface and export parity. |
| v0.0.19 | Text wrapping modes and transparent shape support; disclose browser-specific limitations. |
| v0.0.20 | Group blending, nested coverage, responsive positioning, snapping and precision refinements. |
| v0.0.21 | Full extension acceptance, clean checkout, regression and safe rollback; M2-T follows this review; M3 after M2-T acceptance. |

Version counts provisional. Each release must have unit/browser evidence, updated GitHub and Notion records, and a lightweight standalone preview. Retain all older versions and backups; no new provider, hosting or account requirements. Keep accessibility, mobile fallback, locks, media privacy, and selected-only output in scope.


**v0.0.21 verified:** [final automated acceptance report](M2-EXTENSION-ACCEPTANCE.md). M2-T starts at v0.0.22 after user review; M3 remains held.
