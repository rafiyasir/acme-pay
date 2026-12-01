# Spec 06: Gross to net

- Status: approved
- Branch: feat/06-gross-to-net

## Goal
The HR manager can open one employee through the API and see their take-home pay (deduction, net annual, net monthly) and how their salary compares with their group: median, headcount, min and max.

## Depends on
Spec 01 (`Money`), spec 02 (`GET /api/employees/:id`) and spec 04 (`netSalary`, `EmployeeDirectory`, group statistics SQL, list item schema).

## Read first
- Business rules D1 to D5, P1, P3, P4, P6, P8, S2, S6, DP2 (loaded automatically)
- `docs/architecture.md`, `docs/performance.md`; ADR-003, ADR-004, ADR-005
- `api/src/domain/deductions.ts` and its test, `money.ts`
- `api/src/application/get-employee.ts` and its test, `list-employees.ts`, `ports/employee-directory.ts`
- `api/src/http/employee-routes.ts`, `employee-schemas.ts`, `employee-list-schemas.ts`, `openapi.ts`, `employees.test.ts`, `api-docs.test.ts`; `api/src/container.ts`
- `api/src/infrastructure/typeorm-employee-directory.ts` and its integration test
- `api/test/in-memory-employee-directory.ts`, `in-memory-employee-repository.ts`, `build-test-app.ts`

## Scope
In:
- Gross to net breakdown (D1 to D5) as a domain function over the lookup table of spec 04
- `GET /api/employees/:id` adds the breakdown, net monthly, the employee's standing in their group, and the group's headcount, min and max
- OpenAPI entry updated

Out: any change to the list, `POST` or `PATCH` responses; the other group statistics of P2 (average, percentiles, whiskers) and outlier lists (spec 07); CSV export (spec 07b); the detail card (spec 10). No migration is needed.

## API contract
`GET /api/employees/:id`
- 200: the spec 02 employee body plus:

```json
{
  "netSalary": { "amount": 1656000, "currency": "INR" },
  "netMonthlySalary": { "amount": 138000, "currency": "INR" },
  "deduction": { "name": "TDS", "percent": 10, "amount": { "amount": 184000, "currency": "INR" } },
  "groupMedian": { "amount": 1750000, "currency": "INR" },
  "vsMedianPercent": 5.1,
  "payPosition": "above",
  "groupHeadcount": 1240,
  "groupMin": { "amount": 910000, "currency": "INR" },
  "groupMax": { "amount": 3100000, "currency": "INR" }
}
```

- `deduction` is `null` for a country with no deduction rule (D3).
- 400 `VALIDATION_ERROR` (`id` is not a UUID) and 404 `NOT_FOUND`, unchanged.

## Rules
- D1 to D5, S2, S6. The deduction is rounded half up and net annual is gross minus it (spec 04). Net monthly is rounded half up from net annual.
- P1, P3, P4, P8, with the group, rounding and `vsMedianPercent` definitions of spec 04. The same employee has the same figures in the list and here.
- Headcount, min and max (P2) cover the same group, and the headcount includes the employee.
- Median, headcount, min and max are returned for a group of any size (P6, decision 5).

## Test cases (red list)
Domain (unit)
- [ ] India: gross 1,840,000 INR gives TDS 10%, deduction 184,000, net 1,656,000 and monthly 138,000 (D1, D4)
- [ ] United States: gross 100,000 USD gives withholding 12%, deduction 12,000, net 88,000 and monthly 7,333 (D2, D4, D5)
- [ ] GB, DE, CA and SG have no rule: deduction 0, net equals gross (D3)
- [ ] net monthly is rounded half up: 50,010 GBP gives 4,168 and 50,009 GBP gives 4,167 (D4, D5)
- [ ] a very small salary gives a deduction and a monthly figure of 0 without an error: 4 INR (S4, D5)

