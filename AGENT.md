# GreenhouseCMS — agent context

Reference for AI assistants and contributors: layout, technologies, and how the pieces fit together.

## Repository layout

```
GreenhouseCMS/
├── AGENT.md                 # This file
├── README.md                # Screenshots + how Docker images are published
├── docker-compose.yaml      # Local stack: nginx (:80) + frontend + backend (:8000)
├── nginx.conf               # Local reverse proxy: / → frontend, /api/ → backend (prefix stripped)
├── .github/workflows/
│   └── docker-publish.yml   # Builds amd64+arm64 images → ghcr.io/totdy/greenhousecms-{backend,frontend}
├── frontend/                # Vue 3 SPA (pnpm)
│   ├── Dockerfile           # pnpm build on $BUILDPLATFORM → nginx:alpine-slim serving :3000
│   ├── nginx.conf           # Serves dist/ (SPA fallback) and proxies /api/ → backend:8000
│   ├── index.html
│   ├── package.json
│   ├── pnpm-lock.yaml
│   ├── vite.config.ts       # Vue plugin, alias `@` → `src/`, Vue DevTools, dev proxy /api → :8000
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   ├── eslint.config.ts
│   ├── env.d.ts
│   ├── .oxlintrc.json / .oxfmtrc.json
│   ├── .gitignore / .gitattributes
│   └── src/
│       ├── main.ts          # App bootstrap: vue-router, vue-i18n, theme from localStorage
│       ├── main.css
│       ├── App.vue
│       ├── views/
│       │   ├── HomeView.vue      # Dashboard: multi-year toggles, revenue + activity charts/tables
│       │   └── HarvestView.vue   # Harvest list / add flows
│       ├── components/
│       │   ├── ActivityChart.vue / ActivityTable.vue / ActivityWeekly.vue
│       │   ├── RevenueChart.vue / RevenueTable.vue
│       │   ├── AddHarvest.vue / GetHarvest.vue
│       │   ├── PopUp.vue / ThemeToggle.vue / LocalizationSelect.vue
│       │   ├── PaginationControls.vue  # Shared ‹ page / total › control (v-model page)
│       └── scripts/
│           ├── api.ts         # fetch() to FastAPI (BASE_URL in file)
│           ├── types.ts       # TS types aligned with API payloads
│           ├── plants.ts      # PLANT_TYPES registry (name → unit); single source for plant list
│           ├── destinations.ts # Destination registry, union type, and validation helper
│           ├── functions.ts   # ISO-week dates, getCssVar, syncDatasets (in-place Chart.js updates)
│           ├── years.ts       # FIRST_YEAR, availableYears(), YearData<T>, per-year colors
│           ├── router.ts      # `/` home, `/harvest` lazy-loaded harvest view
│           └── useHarvest.ts  # Paginated harvest list composable
│       └── localization/
│           ├── index.ts
│           ├── en.json
│           └── ua.json
│   └── .vscode/
│       └── extensions.json
└── backend/                 # FastAPI API (Python 3.14, uv lockfile)
    ├── Dockerfile           # python:3.14-slim, pip install -r requirements.txt, runs src.main on :8000
    ├── requirements.txt     # Used by Docker; keep it UTF-8 (it was once saved as UTF-16)
    ├── pyproject.toml
    ├── uv.lock
    ├── .python-version      # 3.14
    ├── alembic.ini          # sqlalchemy.url → sqlite:///greenhouse.db
    ├── .gitignore / .gitattributes
    ├── src/
    │   ├── main.py          # FastAPI app, CORS, routes, lifespan (create_all)
    │   ├── db.py            # SQLAlchemy engine/session, CRUD + analytics queries
    │   ├── models.py        # Declarative `Harvests` model
    │   └── schemas.py       # Pydantic request/response models
    └── migrations/          # Alembic
        ├── env.py
        ├── README
        ├── script.py.mako
        └── versions/
            ├── 380defc4f02e_drop_plant_subtype_and_note.py
            ├── 95da640e5993_removed_count_unit.py
            └── c7a8f6e4d2b1_add_harvest_destination.py
```

Runtime database file: `sqlite:///greenhouse.db` (created beside the process working directory when using defaults in `db.py` / Alembic config). In Docker, `DATABASE_URL=sqlite:///data/greenhouse.db` puts it in `/app/data` (a named volume locally).

## Stack

