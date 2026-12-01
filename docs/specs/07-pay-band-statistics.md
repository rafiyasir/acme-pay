# Spec 07: Pay band statistics

- Status: done
- Branch: feat/07-pay-band-statistics

## Goal
The HR manager can see through the API what each role earns in each country, who is paid unusually high or low, and what each country costs.

## Depends on
Spec 01 (`Money`, lookup tables), spec 02 (error shape, OpenAPI), spec 03 (seeded data) and spec 04 (group statistics SQL, indexes). Spec 06 changed the same SQL.

## Read first
- Business rules P1 to P8, S2, S3, S6, DP2 (loaded automatically)
- `docs/architecture.md`, `docs/performance.md`; ADR-002, ADR-003, ADR-004, ADR-007
- `docs/design/README.md`, section "What the design needs from the API"
- `api/src/domain/countries.ts`, `job-titles.ts`
- `api/src/application/ports/employee-directory.ts`, `list-employees.ts` and its test
- `api/src/infrastructure/typeorm-employee-directory.ts` and its integration test
- `api/src/http/employee-routes.ts`, `employee-list-schemas.ts`, `reference-data.ts`, `openapi.ts`, `app.ts`, `api-docs.test.ts`; `api/src/container.ts`
- `api/test/build-test-app.ts`, `in-memory-employee-directory.ts`, `test-database.ts`

## Scope
In:
- `GET /api/pay-bands` (every group and every country) and `GET /api/pay-bands/group` (one group with its outliers)
- P2 statistics, outlier counts and lists, and country figures, all computed in SQL

Out: any web code (spec 11); a department or measure filter; CSV export (spec 07b); caching; changes to the employee endpoints. No migration.

## API contract
All amounts are `{ "amount": 1750000, "currency": "INR" }`, shown as plain numbers below.

`GET /api/pay-bands`
- No parameters.
- 200:

```json
{
  "countries": [
    { "country": "IN", "headcount": 4000, "totalPayroll": 0, "min": 0, "max": 0, "average": 0, "median": 0 }
  ],
  "groups": [
    {
      "country": "IN", "jobTitle": "Software Engineer", "headcount": 1240,
      "min": 0, "max": 0, "average": 0, "median": 0,
      "p25": 0, "p75": 0, "whiskerLow": 0, "whiskerHigh": 0, "outlierCount": 12
    }
  ]
}
```

- Only countries and groups with at least 1 employee are listed, in the order of the lookup tables (country, then job title).
- A group of fewer than 5 has `p25`, `p75`, `whiskerLow`, `whiskerHigh` and `outlierCount` `null` (P6).

`GET /api/pay-bands/group?country=IN&jobTitle=Software%20Engineer`
- Both parameters required, one value each.
- 200: one group object as above, plus `outliers`:

```json
{ "id": "uuid", "code": "EMP-00412", "fullName": "Asha Rao", "salary": 0, "vsMedianPercent": 62.4, "payPosition": "above" }
```

- `outliers` is ordered by salary, highest first, then code. It is empty when there are none and for a group of fewer than 5.

Errors: 400 `VALIDATION_ERROR` naming each missing, bad or unknown parameter. 404 `NOT_FOUND` for a group with no employees.

## Rules
- P1 to P8, S2, S6.
- A group is everyone with the same job title and country, of every employment type (spec 04).
- Median, outlier limits, `vsMedianPercent` and `payPosition` are the same as in spec 04, so an employee is an outlier here exactly when `outliersOnly` lists them.
- `average`, `median`, `p25` and `p75` are rounded half up to whole units in the response only. Outliers and whiskers use the unrounded percentiles.

## Test cases (red list)
Use cases (unit, in-memory fake)
- [x] getting the pay bands returns the countries and groups as read
- [x] getting a group returns its statistics and outliers
- [x] getting a group with no employees raises not found

