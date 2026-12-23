# Shangle Family Encyclopedia (`shangle.me/family`)

An interactive, Microsoft Encarta–inspired family history encyclopedia for the Shangle, Brophy, Lundquist, and Hodell family lines, hosted statically on GitHub Pages at **`https://shangle.me/family/`**.

## Local Development & Build

Requires Node.js 20+ (built and verified with Node 24).

```bash
npm install
npm run dev      # Parses GEDCOM + launches Vite dev server
npm run build    # Parses GEDCOM, type-checks, builds dist/, runs privacy audit
npm run preview  # Previews the built /family/ bundle locally
```

> **Windows PowerShell note:** If PowerShell execution policy blocks `npm.ps1`, use `npm.cmd` (e.g., `npm.cmd run build`).

Set `REPO=owner/repo` if you fork this repository so the "Suggest a correction or share a photo" and Bounty Board issue links point to your fork.

## Updating Family Data

Data lives under `data/` and is merged at build time by `scripts/parse-gedcom.mjs`:

- **Replace or update the GEDCOM:** Save your new sanitized export as `data/shangle_family_tree.ged`. Keep living individuals minimized before committing.
- **Edit editorial stories, badges, aliases, & citations:** Update `data/research-enrichment.json`. These entries live separately from the raw GEDCOM and are never overwritten when you re-export.
- **Update migration routes:** Edit `data/atlas.json` (`certainty: "verified" | "strong" | "inferred"` controls solid vs. dashed route segments).
- **Update timeline or trivia:** Edit `data/timeline.json` and `data/trivia.json`.

Run `npm run build` after any data change to regenerate `src/generated/data.json`, verify referential integrity, and pass the `dist/` privacy audit.

## Adding Archival Photos

Place curated archival images, scanned letters, or newspaper clippings in `public/photos/`. Vite copies everything in `public/` into `dist/` under `/family/photos/...`. You can reference them from dossier pages or future media galleries without changing the build config.

## Deployment (GitHub Pages)

The repository includes `.github/workflows/deploy.yml`, which triggers on every push to `main`:

1. Checks out the repository and installs dependencies with `npm ci`.
2. Runs `npm run build` with `PUBLIC_SHOW_LIVING_NAMES="false"`.
3. Uploads `dist/` and deploys via `actions/deploy-pages@v4`.

Because `vite.config.ts` sets `base: '/family/'` and `scripts/postbuild.mjs` copies `index.html` to `404.html`, deep links work cleanly on refresh.

## Privacy Guarantee

Living relatives are minimized at **build time** (`PUBLIC_SHOW_LIVING_NAMES=false`) and verified by `scripts/postbuild.mjs` against `dist/` before deployment. Never store private contact details or sensitive living-person notes in this public repository.
