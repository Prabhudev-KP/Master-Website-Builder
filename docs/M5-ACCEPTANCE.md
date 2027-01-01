# M5 platform administration — scoped acceptance

## Scope

v0.3.4 records successful local draft saves, test/approval/publication, retirement/rollback, emergency disable/recovery, unused-draft removal, declarative manifest registration and independent migration copies. The audit panel filters actions, refreshes and exports the latest 200 validated metadata records as JSON. Only action, target ID, version, timestamp and optional source revision are stored; no project names/content, credentials, or enquiry destinations. Malformed history is not overwritten, and storage failures visibly warn after an otherwise successful mutation. Audit writes are best-effort and separate from IndexedDB/catalogue mutation; the device-local log is not tamper-evident, authenticated, durable across browser clearing or an authoritative multi-user record. No portable schema changes or external calls.

| Release | Acceptance gate | Evidence |
|---|---|---|
| v0.3.0 | Create a subtype and use it without changing code | Catalogue save/reload and starter browser journey |
| v0.3.1 | Validate, review and register supported capabilities only | Manifest dependency/conflict/permission tests and registration browser journey |
| v0.3.2 | Separate preview, test, approval, publish, retirement and rollback; preserve pins | Lifecycle tests, source ZIP/backup/snapshot round trips and browser rollout |
| v0.3.3 | Protect referenced releases and migrate as independent copy | Reference, stale source, disable/recovery and migration tests; browser original/copy inspection |
| v0.3.4 | Persist successful audit metadata, filter/export, recover from disabled release; preserve damaged audit | Bounded audit unit tests and standalone audit browser journey |

## Reproduce

`pnpm check`, `pnpm build`, `pnpm preview:html`, `pnpm test:browser`, `pnpm test:studio`, `pnpm test:storage`, `pnpm test:pages`, `pnpm test:design`, `pnpm test:preview`, `pnpm test:m2`, `pnpm demo`. Use a clean isolated Chromium profile; browser CI installs Chromium and builds the pinned rollback references.

## Boundaries and rollback

Keep project backups, catalogue and registry localStorage, and exported audit JSON separately before a downgrade. v0.3.3 does not append to the audit log; it leaves the new key untouched. Preserve prior records and do not overwrite corrupted storage. Older pre-v0.3.3 readers may reject disabled catalogue statuses. There is no external account, server authorization, executable plugin loader, production deployment or paid provider. The M3 staging/expanded pilot follow-ups remain deferred and real M4 inference remains unverified. M6 next: v0.4.0 inert HTML/prose reference intake, structure and source provenance; no imported script execution.

## Verified release evidence

144 unit tests (2 new), 55 browser journeys across seven suites (1 new), existing 260 responsive matrix checks plus Kannada preview checks, typecheck/lint, production and standalone builds, pinned rollback/re-upgrade and demo passed. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/d18f21394e01f97b7c24a464d18853216a63d1e7) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/53151345805) · [Marked preview](https://chatgpt.com/library?file_id=libfile_73660c39e6c48191a96db58068b21556&account_id=personal), 2,099,450 bytes, SHA-256 `4e492c59cbc17dd248864cbe6f79e4f09ec93ebbc964b5bcfc5ef244f2310df5`. M5 5/5 scoped local subversions verified; [acceptance report](M5-ACCEPTANCE.md). Next v0.4.0 M6 inert HTML/prose reference intake, structure detection and source provenance. Rollback code baseline v0.3.3; export audit and preserve local catalogue, plugin registry and project backups before downgrade. M3 external gates and M4 actual model inference remain open.
