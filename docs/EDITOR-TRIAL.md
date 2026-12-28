# M1.4 editor trial · decision open

Trialed the MIT-licensed Puck 0.24.3 in a React 19.3.1/Vite 8.4.6 app. Puck's slots model nested header/logo/navigation and menu/items. The editor is loaded only in the studio and does not ship to the static visitor outputs.

![Editor trial with synthetic café](evidence/m1-editor-lab.png)

## Evidence observed

| Criterion | Result | Evidence |
|---|---|---|
| Nested slots render | Pass | Header logo, navigation and menu items present in sandboxed editor preview. |
| Independently edit nested fields | Pass | Browser changed logo and menu item names, observed updated canvas. |
| Pointer sibling movement | Pass | Browser reordered two menu items using the outline and confirmed canvas order. |
| Keyboard-only reordering | Not passed | Focused first outline item, pressed Space, ArrowDown, Space; order remained unchanged. Need deterministic alternative move controls. |
| Undo/redo | Not passed | Native Undo/Redo became enabled after editing a nested field and reordering items, but the canvas did not restore previous values/order in the tested sequences. Root cause not yet established. |
| Mobile viewport | Pass for preview | 390px viewport rendered without page overflow. Per-field breakpoint overrides and responsive header positioning remain unverified. |
| JSON and duplicate IDs | Pass for trial | Adapter validates nested slot types and rejects duplicate identifiers; round-trip unit test. |
| Persistence | Pass for trial | LocalStorage save and reload restore nested changes and ordering. Production IndexedDB, revision locking and backup/recovery remain M2 work. |
| Portable project model | Open | Trial document is separate from the production schema. No editor-to-export round trip yet. |
| Bundle and offline | Partial | Build succeeded; main studio bundle ~890KB minified / 258KB gzip, with vendor warnings. Using no-external stylesheet; generated visitor bundles remain independent. |

The current app is a preliminary single-project editor, not a pilot release. Do not claim Puck is approved until these gates pass. Next compare a thin controlled command/history adapter and explicit keyboard move controls against the same nested tests. If the adapter cannot meet the contract without fragile internals, evaluate dnd-kit/custom inspector and GrapesJS with identical fixtures. Retain the portable schema regardless of editor choice.

Run `pnpm build`, `pnpm exec playwright install chromium`, and `pnpm test:studio`. The successful browser checks are automated; two known incomplete checks are marked TODO in the test suite. UI is for experimentation only and does not publish websites or run arbitrary code.

## v0.0.2 follow-up

Retain Puck provisionally for M2. The controlled snapshot history clones validated data and remounts Puck on commands; the app exposes explicit keyboard-operable sibling move controls. The browser suite now verifies undo/redo of a nested field, pointer and keyboard movement, undo of a move, mobile header stack override, reload, logo import, branding updates and mobile dashboard width. Native Puck history remains disabled. Shared header instances, general breakpoint styles and the portable schema bridge are still open. No alternative editor trial is necessary at this stage because the targeted command comparison passed, but reassess when portable integration is tested.
