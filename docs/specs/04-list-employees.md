# Spec 04: List employees: search, filters, sort, pagination

- Status: done
- Branch: feat/04-list-employees

## Goal
The HR manager can find employees through the API: search, filter, sort and page through 10,000 rows, each with net salary and position against peers. The API also gives the filter option counts and the reference lists the UI needs.

## Depends on
Spec 01 (`Money`, lookup tables), spec 02 (`employees` table, repository, error shape, OpenAPI) and spec 03 (seeded data).

## Read first
- Business rules L1, L2, P1, P3 to P6, P8, E3 to E8, S2, S6, D1 to D5 (loaded automatically)
- `docs/architecture.md`, `docs/performance.md`; ADR-002, ADR-003, ADR-005, ADR-007
- `docs/design/README.md`, section "What the design needs from the API"
- `api/src/domain/money.ts`, `countries.ts`, `job-titles.ts`
- `api/src/application/ports/employee-repository.ts`
- `api/src/http/employee-routes.ts`, `employee-schemas.ts`, `openapi.ts`, `app.ts`, `middleware/error-handler.ts`; `api/src/container.ts`
- `api/src/infrastructure/employee-schema.ts`, `typeorm-employee-repository.ts` and its integration test, `migrations/`
- `api/test/build-test-app.ts`, `in-memory-employee-repository.ts`, `test-database.ts`

## Scope
In:
- `GET /api/employees`, `GET /api/employees/filter-options`, `GET /api/reference-data`
- Net salary (D1 to D5) as a domain function over a lookup table (ADR-005)
- Pay position and outliers, computed in SQL
- Migration with the filter and group indexes

Out: CSV export (spec 07b); deduction breakdown and monthly net (spec 06); group statistics and outlier lists (spec 07); update and delete (spec 05); any web code.

## API contract
Filter parameters, shared by the list and the filter options (spec 07b reuses them):

| Parameter | Values |
|---|---|
| `search` | text, trimmed, at most 254 characters; empty means no search (L1) |
| `country`, `jobTitle`, `department` | allowed values; repeat the parameter to select several |
| `position` | `above`, `at`, `below`; repeatable (P8) |
| `outliersOnly` | `true` or `false` (default) |

Values of one filter are combined with OR, different filters with AND.

`GET /api/employees`
- Also: `sort` = `name` (default), `hireDate`, `salary`, `vsMedian`; `order` = `asc` (default), `desc`; `page` (default 1); `pageSize` (default 10, max 100)
- 200: `{ "items": [...], "page": 1, "pageSize": 10, "total": 10000 }`
- Each item is the spec 02 employee body plus:

```json
{
  "netSalary": { "amount": 1656000, "currency": "INR" },
  "groupMedian": { "amount": 1750000, "currency": "INR" },
  "vsMedianPercent": 5.1,
  "payPosition": "above"
}
```

`GET /api/employees/filter-options`
- 200: `{ "countries": [{ "value": "IN", "count": 4000 }], "jobTitles": [...], "departments": [...] }`
- Every allowed value is listed, also with count 0. Each list applies all active filters except its own.

`GET /api/reference-data`
- 200: `{ "countries": [{ "code": "IN", "currency": "INR" }], "jobTitles": [{ "name": "Software Engineer", "department": "Engineering" }], "departments": ["Engineering"], "employmentTypes": ["full-time"] }`

Errors, both employee endpoints: 400 `VALIDATION_ERROR` naming each bad or unknown parameter.

## Rules
- L1, L2, P1, P3 to P6, P8, D1 to D5, S2, S6.
- The group of an employee is everyone with the same job title and country, of every employment type. Filters and search never change a group's median or outlier limits.
- `vsMedianPercent` is `(salary - median) / median × 100`, rounded to one decimal. Position (P4) uses the unrounded values.
- An outlier needs a group of 5 or more (P5, P6). Median and position exist for any group size.
- Employees with equal sort values are ordered by code, so pages never overlap.
- A page past the end returns 200 with no items and the real total.

## Test cases (red list)
Domain (unit)
- [x] India net is gross minus 10% (D1)
- [x] United States net is gross minus 12% (D2)
- [x] GB, DE, CA and SG net equals gross (D3)
- [x] the deduction is rounded half up to whole units and net is gross minus it: 1,005 INR gives 904 (D5)

Use cases (unit, in-memory fake)
- [x] listing returns each employee with the net salary of their country

