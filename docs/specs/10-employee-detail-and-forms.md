# Spec 10: Employee detail card and forms

- Status: done
- Branch: feat/10-employee-detail-and-forms

## Goal
The HR manager can open an employee from the People list and see their take-home pay and position against peers, add a new employee, edit one, and delete one after a confirmation, with clear feedback for every outcome.

## Depends on
Spec 05 (`PATCH`, `DELETE`), spec 06 (`GET /api/employees/:id`), spec 02 (`POST /api/employees`), spec 04 (`GET /api/reference-data`), spec 09 (People screen, `Avatar`, `DeltaPill`, query client, `ErrorBanner`, `Skeleton`).

## Read first
- Business rules E1 to E9, S1 to S5, D1 to D5, P3, P4, P6, DP1, DP2 (loaded automatically)
- ADR-010; `docs/design/design-system.md` and `docs/design/README.md`
- Mockups: `people.html` (the detail card), `people-mobile.html` (bottom sheet), `employee-form.html`, `employee-form-mobile.html`, `states.html` sections 04 to 09
- Specs 02, 05 and 06, section "API contract" and "Decisions"; spec 04, `GET /api/reference-data`
- `web/src/api/employees.ts`, `components/employee-table.tsx`, `employee-list.tsx`, `employee-results.tsx`, `avatar.tsx`, `delta-pill.tsx`, `error-banner.tsx`, `lib/people-params.ts`, `use-people-params.ts`, `format.ts`, `query-options.ts`, `pages/people-page.tsx`, `test/fake-api.ts`, `test/render-app.tsx`

## Scope
In:
- Row click (and keyboard) opens the detail card; the add button opens the empty form
- `DetailCard` (`CornerNotchCard`): avatar, name, title and country, delta and `BandBar` against peers, gross, deduction, net annual, net monthly; Edit, Delete, Close; ↗ opens the edit form
- Detail layout: beside the table on desktop, under it from 640 to 1024px, bottom sheet below 640px
- `EmployeeForm` for add and edit (shared): fields E1 to E7, `SegmentedChoice` for employment type, `MoneyInput` with locked currency, read-only Department, inline errors from the API, "Saving" state, preview of the result
- Country change asks for a new salary (S5)
- `ConfirmDialog` for delete; `Toast` (success, failure with Retry)
- "This employee no longer exists" state; loading and load error states of the card
- The selected employee and open form kept in the URL
- Responsive: form as a card beside the table on desktop, full-height bottom sheet below 640px with a sticky Save bar
- `api/reference-data.ts`, `api/employees.ts`: `getEmployee`, `createEmployee`, `updateEmployee`, `deleteEmployee`

Out: any API change; bulk actions; undo after delete; salary history; "View" of a saved employee in another tab; the Pay bands screen (spec 11); the command palette; anything under "not in v1" in `docs/design/README.md`.

## API contract
No change. Uses `GET /api/employees/:id`, `POST /api/employees`, `PATCH /api/employees/:id`, `DELETE /api/employees/:id` and `GET /api/reference-data`.

| URL parameter on `/people` | Values |
|---|---|
| `employee` | an employee id: the detail card is open |
| `form` | `add` or `edit`: the form is open (`edit` needs `employee`) |

These sit next to the spec 09 parameters. Opening or closing a card keeps search, filters, sort and page. A bad `employee` value shows the "no longer exists" state; a bad `form` value is ignored.

## Rules
- E1 to E7, S1 to S5 are checked by the API; the form checks only what is cheap and obvious (required, number), and shows every message the API returns, by field name. No rule is copied into the web app.
- E4, S2: the department and currency follow the selected job title and country, from `GET /api/reference-data`. They are never sent.
- S5: changing the country empties the salary field and requires a new amount in the new currency. Returning to the original country restores the original salary.
- E9: delete only after a confirmation that names the employee. Hard delete, no undo.
- D1 to D5, P3, P4: the web app computes no net salary and no position. The card shows `netSalary`, `netMonthlySalary`, `deduction`, `groupMedian`, `vsMedianPercent` and `payPosition` from the API.
- D3: a `null` deduction shows "No deduction rule" and no amount.
- DP1, DP2: amounts show the currency code, INR with Indian grouping.
- After a save, the card and the list show the saved values: the card reads the employee again (spec 06, decision 3) and the list is refetched.
- A failed save keeps what the user typed. Failed requests are not retried automatically; the toast "Retry" and "Try again" are the only retries.

