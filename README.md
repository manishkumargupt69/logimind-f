# TMS Frontend

Angular 19 single-page application using PrimeNG (Aura + Ultima theme) for transport management: bookings, operations, procurement, master data, and live vehicle tracking.

## Project Instructions
- For future project-specific coding guidance and implementation rules, use [`AGENTS.md`](D:\Projects\Tms-frontend\AGENTS.md).

## Getting Started
- Install: `npm install`
- Dev server: `npm start` → http://localhost:4200/
- Build: `npm run build`
- Format check: `npm run format:check`

## Environments
Edit `src/environment/environment.ts` (and dev/prod/test variants):
| key        | purpose                         | default                        |
|------------|---------------------------------|--------------------------------|
| baseUrl.api    | Core API base                   | http://192.168.1.38:5012/      |
| baseUrl.ai  | AI/utility API base             | http://34.100.253.156:8000/    |
| secretKey  | Client-side crypto seed         | Innolabs                       |

## Architecture (quick view)
- Routing: `app.routes.ts` with lazy modules for dashboards, operations, procurement, master, tracking, apps, utility, blocks. AuthGuard protects feature routes; auth flows handled under `/auth/*` with Login/Otp guards.
- Layout: `AppLayout` shell from Ultima theme (header + sidebar) wraps authenticated pages.
- UI: PrimeNG + Ultima + Aura preset overrides (`app.config.ts`); Leaflet for maps; AG Grid where used.
- Data: HttpClient services using `environment.baseUrls.api` and endpoint maps in `app/apiEndPoint.ts`; TrackingService caches responses with `shareReplay`.
- Cross-cutting: `AuthInterceptor` injects Authorization/Company/Role/Branch/etc headers and toggles `LoaderService`; `UtilityService` shows snackbars on HTTP errors.

## Key Feature Areas
- Booking Requests: create/edit/list/status/execution plan pages under `pages/booking-request`.
- Operations: transport and non-transport planning, hub & CN management, configurable forms (`pages/operations`).
- Procurement: PR → RFQ → PO → approval, vendor portal/team/equipment (`pages/procurement`).
- Master Data: geo location, client/party, network, items, finance, process, API, documents, admin (`pages/master`).
- Tracking: live fleet map with filters, status tabs, summary tiles, playback (`pages/tracking`).
- Auth: login/register/OTP/reset/lockscreen with guards (`pages/auth`).

## Development Conventions
- Theme: Ultima paid theme + Aura preset; keep form density consistent (see overrides in `app.config.ts`).
- Coding: Prefer typed models; keep API shapes in one place (`apiEndPoint.ts`, services).
- Formatting: run `npm run format:check` before PRs.

## Roadmap / Gaps
- API contracts: add OpenAPI specs and generated clients.
- Tests: add unit specs for interceptors/guards/services and E2E for auth, booking, procurement, tracking.
- CI: GitHub Actions workflow added (build + format check); extend with tests when ready.
- Docs: see `docs/architecture.md` for deeper structure; expand with module-level readmes as features grow.
