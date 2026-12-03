# SpaceX Rocket Catalog — Allo Bank Frontend Technical Test

A frontend technical assignment built with Vue 3, TypeScript, and Vuetify 3 to browse, filter, inspect, and locally create SpaceX launch vehicles using the Launch Library 2 API (`v2.2.0`).

---

## Original Assignment Requirements

This project implements the two-screen specification from the Allo Bank Frontend Technical Assignment:

- **Rocket List Screen (`/`)**: Displays each rocket's image, name, and description; supports client-side filtering and in-memory rocket creation.
- **Rocket Detail Screen (`/rockets/:id`)**: Displays the rocket's image, name, description, launch cost, country, and maiden flight.
- **Missing Data Handling**: Gracefully handles nullable or missing fields across both screens without crashing or fabricating data.
- **API**: Uses Launch Library 2 API `v2.2.0` (`https://lldev.thespacedevs.com/2.2.0`), read-only `GET` requests with `manufacturer__name=SpaceX&mode=detailed&limit=20` for the list and `/config/launcher/:id/?mode=detailed` for detail.
- **Non-Functional**: Router, state management, component lifecycle management, component-based architecture, loading/fail-retry/success UI states, and responsive design.

---

## Features

- **Rocket Catalog List**: Displays SpaceX launch vehicles fetched from Launch Library 2 API together with locally added rockets.
- **Client-Side Search & Filtering**: Case-insensitive partial matching against rocket name and description with whitespace normalization, reactive result counts, and zero extra API requests.
- **Add New Rocket**: Modal form with Zod validation (`full_name` and `description` required; optional `image_url`, `launch_cost`, `country_code`, `maiden_flight`) stored in Pinia in-memory state during the active session.
- **Rocket Detail View**: Dedicated `/rockets/:id` screen supporting both API and local rockets, formatted metadata, semantic description lists, and SPA `Back to Rockets` navigation.
- **UI States & Error Handling**: Skeleton loading (`AppSkeleton`), retryable error states (`ErrorState`), empty and no-search-results states (`EmptyState`), request cancellation via `AbortSignal`, and fallback image handling with timeout protection (`RocketImage`).
- **Responsive Design**: Adaptive grid and stacked mobile layouts verified across viewports from `320px` to `1920px`.

---

## Technology Stack

- **Framework**: Vue 3 (`^3.4.31`), TypeScript (`~5.6.3`), Vite (`^5.4.10`)
- **UI & Styling**: Vuetify 3 (`^3.6.14`), Sass, `@mdi/font`, Poppins (`unplugin-fonts`)
- **Routing**: Vue Router (`^4.4.0`), `unplugin-vue-router`
- **State Management**: TanStack Vue Query (`^5.108.4`) for server state, Pinia (`^4.1.0`) for client state
- **HTTP & Validation**: Axios (`^1.22.0`), Zod (`^4.6.7`)
- **Runtime & Quality**: Bun, ESLint (`^9.14.0`), Prettier (`^3.10.2`), `vue-tsc`

---

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (tested with Bun `1.4.5`)

### Installation & Local Development

```bash
git clone https://github.com/Redwolfc4/allo-frontend-test.git
cd allo-frontend-test
git checkout feat/allo-spacex
bun install --frozen-lockfile
cp .env.example .env
bun run dev
```

The development server runs at `http://localhost:3000/`.

### Environment Variables

| Variable | Default / Example | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `https://lldev.thespacedevs.com/2.2.0` | Launch Library 2 v2.2.0 API base URL (falls back to `https://lldev.thespacedevs.com/2.2.0` if omitted) |

---

## Available Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start Vite development server |
| `bun test` | Run unit and integration tests |
| `bun run typecheck` | Run TypeScript type checking (`vue-tsc --build --force`) |
| `bun run lint` | Run ESLint across the repository |
| `bun run format:check` | Verify Prettier formatting |
| `bun run build` | Type-check and build production bundle into `dist/` |
| `bun run preview` | Preview the production build locally |

---

## Project Structure

