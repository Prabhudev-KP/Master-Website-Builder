# M6 · v0.4.1 URL Reference Lab — candidate

## Run locally

From the repository root, install locked dependencies with `pnpm install --frozen-lockfile`. Start two terminals:

- `pnpm dev` (Studio at http://localhost:5173 or http://127.0.0.1:5173).
- `pnpm reference:worker` (separate Node process, fixed 127.0.0.1:47821).

Open the top-level local builder. Select Reference Lab → Public website URL. Paste the terminal's worker session token and an authorized public HTTPS page URL; review and confirm the exact URL and public redirects, then Analyze public URL. An explicit offline sample is available everywhere, including the standalone preview, and makes no network request. Local production preview on port 4173 is also allowed; other origins and embedded/file previews cannot make live requests. Ctrl+C stops the worker and invalidates its token. The token is only for the local worker; it is never forwarded to the website, persisted or included in reports.

## Security and evidence boundaries

- Only HTTPS port 443 and public DNS names; no userinfo, query, fragment, local/reserved names or IP literals. Strict input length and URL normalization. Initial and every redirected host resolved to IPv4; all answers must be public. The HTTPS transport connects to the selected validated literal IPv4, preserves original Host/SNI, validates that hostname's TLS certificate, and disables the shared agent. No second resolution, credentials, cookies, proxy routing, browser execution, subresources, links or form submissions. No access restriction bypass. No arbitrary HTTP methods.
- At most three redirects, 15-second worker deadline, one concurrent job plus one-second start interval, 2.5 MB UTF-8 HTML limit and 256 KB client report limit, header/request bounds. Non-HTML, compressed, unauthorized and unsupported responses are refused. Use an authorized UTF-8 HTML export when a site is blocked. IPv6-only sites, non-default HTTPS ports, query-driven routes and non-UTF-8 encodings are intentionally unsupported.
- Worker binds loopback only; exact Host, allowlisted local Origin, session token, JSON and explicit permission required. No wildcard CORS or credentials. Browser request is opt-in, exact URL approval invalidates on edits, no credentials included, no redirects, no auto-request in hosted/file/embedded preview. Cancellation on unmount, clear and explicit cancel.
- Return only validated data-only report (not raw HTML) containing requested/final URL, status, redirect chain, response byte count, timestamp, literal line evidence and inferred suggestions, plus limitations. The parser still uses bounded lexical inspection, not a browser. No external CSS, screenshots, viewport/rendered layout, computed style or interactive states are verified. Source excerpts can contain public text; review before export. No stored references, projects, catalogue or schema writes. The offline report is clearly illustrative; no site contacted.

## Test gate

Synthetic public-DNS and transport fixtures cover protected destinations, mixed DNS answers, pinned TLS connection options, redirect revalidation, loops/limits, non-HTML, non-UTF-8, compressed/oversized/blocked responses, cancellation, strict report provenance and exact client approval. Real loopback HTTP endpoint tests origin, Host, token, CORS and request consent. A browser journey opens the marked standalone example without requests, checks four widths, then uses real loopback HTTP with synthetic upstream HTML and confirms no requests to target/subresources. This intentionally does not claim live third-party network interoperability; the user can test an authorized public URL locally. Full GitHub CI required before marking verified.

Rollback: v0.4.0. Stop the worker before downgrade; no persisted URL data or schema migration. Keep previous workspace and catalogue backups. Next v0.4.2 timestamped video reference analysis.