Use cases (unit, in-memory fake)
- [ ] getting an employee returns the breakdown of their country with their standing and their group's headcount, min and max
- [ ] getting an unknown id raises not found

Repository (integration)
- [ ] finds one employee by id with the median of their job title and country only, whatever the employment type (P1, P3)
- [ ] gives that employee the same median, vs median and position as their row in the list (P4, P8)
- [ ] counts the group including the employee and gives its lowest and highest salary, ignoring other titles and countries (P1, P2)
- [ ] a group of one has a headcount of 1, its own salary as median, min and max, and is `at` (P6)
- [ ] returns nothing for an unknown id

API (Supertest, in-memory fake)
- [ ] `GET /api/employees/:id` returns 200 with the employee fields, net salary, net monthly, deduction, group median, vs median, pay position and group headcount, min and max, with currencies (S2, DP2)
- [ ] an employee in a country with no rule has `deduction` `null` and net equal to gross (D3)
- [ ] a group median ending in .5 is rounded half up in the response
- [ ] `POST` and `PATCH` responses do not have the new fields
- [ ] `/api/docs.json` shows the new fields on `GET /api/employees/{id}`, with `deduction` nullable

The existing 400 and 404 tests of `GET /api/employees/:id` must stay green.

## Implementation notes
- `domain/deductions.ts`: the table gains the rule name next to the percent. One function returns the breakdown; `netSalary` stays for the list, and both use the same table. No `DeductionPolicy` class (ADR-005).
- Deduction and net monthly can be 0, which `Money` rejects, so they are plain whole numbers next to the currency.
- `EmployeeDirectory` gains `findById`, returning a `DirectoryRow` with `groupHeadcount`, `groupMin` and `groupMax`, or nothing. The list rows do not change. `GetEmployee` reads from the directory; `UpdateEmployee` and `DeleteEmployee` keep the repository.
- SQL reuses the scored expression of spec 04. Postgres cannot narrow the groups from an id, so limit the statistics to the employee's country and job title, using the `(country, job_title)` index.
- The in-memory directory finds the employee in the in-memory repository and adds a standing and group figures set by the test, so the "following `GET`" tests of specs 02 and 05 keep working.
- Record the response time of `GET /api/employees/:id` in `docs/performance.md`; update the reading section of `docs/architecture.md`.

## Manual test
1. `pnpm dev` against the seeded `dev` branch, open `/api/docs`.
2. `GET /api/employees?country=IN&pageSize=1`, then `GET /api/employees/:id` with that id: `netSalary`, `groupMedian`, `vsMedianPercent` and `payPosition` match the list item; `deduction` is TDS 10% and `netMonthlySalary` is net / 12.
3. Repeat for `country=US` (12%) and `country=GB` (`deduction` is `null`, net equals gross).
4. Compare one employee's `groupMedian`, `groupHeadcount`, `groupMin` and `groupMax` with `percentile_cont(0.5)`, `count(*)`, `min` and `max` for that country and title in the Neon SQL editor.
5. Unknown UUID: 404. `abc`: 400 naming `id`.
6. After the merge: repeat step 2 on the deployed URL.

## Definition of done
- [ ] Tests green, lint clean
- [ ] Swagger updated
- [ ] Manual test passed
- [ ] Docs updated (performance, architecture, ai-workflow; ADR if a decision needs one)

## Decisions
1. The breakdown is `{ name, percent, amount }`, `null` when there is no rule. The web app writes the labels.
2. `vsMedianPercent` and `payPosition` are returned too, as in the list.
3. `POST` and `PATCH` responses stay unchanged. The web app reads the employee again after saving.
4. Group headcount, min and max are added here, so the detail card needs one request.
5. Headcount, min and max are returned for every group size, and the headcount includes the employee. P6 limits only the band and outliers; min and max are real salaries. Note for spec 10: the card's min to max bar can mislead for a very small group and has no width for a group of one, so the card can use `groupHeadcount` to show "too few people" instead. No API change is needed.
