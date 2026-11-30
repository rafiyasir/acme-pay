# Spec 02: Create and get employee

- Status: done
- Branch: feat/02-create-and-get-employee

## Goal
The HR manager can create an employee and read it back through the API. Employees are stored in Postgres, with a unique work email and a readable code (`EMP-00412`).

## Depends on
Spec 00 (Express app, error shape, OpenAPI, migrations) and spec 01 (`Employee`, `Money`, lookup tables, `ValidationError`).

## Read first
- Business rules E1 to E8, S1 to S4 (loaded automatically)
- `docs/architecture.md`; ADR-002 (layers), ADR-004 (integer salary), ADR-007 (titles and departments)
- `api/src/domain/employee.ts`, `errors.ts`; `api/src/http/app.ts`, `openapi.ts`, `middleware/error-handler.ts`; `api/src/container.ts`; `api/src/infrastructure/data-source.ts`

## Scope
In:
- `POST /api/employees` and `GET /api/employees/:id`
- `CreateEmployee` and `GetEmployee` use cases, `EmployeeRepository` and `Clock` ports
- First migration (`employees` table, code sequence), TypeORM mapping, repository, first integration tests
- Error middleware: `VALIDATION_ERROR`, `CONFLICT`, `NOT_FOUND`, and invalid JSON

Out: list, search and filters (spec 04); update and delete (spec 05); seed (spec 03); net salary (spec 06); group median and pay position (specs 04, 07); reference list endpoints (spec 04); filter indexes (spec 04).

## API contract
Employee response body:

```json
{
  "id": "0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11",
  "code": "EMP-00001",
  "fullName": "Asha Rao",
  "email": "asha.rao@acme.example",
  "jobTitle": "Software Engineer",
  "department": "Engineering",
  "country": "IN",
  "employmentType": "full-time",
  "hireDate": "2024-03-14",
  "salary": { "amount": 1840000, "currency": "INR" }
}
```

`POST /api/employees`
- Request: `fullName`, `email`, `jobTitle`, `country`, `employmentType`, `hireDate`, `salary` (integer). All required. `id`, `code`, `department` and `currency` are never accepted.
- 201 with the employee body and `Location: /api/employees/{id}`
- 400 `VALIDATION_ERROR`: `details` is a list of `{ "field": "salary", "message": "..." }`
- 409 `CONFLICT`: the email is already used; `details` names the field `email`

`GET /api/employees/:id`
- 200 with the employee body
- 400 `VALIDATION_ERROR`: `id` is not a UUID
- 404 `NOT_FOUND`: no employee with that id

## Rules
- E1 to E8, S1 to S4.
- Zod checks the shape (required fields, types, allowed values). The domain checks the business rules. Zod does not repeat the length, email, date or salary rules.
- Shape errors are reported all at once. A business rule error reports the first failing field (spec 01 behaviour).
- Email uniqueness is enforced by a unique index on the lower-cased email, so two simultaneous requests cannot both succeed (E2).
- The code comes from a database sequence, formatted `EMP-` plus at least 5 digits (E8). A failed insert may leave a gap.

## Test cases (red list)
Domain (unit)
- [x] restores a stored employee with the same id and fields, deriving department and currency
- [x] restores an employee without checking the hire date against today

Use cases (unit, in-memory fake)
- [x] creating an employee saves it and returns it with its code
- [x] creating an employee rejects a hire date after the clock's today (E7)
- [x] creating an employee with an email already used in another letter case raises a conflict on `email` (E2)
- [x] getting an employee by id returns it with its code
- [x] getting an unknown id raises not found

Repository (integration)
- [x] saves an employee and reads back every field unchanged, including the hire date as `YYYY-MM-DD`
- [x] gives the first two employees the codes `EMP-00001` and `EMP-00002` (E8)
- [x] returns nothing for an unknown id
- [x] reports a duplicate email as a conflict (E2)