Repository (integration)
- [x] gives headcount, min, max and average per job title and country, whatever the employment type (P1, P2)
- [x] interpolates P25, median and P75: 100 to 600 in steps of 100 gives 225, 350 and 475 (P2)
- [x] whiskers are the lowest and highest salary that are not outliers, and min and max still include the outliers (P2, P5)
- [x] salaries exactly on 1.5 × IQR below and above are not outliers and are the whiskers (P5)
- [x] counts the outliers on both sides of a group (P5)
- [x] a group of 4 has no band, whiskers or outlier count, and a group of 5 has them (P6)
- [x] lists groups by country and job title in lookup order, leaving out empty ones
- [x] gives headcount and total payroll per country, never adding across countries (P7, S6)
- [x] gives min, max, average and median per country across all its job titles
- [x] total payroll above the 32-bit integer limit is exact
- [x] finds one group with its outliers, highest salary first, each with vs median and pay position (P3, P4, P5)
- [x] a group's outliers are the employees the list returns with outliers only (P5)
- [x] returns nothing for a group with no employees
- [x] with no employees, returns empty country and group lists

API (Supertest, in-memory fake)
- [x] `GET /api/pay-bands` returns 200 with countries and groups, each amount with the country's currency (S2, DP2)
- [x] average, median, P25 and P75 ending in .5 are rounded half up
- [x] a group of fewer than 5 has `null` band, whiskers and outlier count (P6)
- [x] `GET /api/pay-bands` with any parameter returns 400 naming it
- [x] `GET /api/pay-bands/group` returns 200 with the statistics and outliers, and passes country and job title on
- [x] a missing, unknown or repeated `country` or `jobTitle` returns 400 naming it
- [x] an unknown extra parameter on the group returns 400 naming it
- [x] a group with no employees returns 404 `NOT_FOUND`
- [x] `/api/docs.json` lists both endpoints with their parameters, nullable fields and error responses

Added after review
- [x] finds a group of 4 with no band and no outliers (P6)

## Implementation notes
- `application/`: `get-pay-bands.ts`, `get-pay-group.ts` and a read port `ports/pay-statistics.ts`, separate from `EmployeeDirectory`.
- `infrastructure/typeorm-pay-statistics.ts`: shares the group statistics SQL of spec 04, moved so both files use one definition of median and outlier. Whiskers and counts aggregate the scored rows (`FILTER (WHERE NOT is_outlier)`).
- `sum(salary)` is a `bigint`, which `pg` returns as text; cast it so the response holds a number.
- Totals can exceed the S4 cap, so they are plain numbers next to the currency, not `Money`.
- The in-memory fake returns what the test sets up; statistics are proven by integration tests.
- A fixed number of queries per request, no query per group.
- Record both response times in `docs/performance.md`; update the reading section of `docs/architecture.md`.

## Manual test
1. `pnpm dev` against the seeded `dev` branch, open `/api/docs`.
2. `GET /api/pay-bands`: 6 countries and 48 groups; country headcounts add up to 10000.
3. For one country, compare `headcount`, `totalPayroll` and `median` with `count(*)`, `sum(salary)` and `percentile_cont(0.5)` in the Neon SQL editor.
4. For one group, compare `p25`, `median` and `p75` with `percentile_cont` in SQL.
5. `GET /api/pay-bands/group` for that group: statistics match step 2; the number of outliers equals `outlierCount` and the `total` of `GET /api/employees?country=…&jobTitle=…&outliersOnly=true`.
6. `country=XX`: 400 naming `country`. No `jobTitle`: 400 naming it.
7. After the merge: repeat steps 2 and 5 on the deployed URL.

## Definition of done
- [x] Tests green, lint clean
- [x] Swagger updated
- [x] Manual test passed
- [x] Docs updated (performance, architecture, ai-workflow; ADR if a decision needs one)

## Decisions
1. Each country has headcount, total payroll, min, max, average and median, because requirements question 1 asks for them. P7 is updated to match. A country figure mixes all job titles, so it is an overview and not a peer comparison.
2. The API returns the country figures now. The mockups have no place for them, so that is designed before spec 11.
3. Two endpoints: the matrix without outlier lists, and one group with its outliers on demand.
4. A group's outliers are not paginated. The list covers one group and is expected to be short. This is an exception to the paging rule in `CLAUDE.md`; paging can be added if a list grows long.
5. `min`, `max`, `average` and `median` are returned for any group size (as in spec 06, decision 5). Band, whiskers and outlier count are `null` below 5, so "too few people" differs from 0 outliers (P6).
6. An empty group is left out of the matrix and returns 404 on its own. The web app builds the grid from the reference data.
7. An outlier has id, code, name, salary, `vsMedianPercent` and `payPosition`, ordered by salary from highest to lowest. `payPosition` keeps the 2% rule (P4) out of the web app.
