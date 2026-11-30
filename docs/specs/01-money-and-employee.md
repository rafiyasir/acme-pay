# Spec 01: Money and Employee domain

- Status: done
- Branch: feat/01-money-and-employee

## Goal
The pure domain model: a `Money` value object and an `Employee` entity that enforce the business rules, with no database or HTTP. Later specs persist and expose them.

## Depends on
Spec 00 (workspace, Vitest, lint).

## Read first
- Business rules E1 to E8, S1 to S6, D5
- ADR-003 (local currency), ADR-004 (integer salary), ADR-007 (titles and departments)

## Scope
In:
- `api/src/domain/`: `Country`, `Currency`, `JobTitle`, `Department`, `EmploymentType` (lookup tables, no enums scattered around), `Money`, `Employee`, domain errors (`ValidationError` with a field name).
- `Money`: integer whole units plus currency; `add` and `compareTo` only within one currency; `multiplyBy(percent)` with an integer percent, rounded half up (D5); sanity cap per currency (S4).
- `Employee.create(input, today)`: validates and builds an employee; currency and department are derived, never passed in.
- `Employee.changeCountry(country, newSalary)` (S5) and `Employee.update(changes, today)` for the other fields, with the same validation.

Left out: `Money.subtract`, because no rule needs it yet.

Out: persistence, uniqueness of email (needs the DB, spec 02), the readable code `EMP-00412` generation (spec 02), HTTP, deductions (spec 06), statistics.

## API contract
None.

## Rules
E1 to E8, S1 to S6, D5. Domain errors carry the failing field so the http layer can build `details` in spec 02.
The clock is passed in (`today`), never read inside the domain.

## Test cases (red list)
Money
- [x] creates money from a whole positive amount and a currency
- [x] rejects a non-integer amount
- [x] rejects zero and negative amounts (S4)
- [x] rejects an amount above the sanity cap of its currency (S4)
- [x] adds two amounts of the same currency
- [x] refuses to add amounts of different currencies (S6)
- [x] refuses to compare amounts of different currencies (S6)
- [x] multiplies by an integer percent and rounds half up (e.g. 1,005 x 10% = 101 whole units, 1,004 x 10% = 100)
- [x] derives the currency from the country (S2): IN INR, US USD, GB GBP, DE EUR, CA CAD, SG SGD

Employee
- [x] creates an employee with valid input and a generated UUID (E8)
- [x] trims the full name (E1)
- [x] rejects a name shorter than 2 or longer than 100 characters after trimming (E1)
- [x] rejects an invalid work email (E2)
- [x] normalises the email to lower case so uniqueness can be case-insensitive (E2)
- [x] rejects a job title outside the 8 allowed (E3)
- [x] derives the department from the job title for all 8 titles (E4)
- [x] rejects a country outside the 6 allowed (E5)
- [x] rejects an employment type outside the 3 allowed (E6)
- [x] rejects a hire date in the future, accepts today (E7)
- [x] rejects a malformed hire date such as 2024-02-30 (E7)
- [x] sets the salary currency from the employee's country (S2)
- [x] changing country with a new salary in the new currency updates both (S5)
- [x] changing country without a new salary is rejected (S5)
- [x] updating the job title updates the department (E4)

Added after review
- [ ] update refuses to change the country, which needs a new salary (S5)
- [ ] changing to a country outside the 6 allowed is rejected (E5)
- [ ] update ignores fields whose value is undefined
- [ ] multiplying by a negative or non-integer percent is rejected (D5)

## Implementation notes
- Lookup tables as `as const` objects: `COUNTRY_CURRENCY`, `TITLE_DEPARTMENT`. Types come from their keys. Spec 02's reference data and Zod enums reuse them.
- Hire date is a `YYYY-MM-DD` string validated as a real calendar date (no `Date` time zone traps); compare as strings against `today`.
- Rounding half up on integers: `Math.floor((amount * percent + 50) / 100)` on positive values, with the 0.5 boundary tested.
- `Employee` fields are readonly outside its methods; each method returns a new validated state or throws, so it can never hold invalid data.
- Tests in `api/src/domain/*.test.ts`, no mocks needed.

## Manual test
None (no endpoint). Run `pnpm test` and `pnpm lint`; the domain tests are the check.

## Definition of done
- [x] Tests green, lint clean
- [x] Swagger: not applicable
- [x] Manual test: tests and lint pass
- [x] Docs updated (ai-workflow note; no ADR needed for the decisions below)

## Decisions
1. Sanity caps (S4), one table in `money.ts`: INR 50,000,000; USD, EUR, GBP, CAD, SGD 2,000,000 each.
2. The readable code `EMP-00412` is generated in spec 02 from a database sequence. The domain only holds the UUID.
3. Email format: simple pattern (one `@`, a dot in the domain, no spaces), not full RFC rules.
4. `multiplyBy` takes an integer percent (`10`), not a decimal, to avoid float noise.
