# M2 visual studio exit review — v0.0.16

Date: 29 December 2026. Scope: local-first visual studio on the existing static MPA target. This is an engineering milestone/release candidate, not a production launch or full PRD sign-off.

## Acceptance checklist

| Gate | Verification |
|---|---|
| P01 Projects / A01 autosave | Create all starters, reopen after refresh, duplicate/rename/archive/restore, revision checks, legacy migration, conflicting tab and simulated quota failure, raw recovery. |
| A03 backup/restore | Clean profile restores workspace including pages, media, nested groups, visibility/locks, export preferences and section links. Separate reusable-library backup restores linked templates and brand kits. Invalid backup rejected. |
| P04 design / A23 | 29 aesthetics, 14 layouts, 10 lighting themes; independent brand tokens, responsive overrides, saved styles and bounded motion/reduced motion. 62 catalogue categories: 55 ready, one partial, six planned. |
| P05 editor / A02 | Pointer and keyboard reorder, cross-slot keyboard moves, grouping, lock/visibility, invalid nesting, stable IDs, session transaction history, shared-header edit/undo/redo, shared-layout detach. |
| P06 content | Edit menu items and prices, reorder, duplicate via editor, hide/show records, empty menu state, image alt/caption and CTA destinations. General post schema and arbitrary collection binding are deferred. |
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

Verification results pending CI; do not mark complete until all tests pass.
