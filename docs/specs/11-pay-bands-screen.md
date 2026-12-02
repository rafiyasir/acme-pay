# Spec 11: Pay bands screen

- Status: done
- Branch: feat/11-pay-bands-screen

## Goal
The HR manager can see on one screen what each role earns in each country and what each country costs, pick a role and country to see its pay range and who is paid unusually high or low, and jump to those people in the People list.

## Depends on
Spec 07 (`GET /api/pay-bands`, `GET /api/pay-bands/group`), spec 04 (`GET /api/reference-data`), spec 08 (shell, tokens, query client), spec 09 (`NotchedPanel`, `DeltaPill`, `Avatar`, `ErrorBanner`, `Skeleton`, `format.ts`, People URL parameters), spec 10 (`CornerNotchCard`, `BandBar` styling, "Too few people for a range" wording, `NoLongerExists`).

## Read first
- Business rules P1 to P8, S2, S6, DP1 to DP3 (loaded automatically)
- ADR-010; `docs/design/design-system.md` and `docs/design/README.md`
- Mockups: `pay-bands.html`, `pay-bands-mobile.html`, `states.html` sections 01, 03 and 08
- Spec 07, sections "API contract" and "Decisions"
- `web/src/pages/pay-bands-page.tsx`, `components/notched-panel.tsx`, `corner-notch-card.tsx`, `delta-pill.tsx`, `avatar.tsx`, `error-banner.tsx`, `no-longer-exists.tsx`, `skeleton-row.tsx`, `lib/format.ts`, `options.ts`, `people-params.ts`, `use-reference-data.ts`, `query-options.ts`, `api/employees.ts`, `api/reference-data.ts`, `test/fake-api.ts`, `test/render-app.tsx`

## Scope
In:
- Title and explanation; a rounded panel with the legend and the role × country matrix of `BandTile`s (8 roles × 6 countries), one scale per country column
- **Country figures** (new design, see decisions 1 and 2): a "By country" card with headcount, total payroll, minimum, average, median and maximum per country
- Drill-down card (`CornerNotchCard`, dark): median, minimum, 25th and 75th percentile, maximum, box plot with whiskers and outlier dots; ↗ opens People for that role and country
- Outliers card (`CornerNotchCard`, white): count, list with name, gross and `DeltaPill`; ↗ opens People for that role and country, outliers only
- Mobile (below 640px): country tabs, one row per role with a mini band; the country figures as a summary card under the tabs; a row opens a dark bottom sheet with the drill-down and the outliers
- Selected tile and country kept in the URL
- Loading, load error, "too few people", empty cell and "no employees at all" states
- `api/pay-bands.ts`: `fetchPayBands`, `fetchPayGroup` with Zod schemas for only the fields the screen reads

Out: any API change; the Gross salary and department dropdowns, and the Filters and Export buttons (not in v1, or no API behind them); export of pay bands; comparing amounts across countries (S6); saved views; the command palette.

## API contract
No change. Uses `GET /api/pay-bands`, `GET /api/pay-bands/group` and `GET /api/reference-data`.

| URL parameter on `/pay-bands` | Values |
|---|---|
| `country` | one country code: that column or tab is selected |
| `jobTitle` | one job title: with `country`, that tile is selected |

Unknown or unusable values are ignored, so a bad link still shows the screen. Links out use the People parameters of spec 09: `/people?country=IN&jobTitle=Software%20Engineer`, plus `outliersOnly=true` from the outliers card.

