# Spec 12: Mobile UI and performance

- Status: done
- Branch: feat/12-mobile-ui-and-performance

## Goal
The problems found in the deployed app are fixed before the final polish: a compact mobile People screen, sheets that close with an X in the notch, a clickable logo, a favicon, readable Pay bands sheets and outlier list, and a calm loading screen instead of a frozen one while the free servers start, a tuned cache, and browser caching so a reload can show the last answers while the servers wake. The notch stays on the desktop cards and the phone sheets.

## Depends on
Spec 04 (reference data), spec 07 (pay bands), spec 09 (People), spec 10 (detail card and forms), spec 11 (Pay bands), spec 08 (health check, `api/health.ts`). Spec 13 (polish and README) comes after this one.

## Read first
- `docs/design/design-system.md`, `docs/design/README.md` (sections "People screen, where it differs from the mockups", "Detail card and forms", "Pay bands screen")
- **The approved mobile design:** the seven images in `docs/design/mobile-v2/` (1 people list, 2 filter menu, 3 detail sheet, 4 pay bands list, 5 pay bands sheet, 6 slow loading, 7 logo and favicon); the choices behind them are in the Decisions section below. They are the source of truth for this spec, and `private/People on mobile (v2)@1x.png` is the starting reference
- Specs 08 to 11, sections "Decisions"
- `web/index.html`, `web/src/main.tsx`, `app.tsx`, `components/top-bar.tsx`, `detail-card.tsx`, `outlier-list.tsx`, `avatar.tsx`, `corner-notch-card.tsx`, `notched-panel.tsx`, `headcount-bar.tsx`, `filter-menu.tsx`, `people-filters.tsx`, `skeleton-row.tsx`, `error-banner.tsx`, `pages/people-page.tsx`, `pages/pay-bands-page.tsx`, `api/health.ts`, `lib/use-is-mobile.ts`, `lib/scale.ts`, `test/render-app.tsx`

## Scope
In. Mobile means below 640px. Desktop does not change except where stated.

**A. Mobile People layout** (board 1)
- Header: one row, "acme pay" logo pill on the left, then search, Export and add (+) circles (44px). The + opens the Add employee form. The People / Pay bands nav pill is on its own full-width row.
- Title row: "People" with "N people · M countries" at its right, replacing the headcount bar and the "Pay bands ↗" link. N and M come from the API, never typed in. A skeleton while loading, never "0 people".
- The notched panel is replaced by a full-width search box and one horizontally scrolling row of filter pills (Country, Job title, Department, Pay position) with a fade at the right edge. A pill with a selection is ink with a lime count. At least 6 rows show on a 390 × 844 screen.
- The search circle in the header focuses the search box.
- The filter menu (board 2) opens as a white panel under the pill row, 16px from each edge whatever pill opened it, so it is never cut off. The pill row stays visible and the list is dimmed.

**B. Detail card and sheets** (boards 3 and 5)
- The notch button on the detail card changes from the pencil to an X named "Close"; the bottom Close button is removed. On the phone sheets the notch is the same as on desktop (36px cut-out, 48px lime X in it), and the X sits 2px in from the top and the right edge of the screen so it does not touch the edge.
- Edit and Delete show a pencil and a trash icon with their text, on mobile and desktop.
- Avatar initials are ink on the light avatar colours (contrast at least 4.5:1).
- The sheet hugs its content (no empty dark area).

**C. Pay bands** (boards 4 and 5)
- Country figures on mobile: a card with Median (large), Minimum, Maximum, Average, People and Total payroll as tiles.
- Role rows: a legend row (middle 50%, median) above the rows.
- Sheet: median large, then a 2×2 grid (minimum, maximum, 25th and 75th percentile); the plot with a legend; one lime "Show N people ↗" button (the only ↗ in the sheet); the outliers as a plain section with five rows and "See all N outliers in People" (outliers only).
- The plot axis does not start at 0: it covers the group's own range in four even steps on tidy numbers, with the minimum inside it.
- Outlier rows (all widths): dot, avatar, name and gap to the median on the left, salary and pill stacked on the right. The salary never wraps and the name truncates first.

**D. Logo link:** the "acme pay" logo is a link to People on every screen and width, with a visible focus ring.

**E. Favicon and app icons:** a lime circle with an ink lowercase "a" (option B on the Logo and favicon board). Files in `web/public/`: `favicon.svg`, `favicon.ico` (16, 32 and 48px), `apple-touch-icon.png` (180px), `icon-192.png`, `icon-512.png` and `site.webmanifest` (name, short name, icons, theme and background colour). `index.html` links them and sets `theme-color`.