```text
src/
├── components/
│   ├── rockets/     # RocketCard, RocketImage, RocketList, RocketFilter, AddRocketDialog, RocketDetail*
│   └── ui/          # AppSkeleton, LoadingState, ErrorState, EmptyState
├── composables/     # useRockets, useRocketDetail, useCombinedRockets, useRocketFilter
├── lib/             # Environment validation (env.ts) and Axios error normalization (axios.ts)
├── pages/           # File-based routes: / (index.vue) and /rockets/:id (rockets/[id].vue)
├── plugins/         # Vuetify theme/icons and TanStack Vue Query defaults
├── router/          # Vue Router setup with auto-generated routes
├── schemas/         # Zod validation schema for Add Rocket form
├── services/        # Read-only Launch Library 2 API v2.2.0 service
├── stores/          # Pinia store for in-memory local rockets
├── styles/          # Vuetify Sass settings and typography rules
├── types/           # TypeScript interfaces and discriminated unions
└── utils/           # ID parsing, query keys, and display formatters
tests/               # Unit and integration tests (Bun test runner)
```

---

## Architecture & Technical Decisions

- **Server State vs. Client State**: API responses are cached and managed by TanStack Vue Query (`staleTime: 5 min`, `gcTime: 30 min`, `retry: false`) without duplicating server data into Pinia. Pinia stores only user-created local rockets (`local-<uuid>`), keeping server and client responsibilities cleanly separated.
- **Client-Side Filtering**: Because the Launch Library 2 SpaceX dataset fits within `limit=20` and must also filter locally created rockets, filtering runs reactively in `useRocketFilter` with zero extra network calls.
- **In-Memory Local Rockets**: Per the assignment specification, the API is read-only; newly added rockets remain available across SPA navigation during the session and reset on a full page reload (no `localStorage` persistence).

---

## API Integration

- **Base URL**: `https://lldev.thespacedevs.com/2.2.0` (read-only `GET` requests only)
- **Rocket List**: `GET /config/launcher/?manufacturer__name=SpaceX&mode=detailed&limit=20`
- **Rocket Detail**: `GET /config/launcher/:id/?mode=detailed`
- **Reliability**: Zod validates API payloads while tolerating nullable optional fields. Requests pass `AbortSignal` for cancellation on unmount or rapid route changes, and manual retry uses TanStack Vue Query `refetch()`. Local rocket detail routes (`/rockets/local-*`) and invalid route IDs execute zero API requests.

---

## Testing

- **Automated Tests (`bun test`)**: 53 unit and integration tests (379 assertions across 8 files) covering the API service, error normalization, Pinia store, Vue Query caching/cancellation, filtering, Zod form validation, formatters, and UI states.
- **Manual Browser & Production Preview QA**: Verified against `vite preview` in Chromium and Firefox across 11 viewports (`320x568` to `1920x1080`), including mocked network/HTTP error, retry, empty state, and offline-font fallback scenarios.

---

## Known Limitations & Assumptions

- **In-Memory Local Data**: Locally added rockets are not persisted across full browser reloads.
- **Launch Cost Currency**: Launch Library 2 `v2.2.0` returns `launch_cost` as a numeric string without an explicit currency field. Per project presentation preference, valid values are formatted with `Rp` as a default prefix without performing currency conversion.
- **HTTP 429 `Retry-After`**: Rate-limited responses (`429`) surface a non-looping user-friendly error message with manual retry, without parsing `Retry-After` headers (often unexposed by browser CORS).
- **External Font Loading**: Poppins is loaded from Google Fonts via `unplugin-fonts`, falling back gracefully to system `sans-serif` if external font requests fail.
- **SPA Hosting Fallback**: Direct navigation or refresh on `/rockets/:id` requires static hosts to rewrite unknown paths to `index.html`.
- **Untested / Tooling Notes**: WebKit and automated `axe`/Lighthouse CLI audits were not executed in this environment. `bun audit` reports 11 advisories (1 high, 9 moderate, 1 low) confined to dev/build tooling (`esbuild`, `minimatch`, `vite`) and 0 advisories in runtime dependencies.

---

## Submission

1. Fork: `https://github.com/Redwolfc4/allo-frontend-test`
2. Feature branch: `feat/allo-spacex`
3. Target Pull Request: `allobankdev/allo-frontend-test` (`main`)
4. Submission Form: https://forms.gle/YAbAQxPuJAdDYmRW7
