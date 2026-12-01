# Spec 09: People screen

- Status: done
- Branch: feat/09-people-screen

## Goal
The HR manager can find employees in the web app: search, filter, sort and page through the list, see each person's gross, net and position against the median, and download the same list as CSV.

## Depends on
Spec 04 (`GET /api/employees`, `GET /api/employees/filter-options`), spec 07b (`GET /api/employees/export`), spec 08 (shell, tokens, query client, `ErrorBanner`, `Skeleton`).

## Read first
- Business rules E3 to E5, L1 to L3, P4, P5, P8, D1 to D3, DP1, DP2, S2 (loaded automatically)
- ADR-010; `docs/design/design-system.md` and `docs/design/README.md`
- Mockups: `people.html` (all but the detail card), `filter-menu.html`, `people-mobile.html` (header, title and list, not the bottom sheet), `states.html` sections 01 to 03
- `docs/specs/04-list-employees.md` and `07b-csv-export.md`, section "API contract"
- `web/src/app.tsx`, `main.tsx`, `config.ts`, `api/health.ts`, `components/`, `pages/`, `styles/`, `test/setup.ts`

## Scope
In:
- Title, headcount-by-country `SegmentedBar`, "Pay bands ↗" link
- `NotchedPanel` (notch CSS, first use): filter pills Country, Job title, Department and Pay position, the search box, Export
- `FilterMenu` for the four pills, with "Outliers only" in the Pay position menu
- Table: name with `Avatar`, job title, department, country, gross, net, vs median (`DeltaPill`); sorting; pagination
- Search, filters, sort and page kept in the URL
- Loading, no results and load error states
- ⌘K pill in `TopBar` and the ⌘K / Ctrl+K shortcut
- Responsive layout, including the compact mobile list

Out: detail card, row click, bottom sheet, add button, add, edit and delete forms, toasts (spec 10); everything under "not in v1" in `docs/design/README.md`; choosing the page size; any API change.

## API contract
No change. Uses the three `GET` endpoints of specs 04 and 07b.

| URL parameter on `/people` | Values (same names as the API) |
|---|---|
| `search` | text (L1) |
| `country`, `jobTitle`, `department`, `position` | repeatable |
| `outliersOnly` | `true` |
| `sort`, `order` | `name`, `salary`, `vsMedian`, `hireDate`; `asc`, `desc` |
| `page` | 1 or more |

Defaults are left out of the URL. Unknown parameters and values that are not allowed are ignored, so a bad link still shows the list.

## Rules
- L1 to L3, P4, P8, P5, D3, DP1, DP2.
- Search, filtering, sorting and paging happen on the server. The web app computes no statistics and no net salary.
- Page size is 10 (L2). Changing search, a filter or the sort goes back to page 1.
- `DeltaPill` takes its look from `payPosition` (P4, never recomputed): `+8%` or `−9%` with a whole number, or `At median`.
- Employee amounts show the currency code in both the gross and net columns (DP2), although the mockup shows it once.
- Sortable columns are Name, Gross salary and vs median. The other headers have no sort control.
- Filter option counts are headcount under the other active filters. A filter pill with a selection turns ink and shows the number selected.
- The headcount bar shows the whole organisation, whatever the search and filters.
- Ticks in a menu apply only with its "Show N people" button ("Apply" in the Pay position menu). Closing the menu discards them. "Clear" unticks everything in the menu.
- The search box waits 300 ms after the last key. A search replaces the history entry; a filter, sort or page change adds one.
- While filter options load, a menu shows skeleton rows and its button reads "Apply". If they fail, the menu shows "Could not load the options." with "Try again", the headcount bar is hidden, and the table keeps working.
- Failed requests are not retried automatically; "Try again" is the only retry.

## Test cases (red list)
Formatting and URL (unit)
- [x] an INR amount uses Indian digit grouping with its code: `INR 18,40,000` (DP1, DP2)
- [x] other currencies use standard grouping with their code: `USD 142,000` (DP1, DP2)
- [x] an `above` delta reads `+8%` and a `below` delta reads `−9%`, rounded to a whole number
- [x] an `at` position reads `At median`, whatever the percent (P4)
- [x] search, repeated filters, outliers only, sort, order and page are read from the URL and written back unchanged
- [x] defaults are not written to the URL
- [x] unknown parameters and values that are not allowed are ignored

Table
- [x] the page requests `/api/employees` with the parameters in the URL
- [x] a row shows name, initials, job title, department, country name, gross, net and vs median
- [x] skeleton rows show while the list is loading, and the filters stay usable
- [x] the footer reads `1–10 of 10,000`, and Previous is disabled on the first page
- [x] Next and Previous change `page` in the URL and request that page; Next is disabled on the last page
- [x] a page past the end goes to the last page
- [x] choosing a sortable header sorts ascending, choosing it again sorts descending, both marked with `aria-sort`
- [x] changing the sort goes back to page 1

States
- [x] no results shows "No employees match these filters" with the active filters and search echoed
- [x] "Clear filters" removes search, filters and page, and keeps the sort
- [x] a failed list shows "Could not load employees", "The server did not respond. Your filters are kept." and "Try again" in place of the table
- [x] "Try again" requests the list again with the same parameters

