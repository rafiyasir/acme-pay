# Spec 05: Update and delete employee

- Status: done
- Branch: feat/05-update-and-delete-employee

## Goal
The HR manager can correct an employee's record and delete an employee through the API.

## Depends on
Spec 01 (`Employee.update`, `Employee.changeCountry`) and spec 02 (repository, employee response, error shape).

## Read first
- Business rules E1 to E9, S1 to S5 (loaded automatically)
- ADR-002 (layers), ADR-004 (integer salary), ADR-007 (titles and departments)
- `api/src/domain/employee.ts`, `errors.ts`
- `api/src/application/get-employee.ts`, `ports/employee-repository.ts`
- `api/src/http/employee-routes.ts`, `employee-schemas.ts`, `openapi.ts`, `middleware/error-handler.ts`; `api/src/container.ts`
- `api/src/infrastructure/typeorm-employee-repository.ts`, `typeorm-employee-repository.integration.test.ts`, `employee-schema.ts`
- `api/test/in-memory-employee-repository.ts`, `build-test-app.ts`

## Scope
In:
- `PATCH /api/employees/:id` and `DELETE /api/employees/:id`
- `UpdateEmployee` and `DeleteEmployee` use cases; `update` and `delete` on `EmployeeRepository`
- OpenAPI entries for both

Out: the delete confirmation step and the edit form (spec 10); net salary and group median in responses (spec 06); bulk edit or delete; salary history and audit log; protection against two edits at the same time. No migration is needed.

## API contract
`PATCH /api/employees/:id`
- Request: any of `fullName`, `email`, `jobTitle`, `country`, `employmentType`, `hireDate`, `salary`. At least one. A field left out is not changed. `id`, `code`, `department` and `currency` are never accepted.
- A `country` different from the current one needs `salary`, the new amount in the new currency (S5).
- 200 with the employee body of spec 02
- 400 `VALIDATION_ERROR`: `id` is not a UUID, a field is invalid or unknown, or the body is empty
- 404 `NOT_FOUND`: no employee with that id
- 409 `CONFLICT`: the email belongs to another employee; `details` names `email`

`DELETE /api/employees/:id`
- 204 with no body
- 400 `VALIDATION_ERROR`: `id` is not a UUID
- 404 `NOT_FOUND`: no employee with that id, including one already deleted

## Rules
- E1 to E8 and S1 to S4 apply to an update as they do to a create. E4 and S2: department and currency follow the new title and country.
- S5: nothing is converted. A new country without a new salary is rejected. Sending the current country is not a change.
- E9: hard delete. The code of a deleted employee is not used again.
- `id` and `code` never change.
- Zod checks the shape, the domain checks the rules (as in spec 02).

## Test cases (red list)
Use cases (unit, in-memory fake)
- [x] updating some fields saves them, leaves the others unchanged and returns the employee with its code
- [x] updating the job title changes the department (E4)
- [x] changing the country with a new salary saves the country, the salary and the new currency (S2, S5)
- [x] changing the country without a salary is rejected naming `salary`, and nothing is saved (S5)
- [x] sending the current country without a salary is accepted (S5)
- [x] changing the country and another field in one request saves both
- [x] updating rejects a hire date after the clock's today (E7)
- [x] updating to another employee's email in another letter case raises a conflict on `email` (E2)
- [x] updating an employee with their own email in another letter case succeeds (E2)
- [x] updating an unknown id raises not found
- [x] deleting an employee removes it (E9)
- [x] deleting an unknown id raises not found

Repository (integration)
- [x] saves a change to every editable field and reads it back, keeping the id and code
- [x] reports an update to another employee's email as a conflict (E2)
- [x] reports that there was nothing to update for an unknown id
- [x] deletes only the given employee (E9)
- [x] reports that there was nothing to delete for an unknown id
- [x] does not reuse the code of a deleted employee (E8)

API (Supertest, in-memory fake)
- [x] `PATCH` returns 200 with the updated employee body, and a following `GET` returns the same
- [x] `PATCH` with an empty object returns 400 naming `body`
- [x] `PATCH` with `id`, `code`, `department` or `currency` returns 400 naming the field (E4, E8, S2)
- [x] `PATCH` with wrongly typed, `null` or out-of-list values returns 400 with one detail per field (E3, E5, E6)
- [x] `PATCH` with a new country and no salary returns 400 naming `salary` (S5)
- [x] `PATCH` with a salary above the cap of the employee's currency returns 400 naming `salary` (S4)
- [x] `PATCH` with another employee's email returns 409 `CONFLICT` naming `email`
- [x] `PATCH` with a well-formed unknown id returns 404, and with a non-UUID id returns 400 naming `id`
- [x] `DELETE` returns 204 with no body, and a following `GET` returns 404
- [x] `DELETE` with a well-formed unknown id returns 404, and with a non-UUID id returns 400 naming `id`
- [x] `/api/docs.json` lists both endpoints with their responses and error responses

Added after review
- [x] the API docs prefill an update with one field, which the API accepts
- [x] raises not found when the employee is deleted before the change is saved
- [x] rejects a new country with a salary above the cap of the new currency (S4, S5)

## Implementation notes
- `application/update-employee.ts`: find the employee (or `NotFoundError`); if `country` differs, call `changeCountry`; then call `update` with the other fields; save. `application/delete-employee.ts`.
- `changeCountry` takes the salary as optional, so the domain keeps the S5 error when it is missing.
- Port: `update(employee)` and `delete(id)` report whether a row matched. The use cases turn "no match" into `NotFoundError`, which also covers an employee deleted between the read and the write.
- Repository: `update` maps the unique violation to `ConflictError` like `add`. The email check relies on the unique constraint, with no query first.
- `http/`: the update schema is the create body with every field optional and at least one required. Reuse `employeeParams` and `toEmployeeResponse`.
- The in-memory repository gets `update` and `delete`; its code numbering must not reuse a deleted code.

## Manual test
1. `pnpm dev`, open `/api/docs`, create an employee in `IN` with `POST`.
2. `PATCH` with `{ "jobTitle": "Product Manager" }`: 200, department `Product`, other fields unchanged.
3. `PATCH` with `{ "country": "US" }`: 400 naming `salary`. Add `"salary": 120000`: 200, currency `USD`.
4. `PATCH` the email to that of another seeded employee, in upper case: 409.
5. `PATCH` with `{}`: 400.
6. `DELETE` the employee: 204. `GET` and `DELETE` it again: 404.
7. After the merge: repeat steps 1, 2 and 6 on the deployed URL.

## Definition of done
- [x] Tests green (unit and integration), lint clean
- [x] Swagger updated
- [x] Manual test passed
- [x] Docs updated (ADR / architecture / ai-workflow)

## Decisions
1. Updates use `PATCH`, not `PUT`. The domain already updates partially, and S5 can be enforced: with `PUT`, every request carries a salary, so a new country with the old amount would pass unnoticed.
2. A new country with the same salary number as before is accepted. The amount was sent on purpose and may be correct.
3. An empty body returns 400, since it is almost certainly a client mistake.
4. With two edits at the same time, the last write wins, with no version check. There is one HR manager.
