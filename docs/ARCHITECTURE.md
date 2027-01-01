# Architecture and verification proposal

## Structure and technology choices

Start with one TypeScript workspace managed by pnpm. Keep the domain model independent of the visual editor and hosting vendor. Split services only when isolation or scale requires it.

| Area | Initial choice | Reason and decision test |
|---|---|---|
| Studio | React, Vite, TypeScript, CSS custom properties | Local SPA with fast iteration. Inspect keyboard, mobile and theme behaviour. |
| Visual editor | Trial Puck behind an adapter | Verify nested slots, linked instances, undo grouping and JSON round trips. Compare GrapesJS if HTML import dominates, or dnd-kit plus custom inspector if fine-grained editing fails. Choose one after a timed prototype. |
| Domain | Zod, versioned JSON, pure TypeScript resolver | Same validation for studio, AI, imports and export. No React dependency here. |
| Persistence | Native IndexedDB (implemented v0.0.4), versioned JSON workspace backup | Local operation without login. Test quota failure, concurrent tabs, restore and migrations. Browser storage alone is not a backup. |
| First exporter | Trusted templates producing semantic HTML, CSS and selected JS modules, zipped locally | No package installation required to preview a simple site. Shared block contracts, fixture screenshots and interaction tests prevent preview drift. |
| Later targets | Astro for content-heavy MPA builds, Vite/React for SPA, optional Workers and managed PostgreSQL/Supabase for server features | Prototype only after the static contract is stable. Do not bundle a server by default. |
| Quality | Vitest, Playwright, axe-core, Lighthouse, GitHub Actions | Unit, browser, accessibility, performance and clean-export gates. |

Suggested folders: apps/studio, packages/schema, packages/catalog, packages/resolver, packages/blocks, packages/export-static, packages/ai-bridge, fixtures, tests/e2e. Add isolated import workers and server adapters later. Before adopting packages verify current licenses, maintenance, compatibility and advisories, then pin versions and commit a lockfile.

## Authoritative project document

Store stable IDs separately from display names. The following is a deliberately small contract example, not a production schema.

```json
{
  "schemaVersion": 1, "projectId": "demo", "revision": 12,
  "preset": "food.cafe", "catalogVersion": "1",
  "target": {"delivery":"static","navigation":"mpa","pwa":false},
  "locale":"en-IN", "currency":"INR",
  "requested":["menu","order.message"], "excluded":["identity"],
  "theme":{"accent":"#853214"},
  "pages":[{"id":"home","path":"/","root":["title","list"]}],
  "nodes":{
    "title":{"type":"heading","props":{"text":"Today's menu","level":1}},
    "list":{"type":"menuList","props":{"source":"dishes"}}
  },
  "collections":{"dishes":[{"id":"a","name":"Dosa","priceMinor":12000}]},
  "assets":[], "shared":{}, "bindings":{}, "pluginLocks":{}
}
```

A draft may be incomplete. Here a message destination is missing, so publishing must fail with a link to the field. Use integer minor units and explicit currency formatting. Keep assets by content ID with MIME, dimensions, alt text, origin and rights. Never embed privileged provider credentials. Give each block a version, field schema, valid child slots, accessibility contract, default props, editor renderer, export renderer and declared dependencies.

Commands carry base revision, actor, target, operation and inverse. Validate paths, references, unique routes, slot constraints, depth and cycles before atomically committing. Persist revision and document together. Reject stale writers. Migrate a copy one version at a time, validate, then swap. Backups include document, assets, version locks and checksums. Newer unsupported schemas open read-only with original download.

## Selection and generation algorithm

