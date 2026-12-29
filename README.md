# Master Website Builder

**v0.0.6 · 29 December 2026** · Visual workspace development underway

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

## Multi-page editing

Open a draft and choose **Pages & layout**. Create pages with unique URLs (including nested paths), titles and SEO descriptions. Use **Active page** to switch between independently editable page bodies. Page settings allow duplicate, rename, URL editing and confirmed deletion; deleting a page clears links targeting its stable ID. The home route cannot be deleted or moved.

Enable shared header and footer to move the first home header into a dedicated shared layout and create a footer if missing. Edit the shared layout in its own scope; **Add missing page links** inserts links to all pages without overwriting existing items. Nav items can target specific page IDs, so URL changes update the generated links automatically. Page bodies do not display shared components in the visual editor; the full generated preview displays them. Undo/redo applies within the currently selected editor scope and resets when switching scopes. The generated static ZIP includes one index.html per route; serve it with a static HTTP server. Shared header/footer, page routes and per-page SEO are included in portable JSON and workspace backups. Keep v0.0.5 backups separate from older builder versions, which do not understand the new page fields.

## Project storage and backups

The studio saves drafts to IndexedDB on the current browser origin. On first run it atomically migrates existing v0.0.2/v0.0.3 LocalStorage drafts (or the legacy editor lab), keeping the original recovery data untouched. Changes autosave with explicit saving/saved/error status. If a second tab has committed a newer draft, the stale tab cannot overwrite it; keep its in-memory edits by duplicating or downloading a backup. Reload to see changes from other tabs.

Use **Download workspace backup** or **Backup** on an individual project to download versioned editable draft data including logos and incomplete settings. **Restore workspace backup** imports validated projects as independent copies; it never overwrites existing projects. Portable project JSON import and deployable ZIP remain separate. The workspace supports up to 500 projects and 50 MB per backup file; use individual backups for larger workspaces. Browser storage can be cleared or evicted, and changing port, host or browser profile creates a different origin. Store backup files separately and privately.

If storage is full, download a backup, free space without deleting the builder's data, and retry. If startup data is unreadable, the builder offers a raw recovery download and memory-only editing rather than replacing stored data. Raw recovery is for manual inspection, not directly restorable as a normal backup.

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
pnpm test:storage
pnpm test:pages
pnpm test:design
```

Optional: set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to an existing compatible Chromium executable. See progress for remaining gates. No database, paid AI account, production deployment or payment service is required.

### Design styles (v0.0.6)
Select a visual aesthetic after Brand identity and before Colour system. Six presets are usable (Minimalism, Flat, Neo-Brutalism, Organic, Corporate, Luxury); browse all 62 catalogue entries to see the roadmap. Adjust intensity, revisit Brand settings to switch styles without replacing content, and use Component styling in the editor to override padding, border, radius, alignment and colours. Feature, Testimonial, FAQ and CTA blocks are available in Content. Style settings persist in drafts/JSON/backup and are emitted as external CSS in static exports. Older builder releases cannot read new design fields. The remaining design styles and full layout/motion engines are planned.