| Area | Technology |
|------|------------|
| **Frontend language** | TypeScript |
| **Frontend framework** | Vue 3 (Composition API / SFCs) |
| **Build / dev server** | Vite 8 |
| **Routing** | Vue Router 5 |
| **i18n** | Vue I18n 11 (locales: `en`, `ua`; persisted in `localStorage`) |
| **Charts** | Chart.js 4 + chartjs-plugin-datalabels |
| **HTTP** | Native `fetch` (no Axios) |
| **Lint / format** | ESLint 10 + Vue/TS plugins, Oxlint, Oxfmt |
| **Type-check** | vue-tsc |
| **Package manager** | pnpm (engines: Node ^20.19 or >=22.12) |
| **Backend language** | Python (project pins **3.14** via `.python-version`) |
| **API** | FastAPI |
| **Server** | Uvicorn |
| **ORM / DB access** | SQLAlchemy 2.x |
| **Migrations** | Alembic |
| **Validation / API models** | Pydantic (via FastAPI) |
| **Database** | SQLite (`greenhouse.db`) |
| **Dependency lock** | uv (`uv.lock`) |

## Plant registry (`frontend/src/scripts/plants.ts`)

All supported plant types and their display units live in one object. **Do not** duplicate plant names in components.

```ts
export const PLANT_TYPES = {
  Tomato: { unit: "kg" },
  TomatoCherry: { unit: "box" },
  // ...
} as const

export type PlantType = keyof typeof PLANT_TYPES
export const PLANT_LIST = Object.keys(PLANT_TYPES) as PlantType[]
export function isPlantType(value: string): value is PlantType
export function getPlantUnit(plant: PlantType): CountUnit
```

**Adding a plant** requires:

1. Entry in `PLANT_TYPES` (key = API `plant_type` string, e.g. `TomatoCherry`).
2. i18n labels in `en.json` and `ua.json` under `common.type.<PlantType>` (e.g. `common.type.TomatoCherry`).

Units (`kg` | `box` | `bunch` | `piece`) are **frontend-only**; the backend does not store `count_unit`. UI resolves units via `getPlantUnit(plant_type)`.

`types.ts` imports `PlantType` for harvest and activity shapes.

## Destination registry (`frontend/src/scripts/destinations.ts`)

Harvest destinations have canonical API/DB values in `DESTINATION_LIST`: `Slovyanskiy`, `MultiCook`, `Uzbecs`, `Cheburechna`, and `Other`. `Destination` is the corresponding TypeScript union and `isDestination()` validates form values before submission. Do not duplicate this list in components.

Localized display labels live under `common.destination.<Destination>` in both locale files. The add-harvest form has one required global destination selector, like the global harvest date; changing it updates every row and newly added rows inherit it. The database migration assigns `Other` only to rows created before the field existed.

## Backend API

| Method | Path | Response wrapper | Notes |
|--------|------|------------------|-------|
| `POST` | `/harvests` | `{ success, inserted }` | Body: `{ data: HarvestIn[] }` |
| `PUT` | `/harvests/{id}` | `{ success }` | Single harvest update |
| `GET` | `/harvests/all/{page}` | `HarvestsAllResponse` | 15 rows per page |
| `GET` | `/revenue-by/{year}` | `{ data: YearlyRevenueItem[] }` | `{ month, destination, revenue }` per row |
| `GET` | `/revenue-by/{year}/{month}` | `{ data: MonthlyRevenueItem[] }` | `{ date, revenue }` per day |
| `GET` | `/activity/{year}` | `{ data: YearlyActivityItem[] }` | `{ month, plant_type, count }` |
| `GET` | `/activity/{year}/{month}` | `{ data: MonthlyActivityItem[] }` | `{ date, plant_type, count }` per day |
| `GET` | `/activity-weekly/{year}` | `{ data: WeeklyActivityItem[] }` | `{ week, plant_type, count }` |

**Harvest fields** (`HarvestIn` / DB): `date`, `plant_type`, `destination`, `count`, `unit_price`. `destination` is required for new and updated harvests and, like `plant_type`, is represented as an unconstrained string by the backend schema. `HarvestOut` additionally includes `id` and `created_at`.

CORS is open (`allow_origins=["*"]`) for local/dev. The frontend sends requests to the relative `/api` path configured in `frontend/src/scripts/api.ts`.

## Frontend dashboard (`HomeView.vue`)

- **Year selection:** toggle buttons from `availableYears()` (next year down to `FIRST_YEAR` = 2025, newest first). Several years can be selected; the last one can't be deselected. Default: current year.
- Selected years are kept sorted oldest first. For each, `HomeView` loads `GetRevenueByYear`, `GetActivityByYear` and `GetActivityByWeek` in parallel and passes `YearData<T>[]` (`{ year, data }[]`) to every widget. A request counter drops responses from an older selection.
- **One year selected → each widget looks as it did before multi-year.** Two or more → "compare" mode: same Jan–Dec (or week) axis, one series per year, totals shown per year.
- Year colors come from `yearColorVar(year)` / `yearBgColorVar(year)` and are tied to the year itself, so a year keeps its color when others are toggled.

