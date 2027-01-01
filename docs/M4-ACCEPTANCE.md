# M4 acceptance report — v0.2.4 · 1 January 2027

**Disposition:** 5/5 scoped automated gates verified. Live Ollama inference remains separately unverified. Not a production security certification, comprehensive PII detector, or approval for cloud, paid services, hosting or deployment.

| Release | Acceptance gate | Evidence |
|---|---|---|
| v0.2.0 | Redacted, scoped text/JSON and explicit consent | Passed: structure-only default, exact review, no network in manual use; CI 53105614920 |
| v0.2.1 | Strict typed suggestion validation | Passed: unknown/stale/cross-scope, locks, duplicate/forbidden keys and unsupported operations; CI 53106580616 |
| v0.2.2 | Explicit review, selective atomic application and undo/redo | Passed: before/after, reject/no-op, revalidate, one editor transaction, save/reload; CI 53107269575 |
| v0.2.3 | Optional local adapter, cost/privacy controls and manual fallback | Passed mock transport; actual inference not verified; CI 53108199935 |
| v0.2.4 | AI bridge acceptance and recovery | Passed: local HTTP fixture, privacy canaries, cancellation/timeout, revoke/replay, failed-save recovery and export isolation; CI 53111897755 |

## Scope and evidence

v0.2.4 hardens the M4 release and validates the automated acceptance gate. Reset AI session revokes all context receipts, discards unsubmitted suggestions and local adapter state, cancels active local work, and preserves saved/unsaved website edits and editor undo history. A session generation guard prevents late copy receipts from reviving revoked approvals. Optional public copy now also omits fields matching known brand/project/page names, taglines, route/SEO metadata, destination, asset/font metadata or identifiers from the explicit protected list (exact match or substring for values at least four characters). This is conservative field-level filtering, not comprehensive PII detection. The response reader explicitly cancels on timeout or user cancellation even if a body stalls. The new acceptance tests cover synthetic privacy canaries, receipt eviction/replay/reset, cancellation and fake-clock timeout, source archive and backup recovery, and generated export isolation. New end-to-end coverage uses a real loopback HTTP fixture (not route interception, not actual inference), unavailable model response and renewed consent, reviewed AI commit with simulated quota failure and backup/retry, reset while a response is stalled, revoked context replay and saved reload/export. No model downloaded, live cloud provider, account, payment or deployment enabled; no portable schema change.

125 unit tests (5 new), 50 browser journeys across seven suites (1 new), existing 260 responsive matrix checks plus Kannada preview checks, typecheck/lint, production and standalone builds, pinned rollback/re-upgrade and demo passed. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/2557dfd3f8d84fb5568e4a8ee94947084027584e) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/53111897755) · [Marked preview](https://chatgpt.com/library?file_id=libfile_8359c4a1d9b88191968c0d550914d431&account_id=personal), 2,063,368 bytes, SHA-256 `03c36b7bcccbfc627f7144f64055f23961e216fa85260f654a21fbe58f25d9b8`. M4 5/5 scoped automated gates verified; actual Ollama model inference remains pending an installed, user-controlled model. No cloud provider or deployment approved. See [M4 acceptance report](https://github.com/Prabhudev-KP/Master-Website-Builder/blob/main/docs/M4-ACCEPTANCE.md). Next planned M5 v0.3.0 versioned catalogue and administrator workspace, subject to M3 previously deferred external gates and no production-readiness claim. Rollback: v0.2.3; portable schema unchanged.

## Open external checks

- On an owner-controlled device with a locally installed model and local-only Ollama configuration, run the studio top-level on localhost. Confirm exact request approval, valid model output, manual review, application, retry/cancellation and no cloud traffic. Record model/version, environment and outcomes; model quality/performance depend on the device.
- No external provider or paid service was enabled; cloud credentials and hosted multi-tenant authorization remain outside M4.
- User-reviewed optional copy may still contain unidentified private material. Never share unreviewed payloads.
- Browser local persistence and session-based undo are not permanent backup. Keep private editable source backups.
- Keep M3's previously deferred external gates open in M3-PILOT-ACCEPTANCE.md. No full production sign-off.

## Next planned phase

M5 v0.3.0: versioned category/subtype/preset catalogue and administrator workspace. Do not automatically deploy, install models or create accounts. Preserve rollback and existing projects.