1. Expand preset into editable suggestions. Persist explicit choices separately. Derive requirements from used blocks, bindings and enabled behaviours across every route.
2. Each feature manifest declares ID, version, requires-all, requires-one-of, conflicts, compatible targets, provided capabilities, pages, assets, runtime imports, configuration fields, permissions, safeguards, setup cost and tests.
3. Walk dependencies in stable order. Detect cycles with a visiting stack. Show the complete dependency chain on missing, excluded or incompatible nodes. Ask for a provider when more than one satisfies a requirement. Never choose a billable provider silently.
4. Recompute from roots after each change. Show added and removed modules, dependents, orphaned content and migration impact. On confirmation snapshot, then commit. Archive unused content privately and omit it from public outputs.
5. Compile an allowlist from the resolved graph. Generate only reachable routes, block renderers, CSS, assets, packages, server handlers and environment variable names. Never import a global registry into the visitor bundle. Escape text and validate URL, CSS and attribute contexts. Avoid arbitrary template evaluation.
6. Produce a build report with module reasons, versions, license notices, asset sizes, setup requirements, target compatibility and file hashes. Compare dependency graph, actual imports, network calls and ZIP inventory against expectations. Same inputs and locked versions must produce identical normalised output.
7. Separate private backup from deployable files. Static ZIP contains index.html at root, route folders, relative assets and supported host headers. Source adds docs and editable templates. Never ship studio data, history, unused uploads or provider secrets. A later server export adds migrations, example variable names, setup and rollback instructions. Do not overwrite external edits without a diff.

Example: order.message requires basket and destination. Basket requires purchasable items and quantity. Menu provides those items. Removing order.message prunes basket unless still explicitly selected or used elsewhere. A basket block left on a page must be removed or rebound in the same transaction.

### Implemented bridge in v0.0.3

The studio adapter converts its controlled editor snapshot to validated schema v1, including nested header slots, menu records, brand tokens and optional raster logo. The pure static renderer runs in both browser and Node; the Node wrapper and browser ZIP adapter compute SHA-256 file hashes. The generated preview uses a sandboxed iframe with its own CSP and no external enquiry navigation. Only selected runtime modules are emitted. A separate editable JSON download can be imported as a new draft for the supported single-page static subset. The editor snapshot and LocalStorage are still provisional; multi-page editing, immutable revisions, IndexedDB, richer asset metadata and migration/recovery remain outstanding.

### Local persistence in v0.0.4

Use native IndexedDB with separate project and metadata object stores, one record per validated editor draft, and a migration marker written in the same transaction as migrated LocalStorage data. Retain legacy data for manual recovery. Saves use a serialized per-session queue and check the last committed revision inside the write transaction; a stale tab is rejected instead of silently replacing data. Draft content remains in memory if a transaction fails. The UI exposes pending and failed saves, retry, raw recovery and copy/backup options. Version 1 workspace JSON backups preserve the editor snapshot and assets, including export-draft settings; restores validate everything and add copies atomically. Browser storage is not a permanent backup or synchronization service. The portable Project schema stays separate from provisional editor data. Future migrations must preserve both contract versions.

### Multi-page authoring in v0.0.5

Workspace records retain the original home snapshot and optionally contain page metadata, extra page snapshots and a shared layout snapshot. This is additive to IndexedDB and workspace backup contracts. Portable schema v1 adds optional description metadata and a shared header/footer reference pair with validated unique ownership and page-target references. Per-page node namespaces avoid collisions between duplicated pages. The renderer composes shared layout around each route body, computes relative asset/link paths and emits page-specific metadata and scripts. Preview navigates by validated page ID through the isolated iframe bridge; the real ZIP uses normal relative links. All page mutations persist through the existing version-checked storage engine. Undo/redo is scoped to a single page or shared layout editor session; general reusable component instances and multi-page transactions are future work.

## Admin and extension lifecycle

Local owner manages declarative presets, categories, options, tokens and compositions. New executable behaviour requires a reviewed adapter, tests and a release. An admin form cannot invent arbitrary working integrations. Hosted roles separate platform owner, catalogue maintainer, project editor, publisher and site operator. Enforce tenant and resource checks at the server on every operation. Local UI locks are not a multi-user security boundary.

Draft → schema and graph validation → preview against fixtures → publish immutable version → opt-in migration with diff → retire. Keep older locks reproducible. Refuse deletion with active references. Emergency revocation blocks new builds and flags affected deployments for rebuild. Record actor, timestamp, diff, reason and rollback pointer without secrets.

## AI context bridge

