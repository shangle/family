# Architecture

`shangle.me/family` is a static, zero-backend, Microsoft Encarta–inspired interactive family history encyclopedia built for GitHub Pages project subpath hosting (`/family/`).

## Stack Choices

- **Build & Routing:** **Vite 6 + TypeScript** using lightweight vanilla DOM modules (no heavy frontend framework overhead). Static bundle loads quickly and compiles cleanly in seconds.
- **Mapping:** **Leaflet** with **CartoDB Positron** light archival tiles to match the warm paper aesthetic. Routes use solid lines for documented migrations and dashed lines for inferred or approximate paths.
- **Search:** **MiniSearch** client-side full-text index built dynamically in the browser over ancestors, aliases, places, timeline events, and Brick Wall Bounty Board items—no server or external search service required.
- **Typography & Theme:** Strictly light archival parchment palette (`#f4ecdb` canvas, `#fffdf8` article sheets, `#2b241b` ink, restrained forest green / burgundy / slate blue / antique brass accents) pairing **Newsreader** (editorial serif) with **Inter** (UI sans-serif and `tabular-nums` dates).
- **Local State:** Optional `localStorage` stores bookmarks, recently read dossiers, and MindMaze trivia high scores on the visitor's device.

## GitHub Pages `/family/` Subpath Setup

- `vite.config.ts` configures `base: '/family/'`, ensuring all generated CSS, JS, and asset links resolve safely under `https://shangle.me/family/`.
- `scripts/postbuild.mjs` copies `dist/index.html` to `dist/404.html` and writes `dist/.nojekyll` so deep links (e.g., `/family/person/I23`, `/family/atlas`, `/family/tree/I4`) work reliably on refresh and direct navigation.
- The client router in `src/main.ts` normalizes `location.pathname` against `import.meta.env.BASE_URL` for both `/family` and `/family/`.
- `.github/workflows/deploy.yml` builds and publishes `dist/` automatically on pushes to `main`.

## Data Pipeline Separation

Raw genealogical exports and curated editorial storytelling are strictly decoupled so future GEDCOM updates never overwrite research work:

1. `data/shangle_family_tree.ged` — Sanitized GEDCOM 5.5.1 export.
2. `data/research-enrichment.json` — Curated layer adding extended lineage, verification badges (`verified`, `strong`, `unverified`, `disproved`), alternate surnames/aliases, remarriages, long-form dossiers, claims, citations, and open Brick Wall bounties.
3. `data/atlas.json`, `data/timeline.json`, `data/trivia.json` — Curated migration routes, intertwined family/world timeline events, and MindMaze quiz deck.
4. `scripts/parse-gedcom.mjs` — Build-time generator that merges the GEDCOM and curated layers, builds the deterministic `MMDD` "On This Day" index, validates cross-references, and writes `src/generated/data.json` (git-ignored).

## Living-Person Privacy Model

Privacy is enforced at **build time**, never via client-side CSS hiding or passwords:

- `PUBLIC_SHOW_LIVING_NAMES` defaults to `"false"`. In `scripts/parse-gedcom.mjs`, any living record is stripped down to `{ id, sex, living, famc, fams, surname, name }` with `name` rendered as `"Living <Surname>"`. No dates, places, notes, emails, or phone numbers are emitted.
- `scripts/postbuild.mjs` runs a regex and schema audit over the compiled `dist/` directory and fails the build if any living-record fields, email addresses, phone numbers, redaction markers, or sensitive living-person notes slip through.
- An optional `data/scrub.local.txt` (git-ignored) lets maintainers add extra strings to scrub locally during builds without committing them to Git.