## Test cases (red list)
Formatting (unit)
- [x] the deduction line reads `TDS (10%)` with `− INR 1,84,000` (DP2), and `Withholding (12%)` for the United States
- [x] a `null` deduction reads `No deduction rule` with no amount (D3)
- [x] the "above" word under the delta reads `above median`, `below median`, or `at median`

Detail card
- [x] choosing a row opens the card and puts `employee` in the URL, keeping search, filters, sort and page
- [x] the card requests `GET /api/employees/:id` and shows name, initials, job title, country, gross, deduction, net annual and net monthly, each with its currency code
- [x] the card shows the delta and the median, from the API, not recomputed
- [x] the card shows "Among N people in the same role and country" with `groupHeadcount`, the employee included
- [x] a group with 5 or more people draws min, median and max under the band bar (P6)
- [x] a group with fewer than 5 people shows "Too few people for a range" instead of the min to max bar, and keeps the median and delta (P6, spec 06 decision 5)
- [x] a group of 5 or more that all earn the same draws no bar and says "Everyone in this group earns the same", with the median
- [x] a group of one shows `At median` and no bar
- [x] skeleton shows while the card loads
- [x] a failed card shows `ErrorBanner` "Could not load this employee" with "Try again" that requests it again
- [x] a 404 shows "This employee no longer exists" with "Back to people", refreshes the list, and closes the card
- [x] Close removes `employee` from the URL and returns the focus to the row
- [x] opening a URL with `employee` shows the card
- [x] Escape closes the card on mobile, and Back in the browser closes it
- [x] below 640px the card is a bottom sheet with the employee's name as its label

Form: fields
- [x] Add opens an empty "Add employee" form with `form=add` in the URL; the fields follow E1 to E7 and the labels have `*` for required
- [x] Edit opens "Edit employee" prefilled, with the employee code, and `form=edit` and `employee` in the URL
- [x] the ↗ button on the card opens the edit form
- [x] job title and country options come from `GET /api/reference-data`; countries show their names
- [x] Department is read-only and follows the selected job title (E4)
- [x] the salary field shows the locked currency of the selected country and Indian grouping for INR (S2, DP1)
- [x] employment type is a radio group of three pills, with the current one selected
- [x] the salary field accepts digits and separators and sends a whole number (S3)

Form: country change (S5)
- [x] changing the country empties the salary, shows the new currency, and the helper reads "Country changed from India. Enter the salary in USD; amounts are never converted."
- [x] saving a changed country with no salary is blocked, with the message on the salary field
- [x] choosing the original country again restores the original salary
- [x] saving a changed country sends `country` and `salary` together

Form: save
- [x] saving an edit sends only the fields that changed, with `PATCH`
- [x] saving with nothing changed closes the form without a request
- [x] saving an add sends all fields with `POST` and never `department`, `currency`, `id` or `code`
- [x] the button reads "Saving" and is disabled while the request is in flight, and the form cannot be sent twice
- [x] after a successful add, the form closes, the list is refetched, a toast reads "Asha Rao added" with the line "They are now in the list." and "View", and "View" opens the card
- [x] after a successful edit, the card shows the new values (it asks for the employee again) and a toast reads "Asha Rao saved" with the line "The list and card show the new values."
- [x] a 400 shows each message under its field, with `aria-invalid` and `aria-describedby`, and the focus goes to the first field in error
- [x] a 409 on email shows "This email already belongs to another employee." under the email field
- [x] a network failure shows the failure toast "Could not save" with the line "Your changes are kept. Check the connection." and Retry, and the form stays filled
- [x] a server error, or an error that names no field of the form, shows the failure toast "Could not save" with Retry, and the form stays filled
- [x] closing or saving the form replaces its history entry, so Back does not bring it back
- [x] the "View" button of the added toast opens the employee and keeps the search typed since the toast appeared
- [x] a 404 on edit shows "This employee no longer exists" in place of the form, also when the employee is already gone as the form opens
- [x] lists of the form that do not load show "Could not load the form", and "Try again" loads them
- [x] Cancel and Close ask nothing and discard the form, except when a field changed: then they ask to discard

