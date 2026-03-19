# AtmosView Frontend

Interactive weather-visualization frontend for **AtmosView**, built with **Next.js 15**, **React 19**, **TypeScript**, **Tailwind CSS**, and **Leaflet**.

This application connects to the AtmosView backend and renders meteorological data for **Central Asia** from two model sources:

- **GFS / GRIB** weather variables
- **WRF** regional model output

It provides an immersive full-screen map UI with variable switching, time controls, animated wind particles, hover inspection, legends, request logs, and multiple basemap modes.

---

## Related repositories

- Frontend repository: `atmosview-frontend`
- Backend repository: `https://github.com/MeyiGi/atmosview-backend`

The backend exposes FastAPI endpoints for GRIB- and WRF-based weather rendering and metadata. According to its repository documentation, it reads GRIB and WRF files, serves `/weather/*`, `/wrf/*`, `/wrf/meta`, and `/logs`, and uses Clean Architecture internally.[^backend]

---

## What this frontend does

AtmosView Frontend is responsible for:

- fetching weather grid data from the backend
- rendering weather overlays on a Leaflet map
- displaying legends and hover values
- animating WRF time playback
- drawing wind particles for wind-enabled layers
- switching map basemaps (dark, satellite, terrain)
- showing recent backend request logs

Unlike a simple image-only viewer, this frontend primarily works with **raw grid endpoints** and renders weather overlays in the browser for a more interactive experience.

---

## Main features

### GFS Explorer
Available at **`/gfs`**.

Supported GFS variables:

- temperature
- pressure
- precipitation
- wind speed
- wind direction
- humidity

Features:

- manual ISO datetime selection
- quick stepping by **±6h** and **±24h**
- keyboard shortcuts for timeline navigation
- auto-scaled legend ranges based on actual grid values
- interactive hover tooltip with geographic coordinates and values

### WRF Viewer
Available at **`/wrf`**.

Supported WRF metrics:

- temperature
- pressure
- precipitation
- wind
- humidity

Features:

- loads available timestamps from `/wrf/meta`
- supports **Latest** mode when no explicit timestep is selected
- step-through controls for model outputs
- playback / pause animation for available WRF frames
- adjustable playback speed
- animated wind particles for wind-enabled data

### Request Logs
Available at **`/logs`**.

Features:

- fetches recent backend request logs
- configurable refresh interval
- configurable result limit
- success / error summary statistics
- audit-style overview of API activity

### Map experience
Shared across the weather views:

- full-screen Leaflet map
- three basemaps: **Dark**, **Satellite**, **Terrain**
- configurable overlay opacity
- floating legend and data panel
- hover coordinate/value readout
- Central Asia focus with Bishkek-centered initial view
- canvas-based overlay rendering for smoother performance

---

## Tech stack

- **Next.js 15**
- **React 19**
- **TypeScript**
- **Tailwind CSS 3**
- **Leaflet**
- **react-leaflet**
- **lucide-react**
- **date-fns**
- **clsx**
- **tailwind-merge**

---

## Project structure

```text
src/
├── app/
│   ├── layout.tsx                  # Root metadata + global layout
│   ├── page.tsx                    # Redirects to /gfs
│   └── (dashboard)/
│       ├── layout.tsx              # Shared dashboard shell
│       ├── gfs/page.tsx            # GFS map view
│       ├── wrf/page.tsx            # WRF map view
│       └── logs/page.tsx           # Request logs screen
│
├── components/
│   ├── layout/                     # Sidebar and top-level layout UI
│   ├── ui/                         # Design-system primitives
│   ├── weather/                    # Generic weather page components
│   ├── wrf/                        # WRF-specific panels
│   ├── logs/                       # Logs table UI
│   └── map/                        # Leaflet map, overlays, legend, controls
│
├── features/
│   ├── gfs/                        # GFS hooks
│   ├── wrf/                        # WRF hooks
│   └── shared/                     # Shared map keyboard / hover hooks
│
├── lib/
│   ├── api/                        # Typed API calls to the backend
│   ├── constants/                  # Variables, routes, color scales
│   ├── utils/                      # Small shared helpers
│   ├── gridRenderer.ts             # Async rendering orchestration
│   ├── grid.worker.ts              # Web Worker for pixel rendering
│   ├── colormaps.ts                # Lookup tables for variable color ramps
│   └── windUtils.ts                # Wind interpolation utilities
│
└── types/
    ├── api.ts                      # Shared API contract types
    └── env.d.ts                    # Environment variable typings
```

---

## Routing

| Route | Purpose |
|---|---|
| `/` | Redirects to `/gfs` |
| `/gfs` | GFS variable explorer |
| `/wrf` | WRF model viewer |
| `/logs` | Backend request logs |

---

## Backend integration

This frontend expects a running AtmosView backend.

### Base URL
The API base URL is read from:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

If the environment variable is missing, the frontend falls back to `http://localhost:8000`.

