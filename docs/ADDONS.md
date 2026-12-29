# Approved additional features

Approved by Dev on 28 December 2026. These are part of the product scope. Their individual delivery is still gated by the roadmap. Track each ID in code, tests and the release record.

| ID | Feature | Milestone | Acceptance evidence |
|---|---|---|---|
| A01 | Automatic saving | M2 | Refresh restores confirmed revision; failed write shows recovery. |
| A02 | Undo/redo | M2 | Compound operations undo and redo as a single transaction. |
| A03 | Backup/restore | M2 | Clean profile restores document, media and locks; corrupt archive rejected. |
| A04 | Dependency engine | M1–M5 | Explain inclusions, reject conflicts and remove orphan dependencies. |
| A05 | Reusable component library | M2 | Save, insert, detach and update a section across projects without private content. |
| A06 | Responsive device simulator | M2–M3 | Test 320, 390, 768 and 1440px with per-device overrides. |
| A07 | Standalone source export | M1–M3 | Clean independent build or static serve without the studio. |
| A08 | Automatic version tracking | M1–M5 | Versioned schema, catalogue and releases; deterministic manifest and migration history. |
| A09 | SEO | M3 | Unique route metadata, semantic headings, sitemap and canonical configuration. |
| A10 | Image optimisation | M3 | Size limits, safe re-encoding, dimensions, alt text and responsive variants. |
| A11 | Brand kits | M2 | Reapply tokens and reusable approved media with instance overrides. |
| A12 | Website cloning | M2 | New project IDs, no carried secrets or personal data by default. |
| A13 | GitHub integration | M3 onward | Opt-in target repository, diff, user-approved push and no leaked credentials. |
| A14 | Cloudflare deployment | M3 onward | Staging deploy and rollback; verify actual headers and route handling. |
| A15 | Visual version comparison | M3 onward | Compare route/viewport snapshots and document changes before restore. |
| A16 | Multilingual support | M3–M8 | Locale routes, Unicode Kannada fixtures, language metadata and fallback. |
| A17 | Cost estimator | M3–M7 | Show dated assumptions, paid provider prerequisites and estimated recurring cost before selection. |
| A18 | Client preview links | M7 | Access-scoped, expiring, revocable links with no private editor data. |
| A19 | Plugin marketplace | M8+ | Reviewed versions, license checks, permissions, revocation and rollback. |
| A20 | Team collaboration | M7+ | Tenant isolation, roles, conflict handling and audit trail. |
| A21 | Local AI | M4 onward | Opt-in offline adapter with the same validated change contract. |
| A22 | Domain management | M7+ | Verified ownership, DNS/TLS setup guidance and rollback. |

The initial build proves A04, A07 and A08 in a limited static scope. It does not advertise the full list as implemented.

A11 now starts during the project creation flow. Logo import, brand name and tagline, suggested palette, appearance, typography, logo size, live preview, saved brand settings and revision-independent edits are included in the M2 scope. An independent reusable brand-kit library remains planned.

### A23 — Universal Design Style Engine (approved)

The complete 62-entry style catalogue has four independently evolving dimensions: 29 aesthetics, 14 layouts, 10 colour/lighting themes and 9 interaction/motion systems. The approved wizard position is after Brand Identity and before Colour System. The engine must preserve content and brand palette when changing the aesthetic. The original style remains available.

- v0.0.6: typed aesthetic registry, six functional designs, intensity, category recommendation, live brand sample, component overrides, reusable Feature/Testimonial/FAQ/CTA blocks, portable JSON and selected-only static CSS.
- v0.0.7: remaining aesthetic implementations, custom and hybrid styles, style lock, presets, comparison and style rollback.
- v0.0.8: layout and colour engines, per-breakpoint overrides, accessibility and performance guardrails.
- v0.0.9+: optional interaction/motion, reduced-motion support, advanced 3D/WebGL, data visualization, admin-managed registry with reviewed plugin validation.
- Existing light/dark mode is handled by Colour System. Remaining entries are explicitly marked planned until their behaviour is implemented and tested.

### A24 — Advanced Editing Toolbox (approved 29 December 2026)

Core milestone M2-T, after v0.0.21 and before M3. [Full feature inventory, existing/partial/missing analysis, release plan and acceptance contract](ADVANCED-TOOLBOX.md). Includes contextual editing, universal resizing/transform, right-click menu and keyboard commands, rich text and effects, image adjustments/crop/masking, shapes and connectors, multi-selection/format painter, rulers/guides, per-page backgrounds, tables/charts and drawing. Original distinct interface; reuse existing layer and wrap tools. Proposed v0.0.22–v0.0.39; none of the new versions implemented yet.