Search
- [x] typing requests the list once, 300 ms after the last key, with `search` in the URL (L1)
- [x] a new search goes back to page 1
- [x] opening a URL with `search` fills the search box
- [x] going back in the browser updates the search box

Filters
- [x] opening the Country menu lists every country by name with its count from filter options
- [x] the filter options request carries the active search and filters
- [x] the menu search narrows the listed options without losing ticks
- [x] ticking options changes the button to "Show N people", the sum of the ticked counts, or of all counts when none is ticked
- [x] "Show N people" applies the ticks to the URL, goes to page 1 and closes the menu
- [x] closing the menu without applying changes nothing
- [x] "Clear" then "Show N people" removes that filter and keeps the others
- [x] the Job title and Department menus apply `jobTitle` and `department`
- [x] the Pay position menu applies `position` with its "Apply" button, with options Above, At and Below median and no counts (P8)
- [x] the "Outliers only" checkbox in the Pay position menu sets and removes `outliersOnly`, and counts in the pill's number (P5)
- [x] a pill with a selection shows the number selected
- [x] failed filter options show "Could not load the options." with "Try again" in the menu, no headcount bar, and the table still lists employees

Headcount bar
- [x] the bar shows each country's share of headcount, with an accessible label listing all of them
- [x] a country with no employees has no segment
- [x] the bar asks for filter options without parameters, so filters do not change it

Export
- [x] Export links to `/api/employees/export` on the configured API with the active search, filters and sort, and without `page` (L3)

⌘K
- [x] the top bar shows a Search pill; choosing it on People focuses the search box
- [x] ⌘K and Ctrl+K focus the search box and prevent the browser default
- [x] on Pay bands, the pill and the shortcut go to People and focus the search box
- [x] the pill reads `⌘K` on Apple devices and `Ctrl K` on others

Mobile
- [x] below 640px each employee is a list item with name, job title and `DeltaPill`, instead of the table
- [x] below 640px Export is icon-only and keeps its accessible name

Added after review
- [x] a typed space stays in the box after the search is applied without it
- [x] a filter applied while a search is still waiting is kept
- [x] Ctrl+Shift+K and Ctrl+Alt+K are left to the browser
- [x] a search read from the URL is trimmed, so a link keeps its page
- [x] while another view loads, the headers, the pager and the keyboard focus stay, and the old range is not shown
- [x] a pager button on the first or last page is disabled but keeps the focus

## Implementation notes
- `api/employees.ts`: the requests, with Zod schemas for only the fields the screen reads.
- `lib/`: `people-params.ts` (URL to query and back), `format.ts` (amounts, delta, country names).
- `components/`: `segmented-bar`, `notched-panel`, `filter-menu`, `avatar`, `delta-pill`, `employee-table`. shadcn: `popover`, `checkbox` only.
- `ErrorBanner` gains an optional title; the status page stays as it is.
- Query keys hold the parameters, so a visited page or filter shows from the cache.
- Export is a plain link: the browser streams the file to disk and the page holds nothing in memory.
- Country, job title and department counts already cover "Show N people": each employee has one value per filter, so ticked counts add up. No extra request.
- The headers and sort arrows follow the mockup; new CSS values only as tokens taken from the named mockups.

## Manual test
1. `pnpm dev` on the seeded `dev` branch, open `/people`: layout matches `people.html` without the detail card; "1–10 of 10,000".
2. Search `emp-00412`: one row. Reload: same result. Clear the box: the full list.
3. Country: India and United States, apply: the button's number equals the total shown. INR and USD grouping differ.
4. Open Job title: counts reflect the two countries.
5. Sort by vs median descending with outliers only: highest first, pills in lime and sky.
6. Page forward twice, then change a filter: back on page 1.
7. Export: the CSV row count equals the total, in the same order.
8. A search that matches nobody: empty state; "Clear filters" restores the list.
9. Stop the API, change a filter: error banner, filters kept. Start it, "Try again": rows appear.
10. On `/pay-bands` press Ctrl+K: People opens with the search box focused.
11. At 390px and 800px: no horizontal page scroll; filters, search and Export usable by touch and keyboard.
12. After the merge: repeat steps 1, 3 and 7 on the Vercel URL.

## Definition of done
- [ ] Tests green, lint clean, CI green
- [ ] Manual test passed, including on the deployed URL
- [x] Docs updated (README, architecture, ai-workflow; `docs/design/README.md` for the decisions below)

## Decisions
1. "Outliers only" is a separate checkbox at the bottom of the Pay position menu, counted in that pill's number. No mockup has a control for it.
2. Mobile uses the same notched panel: wrapping pills, a full-width search box, icon-only Export, the compact list and the desktop pager. No search icon in the header, and no saved-view pills.
3. The headcount bar is an overview of the whole organisation and ignores the filters.
4. The Pay position menu button reads "Apply": the API gives no position counts, and a number is not worth one more request.
5. No hire date column. `sort=hireDate` works from the URL only. Job title, Department, Country and Net have no sort arrows, because the API cannot sort by them.
6. The add button and row click arrive with spec 10, so nothing on screen does nothing.
7. The shortcut label is `Ctrl K` on non-Apple devices. Both key combinations work everywhere.
8. A failed Export shows the API's JSON error. Accepted for v1.
9. A search replaces the history entry, so Back never steps through half-typed searches.
10. A failure of the filter options stays inside the menus and the headcount bar, as the table does not depend on them.
