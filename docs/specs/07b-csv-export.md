# Spec 07b: CSV export of the filtered employee list

- Status: done
- Branch: feat/07b-csv-export

## Goal
The HR manager can download the employees they are looking at (same search, filters and sort as the list) as one CSV file that opens in Excel.

## Depends on
Spec 04 (filter parameters, `EmployeeDirectory`, group statistics, net salary).

## Read first
- Business rules L1, L3, L4, P1, P3 to P6, P8, E4, S2, S3, S6, D1 to D5 (loaded automatically)
- `docs/architecture.md`, `docs/performance.md`; ADR-002
- `docs/specs/04-list-employees.md`, section "API contract"
- `api/src/application/ports/employee-directory.ts`, `list-employees.ts`
- `api/src/infrastructure/typeorm-employee-directory.ts` and its integration test, `scored-employees.ts`, `data-source.ts`
- `api/src/http/employee-routes.ts`, `employee-list-schemas.ts`, `openapi.ts`, `app.ts`, `middleware/error-handler.ts`; `api/src/container.ts`
- `api/test/build-test-app.ts`, `in-memory-employee-directory.ts`, `test-database.ts`

## Scope
In:
- `GET /api/employees/export`
- Reading the matching rows from SQL in batches and writing them to the response as they arrive

Out: the Export button (spec 09); choosing columns; other file formats; a new filter or sort; any web code. No migration.

## API contract
`GET /api/employees/export`
- Parameters: the filters of spec 04 (`search`, `country`, `jobTitle`, `department`, `position`, `outliersOnly`), `sort` and `order`, with the same values and defaults. `page` and `pageSize` are not accepted (L3).
- 200: `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="employees.csv"`

```
Name,Email,Job title,Department,Country,Currency,Gross annual,Net annual,vs median (%),Hire date
Asha Rao,asha.rao@acme.example,Software Engineer,Engineering,IN,INR,1840000,1656000,5.1,2024-03-14
```

- No matching employee: 200 with the header row only.
- 400 `VALIDATION_ERROR` naming each bad or unknown parameter.
- 500 `INTERNAL_ERROR` if reading fails before anything is sent. If it fails later, the connection is cut, so the download fails instead of looking complete.

## Rules
- L1, L3, L4, P3, P8, D1 to D5, S2, S3, S6.
- The rows, their order and their values match what the list returns for the same parameters, across all pages.
- File format: UTF-8 with a byte order mark, comma separated, CRLF after every row. A value containing a comma, a double quote, CR or LF is put in double quotes, with quotes doubled (RFC 4180).
- The `'` prefix of L4 is for text values only, so a negative vs median stays a number.
- The group median covers the whole group, whatever the filters (P3).

## Test cases (red list)
CSV formatting (unit)
- [x] the header row has the ten columns of L3 in order
- [x] an employee becomes one row with department, country code, currency, gross, net, vs median and hire date (L3)
- [x] amounts are plain integers, with no digit grouping or currency symbol, for an INR salary in lakhs (L4)
- [x] a negative vs median is written as a number, without a `'`
- [x] a text value starting with `=`, `+`, `-` or `@` is prefixed with `'` (L4)
- [x] a value with a comma, a double quote or a line break is quoted, with quotes doubled
- [x] a prefixed value that also needs quoting gets the `'` inside the quotes

Use case (unit, in-memory fake)
- [x] exporting yields every row of every batch, in order, each with the net salary of its country

Repository (integration)
- [x] export returns every matching employee across more than one batch, with none repeated or missing (L3)
- [x] export applies search and filters together, and returns the same rows as the list (L1, L3)
- [x] export returns the rows in the requested sort order, ties by code, also across batches
- [x] an exported row has the median of its whole group when filters hide members (P3)
- [x] export of a filter that matches nobody returns no rows
- [x] a reader that stops after the first batch releases the database connection

