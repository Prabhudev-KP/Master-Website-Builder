# M6 · Reference Lab — v0.4.0 verified

## Implemented scope

The dashboard Reference Lab accepts pasted HTML/briefs or UTF-8 HTML, TXT and Markdown files up to 2.5 MB. A bounded lexical scanner extracts semantic landmarks, headings, repeated markers and inferred pattern hints. Prose creates inferred proposals only. Each observation includes input name/type, source line, literal marker or bounded text evidence, confidence and suggested original block type. It never uses browser HTML parsing, inserts source into a DOM, loads resources, resolves dependencies, evaluates scripts or performs network requests. Active/raw containers, comments, event attributes and resource/style attributes are excluded or counted. Imported evidence is rendered as React text. Raw input and report are session-only and can be cleared; navigating away discards them. JSON report download is explicit and can contain excerpts; review before sharing. No project, catalogue, registry, or portable schema writes.

The scanner is deliberately conservative, not an HTML5 browser, CSS renderer or framework parser. Source markers do not prove visibility; malformed or deeply nested markup may yield incomplete or imprecise structure. Dynamic states, styling, layout, responsive behaviour, form processing, video and URL analysis remain unverified or unsupported. Limit: 40,000 tag markers and 100 observations. No automatic reproduction of source assets, styling, or layout. Selective application is planned for v0.4.3.

## Acceptance gate

- Source detection and line provenance from synthetic HTML and prose.
- Active/script/remote resource text remains inert; no imported network requests.
- File intake, mode change, report export, source/report clear and leaving the lab.
- Existing project state remains unchanged; no schema migration.
- Full previous regression suites, production/standalone builds, rollback journeys and demo.

Verified: 148 unit tests (4 new), 56 browser journeys across seven suites (1 new), existing 260 responsive matrix checks plus four new Reference Lab width checks and existing Kannada checks, typecheck/lint, production and standalone builds, pinned rollback/re-upgrade and demo passed. Local Chromium was unavailable; full GitHub Actions CI supplied browser evidence. [Application commit](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/9f32d21652735711b2959be85a999f0a1e13193e) · [Full CI](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/53153015844) · [Marked preview](https://chatgpt.com/library?file_id=libfile_1232fc408a408191beadec95bfbcb6e9&account_id=personal), 2,113,094 bytes, SHA-256 `dcb8182f86b213f5a26ade6616aa5eba36a03adb39bf551997395b026de2588b`. M6 1/5 scoped releases verified. Next v0.4.1 safe isolated URL analysis and evidence/confidence display. Rollback v0.3.4; no persisted reference or portable schema changes. Keep original M3 external follow-ups and M4 live inference unverified.

Rollback: v0.3.4; no stored reference records or project schema change. Preserve existing workspace and administration backups as usual.