Delete
- [x] Delete opens a dialog "Delete Asha Rao?" with the text "This removes the employee and their salary record from acme-pay. It cannot be undone." and the focus on Cancel
- [x] Cancel and Escape close the dialog and delete nothing
- [x] "Delete employee" sends `DELETE`, closes the dialog and the card, refetches the list and shows a toast "Asha Rao deleted" with the line "They are removed from the list."
- [x] the button is disabled while the request is in flight
- [x] a failed delete keeps the dialog open and shows the failure toast "Could not delete" with the line "Nothing was changed. Check the connection." and Retry
- [x] a 404 on delete shows "This employee no longer exists" and refreshes the list

Mobile
- [x] below 640px the form is a full-height sheet with a sticky Save bar, and the Save and Cancel buttons stay visible while the fields scroll
- [x] below 640px, employment type and hire date are reachable by scrolling the form

Accessibility
- [x] every input has a label; the form has an accessible name; Escape closes it; the focus returns to the add button or the row that opened it
- [x] the delete dialog is an `alertdialog` with its title and text as its name and description

## Implementation notes
- `api/client.ts`: `send`, `getJson` and `writeJson`, and `ApiError`, which carries the status and the field messages of an error response `{ error: { code, details } }`. `api/employees.ts`: `fetchEmployee`, `createEmployee`, `updateEmployee`, `deleteEmployee`; `api/reference-data.ts`. Zod schemas for only the fields the screen reads. `fieldMessages` in `lib/employee-form.ts` puts the details in screen order; no try/catch in components, the mutation's `onError` handles it.
- TanStack Query: `useEmployee(id)` with a key by id; mutations invalidate the list, the filter options and the headcount bar; an edit also invalidates the employee. Reference data is cached with `staleTime: Infinity`.
- Built with: `sheet` (shadcn, bottom) and the Radix dialog for `confirm-dialog`; the form uses native `select` elements (accessible, and the mockup draws them as plain boxes), so no shadcn `select`. Packages: `react-hook-form`, `@hookform/resolvers`, `sonner` (placement and timing only, the toast markup is ours), `@radix-ui/react-dialog`. New component files: `detail-card`, `corner-notch-card` (notch CSS in `notch.css`), `band-bar`, `employee-form`, `money-input`, `segmented-choice`, `form-field`, `confirm-dialog`, `delete-employee-button`, `no-longer-exists`, `toast`. Keep `form-field` plain until a second form needs more.
- `lib/panel-params.ts` reads `employee` and `form`, and `lib/use-panel.ts` opens and closes them without touching page 1. `lib/use-people-params.ts` keeps them when the list changes. Export and the API requests never send them.
- The form is loaded lazily and wrapped in `load-error-boundary` (decision 23).
- The card and the form share one slot beside the table. Opening the form replaces the card; Cancel returns to the card (edit) or to the list (add).
- Salary field: a plain text input with `inputmode="numeric"`, formatted on blur with `format.ts`, parsed to a whole number on submit.
- The form has no preview (decision 7); `docs/design/README.md` records it under "Change to the mockups".
- Add button and row click wire into the existing table and list; no screen changes behaviour until it is used.
- Tests: Testing Library with the fake API of spec 09. `test/fake-api.ts` gains `employeeDetail`, `referenceData`, a default answer for any employee id, and `writes()`, which records every POST, PATCH and DELETE with its body.

## Manual test
1. `pnpm dev` on the seeded `dev` branch, open `/people`. Click a row: the card opens beside the table, matching `people.html`, and `?employee=` is in the URL. Reload: the card is still open.
2. Compare one India employee with Swagger: gross, TDS 10%, net annual, net monthly, median and delta match.
3. Open a US employee (Withholding 12%) and a GB employee ("No deduction rule").
4. Find a group with fewer than 5 people (filter to one title and country, or add three employees of a rare mix): the card shows "Too few people for a range".
5. Add employee: empty form; submit empty: messages under the fields. Enter a duplicate email: the 409 message under email. Enter a salary of `0`: the salary message. Fix and save: toast "added", the list shows the new employee after searching their code.
6. Edit: change the job title, and the department follows. Save: the card and the list update.
7. Edit, change the country to US: the salary empties, the helper explains S5. Save without a salary: blocked. Enter an amount: saved in USD.
8. Delete: the dialog names the employee. Cancel: nothing changes. Confirm: toast, the card closes, the headcount drops by one.
9. Open an employee in two tabs, delete in one, then save or open in the other: "This employee no longer exists".
10. Stop the API and save: the failure toast with Retry, the form still filled. Start it and Retry: saved.
11. At 390px and 800px: the card is a bottom sheet (390) or sits under the table (800); the form's Save bar stays visible; no horizontal page scroll; everything usable by keyboard and touch.
12. After the merge: repeat steps 1, 5 and 8 on the Vercel URL, using an employee you added.