**F. Slow first load** (board 6). Nothing technical is shown to the user.
- The web app calls the health check once when it opens, so the API and Neon start waking before the first list request. The result is ignored: no error is shown for it.
- The skeleton rows show as usual. When the first request of a screen is still pending after 3 seconds, one quiet line is added under the search box: "Still loading, one moment…" (`role="status"`). It goes when the data arrives. A failure shows the usual error banner with Try again.
- Applies to People and Pay bands.

**H. Faster screens (cache in the web app)**, no new library:
- **Stale times:** one default for the app (30 seconds). Pay bands and a group's drill-down 5 minutes, because they only change when someone saves an employee, and saves already refresh them. Reference data stays as it is (never stale). Filter options 1 minute.
- **Cache time:** 10 minutes, so coming back to a screen shows it at once.
- **Prefetch:** while on People, Pay bands is loaded in the background (and the group of the default tile); while on Pay bands, the People list for its default view. The next page of the list is prefetched when the current one has loaded. A tile or row prefetches its group when hovered or focused.
- **Keep old data on screen** while a changed view loads, for the filter options and the group drill-down (the list already does this), so a filter change does not blank the panel.
- The cache stays in memory. It is not saved across reloads (that needs a new library and an ADR; see decision 10).

**I. Browser caching from the API** (one small API change)
- The API sets `Cache-Control` on three read-only endpoints: `GET /api/reference-data` gets `private, max-age=3600, stale-while-revalidate=86400`; `GET /api/pay-bands` and `GET /api/pay-bands/group` get `private, max-age=60, stale-while-revalidate=600`. `private` because the figures are salaries.
- The browser then keeps these answers across reloads and shows them at once, even when Render is asleep, and refreshes them in the background.
- Everything else is not cached: the People list, the employee, the filter options, the CSV export, errors and every write. No employee row and no name or email list is cached except the outliers inside a group's answer.
- After a save, add or delete in this tab, pay-band and group requests use `cache: 'no-cache'` for the next 60 seconds, so the browser asks the server instead of using its saved copy and the new figures show.
- Swagger shows the header on the three responses.

**G. Dropdown:** the filter menu panel (A) is the dropdown fix. No other dropdown problem is known; if one turns up it gets its own change later.

