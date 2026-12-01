# Spec 03: Seed 10,000 employees

- Status: done
- Branch: feat/03-seed-employees

## Goal
The developer runs `pnpm seed:reset` and gets the same 10,000 realistic employees every time, so lists, filters and pay statistics have data to work on.

## Depends on
Spec 01 (`Employee`, `Money`, lookup tables) and spec 02 (`employees` table, code sequence, mapper, integration test setup).

## Read first
- Business rules SD1 to SD4, E1 to E8, S1 to S4, P5, P6 (loaded automatically)
- ADR-001 (Neon), ADR-004 (integer salary), ADR-007 (writes go through the domain); `docs/architecture.md`
- `api/src/domain/employee.ts`, `money.ts`, `countries.ts`, `job-titles.ts`
- `api/src/infrastructure/employee-schema.ts`, `data-source.ts`, `migrate-data-source.ts`
- `api/src/infrastructure/typeorm-employee-repository.integration.test.ts`, `api/test/test-database.ts`

## Scope
In:
- A deterministic generator for 10,000 employees (pure code, no database)
- Per-country name lists and a base salary table per country and job title
- A writer that clears the table and inserts in batches inside one transaction
- `pnpm seed:reset`, which needs `--force` when the table already has rows
- README line on how to seed; SD4 in `docs/business-rules.md` mentions the `--force` flag

Out: HTTP endpoints; filter and group indexes (spec 04); statistics SQL (spec 07); salary history; new migrations.

## API contract
None.

## Rules
- SD1 to SD4, E1 to E8, S1 to S4.
- Every row passes the domain checks before it is written (ADR-007).
- No `Math.random`, no reading the current time: the random seed and the reference date are constants.
- The database assigns the code (E8). After a reset the codes run from `EMP-00001` to `EMP-10000`.
- Needs migrations to have run. The seed does not run them.
- An empty table is seeded without a flag. A table with rows is left untouched unless `--force` is given, and the message says how many rows would be deleted and how to proceed. The command then exits with a non-zero code.
- The database host is printed before anything is written. The connection URL, with its password, is never printed.

## Seed values
- Countries: IN 40%, US 25%, GB 12%, DE 10%, CA 7%, SG 6%.
- Job titles, same shares in every country: Software Engineer 30%, Senior Software Engineer 20%, Sales Executive 14%, QA Engineer 12%, Data Analyst 10%, Product Manager 6%, Engineering Manager 4%, HR Business Partner 4%.
- Employment types: full-time 85%, part-time 7%, contractor 8%. Type does not change the salary, which is gross annual (S1).
- Hire dates: spread evenly from 2015-01-01 to the reference date 2026-11-30.
- Salary: a base per country and title (48 values), varied by up to ±20%, rounded to the nearest 1,000.
- Outliers: about 1.5% of employees, either 1.6 to 2 times the base or 0.4 to 0.5 times the base, within the S4 caps.
- Email: `first.last@acme.example`, then `first.last2@acme.example` and so on for repeats. Names use plain ASCII letters.

## Test cases (red list)
Generator (unit)
- [x] the same seed gives the same sequence of random numbers, between 0 (included) and 1 (excluded)
- [x] generates exactly 10,000 employees (SD1)
- [x] two runs give identical employees, ids included (SD1)
- [x] every id is a UUID and no two are the same (E8)
- [x] every generated employee passes the domain checks against the reference date (E1 to E7, S4)
- [x] every email is unique, ignoring letter case, including for people with the same name (SD3, E2)
- [x] every name comes from the name lists of the employee's country (SD3)
- [x] every country and job title pair has at least 5 people (SD2, P6)
- [x] the median salary of each pair is within 10% of its base salary (SD2)
- [x] salaries within a pair vary: the 75th percentile is above the 25th (SD2)
- [x] between 0.5% and 3% of employees are outliers of their pair, with both high and low ones (SD2, P5)

Writer (integration)
- [x] seeding an empty table stores exactly 10,000 employees with codes `EMP-00001` to `EMP-10000` (SD1)
- [x] a stored employee reads back equal to the generated one
- [x] seeding a table that has rows without force is refused with the row count, and the rows stay unchanged
- [x] seeding a table that has rows with force replaces them, and the codes start again at `EMP-00001` (SD4)
- [x] two seed runs store the same code, id, email and salary for every employee (SD1)
- [x] a failing batch rolls everything back and leaves the earlier rows in place

Added after review
- [x] only the host of a database URL is printed
- [x] a malformed database URL is rejected without repeating any of it
- [x] seeding is refused when a row is being added while it starts
- [x] the first generated employee has known, fixed values (SD1)

## Implementation notes
- `api/src/infrastructure/seed/`: `random.ts` (small seeded generator, no new dependency), `seed-data.ts` (names, base salaries, shares), `generate-employees.ts`, `seed-employees.ts` (writer), `run.ts` (entry point: reads `DATABASE_URL` and `--force`, logs with pino, closes the connection).
- Ids come from the seeded generator. Each input is checked with `Employee.create`, then built with `Employee.restore(seededId, ...)` from the cleaned values, so the domain does not change.
- The row count check lives in the writer, so integration tests cover it.
- No use case or port: seeding is a developer tool with no second caller.
- Writer: `TRUNCATE employees RESTART IDENTITY`, then inserts of 1,000 rows, all in one transaction. Reuse `toRow`. Insert in generated order so codes are repeatable.
- Script `seed:reset` in `api/package.json` and the root, loading `.env.development` the same way `migrate` does, so `DATABASE_URL=<branch url>` targets another branch.

## Manual test
1. `pnpm migrate`, then `pnpm seed:reset` with `DATABASE_URL` on the Neon `dev` branch. It reports 10,000 employees and the time taken.
2. In the Neon SQL editor: `SELECT count(*), min(code), max(code) FROM employees` gives `10000`, `EMP-00001`, `EMP-10000`.
3. `SELECT country, job_title, count(*), percentile_cont(0.5) WITHIN GROUP (ORDER BY salary) FROM employees GROUP BY 1, 2 ORDER BY 1, 2`: 48 rows, counts of at least 5, medians that look right for each currency.
4. Note the id and salary of `EMP-00412`, then run `pnpm seed:reset` again: it refuses, names 10,000 rows and suggests `--force`.
5. `pnpm seed:reset --force`: same count, and `EMP-00412` has the same id and salary.
6. `pnpm dev`, `GET /api/employees/{id}` with that id in Swagger: 200.
7. After the merge: seed the production branch once, without `--force`, then repeat step 2 there. If it refuses because of existing rows, check them before forcing.

## Definition of done
- [x] Tests green (unit and integration), lint clean
- [x] Swagger: not applicable
- [x] Manual test passed
- [x] Docs updated (README, ai-workflow; ADR or architecture only if a decision changes them)

## Decisions
1. The shares, salary model and outlier share under "Seed values" are accepted. The 48 base salaries are illustrative and reviewed with the code.
2. Part-time and contractor salaries are not reduced. The README says so.
3. Seeded ids with `Employee.restore`, rather than changing `Employee.create`.
4. Only `pnpm seed:reset`, with no separate `pnpm seed`.
5. `--force` is required when the table has rows. It does not protect against typing the flag with the wrong `DATABASE_URL`.
