# Architecture

> Living document. Updated whenever the structure changes.

## Overview

```
Browser (React + Vite)
   │  HTTP JSON, cross-origin (CORS allows only the web origin)
   ▼
Express app ──► http (routes, Zod, errors, OpenAPI)
                  │
                  ▼
               application (use cases)
                  │ depends on interfaces
                  ▼
               domain (Employee, Money, rules)  ◄── infrastructure implements application interfaces
                                                     (TypeORM repositories, SQL queries)
                                                          │
                                                          ▼
                                                    Neon Postgres
```

The web stack is in ADR-010.
The web app and the API are deployed separately (ADR-009): web on Vercel, API on Render. The API allows only the web origin through CORS.
Build order: the API was built and deployed first (specs 00 to 07b), then the web app and its Vercel deploy (spec 08 onwards).

## Web app

| Folder in `web/src` | Contains |
|---|---|
| `pages` | One component per route |
| `components` | Our components: the frame and top bar, shared pieces (notched panel, filter menu, error banner) and the parts of a screen (employee table, headcount bar) |
| `components/ui` | shadcn/ui components copied into the repo (ADR-010) |
| `api` | One function per API request, over one small client (`client.ts`) that turns a failed answer into an `ApiError` with the API's field messages. It checks the answer with Zod and throws if it is not what the API documents |
| `styles` | `tokens.css` (design colours), its mapping into the Tailwind theme, and `notch.css` (the notch shapes) |
| `lib` | Plain functions and small hooks: formatting, the People URL parameters, the fixed lists with their screen names, the query settings, the mobile check, and the class name helper shadcn/ui needs |

`config.ts` reads `VITE_API_URL` when the app loads and stops there if it is wrong. Server data goes through TanStack Query and what a screen shows (search, filters, sort, page) is kept in the URL; there is no other shared state. The web app declares the shapes of the answers it reads and does not import from `api/`. For the same reason it repeats the fixed lists of rules E3 to E5 (`lib/options.ts`), which it needs to read a URL.

### Detail card and forms (spec 10)

The card and the form share one place beside the table, and the URL says which is open (`employee`, `form`), so reload, Back and shared links work. `lib/panel-params.ts` reads the two parameters, `lib/use-panel.ts` changes them, and the list's own changes keep them. Saves go through `useMutation`: a success refreshes the list, the filter options and the employee, and a failure is shown where it belongs (under a field for a 400 or 409, a toast with Retry for a network failure, the "no longer exists" state for a 404). The form checks only what is cheap (required, a whole number) and shows the API's own messages, so no business rule is copied into the web app. Toasts come from Sonner, which only places and times them. The form is split in three: `employee-form` (loading, the shell and the discard question), `employee-fields` (the inputs) and `use-save-employee` (the request and where each answer is shown).

### Pay bands screen (spec 11)

Two requests carry the screen: `GET /api/pay-bands` for the country figures and the matrix, and `GET /api/pay-bands/group` for the selected group (its statistics and outliers). The selected tile is in the URL (`country`, `jobTitle`), so reload, Back and shared links work; on a wide screen the largest group is opened when the URL names none. The web app computes no statistic: it only places values from the API on a scale (`lib/scale.ts`), and every country column has its own scale (`columnTop` in `lib/pay-groups.ts`) because currencies differ. The matrix is built from the reference data, not from the answer, so a role nobody holds in a country stays in the grid as an empty cell. Below 640px `useIsMobile` swaps the matrix and the country table for country tabs, a summary card and a row per role; a row opens a bottom sheet with the same drill-down and outliers cards, and that open is a new history entry, so Back closes the sheet.

### Phone layout, cache and slow loading (spec 12)

Below 640px `TopBar` renders `MobileTopBar` (logo, search, Export and add on one row, the navigation on its own) and People drops the headcount bar and the notched panel for a count line and one scrolling row of filters. `ui/sheet.tsx` can draw the same notch as the desktop cards (`notchClose`): the body is masked and the X is a sibling, because a mask would hide a button inside it. The box plot scale covers the group's minimum to maximum with a little to spare, in four even steps on tidy numbers (`niceAxis`, `placeBetween`), so it does not start at 0; this holds on every screen.

Server data is named once in `lib/queries.ts`, so a screen and the prefetch before it share one cache entry. The query client (`lib/query-client.ts`) keeps answers fresh for 30 seconds and in memory for 10 minutes; pay bands and groups stay fresh for 5 minutes, filter options for 1. People asks for Pay bands, the next page and the group under the pointer ahead of time, and Pay bands asks for the default People view; a failed prefetch is ignored. After a save or a delete the pay band requests use `cache: 'no-cache'` for a minute (`lib/fresh-after-save.ts`), so the browser's copy from the API's `Cache-Control` headers is never shown after a change.

The app asks `/api/health` once when it opens, to wake the API and the database. A request still pending after 3 seconds (`lib/use-slow-loading.ts`) adds one line, "Still loading, one moment…", under the search box or the title. Nothing technical is shown.

## Layers and rules

| Layer | Contains | May import |
|---|---|---|
| domain | Entities, value objects, business rules, domain errors | nothing outside domain |
| application | Use cases (`CreateEmployee`, `ListEmployees`, `GetPayBands`) and the interfaces they need (repositories, health check) | domain |
| infrastructure | TypeORM entities, mappers, repositories, SQL queries, migrations, seed | domain, application (to implement its interfaces) |
| http | Routes, Zod schemas, middleware, OpenAPI | application, plus domain lookup tables (for Zod enums) and domain errors (to map them to responses) |
| container.ts | Wires everything together | all |

## Request flow (example: create employee)

1. `POST /api/employees` hits the route; Zod validates the body.
2. Controller calls `CreateEmployee.execute(input)`.
3. Use case builds an `Employee` (domain enforces invariants) and calls `employeeRepository.add()`.
4. TypeORM repository maps the employee to a row and inserts it. The database assigns the employee code.
5. Errors bubble to the error middleware, which maps them to the standard error shape.

## Reading and writing employees

Employees are created, updated and deleted through `EmployeeRepository`, which works with domain objects and also looks one up before a change. Reading for the screen goes through a separate read port, `EmployeeDirectory`: the list, the filter counts and a single employee. Its rows add each employee's standing in their group (and, for a single employee, the group's headcount, min and max). Its search, filter, sort and statistics rules are SQL, so integration tests prove them. Net pay is not SQL: the use cases work it out with the domain deduction rules.

## CSV export

The export reads the same port as the list, so search, filters, sort and statistics are the same SQL. `exportRows` reads one result through a database cursor, 1,000 rows at a time. The use case adds net salary to each batch, `http/employee-csv.ts` turns it into text, and the route streams it to the response at the speed of the client. The route reads the first batch before it sends anything, so an early failure is still a normal error response. A later failure cuts the connection. However the download ends, the cursor is closed and the connection goes back to the pool.

## Pay statistics

The pay bands are read through a second read port, `PayStatistics`: figures per country, figures per job title in each country, and the outliers of one group. All of it is SQL. The group statistics, the outlier rule and the pay position live in one place (`infrastructure/scored-employees.ts`), which the employee list uses too, so the two cannot disagree about who is an outlier. Averages and percentiles stay unrounded until the HTTP response.

## Environments

| Env | Database | Used by |
|---|---|---|
| dev | Neon `dev` branch | local development, seeded |
| test | Neon `test` branch | integration tests only |
| prod | Neon `main` branch | API on Render (Singapore), web on Vercel; seeded once |