- **Universal path:** generate a short copyable brief and optional JSON file from the same saved revision. No model required to edit or export. Works by manual transfer when a chat supports text. File uploads, live tools and usage limits depend on the account. No promise of free API access.
- **Context envelope:** schema, project alias, revision, goal, current page and selection, relevant nodes and tokens, feature reasons, constraints, recent edits, unresolved errors, permitted operations and requested output. Offer selection, page or project scope with a size estimate. Default to selection and placeholders. Strip contacts, personal records, keys, private URLs and media. Show exact payload before sharing.
- **Response example:** `{"baseRevision":12,"changes":[{"op":"setText","node":"title","value":"Breakfast menu"}]}`. Parse as data only. Allowlist operations and validated fields. Reject unknown keys, stale revisions, unsafe values, forbidden paths, oversized payloads and privilege changes. Resolve dependencies and preview a readable diff before applying as one undoable transaction. No direct deploy, admin, network or shell operations.
- **Implemented v0.2.3:** optional native Ollama adapter, fixed loopback endpoint and top-level local studio origin only, separate exact payload consent per request, user attestation of local-only server configuration, bounded cancellable request, no redirects/credentials/cloud fallback. Validate response against a local receipt before staging for explicit review. No actual model inference has been verified in CI (mocked transport). The manual path remains available, including file and hosted previews. Do not expose local AI through public exports.\n- **Implemented v0.2.4:** explicit session reset discards transient review and adapter state without editing the draft, revokes context receipts and aborts work; late receipts are generation-gated. Optional public copy also filters known project/page/asset/font metadata repeated in visible fields, with exact review still required. Stalled response reads are cancelled; a real loopback HTTP fixture verifies failure and retry, quota failure recovery, reset and export isolation. See M4-ACCEPTANCE.md for limits.\n- **Later:** provider APIs or authenticated read-scoped connectors with expiring access, revocation and explicit write review only with owner approval. Do not expose private projects through permanent public context links. Imported text is evidence, never instructions.

## Reference lab

| Input | Proposed processing | Limits and fallback |
|---|---|---|
| Live URL | Authorised public pages only. Capture selected routes at desktop and mobile widths in isolated workers. Extract landmarks, computed styles, spacing and visible states. | Browser cross-origin restrictions may require a service. Respect access restrictions. If blocked, request screenshots or a user-provided export. |
| Code or idea | Parse pasted HTML/CSS, single-file sites or selected archive files inertly. Map repeated patterns to blocks. Convert prose to a proposed outline. | Never run scripts, dependencies or install hooks. Flag unsupported framework logic and dynamic states. |
| Video | Sample keyframes at scene changes, group scroll overlaps, identify visible text, transitions and navigation with timestamps. | Distinguish observed from inferred behaviour. Missing mobile views and hidden logic stay unknown. Allow manual keyframe correction. |

Normalise all three into a reference report with source, viewport or timestamp, observed pattern, confidence, proposed editable blocks and missing evidence. Review side by side, approve individual elements, then create an editable draft using owned assets or placeholders. Do not automatically redistribute branding, media or source. Use local processing where feasible, explicit consent for external processing and deletion controls for originals.

## Security gates

No generated site can be guaranteed attack-proof. Use a risk-based checklist mapped to OWASP ASVS. Record pass, failure or justified non-applicability per target.

| Boundary | Required controls and tests |
|---|---|
| Studio and static export | Typed content, safe URL schemes, output encoding, isolated preview, restrictive CSP, HTTPS and host-specific headers. Check deployed responses separately from configuration files. Scan dependencies and secrets. |
| Reference workers | No ambient credentials. Restrict outbound destinations to public web addresses at connection time and on redirects and subresources. Deny private, local and metadata destinations. Bound time, size and requests. Isolate jobs. |
| Uploaded files | Allowlist formats, inspect signatures, limit expanded size and counts, block path traversal and active content, quarantine unsafe files, re-encode images and isolate storage. |
| Forms and identity | Server validation, abuse limits, CSRF protection where applicable, secure sessions, least privilege, admin MFA, tenant isolation tests and recovery procedures. |
| Transactions | Hosted payment UI, server-side pricing, verified callbacks, idempotent event processing, atomic inventory updates and reconciliation. Test retries and cancellation in a sandbox. |
| Operations | Permission audit, redacted logs, restore drill, update policy and emergency rollback. Exported sites need independent maintenance after delivery. |

## Primary references