API (Supertest, in-memory fake)
- [x] `POST` returns 201, the employee body with derived department and currency, and a `Location` header
- [x] `POST` with several missing or wrongly typed fields returns 400 with one detail per field
- [x] `POST` with a job title, country or employment type outside its list returns 400 naming that field (E3, E5, E6)
- [x] `POST` with `department` or `currency` in the body returns 400 naming the field (E4, S2)
- [x] `POST` with a salary above the cap returns 400 naming `salary` (S4)
- [x] `POST` with a body that is not valid JSON returns 400 `VALIDATION_ERROR`
- [x] `POST` with a duplicate email returns 409 `CONFLICT` naming `email`
- [x] `GET` returns 200 with the employee body
- [x] `GET` with a well-formed unknown id returns 404 `NOT_FOUND`
- [x] `GET` with an id that is not a UUID returns 400 naming `id`
- [x] `/api/docs.json` lists both employee endpoints with their error responses

Added after review
- [x] accepts an email of 254 characters and rejects a longer one (E2)
- [x] rejects a NUL character in the full name (E1)
- [x] rejects a NUL character in the email (E2)
- [x] `POST` with a body that is too large or in an unsupported charset returns 400 `VALIDATION_ERROR`
- [x] `POST` with a missing or non-object body returns 400 naming `body`

Added after the second review
- [x] rejects an email that is longer than 254 characters once lower-cased (E2)
- [x] the database rejects the same email in another letter case, even when written without the domain (E2)
- [x] a malformed URL or a corrupt compressed body returns 400 `VALIDATION_ERROR`
- [x] the API docs give salary as an integer, the hire date as a date and the `Location` header, and the example body creates an employee
- [x] the system clock returns the UTC date

## Implementation notes
- `domain/employee.ts`: add `Employee.restore(id, input)`. Add `ConflictError` and `NotFoundError` to `errors.ts`.
- `application/`: `create-employee.ts`, `get-employee.ts`, `ports/employee-repository.ts`, `ports/clock.ts`. The repository returns the employee together with its code, so the domain stays free of it. The in-memory fake is shared by use case and API tests.
- `infrastructure/`: use TypeORM `EntitySchema`, not decorators, because `tsx` and Vitest do not emit decorator metadata. Mapper, repository (turns the unique violation `23505` on email into `ConflictError`), migration.
- Table `employees`: `id uuid` primary key; `code text` unique, defaulted from a sequence owned by the column; `full_name`, `email` (unique index on `lower(email)`), `job_title`, `country`, `employment_type` as text; `hire_date date`; `salary integer`. All not null. Department and currency are not stored.
- Integration tests: run migrations once, truncate with `RESTART IDENTITY` before each test, no parallel test files on the shared database.
- `http/`: employee routes and Zod schemas built from the domain lookup tables; register them in OpenAPI.

## Manual test
1. `pnpm migrate`, then `pnpm dev` and open `/api/docs`.
2. `POST /api/employees` with the example fields (without `id`, `code`, `department`, salary as `1840000`): 201, a code, `Engineering`, `INR`.
3. `GET /api/employees/{id}` with the returned id: the same body.
4. Repeat step 2 with the email in upper case: 409.
5. Send `salary: 0`: 400 naming `salary`.
6. `GET` a random UUID: 404. `GET /api/employees/abc`: 400.
7. After the merge: run `pnpm migrate` against the production branch, then repeat steps 2 and 3 on the deployed URL and delete the test row in Neon.

## Definition of done
- [x] Tests green (unit and integration), lint clean
- [x] Swagger updated
- [x] Manual test passed
- [x] Docs updated (ADR / architecture / ai-workflow)

## Decisions
1. "Today" for the hire date (E7) is the UTC date. Accepted limit: before 05:30 in India, the local date is rejected as future.
2. No job title table. The domain lookup is the only source and `job_title` is plain text. Reword ADR-007 to match.
3. `http` may import the domain lookup tables and domain errors. Update the layer table in `docs/architecture.md`.
4. Unknown request fields are rejected with 400.
5. An id that is not a UUID returns 400.
6. `salary` is a plain integer in requests and `{ amount, currency }` in responses.
7. The production test row is deleted in Neon, because there is no delete endpoint until spec 05.