## Rules
- P1 to P8, S2, S6: grouping, rounding and the 5-person threshold all come from the API. The web app computes no statistic, no outlier and no position. It only places values on a scale.
- Each country column has its own scale (design README). No amount is added or compared across countries or currencies (S6); the country figures are one row per country.
- P6: a group of fewer than 5 shows its median and headcount, an empty dashed band and "band needs 5". `null` outlier count is "too few people", never 0. A group of 5 or more with none shows "No outliers".
- P7: the country figures cover all job titles and are an overview, not a peer comparison.
- DP1, DP2: amounts show the currency code, INR with Indian grouping.
- DP3: compact amounts (`17.0L`, `135k`) only in the matrix tiles, the mobile rows and the plot axis; the `aria-label` of a tile or plot has the full amount. Everywhere else amounts are full.
- Empty cells stay in the grid so the matrix keeps its shape (`states.html` section 08). The grid comes from reference data, not from the response (spec 07, decision 6).
- Failed requests are not retried automatically; "Try again" is the only retry.

## Test cases (red list)
Formatting (unit)
- [x] a compact INR amount reads in lakhs with one decimal: `17.0L` (DP3)
- [x] a compact amount in another currency reads in thousands, rounded: `135k` (DP3)
- [x] a position on a column scale is the share of its top, kept between 0% and 100%
- [x] the selected tile is read from `country` and `jobTitle`, and either alone or an unknown value is ignored

Data
- [x] the screen requests `GET /api/pay-bands` once, and the group of the selected tile from `GET /api/pay-bands/group` with its country and job title
- [x] without `country` and `jobTitle` the tile of the largest group is selected, the first one in the matrix on a tie

Matrix
- [x] shows the title, the explanation and "8 roles × 6 countries"
- [x] shows a column header per country with its currency code and a row per job title with its department, from the reference data
- [x] a tile shows the compact median, the headcount and a mini band from P25 to P75 with a median tick
- [x] a tile with outliers shows the count in an amber pill, and one with none shows no pill
- [x] a tile's `aria-label` has the full median with its code, the headcount and the outlier count (DP3)
- [x] a group of fewer than 5 shows the median, "3 people · band needs 5" and a dashed band instead of the box (P6)
- [x] a role with no one in a country shows a dimmed "No one" cell that cannot be selected
- [x] each column has its own scale: the same salary sits at a different place in two columns
- [x] choosing a tile marks it `aria-pressed`, puts `country` and `jobTitle` in the URL, and loads its group
- [x] opening a URL with `country` and `jobTitle` selects that tile
- [x] the matrix scrolls inside its card, never the page

Country figures
- [x] the "By country" card has a row per country with headcount, total payroll, minimum, average, median and maximum, each amount with its code (P7, DP2)
- [x] INR amounts use Indian grouping and other currencies standard grouping (DP1)
- [x] a total above the 32-bit integer limit shows in full
- [x] a country with no employees has no row
- [x] no figure adds or compares two countries (S6)

Drill-down
- [x] shows "Software Engineer · India", "N people · gross annual, INR", the median in lime and minimum, 25th percentile, 75th percentile and maximum, each with its code
- [x] draws the box from P25 to P75, the median tick, the whiskers, and a dot for each outlier above or below the median, from the API's values
- [x] the plot has an accessible name with the currency and median, and an axis of five compact amounts (DP3)
- [x] a group of fewer than 5 shows the median, minimum and maximum, and "Too few people for a range" instead of the plot (P6)
- [x] ↗ links to `/people` with that country and job title
- [x] skeleton shows while the group loads
- [x] a failed group shows "Could not load this group" with "Try again" that requests it again, and the matrix stays
- [x] a 404 for the group shows "This group has no one in it" and refreshes the matrix

Outliers
- [x] shows the count and, for each outlier, initials, name, gross with its code and a `DeltaPill` from `payPosition` and `vsMedianPercent` (P4, P5)
- [x] the list is in the API's order, highest salary first
- [x] a name links to `/people` with that employee open (`employee=<id>`)
- [x] ↗ links to `/people` with that country and job title, and `outliersOnly=true`
- [x] a group of 5 or more with no outliers says "No outliers in this group"
- [x] a group of fewer than 5 says "Too few people to look for outliers" (P6)
- [x] the text explains the 1.5 × IQR rule and that it is a prompt to review, not a verdict