### Backend endpoints used by the frontend

#### GFS / GRIB
- `GET /weather/{variable}/grid?time=...`

#### WRF
- `GET /wrf/{metric}/grid?time=...`
- `GET /wrf/wind_direction/grid?time=...`
- `GET /wrf/meta`

#### Logs
- `GET /logs?limit=...`

The backend repository README documents WRF endpoints such as `/wrf/temperature`, `/wrf/pressure`, `/wrf/precipitation`, `/wrf/wind`, `/wrf/humidity`, plus `/wrf/meta` and `/logs`.[^backend-api]

---

## Frontend rendering approach

A key part of this project is that weather overlays are rendered **client-side** on top of Leaflet rather than relying only on static backend PNG images.

### How it works

1. The frontend fetches grid data from the backend.
2. The map converts viewport pixels into geographic coordinates.
3. A **Web Worker** interpolates the meteorological grid and produces pixel data.
4. The resulting `ImageData` is drawn onto a canvas overlay.
5. Wind particles are layered on top when wind grids are available.

### Why this approach is useful

- smoother interaction while panning the map
- more dynamic legends based on actual data spread
- browser-side control over opacity and overlay behavior
- easier hover inspection and future UI extensions

### Built-in rendering details

The current implementation includes:

- **auto-scaling** using real data ranges rather than rigid fixed ranges
- **unit normalization** for temperature and pressure where needed
- **edge fading** to avoid harsh rectangular overlay borders
- **near-zero precipitation transparency** so dry areas reveal the basemap
- **worker-based rendering** to keep the UI responsive

---

## Time handling

### GFS
GFS pages use ISO datetime strings such as:

```text
2025-01-29T00:00
```

### WRF
WRF pages use timestamps like:

```text
2026-03-12_120000
```

or

```text
2026-03-12_12:00:00
```

When no WRF timestamp is selected, the app can use the latest available output from the backend metadata flow.[^backend-api]

---

## Keyboard shortcuts

The weather pages include keyboard controls for faster navigation.

### GFS shortcuts
- `←` / `→` for small time steps
- `Shift + ←` / `Shift + →` for larger time steps
- number keys for quick variable selection
- `Esc` to dismiss transient error UI

### WRF shortcuts
- `←` / `→` for timestep navigation
- `Space` for play / pause
- number keys for quick metric selection
- `Esc` to dismiss transient error UI

---

## Getting started

### 1. Clone the repository

```bash
git clone <your-frontend-repo-url>
cd atmosview-frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create local environment file

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### 4. Start the development server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## Available scripts

```bash
npm run dev         # Start local development server
npm run build       # Build production bundle
npm run start       # Start production server
npm run lint        # Run linting
npm run type-check  # Run TypeScript checks
```

---

## Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:8000` | Base URL of the AtmosView backend |

---

## API typing

The frontend keeps the backend contract centralized in `src/types/api.ts`.

Important types include:

- `GfsVariableId`
- `WrfMetricId`
- `WrfMeta`
- `RequestLog`
- `WeatherGridData`

This makes it easier to keep the UI, hooks, and API client aligned as backend contracts evolve.

---

## Styling and UI system

The interface uses a dark weather-dashboard style with floating glass panels and overlay controls.

Highlights:

- custom metadata and SEO in `src/app/layout.tsx`
- Tailwind-based design tokens and utilities
- reusable UI primitives in `src/components/ui`
- floating control surfaces for variable selection, time control, legend, and status

---

## Performance notes

This project already includes several performance-oriented design choices:

- map is dynamically imported with `ssr: false`
- heavy pixel rendering is moved to a **Web Worker**
- canvas overlay is reused during panning to reduce visual snapping
- rendering logic is separated from UI controls
- typed API helpers prevent repeated low-level fetch logic

---

## Known setup notes

- This repo currently does **not** include an `.env.example` file, so `.env.local` should be created manually.
- The package name in `package.json` is currently `weather-platform`, even though the repository name is `atmosview-frontend`.
- The frontend depends on a running backend with compatible `/grid`, `/meta`, and `/logs` endpoints.

---

## Suggested future improvements

Some good next improvements for this project would be:

- add screenshots or GIF demos to the README
- add deployment instructions for Vercel or Docker
- add tests for API hooks and rendering helpers
- add an `.env.example` file
- add contribution guidelines
- document backend / frontend version compatibility

---

## License

Add your project license here, for example:

```text
MIT
```

---

## Summary

**AtmosView Frontend** is a modern meteorological visualization client focused on usability, performance, and map-based exploration. It turns backend weather grids into an interactive browser experience for exploring GFS and WRF data over Central Asia.

---

[^backend]: Backend repository overview and project structure from the backend README: https://github.com/MeyiGi/atmosview-backend
[^backend-api]: Backend API section from the backend README: https://github.com/MeyiGi/atmosview-backend