Out: any API change other than the three headers in I; a localStorage cache (needs a library and an ADR; listed in spec 13's "what I would do next"); saved views and view pills (not in v1); sorting on mobile; desktop redesign; README, docs pass and the deployed-app check (spec 13). An external pinger that keeps the servers awake is described in the README in spec 13; it is not code.

## API contract
Only response headers change, no new endpoint, no change to bodies, status codes or errors.

| Endpoint | `Cache-Control` |
|---|---|
| `GET /api/reference-data` | `private, max-age=3600, stale-while-revalidate=86400` |
| `GET /api/pay-bands` | `private, max-age=60, stale-while-revalidate=600` |
| `GET /api/pay-bands/group` | `private, max-age=60, stale-while-revalidate=600` |
| all others, errors included | none (never cached) |

The health check is `GET /api/health`.

## Rules
- DP1 to DP3: full amounts with the currency code; compact only where DP3 allows (matrix tiles, mobile rows, plot axis).
- E5: the number of countries comes from the reference data.
- L3: Export still downloads the whole filtered list.
- The count line shows the whole organisation, as the headcount bar did.
- Not in v1 (design README): checkboxes, columns picker, view pills.
- Contrast: normal text at least 4.5:1.
- Failed requests are still not retried automatically; the "Still loading" line is not a retry, and Try again stays the only retry.

## Test cases (red list)

The unit tests cannot see styles. The layout lines (notch spacing, no overlap, the scrolling fade) are ticked because their structure is tested, and are confirmed only by the manual test.
Mobile header and title row
- [x] below 640px the header has the logo, search, Export and add buttons in one row, and the nav pill is a separate full-width row
- [x] the circles have accessible names and are at least 44px square
- [x] the search button moves focus to the search box
- [x] the add button opens the add form
- [x] the title row shows "10,000 people · 6 countries" from the API and the reference data, with no headcount bar and no "Pay bands ↗" link
- [x] while the counts load the line is a skeleton, not "0 people"

Mobile filters and list
- [x] there is no notched panel; the search box is full width
- [x] the four filter pills are in one row that scrolls sideways and does not wrap
- [x] a pill with a selection shows its count
- [x] a filter menu opens under the pill row with the same options as on desktop, and applying it changes the list and the URL
- [x] Export is an icon button with an accessible name and downloads the filtered list
- [x] at 1024px and above the header, headcount bar, notched panel and "Pay bands ↗" link are unchanged

Detail card and sheets
- [x] the card has no "Close" button at the bottom; the notch button is an X named "Close"
- [x] the X closes the card, removes `employee` from the URL and returns the focus to the row
- [x] Edit (pencil) and Delete (trash) show an icon and their text; Edit still opens the edit form
- [x] on the phone sheets the X button is 2px from the top and right edges of the screen, inside the same notch cut-out as on desktop
- [x] avatar initials use the ink colour on every light avatar background with a contrast ratio of at least 4.5:1 (unit test over the avatar colour table)

Pay bands
- [x] the mobile country card shows Median, Minimum, Maximum, Average, People and Total payroll with the currency code
- [x] the sheet shows its four figures in a two-column grid, with the median above
- [x] the sheet's outliers part is a plain section; the sheet has one ↗, on the "Show N people" button
- [x] "See all N outliers in People" opens People for the group, outliers only
- [x] the plot axis starts at or below the group's minimum and not at 0 unless the minimum is 0
- [x] an outlier row keeps the salary on one line and truncates a long name

Logo
- [x] the logo is a link named "acme pay" to `/people`, on People, Pay bands and Status
- [x] clicking it from Pay bands opens People; it can be reached and used with the keyboard

Favicon
- [x] `index.html` links `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, the manifest and a `theme-color`
- [x] every icon file linked or listed in the manifest exists in `web/public/` (unit test reading the files)

Slow first load
- [x] the app sends one health request when it opens and shows nothing if it fails
- [x] a list request still pending after 3 seconds shows "Still loading, one moment…" under the search box (fake timers)
- [x] data that arrives within 3 seconds shows no such line
- [x] the line has `role="status"` and disappears when the data arrives
- [x] a failed request replaces it with the error banner and Try again
- [x] the same line works on Pay bands

Cache
- [x] opening Pay bands after People shows it with no skeleton and sends no second request while the data is under 5 minutes old
- [x] going back to a People view that was open less than 30 seconds ago sends no new request
- [x] after People loads, Pay bands is requested once in the background
- [x] after a page of the list loads, the next page is requested once; the pager then shows it at once
- [x] hovering or focusing a tile requests its group once; selecting it then shows the drill-down at once
- [x] saving, adding or deleting an employee still refreshes the list, the filter options, the pay bands and the group (the data shown is never stale after a save)
- [x] changing a filter keeps the filter options visible until the new data arrives, then replaces them
- [x] a failed background prefetch shows nothing

Browser caching (API, Supertest)
- [x] `GET /api/reference-data` answers with `Cache-Control: private, max-age=3600, stale-while-revalidate=86400`
- [x] `GET /api/pay-bands` and `GET /api/pay-bands/group` answer with `Cache-Control: private, max-age=60, stale-while-revalidate=600`
- [x] the employee list, one employee, the filter options, the CSV export and an error answer have no `max-age` (never cached)
- [x] a successful write (POST, PATCH, DELETE) answer has no `max-age`
- [x] the response bodies and status codes of the three endpoints are unchanged

Browser caching (web)
- [x] pay-band and group requests use the default cache mode normally
- [x] after a successful save, add or delete, pay-band and group requests use `cache: 'no-cache'` for the next 60 seconds, then the default again (fake timers)


## Implementation notes
- First step: update `docs/design/README.md` (the mobile lines it now contradicts, the X in the notch, edit and delete icons, the "Still loading" line, the favicon). The images in `docs/design/mobile-v2/` are the visual reference; add them to the table in that README.
- Reuse `useIsMobile`. Put the mobile People header and filter row in their own components instead of adding `sm:` conditions to the desktop ones.
- The scrolling row is a `flex` with `overflow-x-auto` and `shrink-0` pills and a mask for the fade; hide the scrollbar, not the scrolling.
- The count line uses the data the headcount bar already loads: no new request.
- Phone sheets: the same notch mask as the desktop card (radius 36px), moved 2px in: centred 26px from the top and right, with the 48px lime button `absolute` at 2px from both. The backdrop keeps the usual dim. Desktop cards keep the existing notch.
- Cache: set `defaultOptions.queries` (`staleTime: 30_000`, `gcTime: 600_000`) on the `QueryClient` in `main.tsx`; override `staleTime` for pay bands and pay group (5 minutes) and filter options (1 minute) in their hooks. `NO_AUTO_RETRY` stays on every query. Prefetch with `queryClient.prefetchQuery` using the same query function and key as the hook, so it fills the same cache entry; `placeholderData: keepPreviousData` on filter options only (see decision 11). Mutations already invalidate by key (check pay bands and groups are in that list).
- Headers: one small function `cacheFor(maxAge, staleWhileRevalidate)` in `api/src/http/` used by the three routes; no global middleware, no library. Document the header in the OpenAPI definitions of the three endpoints. Add a line to `docs/performance.md`.
- Web: a module `lib/fresh-after-save.ts` holds the time of the last successful write; `fetchPayBands`, `fetchPayGroup` pass `cache: 'no-cache'` while it is under 60 seconds old; the three write hooks set it. A reload within 60 seconds of a save loses it, so the figures can be up to 60 seconds old then; accepted.
- `useSlowLoading(isPending, 3000)` in `lib/` returns true once the request has been pending for 3 seconds; the screens show the one text line when it is true. No new component.
- Health ping: call `fetchHealth` from a `useEffect` in `app.tsx`, once, with the error caught and ignored.
- `top-bar.tsx`: wrap the logo in a `Link to="/people"`, keeping its look.
- Icons: generate the PNGs and the ICO from `favicon.svg` once; the ICO holds PNG images. Commit the results, not the script.
- `outlier-list.tsx`: the salary `<span>` has no `shrink-0` or `whitespace-nowrap`; that is the likely cause of the overlap, to be confirmed at 360px first.

## Manual test
1. At 390px on People: compare with board 1 and the PNG. Scroll the pills, open each, apply one. Search circle focuses the box. + opens the form. Export downloads the filtered rows.
2. Open an employee: X in the notch closes the card, Edit opens the form, no Close at the bottom, icons on Edit and Delete. The X is clear of the screen edge. Repeat on desktop.
3. Pay bands at 390px: country card, legend, a row's sheet (2×2 figures, plot, one ↗, outliers, no overlap). Desktop at a narrow card width: no overlapping salary.
4. Click the logo from Pay bands and from Status: People opens.
5. Browser tab and a bookmark show the new icon; open `/favicon.ico` and `/site.webmanifest`.
6. Slow start: let Render and Neon sleep (about 15 minutes idle), open the Vercel URL: skeleton rows, after 3 seconds "Still loading, one moment…", then the list appears without a reload. Stop the API and reload: the error banner shows, Try again works after starting it.
7. Cache: open People, then Pay bands: no skeleton. Back to People: no skeleton. Browser network tab: no repeated requests within the stale times. Edit an employee, then open Pay bands: the figures changed.
8. Headers: in the browser's network tab, `reference-data`, `pay-bands` and `pay-bands/group` show `Cache-Control`; reload the page, then they come from the disk cache. The People list and the export show none. In Swagger the three responses list the header.
9. After the merge, repeat 1 to 8 on the Vercel URL.

## Definition of done
- [x] Tests green, lint clean (CI runs on the pull request)
- [ ] Manual test passed, at 390px and on the deployed URL
- [x] Swagger shows the three headers
- [x] Docs updated (`docs/design/README.md`, `docs/performance.md`, architecture if files moved, `ai-workflow.md`)

## Decisions
1. **This reverses spec 09's mobile choices** (same notched panel as desktop, no search icon in the header, headcount bar always shown). The images in `docs/design/mobile-v2/` are the new mobile design and `docs/design/README.md` records it.
2. **Export stays on mobile** as a third circle in the header, because CSV export is a must-have.
3. **The Pay bands and Status headers** are the same compact header with search only; add and Export are People actions.
4. **The notch stays on the desktop cards and the phone sheets.** The detail card's notch holds an X instead of the pencil, replacing spec 10 decision 15, and the Close button at the bottom goes. On the phone sheets the notch is the same as on desktop. The X is only 2px away from the screen edge, so it does not touch it.
5. **One ↗ per Pay bands sheet**, on the "Show N people" button. This changes spec 11 decision 9.
6. **The plot axis does not start at 0**, because a plot from 0 squashes the box of an INR group. It uses four even steps on tidy numbers, as drawn.
7. **Outlier rows:** the salary never wraps; the name gives way first.
8. **Slow load:** the user sees only skeleton rows and, after 3 seconds, one plain line. No mention of servers. A health ping on open starts the API and Neon earlier. An external pinger would keep them awake but needs an account elsewhere, so it is documented in spec 13, not built here.
9. **Favicon:** option B, a lime circle with an ink "a". It shows on light and dark browser tab bars, where an ink square would disappear on dark. The "a" is drawn as a path, not text, so the SVG needs no font. One source SVG, the rest generated from it.
10. **Cache:** the library's own cache, tuned (H), plus browser caching through response headers (I), which keeps answers across reloads with no library. A localStorage cache needs a library and an ADR, and the headers already give most of the benefit, so it is only listed in spec 13's "what I would do next" together with the external pinger.

11. **No `keepPreviousData` on the drill-down.** It would show the numbers of the old group under the title of the new one for a moment, which is misleading. The hover prefetch and the 5 minute stale time make the next group appear at once instead. Only the filter options keep their previous counts. This amends section H.

## Open questions
None. The 3-second wait before the "Still loading" line is settled.
