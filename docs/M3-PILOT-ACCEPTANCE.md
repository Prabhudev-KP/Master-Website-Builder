# M3 pilot acceptance preparation (v0.1.6 candidate)

Status: v0.1.5 remains the application version. This is a test and acceptance preparation checkpoint, not a pilot release. M3 still has 5/7 fully verified sub-version gates. The v0.1.5 live staging gate must be verified or explicitly re-scoped before releasing v0.1.6.

## Acceptance matrix

| Requirement | Expected evidence | Status |
| --- | --- | --- |
| Restaurant operator, fresh guided project | Create from Food & Hospitality, rename an existing ₹120 dish, upload synthetic image with meaningful alt, reopen saved draft, preview mobile, initially no basket, enable WhatsApp enquiry, add two dishes for ₹240, download static output, disable ordering, download clean menu-only output. Check no JS, enquiry destination or basket remains. | Passed in automated CI |
| Designer, fresh portfolio | Set brand and colour, add original synthetic local artwork, add blog article, enable shared layout, detach all pages and undo, preview route and SEO description, export static ZIP without commerce or JS, import editable source in a new browser context and confirm artwork and article. | Passed in automated CI |
| Exact restaurant PRD additions | Add a NEW menu item rather than replace a seeded one; verify per-dish image alt if applicable, select compact mobile header explicitly. Existing editor regression covers mobile header, alt and menu editing separately. | Partial; fresh journey uses edited seeded item and page-level image, not a new per-dish image. |
| Exact designer PRD additions | Import only spacing/section order from reference, gallery/contact link, replace imagery, detach only one page, switch palette and undo. | Partial; reference ingestion is later M6; whole-site layout detach/undo and local artwork plus brand colour are tested, not one-page detach or palette-specific undo. |
| First-time usability | Five consenting first-time users independently complete supplied content task; at least four produce a preview-ready ZIP within 15 minutes. Record elapsed time, outcome, hints, failures, hardware/browser and feedback. | Not run; automation does not represent real first-time users. |
| Accessibility | Existing viewport and keyboard checks plus manual WCAG 2.2 AA review including focus order, accessible names, contrast and reduced motion. | Automated scoped checks only; manual audit pending. |
| Performance | Record reference hardware; measure ordinary insert/move on 100-block page (target <200 ms), basic static first-party compressed JS (<100 KB). | Prior byte budgets exist; reference-hardware timing and full human assessment pending. |
| Live staging | User-approved dedicated target; environment secrets configured outside chat; deploy staging, verify actual routes, immutable preview URL, headers, hashes and 404; restore previously verified commit and re-deploy. | Pending external target and approval; never production by default. |

## Human pilot procedure (not yet executed)

Use a fresh browser profile, fixed synthetic content and a desktop window. Give the participant only the task, no developer guidance. Start timing at the dashboard; stop when the participant downloads a valid website ZIP. Check the ZIP independently, including required images, pages, optional functionality and no unexpected modules. Record each participant using an anonymous ID. Do not collect personal information or credentials. Ask the participant before recording any feedback.

| Participant | Journey | Elapsed minutes | ZIP valid? | Assistance? | Notes |
| --- | --- | --- | --- | --- | --- |
| P1 | Restaurant | — | — | — | — |
| P2 | Portfolio | — | — | — | — |
| P3 | Restaurant | — | — | — | — |
| P4 | Portfolio | — | — | — | — |
| P5 | Choice | — | — | — | — |

## Release decision

Remain at v0.1.5 until staging and pilot acceptance are resolved (or the owner explicitly revises the exit scope). Do not claim production hosting, live payments, reference import, full WCAG compliance, or real-user success. Preserve existing functional scope and previous release snapshots. 

## Recorded evidence

Two new synthetic first-project journeys passed: restaurant menu + optional message takeaway (₹240 for two ₹120 dishes, feature removal and downloaded ZIP inspection) and portfolio + blog (local image, shared layout detach/undo, static route and SEO, clean-context source ZIP restore). 105 unit tests, 45 browser journeys across seven suites, existing responsive checks, production and standalone builds, pinned rollback and demo passed in [CI 53103219945](https://github.com/Prabhudev-KP/Master-Website-Builder/actions/runs/53103219945) on [test commit b2ff0a37](https://github.com/Prabhudev-KP/Master-Website-Builder/commit/b2ff0a37cc3e5ff6dec45500490ed7619268baac). No application or version change. These synthetic tests do not substitute for the exact remaining PRD journey details, five real first-time users, manual WCAG audit, reference-hardware performance measurement or a user-approved live staging upload and rollback. M3 5/7 fully verified; sixth implementation ready; seventh acceptance preparation in progress.


## Owner-approved local closure — 1 January 2027

Dev approved proceeding after the recommendation to close local M3 and defer external acceptance (1 January 2027). M3 local pilot scope is closed; 5/7 original gates fully verified, with v0.1.5 staging and v0.1.6 broader pilot acceptance only locally verified. Keep actual staging upload, live header/route verification and rollback, five first-time participants, manual WCAG audit, reference-hardware performance measurement and exact remaining PRD journey gaps as open follow-ups in M3-PILOT-ACCEPTANCE.md. No claim of deployed hosting or full production readiness. v0.1.6 was an acceptance checkpoint, not a separate app build; v0.2.0 starts M4.
