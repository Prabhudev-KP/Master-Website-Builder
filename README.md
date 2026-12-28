# Master Website Builder

**v0.0.3 · 28 December 2026** · Visual workspace development underway

Build a site by choosing its purpose, adding only the features it needs, editing real components and exporting an independent project. Start from a preset, a blank canvas or an approved reference. Reopen the same project without an AI account.

## Reading order

1. [Product requirements and user journeys](docs/PRD.md)
2. [Category and feature catalogue](docs/CATALOG.md)
3. [Architecture, security and verification](docs/ARCHITECTURE.md)
4. [Delivery plan and next-session instructions](docs/ROADMAP.md)
5. [Approved additional features](docs/ADDONS.md)
6. [Development progress and evidence](docs/PROGRESS.md)
7. [Editor evaluation and screenshot](docs/EDITOR-TRIAL.md)

**First proof** — export a portfolio and a café menu using the same editor. Add a basket to the café, remove it, and prove the basket disappeared from the exported source and build. A visual toggle alone does not pass.

## Working agreement

GitHub holds versioned specifications, implementation, tests and release evidence. The private Notion tracker holds working notes, priorities and decisions. Use milestone IDs in both. Keep customer material, private references, tokens and project snapshots containing personal data out of this public repository. Use synthetic fixtures.

## Run locally

Requires Node 24 and pnpm 11.25.0. From the repository root:

```sh
corepack enable
corepack prepare pnpm@11.25.0 --activate
pnpm install --frozen-lockfile
pnpm check
pnpm demo
pnpm dev
```

Open the localhost address printed by Vite to access the new dashboard, choose a starter, upload a logo, customize the brand palette and open the visual workspace. Save, edit and reorder components, then choose **Review & export**. Select shopping basket or WhatsApp enquiry only when required by your café. Preview the generated site, download a standalone website ZIP, build report or editable project JSON. Extract the ZIP and serve it with a static HTTP server. Use **Import project JSON** on the dashboard to restore a supported builder project into a new local copy. The JSON may include private brand assets and contact details; keep it separate from public hosting files. To explore independent generated websites, the demo command writes three directories under `demo-output/`; serve one with any local static HTTP server. The adjacent manifest JSON contains feature explanations and file hashes. Use the demo message basket only as a simulation. Do not send enquiries to the synthetic number.

```sh
pnpm build
pnpm exec playwright install chromium
pnpm test:browser
pnpm test:studio
```

Optional: set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to an existing compatible Chromium executable. See progress for remaining gates. No database, paid AI account, production deployment or payment service is required.