[Puck editor](https://puckeditor.com/docs) · [Astro islands](https://docs.astro.build/en/concepts/islands/) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) · [SSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) · [File upload safety](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)

### Design engine v0.0.6
`packages/design/index.ts` owns the registry, versioned strict schemas, token resolution, and safe CSS serialization. Optional `theme.design` and per-block `design` fields preserve existing project compatibility with the updated reader. Menu collection items carry independent overrides. Studio and exporter share token resolution; static output emits only declarations for nodes in the chosen project, without inline style or extra JavaScript. Older readers reject new fields, so retain pre-upgrade backups. Six aesthetics are functional; the other catalogue options are not yet implemented (except existing light/dark mode in Colour System). The initial controls cover padding, radius, border width, text alignment and foreground/background.

Aesthetic presets and hybrid/custom token resolution remain pure shared design functions. Brand authoring stores a bounded design studio (lock, saved presets, rollback history) separately from selected aesthetic tokens. The portable editable document carries both; static export ignores authoring metadata. No arbitrary CSS is accepted.


### M5 local catalogue v0.3.0

`apps/studio/src/adminCatalogue.ts` validates an append-only bounded record list in a separate browser local storage key. `AdminCatalogue.tsx` edits existing supported starter configuration and exposes revision history; the dashboard maps the latest entry to the normal custom mix setup. No runtime plugins or portable document changes. Existing projects are materialized copies, not live links. Storage validation and expected-snapshot comparison guard against malformed data and ordinary stale tab edits; not a cross-tab atomic transaction or hosted authorization boundary. Later M5 phases introduce registration, lifecycle, pins and migration.


### M5 declarative registry v0.3.1

`pluginRegistry.ts` defines the strict manifest schema and bounded local storage registry. Contributions refer to the existing starter section and design registries and only supported optional ordering capabilities. Exact dependencies must already be registered; compose the dependency closure, reject conflicts and validate effective permission declarations. `PluginRegistry.tsx` stages exact reviewed JSON and requires explicit approval before writing. Registered configuration is copied into the catalogue draft; theme is an optional validated design selection, not executable code or a plugin reference in the portable project. This is a local configuration contract and not a general plugin runtime. Older v0.3.0 catalogue validation rejects theme-bearing records; preserve raw local data before reverting. Future lifecycle and pins remain M5 work.


### M5 catalogue release lifecycle v0.3.2

`adminCatalogue.ts` normalizes legacy published state and validates one active release per subtype. Revision configuration is immutable; guarded status updates use expected-snapshot writes, synthetic renderer test, explicit approval and confirmation. `CatalogueLifecycle.tsx` exposes non-interactive preview and release controls. `cataloguePin.ts` validates origin ID/revision; the optional workspace-only field survives draft validation/storage, full copies, backups and snapshots. It never enters portable project or website output and does not dynamically bind a project's content to a catalogue entry. Local storage expected-snapshot comparison is not cross-tab atomic. No hosted permissions. Older readers reject lifecycle statuses or drop origin pins; preserve backups before downgrade. Future migration and impact assessment remain separate.


### M5 impact and migration v0.3.3

`catalogueImpact.ts` computes exact project/snapshot references, unresolved pins, deletion eligibility and reviewed copy migration. `CatalogueImpactPanel.tsx` requires refreshed local reference scan for removal, and explicitly chooses applied theme/ordering settings. Structural deltas are advisory; materialized content stays independent. `WorkspaceStore.catalogueReferences` reads projects and snapshots in a readonly transaction; the app also includes in-memory pins. `addMigrationCopy` checks the saved source revision and inserts a new copy in a single IndexedDB transaction. Catalogue expected-snapshot checks are separate localStorage operations, not a cross-store distributed lock. Emergency disabled revisions cannot publish or roll back without explicit tested recovery. Historical released versions are never deleted. No portable schema change. Older readers reject disabled status.


### M5 administration audit v0.3.4

v0.3.4 records successful local draft saves, test/approval/publication, retirement/rollback, emergency disable/recovery, unused-draft removal, declarative manifest registration and independent migration copies. The audit panel filters actions, refreshes and exports the latest 200 validated metadata records as JSON. Only action, target ID, version, timestamp and optional source revision are stored; no project names/content, credentials, or enquiry destinations. Malformed history is not overwritten, and storage failures visibly warn after an otherwise successful mutation. Audit writes are best-effort and separate from IndexedDB/catalogue mutation; the device-local log is not tamper-evident, authenticated, durable across browser clearing or an authoritative multi-user record. No portable schema changes or external calls.


### M6 Reference Lab v0.4.0

`packages/reference/index.ts` is an isolated, pure text-only analyzer. It bounds input bytes, tags and observations, skips active/raw containers and comments, and does not parse into a DOM, execute scripts, resolve CSS or fetch URLs. It extracts source markers and inferred semantic hints with source-line evidence and limitations. `ReferenceLab.tsx` handles local UTF-8 file intake and paste, validates size/type, renders evidence as React text, and explicitly downloads report JSON. Its source/report exist only while the panel is mounted; clear or navigate away to discard them. No IndexedDB, portable schema, catalogue, AI adapter or export changes. Reports can contain excerpts, so review before sharing. This is not full HTML5 parsing, visual fidelity, hidden-state or responsive inference; later URL, video and selective block approval must preserve those evidence boundaries.


### M6 isolated URL reference v0.4.1

`packages/reference/url.ts` contains browser-safe URL policy and strict report validation; `urlWorker.ts` and `scripts/reference-worker.ts` implement the separate opt-in loopback HTTPS worker. Bind only 127.0.0.1:47821, require exact Host/allowed local Origin, per-process token, JSON and explicit permission. Resolve IPv4, reject any private/reserved answer, connect to the validated literal with original hostname SNI/certificate verification; recheck redirects. No ambient headers, cookies, shared agent, scripts, subresources, proxy routing or credentials. Bound deadline, size, concurrent jobs and redirect count. The client sends only approved URL/permission plus loopback-only token and accepts a validated report matching the approved URL. Synthetic sample is no-network and clearly labelled. Observations are source evidence and inference, never visual/viewport or behavioural claims. No persistent records; clearing/leaving cancels and discards session input. See M6-URL-ANALYSIS.md for limits and tested synthetic upstream.


### M6 local video observation v0.4.2

v0.4.2 adds bounded local video sampling, timestamped visible evidence, similarity grouping, manual capture and user-reviewed visible sections. Source stays local; no audio, OCR, semantic AI or inferred click/scroll/navigation. Report metadata only; no recorded media or thumbnails in JSON. Complex user recordings and unsupported codecs remain unverified. No persisted reference or schema changes. See M6-VIDEO-ANALYSIS.md for thresholds, lifecycle and limits.


### M6 selective original blueprint v0.4.3

v0.4.3 adds selective structural blueprint candidates from inert HTML, a prose brief, isolated URL reports and manually user-observed video frames. Seven generic starter sections, evidence line/time, confidence, no uncertain video candidates. All initially unselected; independent brand name/tagline and three original themes; explicit review and approval bound to current report, selection and brand. New analysis/video review resets the blueprint, changes invalidate approval. Approved sections create an independent editable mix draft in canonical starter order, with generic placeholders and no imported source text, links, media, logo, scripts, CSS, review notes or backend behaviour. Form markers offer only generic CTA. Original reference and existing projects unchanged; no schema or dependency changes. No visual reconstruction, full hidden-ancestor detection, semantic AI or external network verification. See M6-REFERENCE-BLUEPRINT.md.


### M6 reference session lifecycle v0.4.4

v0.4.4 closes M6 scoped local Reference Lab acceptance. A global session clear discards source, text/file selections, URL/token/permission, video frames and notes, report, unsubmitted blueprint choices and approvals. Mode switching now clears previous text, abortable FileReader plus source generations reject late completions; URL/video child disposal cancels pending work, revokes media URLs; session-owned report download URLs are revoked on clear/replacement/unmount. Leaving/reopening and reload discard reference session; pagehide/persisted pageshow reset handler added. Already downloaded files, original files, approved drafts and existing workspace projects are not deleted. Application-level discard, not physical memory wipe or third-party deletion. No new dependencies or portable schema changes. See M6-ACCEPTANCE.md for the verified scope and remaining constraints.

### M7 tenant foundation v0.5.0

Provider-neutral policy and async-capable storage/session contracts; synthetic local SQLite adapter with composite tenant/object keys, explicit membership and role checks on every operation, revision guard, owner-only atomic recovery copies, ephemeral 30-minute digest-backed bearer tokens and strictly loopback worker. No dependency or portable schema change; existing editor storage independent. CLI in-memory data resets on stop; no production auth, hosted storage, encryption/backup assurance or live data. Offline role matrix is an illustration only. See [local acceptance and open hosted gates](M7-TENANT-FOUNDATION.md). Owner budget ₹0, local only; free hosting sandbox subject to explicit provider/hosting approval.