States
- [x] skeletons show while the matrix loads
- [x] a failed matrix shows "Could not load pay bands", "The server did not respond." and "Try again" in place of the matrix, and "Try again" requests it again
- [x] with no employees at all, the screen says "No employees yet" and links to People, and shows no tiles

Mobile
- [x] below 640px the matrix is replaced by a tab per country, labelled with its name and code, and the selected tab is `aria-selected`
- [x] the tab list scrolls inside itself, never the page
- [x] the selected country's figures show as a summary card above its roles (headcount, total payroll, minimum, average, median, maximum)
- [x] each role is a row with the compact median, mini band, headcount and an amber "N outliers" pill, or "no outliers", or "band needs 5" under 5 people
- [x] choosing a row opens a bottom sheet named by the role and country, with the drill-down and the outliers, and puts `country` and `jobTitle` in the URL
- [x] the sheet has the ↗ links of the desktop cards: "View these people" to `/people` with that country and job title, and "View these outliers", which adds `outliersOnly=true`
- [x] Escape, Close and Back close the sheet and keep the tab
- [x] choosing a tab keeps `country` in the URL and shows that country's roles

Accessibility
- [x] every tile is a real button with a full `aria-label`; the tabs are a `tablist` that works with the arrow keys
- [x] the drill-down and outliers cards are named by their headings; the ↗ links have accessible names
- [x] Ctrl+K on this screen goes to People and focuses the search box (spec 09; unchanged by this spec)

Added after looking at the built screen
- [x] the outliers card shows the first five of a longer list and a "See all N in People" link (outliers only), and no link when the list fits
- [x] each outlier row has a dot in the colour of its dot in the box plot, above or below
- [x] each outlier row says how far its salary is from the group's median in money, with the side from `payPosition`

## Implementation notes
- `api/pay-bands.ts` and two hooks, `usePayBands` and `usePayGroup(country, jobTitle)`, with keys by parameters. Both are cached; the group query is on only when a tile is selected.
- `lib/pay-bands-params.ts` reads and writes `country` and `jobTitle`, like `panel-params.ts`. A tile choice replaces the history entry, as a search does.
- `lib/format.ts` gains `formatCompact`. A small `lib/scale.ts` turns an amount into a 0 to 100 position; with the gap to the median (decision 11) it is the only arithmetic in the screen.
- Components: `band-tile`, `mini-band` (shared by the tiles and the phone rows), `pay-band-matrix`, `country-figures`, `group-drill-down`, `box-plot`, `outlier-list`, and for the phone `pay-bands-phone` (tabs, summary and rows, with the sheet inside it), `country-tabs`, `country-summary` and `role-row`. `BandBar` of spec 10 is for one salary, so the mini band and the box plot are new files and share no code.
- Matrix rows and columns come from `useReferenceData`; each cell finds its group in the response by country and job title with a plain search (48 groups at most), and the scale of each column is worked out once per render.
- Below 640px `useIsMobile` chooses between the matrix and the tabs, as the People screen does for its list; only one of them is in the DOM.
- No new package. Reuse shadcn `skeleton`; the tabs are plain buttons with `role="tab"`.
- The matrix panel is a plain `card` with radius 32 and the legend in its header. It does not use `NotchedPanel`, because Filters and Export are not in v1 and an empty step would be decoration.
- The mobile sheet reuses `group-drill-down` and `outlier-list` inside shadcn `sheet` (bottom), as the People detail does; nothing new is drawn.
- Update `docs/design/README.md` with decisions 1 to 9, `docs/business-rules.md` (DP3, done in this spec), and `docs/architecture.md`.

