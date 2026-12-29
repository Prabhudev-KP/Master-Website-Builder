# M2 extension acceptance — v0.0.21

29 December 2026 · automated acceptance verified; user preview review welcome. No production deployment.

Application commit: [e04a63f31a327d9904aaccdfbb2210f71dd38bae](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/e04a63f31a327d9904aaccdfbb2210f71dd38bae). Passing [clean GitHub CI #52557431868](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/52557431868).

| Verification | Result |
|---|---|
| Typecheck and lint | Pass |
| Unit tests | 54 passed |
| Browser journeys | 18 passed across seven suites |
| Responsive matrix | 63 scenarios × 4 viewports = 252 checks |
| All existing standalone journeys | 10 passed including sample/blank/all starters, cross-page media, catalogue, wrap, geometry and blending |
| Integrated fixture | Nested composition, text over image, square wrapping, blend/opacity, tablet/mobile override, shared layout, multi-page export, used-only media, library and workspace restoration |
| Actual rollback/re-upgrade | Compatible legacy fixture v0.0.15 and full compositing fixture v0.0.20 with current v0.0.21 using pinned builds; content and references preserved |
| Static export and production/standalone build; demo | Pass |

Fixed outdated dashboard footer (previously hard-coded v0.0.18), now derived from the studio package version. Browser asserts actual current version. No new editor capabilities added; M2-T controls remain planned.

CI 52556882380 and 52557246985 failed the new combined geometry assertion because the 1440 outer viewport left a tablet-width embedded preview exercising tablet coordinates rather than desktop. Corrected test uses an outer 1920 width and asserts actual desktop iframe width >=1024 before comparing coordinates. It then asserts mobile geometry and float fallback. All tests passed in 52557431868. Local typecheck/lint/unit/build/demo succeeded; local Chromium launcher was present but executable missing, so browser evidence is clean CI, not local. Bundler reported dependency module-level directive warnings; builds succeeded. No app code modified except release version display and package versions.

Preview: [Master-Website-Builder-v0.0.21-preview.html](https://chatgpt.com/library?file_id=libfile_5685186fa34881919f7bcd31cac7eb89&account_id=personal) · 1,713,962 bytes · SHA-256 6985f04e7aebec014059b4dc220703fe0c076226663da25feb5f03224d7df46b. Built directly from app, not a mock.

Limits retained: nested compatible containers and explicit destination for cross-container move, no unrestricted cross-parent drag or collision engine, only applicable image contours and no enclosed-hole wrap, narrow flow fallback for non-overridden layers, responsive geometry preview versus actual website CSS. Retain pre-upgrade backups; versions before 0.0.20 cannot validate all new geometry/group metadata. Passing v0.0.15 recovery is for compatible fixture only. Schema/catalogue version 1 unchanged. No hosted production release.

M2 extension automated gate passed. M2-T v0.0.22 contextual editing architecture next (subject to user review of v0.0.21); M3 held until M2-T final acceptance. Full toolbox plan [ADVANCED-TOOLBOX.md](ADVANCED-TOOLBOX.md). Reopen M2 if user finds regression. 