**RevenueChart** — one year: one filled line per destination with a combined-revenue label per month; Slovyanskiy is drawn below the others so its higher values don't hide them. Compare: one filled line per year with that year's total revenue and a label per point. Click a month → `GetRevenueByMonth(year, month)` for the clicked line's year → popup with daily revenue.

**ActivityChart** — bar chart for the plant chosen in the `PLANT_LIST` select. One year: a single series named after the plant. Compare: one bar series per year. Click a bar → `GetActivityByMonth(year, month)` for that bar's year → popup with that plant's daily counts.

**ActivityWeekly** — one year: weeks labelled with their date range plus a dashed per-day average line. Compare: x axis is week numbers (`W12`), one filled line per year; missing weeks count as 0.

**RevenueTable** — yearly sum and average monthly revenue (current year divides by months elapsed). Compare: one row per year, newest first.

**ActivityTable** — borderless `<table>`: plant name with its unit on a second line, right-aligned totals, one column per year when comparing (newest first). Client-side pagination only (no API paging, uses `PaginationControls`): `PAGE_SIZE` = 12 rows per page, so all 23 plant types fit on 2 pages (raise it if plants are added); resets to page 1 when the years change.

Keep chart/table **transform logic inside components**, not in `types.ts` helpers. Charts start with empty datasets and build them in `applyData()`; use `syncDatasets()` so unchanged series animate in place and changed ones (e.g. switching to compare mode) are replaced.

## Harvest list (`GetHarvest.vue`)

Server-paginated list from `useHarvest()` (15 rows/page) with `PaginationControls` bound to `currentPage` / `loadPage`. Each row has an **Edit** button that turns it into inline inputs (type, destination, count, price, date); one row is edited at a time, Esc or Cancel discards, Save sends `PUT /harvests/{id}` via `UpdateHarvest` and reloads the current page. Changing page cancels an open edit.

`PaginationControls` is the only pagination UI: it takes `v-model` (current page) and `totalPages`, and hides itself when there's one page. Reuse it rather than writing new prev/next buttons.

## Frontend API client (`api.ts`)

Exported functions mirror backend routes: `AddHarvests`, `UpdateHarvest`, `GetHarvestsAll`, `GetRevenueByYear`, `GetRevenueByMonth`, `GetActivityByYear`, `GetActivityByMonth`, `GetActivityByWeek`.

`BASE_URL` is the relative `/api`; nginx proxies that path to FastAPI (the root `nginx.conf` in the local stack, the frontend container's own `nginx.conf` when it runs on its own, Vite's dev proxy in `pnpm dev`), so the client works on localhost, LAN hosts, and deployed hosts without a hard-coded origin.

## Common commands

**Frontend** (from `frontend/`):

- `pnpm install`
- `pnpm dev` — Vite dev server; proxies `/api` to a backend on `localhost:8000` (e.g. the docker-compose one), so it shows real data. Set `API_TARGET=http://localhost:<port>` to proxy to a different backend instead; the `frontend-dev-test-api` launch config uses `:8011` for a throwaway test backend, so test data never reaches the real one
- `pnpm build` — type-check + production build
- `pnpm lint` — oxlint + eslint

**Backend** (from `backend/`): use `uv` per `uv.lock` / `pyproject.toml` (e.g. `uv sync`, `uv run uvicorn src.main:app --reload` — adjust module path if your cwd differs).

Apply pending database migrations manually before starting the updated API against an existing database: `uv run alembic upgrade head`. Docker startup does not run Alembic automatically; `Base.metadata.create_all()` creates missing tables but does not upgrade existing ones.

**Local Docker** (from the repo root): `docker compose up -d --build` rebuilds and restarts the stack at `http://localhost`. Rebuild after frontend changes; the running images don't update by themselves.

## Docker images

`.github/workflows/docker-publish.yml` builds amd64 + arm64 images and pushes them to GHCR as `ghcr.io/totdy/greenhousecms-{backend,frontend}`. A `vX.Y.Z` tag publishes `:X.Y.Z` and `:latest`; pushes to `main` publish `:main`.

- The frontend image serves the SPA on port 3000 and proxies `/api/` to `backend:8000`, so a deployment only needs to expose that one port.
- The backend stores SQLite in `/app/data` (`DATABASE_URL=sqlite:///data/greenhouse.db`); mount persistent storage there and make sure the container's user can write to it.

## Gotchas

- **Docker Desktop on macOS and port 80:** ports below 1024 only answer on `localhost` unless *Settings → Advanced → Allow privileged port mapping* is on. Without it, other devices on the LAN (phones) get "connection reset" on port 80 while higher ports work.
- `requirements.txt` must be UTF-8 for the backend image build.
- Schema changes need an Alembic migration **and** a manual `alembic upgrade head` against existing databases; `create_all()` won't add columns.

## Commits

Commits and PRs have a single human author: don't add `Co-Authored-By` or "Generated with" attribution lines for AI tools.