## Manual test
1. `pnpm dev` on the seeded `dev` branch, open `/pay-bands`. The matrix has 48 tiles, one column per country, and matches `pay-bands.html`. "By country" shows 6 rows; their headcounts add up to 10,000.
2. Compare one country's headcount, total payroll and median with Swagger and the SQL of spec 07's manual test.
3. Click a tile: its border turns ink, `?country=…&jobTitle=…` is in the URL, and the drill-down and outliers cards match `GET /api/pay-bands/group`. Reload: same tile.
4. In the drill-down, the number of outliers equals the pill on the tile and the `total` in the People list after the outliers card's ↗.
5. The drill-down ↗ opens People with that role and country, and the same headcount.
6. Click an outlier's name: People opens with that employee's card.
7. Find a group of fewer than 5 people (add three employees of a rare mix in People): the tile shows the dashed band and "band needs 5", the drill-down says "Too few people for a range".
8. Stop the API and reload: "Could not load pay bands". Start it and "Try again": the matrix appears.
9. At 390px: country tabs and role rows; the summary card shows the country's figures; choosing a row opens People filtered. At 800px: the matrix scrolls inside its card; no horizontal page scroll.
10. After the merge: repeat steps 1, 3 and 5 on the Vercel URL.

## Definition of done
- [x] Tests green, lint clean, CI green
- [ ] Manual test passed, including on the deployed URL
- [x] Docs updated (README, architecture, `docs/design/README.md`, ai-workflow)

## Decisions
1. **Country figures are a "By country" card above the matrix** (new design; no mockup). It answers requirements questions 1 and 6, the first things leadership asks, so it comes first. It is a plain white card with the People table's look (dotted header rule, 14px rows): one row per country with Country, People, Total payroll, Minimum, Average, Median and Maximum. A table, because a country tile has no room for six full amounts (an INR total is 18 characters), and amounts of different currencies are never lined up in one column to compare (S6).
2. **On mobile the figures are one summary card under the country tabs**, for the selected country: a two-column list of the six figures. No separate card per country.
3. **Group sizes below 5 follow `states.html` section 08.** Median stays, the band is a dashed outline and the caption reads "band needs 5".
4. **Full amounts with the currency code in the drill-down**, as DP2 asks, although the mockup shows the bare number under "median". The median shows its code as a smaller unit next to the big number. The plot axis keeps the mockup's compact amounts, because five full INR amounts would crowd the axis; DP3 is widened to allow it, and the heading and the plot's `aria-label` carry the currency and full values.
5. **The default tile is the largest group**, because the mockup always has one selected and an empty drill-down looks broken. This is a pick, not a statistic.
6. **A tile choice goes in the URL** (`country`, `jobTitle`), so reload, Back and shared links work, as in spec 10.
7. **Name links in the outliers card open the employee's card in People** (`employee=<id>`), the closest thing to the mockup's link, since there is no record page.
8. **No Filters or Export on this screen**, no Gross salary or department dropdowns, and no notch: the matrix sits in a plain rounded panel.
9. **On mobile a row opens a dark bottom sheet** with the same drill-down and outliers as the desktop cards, with the same ↗ links as the desktop cards, so there are no second buttons for the same thing. This is better than leaving the screen: the HR manager sees the range and the outliers first and goes to People only when needed. It matches the People detail sheet of spec 10. The mobile mockup draws no sheet, so this is recorded as a change in `docs/design/README.md`.

## Open questions
None. The five questions of the first draft were settled for the best experience: figures above the matrix (decision 1), a mobile sheet (decision 9), no notch (decision 8), compact axis with DP3 widened (decision 4) and the largest group as default (decision 5).
10. **The outliers card shows five rows at most**, because a large group can have 20 or more outliers and the card would outgrow the drill-down beside it. "See all N in People" opens the same list as the ↗ button. The spec 07 API does not page this list (decision 4); the cap is on screen only.
11. **The gap to the median is a subtraction in the web app** (salary minus group median, same currency). It is display only: whether the person is above or below comes from `payPosition`, and the percent from `vsMedianPercent`.