Repository (integration)
- [x] a department filter matches the job titles of that department (E4)
- [x] a department and a job title from another department together match nobody
- [x] returns the first 10 employees by name and the total when nothing is asked (L2)
- [x] returns the requested page, and no items with the real total past the end
- [x] search matches part of a full name, ignoring case (L1)
- [x] search matches part of an email, ignoring case (L1)
- [x] search matches part of an employee code, ignoring case (L1)
- [x] search treats `%`, `_` and `\` as ordinary characters (L1)
- [x] several countries match any of them
- [x] several job titles match any of them
- [x] search and different filters must all match
- [x] computes the median per job title and country, averaging the two middle salaries of an even group (P1, P3)
- [x] the group median stays the same when search or filters hide members of the group (P3)
- [x] a salary exactly 2% above or below the median is `at`, one unit further is `above` or `below` (P4)
- [x] filters by one or several pay positions, with the total to match (P8)
- [x] outliers only returns salaries beyond 1.5 × IQR on both sides, not those exactly on the limit (P5)
- [x] outliers only returns nobody from a group of 4 and finds the outlier in a group of 5 (P6)
- [x] sorts by name ignoring case, in both directions
- [x] sorts by hire date, in both directions
- [x] sorts by salary within each currency, with currencies kept apart (S6)
- [x] sorts by vs median across groups
- [x] equal sort values are ordered by code across two pages
- [x] counts each country under the other filters, ignoring the country filter itself
- [x] counts each job title and department the same way, and lists values with 0
- [x] filter counts apply search, pay position and outliers only

API (Supertest, in-memory fake)
- [x] `GET /api/employees` returns 200 with items, page, page size 10 and total (L2)
- [x] an item has the employee fields, net salary, group median, vs median and pay position, with currencies (S2)
- [x] one value and repeated values of a filter are both accepted and passed on
- [x] a page size of 100 is accepted; 101, 0 and non-numbers return 400 naming `pageSize` (L2)
- [x] a page of 0 or a non-integer returns 400 naming `page`
- [x] a value outside the allowed list returns 400 naming the parameter, for every filter, `sort` and `order`
- [x] an unknown parameter returns 400 naming it
- [x] a search that is too long or has a NUL character returns 400 naming `search`
- [x] `GET /api/employees/filter-options` returns 200 with the three count lists and is not read as an id
- [x] `GET /api/employees/filter-options` rejects `page` and `sort` with 400
- [x] `GET /api/reference-data` returns the 6 countries with currencies, 8 job titles with departments, 5 departments and 3 employment types
- [x] `/api/docs.json` lists the three endpoints with their parameters and error responses

Added while building
- [x] a search is trimmed, and an empty search is ignored

Added after review
- [x] sorts filtered employees by salary and pages through them
- [x] a group includes every employment type
- [x] a search does not change a group's outlier limits
- [x] outliers only applies to the job title and department counts too
- [x] the API docs show the limits and defaults of `page` and `pageSize`
- [x] bad paging values and a repeated search are explained in plain words
- [x] the API docs list the job titles of the reference data

## Implementation notes
- `domain/deductions.ts`: rate table and one function. It works on plain whole numbers or adds `Money.subtract`; note `percentOf(0)` would throw, because `Money` must be positive.
- `application/`: `list-employees.ts`, `get-filter-options.ts`, and a read port (`ports/employee-directory.ts`), separate from the write repository. Reference data needs no use case: the route reads the domain tables.
- Department is not stored, so the repository turns it into job titles with `TITLE_DEPARTMENT`. It stays separate from the job title filter, because the filter counts ignore one without the other.
- `infrastructure/`: SQL with a common table expression that computes count, P25, median and P75 per group over the whole table (`percentile_cont`), joined to the filtered rows. One query for the page, one for the total. Parameters only, never string-built values; sort columns come from a lookup table. No N+1. Spec 07 will reuse the group expression.
- The in-memory fake does not repeat the SQL: it returns rows set up by the test and records the query it was given. Search, filter, sort and statistics behaviour is proven by integration tests.
- Migration: indexes `(country, job_title)` and `(job_title)`.
- Register `/filter-options` before `/:id`.
- Record response times on the seeded database in `docs/performance.md`.

## Manual test
1. `pnpm migrate`, `pnpm seed:reset --force` on the `dev` branch, `pnpm dev`, open `/api/docs`.
2. `GET /api/employees`: 10 items, `total` 10000.
3. `search=emp-00412`: one item. Search part of its name in upper case: it is listed.
4. `country=IN&country=US&department=Engineering&pageSize=100`: only those countries and titles. Compare `total` with a `count(*)` in the Neon SQL editor.
5. For one item, compare `groupMedian` with `percentile_cont(0.5)` for its country and title in SQL, and check `netSalary` by hand.
6. `outliersOnly=true&sort=vsMedian&order=desc`: high outliers first, low ones on the last page.
7. `GET /api/employees/filter-options?country=IN`: country counts still cover all countries; job title counts add up to the India headcount.
8. `GET /api/reference-data`: the lists match E3 to E6.
9. `pageSize=101`: 400 naming `pageSize`.
10. After the merge: migrate the production branch and repeat steps 2 and 3 on the deployed URL.

## Definition of done
- [x] Tests green (unit and integration), lint clean
- [x] Swagger updated
- [x] Manual test passed
- [x] Docs updated (performance, architecture, ai-workflow; ADR if a decision needs one)

## Decisions
1. Annual net salary (D1 to D5) is built here. Spec 06 adds the breakdown and the monthly figure.
2. The deduction is rounded half up and net is gross minus it, so the two always add up to gross.
3. `sort=salary` orders by currency code, then salary, so currencies are never compared (S6).
4. Sort fields are `name` (default, ascending), `hireDate`, `salary` and `vsMedian`.
5. `groupMedian` is rounded half up in the response only. Pay position uses the exact median.
6. The median and net on `GET /api/employees/:id` are left to spec 06.
7. Each filter count list applies every other filter, including job title on departments and the reverse. Pay position and outliers have no counts.
8. A `pageSize` above 100 returns 400 and is not reduced.
9. One reference data endpoint, including employment types. Country display names stay in the web app.
10. No separate `(country)` index, because `(country, job_title)` covers it. Update `docs/performance.md`.
11. The in-memory fake does no filtering. Search, filter and pay position rules live in SQL and are proven by integration tests.