## Definition of done
- [ ] Tests green, lint clean, CI green
- [ ] Manual test passed, including on the deployed URL
- [x] Docs updated (README, architecture, ai-workflow; `docs/design/README.md` for the decisions below)

## Decisions
1. The card and form use the `employee` and `form` URL parameters, so reload, Back and shared links work (ADR-010).
2. The min to max bar of the card needs a group of 5 or more (the same threshold as P6). Below that the card shows "Too few people for a range" and keeps the median and delta, as spec 06 decision 5 suggested. No API change.
3. The ↗ button on the card opens the edit form, as in `docs/design/README.md`.
4. The form does not copy rules from the API. It shows the API's messages per field, so a rule changed in the API is correct in the form at once.
5. Department is read-only (E4), as the design README already states.
6. Toast "View" on a saved add opens that employee's card. On an edit saved, the card is already open, so the toast has no View.
7. No "Preview after saving" in the form (v1). The API has no preview endpoint and the web app computes no net salary or position. The card shows the result after saving. Recorded in `docs/design/README.md`.
8. The salary cap (S4) is not shown as a hint. The form shows the API's message after saving. No API change.
9. Cancel or Close on a changed form asks "Discard changes?" with `ConfirmDialog`. An unchanged form closes at once.
10. The card stays as designed: no email, code, hire date or employment type. They are in the edit form.
11. On mobile, after saving an edit the form sheet closes and the card sheet shows the new values.
12. The deduction line shows the currency code (`− INR 1,84,000`), as DP2 asks, although the mockup shows the bare number.
13. Native `<select>` elements for job title and country instead of a shadcn `Select`. They work on every phone and by keyboard, and the mockup draws them as plain boxes.
14. A toast takes the pointer back (`pointer-events: auto`), because an open dialog switches the pointer off for the rest of the page and "Retry" must work while the delete dialog is open.
15. The notch button on the detail card shows a pencil instead of ↗. The arrow suggests leaving the screen, while the button opens the edit form like the Edit button.
16. Toasts and dialogs are cards: a bold title and a smaller line below, text 15.5px. The user chose this "option C" from three drawn sets because the mockup's pills made the text look small. The mockup (`states.html`, section 07) is the one place this differs.
17. Every enabled button, select and `role="button"` shows the hand cursor (one rule in `index.css`), because Tailwind leaves buttons with the arrow.
18. The form's dropdowns and the locked Department are drawn as the lighter `#383838` box with a chevron or a lock. Job title has its own row because long titles did not fit half the card. Department, Country and Hire date follow.
19. A group of 5 or more where everyone earns the same has no range to draw, so the card says "Everyone in this group earns the same" and keeps the median.

20. The card says "Among N people in the same role and country", because the headcount includes the employee, so "N peers" would be one too many. Closing the form replaces its history entry, so Back does not bring a saved form back. The toast "View" button reads the address when it is pressed, not when the toast appeared.
21. The employee is cached for 60 seconds, so an edit form opened from the card can show a value that another tab changed a moment ago. A save sends only the fields that were changed here, so nothing is overwritten by mistake.
22. A failed save is shown by what the answer says: field messages under their fields, "no longer exists" for a 404, and otherwise the failure toast with Retry ("Check the connection" when nothing answered, "Try again in a moment" when the server did).
23. The form is its own file that loads when someone first adds or edits (`React.lazy`), which took about 47 kB off the main bundle. On desktop a skeleton card shows for a moment. If the file does not load, the rest of the page stays and a banner says so, with Try again, which makes a new lazy component because a failed one stays failed. This is why `people-page.tsx` holds a small error boundary.