API (Supertest, in-memory fake)
- [x] `GET /api/employees/export` returns 200 with the CSV content type and attachment file name, and is not read as an id
- [x] the body starts with a byte order mark, then the header and one CRLF-ended row per employee, non-ASCII names intact
- [x] search, filters and sort are passed on, with the defaults of the list when absent
- [x] no matching employee gives the header row only
- [x] `page` and `pageSize` return 400 naming them
- [x] a value outside the allowed list returns 400 naming the parameter
- [x] a failure before the first row returns 500 `INTERNAL_ERROR` in the standard shape
- [x] a failure after the first batch cuts the connection and is logged
- [x] `/api/docs.json` lists the endpoint with its parameters, a `text/csv` response and the error responses

Added while building
- [x] a client that leaves during a download is not logged as an error
- [x] a client that leaves before the first batch is not logged as an error

Added after review
- [x] an export keeps the data as it was when it started, whatever changes in between
- [x] a connection lost between two batches reports the database's reason
- [x] a connection lost during a query reports the database's reason

## Implementation notes
- `application/export-employees.ts`: takes batches from the read port and adds net salary, as `ListEmployees` does.
- Port: `EmployeeDirectory.exportRows(query)` returns an `AsyncIterable` of row batches. The query is the list query without paging.
- `infrastructure/`: reuse `scoredEmployees`, `filterClause` and `orderClause`. Read through a database cursor (`DECLARE`, then `FETCH` 1,000 at a time) in one transaction on one query runner, released in `finally`. The batch size is a constructor argument so tests can use a small one.
- `http/employee-csv.ts`: pure functions for the header and a row. No CSV library for ten fixed columns.
- The route reads the first batch before sending headers, then writes the rest with `stream.pipeline`, which waits for a slow client and stops the reader if the client leaves. The error handler must not send a second response once headers are sent.
- Register `/export` before `/:id`.
- Record the response time and size of a full export in `docs/performance.md`.

## Manual test
1. `pnpm dev` on the seeded `dev` branch, open `/api/docs`.
2. `GET /api/employees/export`, download the file: 10,001 rows.
3. Open it in Excel: ten columns, non-ASCII names correct, amounts are numbers.
4. `country=IN&department=Engineering&sort=salary&order=desc`: the row count equals `total` of the list with the same parameters, and the first rows match its first page.
5. Create an employee named `=1+1 Test`, export with `search=1+1` (URL-encoded): Excel shows the text with no formula result. Delete the employee.
6. A search that matches nobody: header row only.
7. `page=2`: 400 naming `page`.
8. After the merge: repeat step 2 on the deployed URL.

## Definition of done
- [x] Tests green (unit and integration), lint clean
- [x] Swagger updated
- [x] Manual test passed
- [x] Docs updated (performance, architecture, ai-workflow; ADR if a decision needs one)

## Decisions
1. Rows are read through a SQL cursor in batches: no new dependency and one consistent snapshot. TypeORM `stream()` would need `pg-query-stream`, and `LIMIT`/`OFFSET` batches can skip or repeat rows if data changes meanwhile.
2. The API sets no time limit on a slow download, although it holds one of the 5 pooled connections. There is a single HR user. The database does set one: a download that stalls for longer than `idle_in_transaction_session_timeout` (5 minutes on the Neon `test` branch) is cut. It is kept, because it frees the connection.
3. The path is `/api/employees/export` and the file name `employees.csv`, with no date.
4. Column headers are the words of L3, capitalised. Country is its code, since display names live in the web app (spec 04, decision 9).
5. No employee code column, as L3 says.
6. The file starts with a byte order mark and rows end with CRLF, so Excel reads non-ASCII names correctly.
7. vs median is written as in the list: one decimal at most, with no padding (`5`, not `5.0`).
8. The formula prefix covers the four characters of L4 only. Stored names are trimmed and emails reject spaces, so neither starts with a tab or CR.
