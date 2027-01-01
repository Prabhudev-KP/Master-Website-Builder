# M6 · v0.4.4 reference acceptance and deletion lifecycle — verified

## Scope
M6 concludes the scoped local Reference Lab (P11), not an automated website copier. v0.4.0 inert HTML/prose, v0.4.1 isolated public HTTPS worker, v0.4.2 bounded local video, v0.4.3 user-approved structural blueprint and v0.4.4 data lifecycle. Existing M3 external and M4 live model-inference gates remain deferred/unverified. No production hosting, payment, account, external provider or schema changes.

## Application-level deletion
The new Clear reference session button discards locally held source text/file selection, URL and worker token, video source/frames/thumbnails, report, review, unsaved blueprint brand/theme/selections and approval. Switching input modes also discards the previous source instead of preserving pasted text; leaving the lab unmounts session content, and pagehide / persisted pageshow reset the session. Text file reading uses abortable FileReader with a generation fence, and child session callbacks are fenced when clearing or replacing source. Remounting URL/video panels cancels active work and revokes video object URLs. Report downloads use session-owned object URLs, revoked immediately when the source/report is cleared/replaced or the panel unmounts (otherwise after 30 s). Pending report downloads may be interrupted by a clear; already downloaded files and user originals are not deleted. Approved independent drafts persist normally and contain no imported reference material. This is application-level discard, not forensic memory wiping, deletion from original disk, browser history/downloads, backups, external sites or third-party server logs.

## Milestone acceptance matrix
| Gate | Evidence |
|---|---|
| HTML/prose inert and bounded | Prior scanner tests, browser upload/paste, no script or resource requests; four-input selected-only acceptance |
| URL isolation | Real loopback browser worker and synthetic upstream, public IPv4/TLS pinning, restricted redirects, no credential forwarding, cancellation through client disconnect. No real public site contacted |
| Video bounded evidence | Real local silent synthetic WebM browser sampling, manual frame review, explicit uncertainty, clear/revoke; no audio/OCR/semantic AI |
| Selective drafts | All four inputs create independent approved header-only projects; new names/themes; actual generated static HTML and portable nodes exclude reference text, URL, image, code, notes and unselected blocks |
| Deletion/recovery | Clear and switch discard stale input, even delayed file completion; report and media object URL revocation; worker cancellation; leave/reopen and reload; original workspace project unchanged and approved drafts retained; inspect backup and browser workspace storage for synthetic source markers/token |
| Regression | Full frozen CI, static/Studio/storage/pages/design/preview, pinned M2 rollback/re-upgrade, demo; four viewport widths for reference session plus prior responsive and Kannada checks |

Full CI passed: 169 unit tests and 61 browser journeys across seven suites. M6 5/5 scoped local releases verified. URL public-network interoperability, rendered visual viewport and dynamic hidden states, real complex recordings/unsupported codecs, automatic semantic inference, network logs, physical memory erasure and general security/accessibility certification are not verified. Approval is scoped to generic original sections, not licensed-source duplication. User can manually arrange and customise components.

Rollback v0.4.3: back up workspace/library as usual; no persisted reference state or changes to format. Independent approved drafts can be opened in v0.4.3. M7 must not start a hosted service or live transaction until user explicitly approves provider, region, security/ownership, budget, operational recovery and payment sandbox decisions.
