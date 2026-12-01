# Spec 08: Frontend shell, design tokens, health check page, Vercel deploy

- Status: done
- Branch: feat/08-frontend-shell

## Goal
The HR manager can open the deployed web app and move between People and Pay bands (empty for now). The developer can see on one page that the web app reaches the deployed API and its database.

## Depends on
Spec 00 (`GET /api/health`, CORS through `WEB_ORIGIN`, CI, Render deploy).

## Read first
- ADR-008, ADR-009, ADR-010
- `docs/design/design-system.md` and `docs/design/README.md`
- Visual reference, only the parts named: the frame and header of `mockups/people.html`, the headers of `mockups/people-mobile.html` and `mockups/pay-bands-mobile.html`, sections 01 and 03 of `mockups/states.html`

## Scope
In:
- `web/` package in the pnpm workspace: React, Vite, TypeScript strict, Tailwind, shadcn/ui setup, React Router, TanStack Query, `@fontsource/outfit` (300, 400, 500), Vitest with React Testing Library
- Design tokens: all colours of the design system in `web/src/styles/tokens.css`, mapped into the Tailwind theme
- `AppFrame` and `TopBar` (logo pill, nav pills, profile circle), with the mobile rules of the design system. Below 640px: the logo with the two nav pills under it, no menu and no profile circle
- Routes: `/people` and `/pay-bands` (page title only), `/status` (health check, not in the navigation). `/` and unknown paths redirect to `/people`
- Health check page, built from existing components only (no mockup, on purpose): title "Status" and one white card with an "API" row and a "Database" row. `Skeleton` while loading with the muted line "The server can take about a minute to wake up." under it, inside the same card (no timeout), `ErrorBanner` with "Try again" in place of the card on failure
- `VITE_API_URL` validated with Zod at startup; `web/.env.example`
- Root `dev`, `test`, `build` and `lint` cover both packages; CI also builds `web/`. Render is unaffected because it uses `--filter api`
- Vercel deploy (root directory `web/`), with a rewrite so a deep link or reload serves the app
- README (run and deploy the web app) and `docs/architecture.md` (web folders)

Out: search pill and ⌘K (spec 09), employee data, tables, filters, notched panels, detail card, forms, toasts, dialogs, any API change, CORS for Vercel preview URLs.

## API contract
No change. The page reads `GET /api/health` (spec 00): 200 `{ "status": "ok", "db": "ok" }`, 503 `{ "status": "degraded", "db": "down" }`.

| Result | Page shows |
|---|---|
| 200 with the ok body | Card: API "OK", Database "OK" |
| 503 with the degraded body | Banner: "The database is not responding." |
| No response, another status, or an unexpected body | Banner: "The server did not respond." |

## Rules
- No business rule applies: the page shows no employee data.
- `design-system.md`: no new colours, radii or components. Status is always written as text, never colour alone. Touch targets at least 44px.

## Test cases (red list)
- [x] config rejects a missing `VITE_API_URL` with a message that names the variable
- [x] config rejects a `VITE_API_URL` that is not an http or https URL
- [x] config removes a trailing slash from `VITE_API_URL`
- [x] the top bar shows "acme pay" and a primary navigation with the links People and Pay bands
- [x] the link of the current page is marked `aria-current="page"`, and the other is not
- [x] choosing Pay bands shows the page titled "Pay bands"
- [x] `/` redirects to `/people`
- [x] an unknown path redirects to `/people`
- [x] the status page shows a loading skeleton while the health request is pending
- [x] the pending status page shows "The server can take about a minute to wake up."
- [x] the status page requests `/api/health` on the configured API address
- [x] a healthy response shows API "OK" and Database "OK"
- [x] a 503 degraded response shows "The database is not responding." with a "Try again" button
- [x] a network failure shows "The server did not respond." with a "Try again" button
- [x] another status or an unexpected body shows "The server did not respond."
- [x] "Try again" requests health again and shows the card when it succeeds
- [x] a new visit asks again and shows the skeleton, not the last answer
- [x] an offline browser shows "The server did not respond."
- [x] a failed check is not retried when the window gets focus or the browser reconnects

## Implementation notes
- `web/src`: `styles/`, `components/` (ours), `components/ui/` (shadcn), `pages/`, `api/` (health request).
- Add a shadcn component only if this spec uses it (ADR-010): `Skeleton` is likely the only one.
- The web app declares its own health response type. No shared package for one type.
- The health query does not retry on its own, so "Try again" is the only retry and tests stay deterministic.
- Component tests fake `fetch`; no real network.
- Env files in `web/`, gitignored except the example: `.env.development` with `VITE_API_URL=http://localhost:3000`. Production value is set in Vercel. Vite fixes it at build time, so a change needs a redeploy.
- The developer creates the Vercel project, then sets `WEB_ORIGIN` on Render to the bare Vercel origin.
- Notch CSS arrives with spec 09, its first use.

## Manual test
1. `pnpm dev` (API and web), open `http://localhost:5173`: you land on People; the frame, top bar and font match the header of `people.html`.
2. Click Pay bands: the title and the active pill change. Reload: the same page loads.
3. Open `/status`: skeleton, then API "OK" and Database "OK".
4. Stop the API, reload `/status`: "The server did not respond." Start it again and press "Try again": the card appears.
5. At 390px width: no frame, full-height gradient, both pages reachable, no horizontal page scroll.
6. Tab through the top bar: every link is reachable with a visible focus ring.
7. On the Vercel URL: open `/status` directly, expect both "OK" (the first load can take about a minute) and no CORS error in the console.

## Definition of done
- [x] Tests green, lint clean, CI green
- [x] Manual test passed, including on the deployed URL
- [x] Docs updated (README, architecture, ai-workflow)
