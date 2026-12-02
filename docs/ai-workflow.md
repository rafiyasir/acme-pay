# How AI was used

Tool: Claude Code, guided by `CLAUDE.md` and the commands in `.claude/commands/`.

## Workflow

1. I write or edit the spec for a slice (`/create-spec` drafts it, I make the decisions).
2. Claude Code proposes a plan in plan mode; I review and adjust it.
3. `/build` implements test-first. Claude Code commits each red and green step on the spec branch and stops after each test case for my review (a `fast` option stops only at the end).
4. I test manually (Swagger / browser), run `/review`, then push and open the PR myself.

The first drafts of the requirements, business rules, ADRs and the design mockups were produced with Claude
(in claude.ai chat). I reviewed them, kept what I can defend, and changed the rest (for example: departments
reduced to 5, outliers promoted to must-have, backend-first build order).

## What I delegated vs kept

| Delegated to AI | Kept for myself |
|---|---|
| Boilerplate, test scaffolding, Zod/OpenAPI wiring | Requirements, scope, business rules |
| First drafts of specs and ADRs | Architecture and trade-off decisions |
| Seed data generation | Reviewing every diff before commit |

## Spec 00 notes

- Claude chose `cors({ origin: [webOrigin] })` over a plain string after the CORS test failed: a string sends the allowed origin on every response, the array only on a match.
- A failed green step was committed by mistake (the shell chain did not stop on a failing test). The unpushed commit was amended once the test passed, and later steps stop on failure before committing.
- Claude dropped the planned `CheckHealth` use case: it only forwarded one call, so the route uses the `DatabaseHealth` port directly.
- Added one test beyond the red list (OpenAPI lists `/api/health`) so the Swagger checkbox is backed by a test.
- typescript-eslint did not support TypeScript 7, so TypeScript is pinned to 6.
- `/review` caught two problems the tests could not: Render sets `NODE_ENV=production`, which would skip TypeScript during the build (fixed with `--prod=false`), and a trailing slash in `WEB_ORIGIN` would silently break CORS (now rejected at startup, with a test). A third finding was that `pnpm migrate` could not run without `.env.development`.
- `/review` claimed Render would skip dev dependencies and need `--prod=false`. The first deploy used the flag; a second deploy without it also built, so the claim was wrong for this setup. The README keeps the flag only as a fallback.
- Spec 00 was marked `done` after CI passed and the Render deploy was checked.

## Spec 01 notes

- Open questions in the draft (sanity caps, the `EMP-00412` code, the email pattern, integer percent for `multiplyBy`) were all settled before building, so no test had to be rewritten.
- One test (salary currency follows the country) passed as soon as it was written, because `Employee.create` already built the salary from the country. No code was changed and no red commit exists for it.
- The "country change without a new salary" test was a real red for a subtle reason: it was already rejected, but with the misleading message "Amount must be a whole number".
- Two traps were caught by tests written on purpose: `'toString'` as a job title or country (an `in` check lets it through, so `Object.hasOwn` is used), and a dropped country check letting `Money` skip its cap.
- Claude announced the wrong next test case once (country before department); it went back to the approved order.
- Claude committed a formatting error and a wrong comment once each (a "confirmation email" that does not exist). Both were fixed in refactor commits, and prettier now runs before each commit.
- Claude's scripted edits wrote CRLF line endings on Windows. Git stores LF through `.gitattributes`, so the history is clean, and later edits write LF.
- `Money.subtract` was in the draft scope but no rule needs it, so it was dropped instead of built without a test.
- `/review` found four gaps that all tests had passed: `update` could change the country and keep the old salary (S5), `changeCountry` accepted an unknown country, an `undefined` field crashed `update`, and the percent method accepted fractions. Each was fixed test first.
- I asked whether the code was easy to read before accepting the fixes. Claude listed weak spots `/review` had not raised (a confusing test helper, one long validation function, a wrong comment about email rules), and they were cleaned up in separate refactor commits.

## Spec 02 notes

- The seven open questions in the draft (time zone for "today", job title storage, layer imports, unknown fields, non-UUID ids, salary shape, the production test row) were accepted as suggested before building.
- Claude noticed while planning that `lpad(number, 5, '0')` cuts numbers above 99999, so the code default is a small SQL function. One test beyond the red list covers it.
- Tests that passed as soon as they were written, so they have no red commit: restore without the hire date check, the use case hire date check, both employee code tests, and the unknown id repository test.
- Two long scripted shell commands failed to parse on Windows and ran nothing. The same steps were redone with file edits and shorter commands.
- No test covers the wiring in `container.ts` or `SystemClock`, so Claude ran the built app against the test branch as a smoke check.
- `/review` found that some bad input passed every test but returned 500 (a very long email, a NUL character, an oversized body, an unknown charset), and a non-object body named no field. Probing the built app confirmed each. The 254 character email limit and the NUL rule were added to E1 and E2, and each was fixed test first.
- A second `/review` found two more client errors returning 500 (a malformed URL and a corrupt compressed body): the first fix had only handled errors from the body parser. It also found that an email could grow past 254 characters when lower-cased. Both were fixed test first.
- The database now has a unique index on `lower(email)`, added as a new migration because the first one had already run.
- The UTC clock test passed as soon as it was written, so Claude briefly changed the clock to local time to confirm the test fails, then restored it.
- I ran the manual test after the first build. The later fixes were checked by tests and by requests against the test branch.

## Spec 03 notes

- The draft listed nine open questions with proposals. For the production safety question Claude proposed no guard, then recommended a `--force` flag when asked what to consider, and that was chosen.
- Claude wrote the seed values (shares, 48 base salaries, name lists). The salaries are illustrative, not market data.
- Tests that passed as soon as they were written: the domain checks, reading a stored employee back, and identical rows on two runs. Claude broke the code on purpose to see each one fail, then restored it. They have a test commit and no green commit; the domain check in the generator followed as a refactor commit.
- The country, job title and employment type shares and the hire date range have no direct test, because the spec lists none.
- In fast mode Claude ran the red and green steps from throwaway scripts that stop if a new test passes or a green step fails. One long shell command failed to parse and ran nothing; it was moved into a script file.
- `seed:reset` itself has no test, so Claude ran it against the test branch: refusal, then `--force`.
- `/review` found that a malformed `DATABASE_URL` printed the password, although the spec forbids it and every test passed. It also found a gap between the row count and the truncate where a new row could be deleted, setup steps in the README without migrate or seed, and a repeatability check that only compared two runs in one process. All four were fixed, the code ones test first. The pinned employee test passed at once, so Claude changed the random seed to see it fail.

## Spec 04 notes

- The draft listed eleven open questions with proposals, and all were accepted as suggested before building. One of them moved annual net salary forward from spec 06.
- One test was added to the red list (trim the search, ignore an empty one), agreed in the plan.
- Tests that passed as soon as they were written: several job titles, search with filters, medians under filters, ties by code, filter counts under search and position, and parameter values outside their lists. Claude broke the code on purpose to see them fail, then restored it. They have a test commit and no green commit.
- The median test first expected rows in an order that name sorting does not give. The green step failed, and the expectation was fixed in its own test commit.
- The scripted TDD steps also failed several times for reasons outside the code: one long command did not parse and ran nothing, a rebuilt script lost a line, and an edit missed an import that prettier had wrapped. Each script stops at the first failure.
- The pay position test uses large INR salaries on purpose, because a salary times 100 does not fit in a Postgres integer.
- No test covers `container.ts` or the real query string parsing against the database, so Claude ran the built API on the seeded test branch and timed it.
- `/review` found no wrong behaviour, but the API docs had lost the paging limits when the parameter types were written by hand, and the docs test had not checked them. It also found three rules or paths with no test: salary sort with filters, every employment type in a group, and outlier limits under a search. All were fixed, the behaviour changes test first. The new infrastructure tests passed at once, so Claude broke the code to see each one fail.
- While reviewing, Claude read the query plans and corrected its own note in the performance doc: Postgres does not always scan the whole table for the statistics.
- Two review remarks were left as they are because they follow the spec: the total is a separate query, and a row can show 2.0% while counting as above.

## Spec 05 notes

- The draft listed four open questions with proposals, and all were accepted before building: `PATCH` instead of `PUT`, an unchanged salary number with a new country, 400 for an empty body, and last write wins.
- Many tests passed as soon as they were written, mostly because the domain and the create endpoint already held the rules. Claude broke the code on purpose to see each one fail, then restored it. They have a test commit and no green commit.
- Following the spec's test order, the port gained `update` and `delete` before the TypeORM repository had them, so the commits in between pass their tests but do not type check.
- One green step changed only the in-memory repository, which had to refuse a taken email, so it is a `test` commit.
- In fast mode Claude ran the steps from throwaway scripts. One stopped on an edit that no longer matched after prettier reformatted a line; the half-made edit was reverted and the step run again.
- No test covers `container.ts`, so Claude ran the built API against the test branch and called both endpoints.
- `/review` found that Swagger prefilled a `PATCH` with every field, so "Execute" would overwrite a record with the example, although every test passed. It also found a check written without a test (an employee deleted during an update) and no test for the cap of a new country. All three were fixed. The last two tests passed at once, so Claude broke the code to see each one fail.

## Spec 06 notes

- The draft listed four open questions with proposals. Three were accepted. For the fourth I added the group's headcount, min and max to this spec, and after asking Claude which was best, kept them for groups of any size.
- The plan moved the repository tests before the use case tests, so the code kept type checking between steps.
- Tests that passed as soon as they were written: no deduction rule, a very small salary, same standing as the list, a group of one, a null deduction, a median ending in .5, and unchanged `POST` and `PATCH` responses. Claude broke the code on purpose to see each one fail, then restored it. They have a test commit and no green commit. The "unknown id raises not found" use case was already tested in spec 02, so it has no new commit.
- The API docs test first expected the wrong form of a nullable field. It was fixed in its own test commit before the green commit.
- One scripted step hung on a stray command that waited for input. Claude stopped it, checked the repository and redid the step. A formatting fix to a test file followed as a `style` commit.
- No test covers `container.ts`, so Claude ran the built API on the reseeded test branch, compared three employees with the list and with SQL, and read the query plan.
- `/review` found no wrong behaviour. It found that net monthly was rounded outside `Money`, against ADR-004, and that tests built the fake directory with positional `undefined` arguments. The rounding moved into `Money`, test first, and the fake now takes named options.

## Spec 07 notes

- The draft listed seven open questions with proposals. I asked Claude to explain them and say what it would choose, then accepted all seven. Two were gaps between documents: requirements asked for country figures that rule P7 did not list, and no mockup shows them. P7 was updated, and spec 11 now needs a design first.
- While explaining its choices, Claude noticed that the outlier pill also needs the pay position, which its own draft had left out.
- Tests that passed as soon as they were written: salaries on the outlier limits, a payroll above the integer limit, the same outliers as the list, no employees, a null band, a bad country or job title, and an empty group over HTTP. Claude broke the code on purpose to see each one fail, then restored it. They have a test commit and no green commit.
- Claude ran the steps from throwaway scripts. One long command did not parse and ran nothing, and one script stopped on a Windows console encoding error between writing a test and committing it. It was resumed from that step.
- No test covers `container.ts`, so Claude reseeded the test branch, ran the built API, compared the country figures and all 48 groups with SQL and with the outliers-only list, and timed both endpoints.
- `/review` found no wrong behaviour. It found two ordering tests whose data was also in alphabetical order, so they could not prove the lookup order, no test for a small group read on its own, a local name hiding an import, and a cause in the performance doc that had not been measured. All were fixed. The three tests passed at once, so Claude broke the code to see each one fail.

## Spec 07b notes

- The draft listed eight open questions with proposals, and all were accepted before building. The plan added one test: a client that leaves a download is not logged as an error.
- Tests that passed as soon as they were written: plain integer amounts, a negative vs median, the prefix inside quotes, the group median in the export, no rows, releasing the connection, the header only file, rejected paging and bad values, and a failure after the first batch. Claude broke the code on purpose to see each one fail, then restored it. They have a test commit and no green commit.
- The repository tests moved before the use case test, so the code kept type checking between steps.
- Twice a green step stopped (a type error, then a header written differently by Express) after the next red step was already queued. Neither history was rewritten, so one `feat` commit covers two steps each time.
- An editing tool wrote the byte order mark into the source as the invisible character itself. The code now builds it from its number.
- All tests passed with a gap left: a client that left before the first batch was still logged as an error. Claude found it with a throwaway probe while checking the route, and fixed it test first.
- No test covers `container.ts`, so Claude reseeded the test branch, ran the built API, compared exports with the list, dropped eight downloads part way to check the connection pool, and timed it.
- `/review` ended the export's database connection with a throwaway probe and found that the log would name the wrong error. The fix it suggested (skip the rollback) was not enough: writing the tests showed that between two batches the next statement itself fails, so the reason must be read from the connection. It also found a 5 minute database timeout the docs did not mention, a disconnect test that depended on timing, and no test for the reason a cursor was chosen. All were fixed. The snapshot test passed at once, so Claude swapped the cursor for `LIMIT`/`OFFSET` to see it fail.

## Spec 08 notes

- `/create-spec` stopped at its design gate, because no mockup shows the health check page. I chose to build it from existing components and to say so in the design README.
- The draft listed five open questions with proposals, and all were accepted before building. One added a test: the line about the cold start.
- The package setup (tooling, tokens, root scripts) is one `chore` commit before the first test, because the tests need it to run.
- Tests that passed as soon as they were written: the current page link (the router marks it itself) and three of the four unexpected health answers. Claude broke the code on purpose to see them fail, then restored it. The first break for the link changed nothing, so a second one was needed. The link test has a test commit and no green commit.
- In fast mode a long shell command failed to parse and ran nothing. The steps were redone in smaller pieces.
- jsdom does not apply the styles, so Claude took headless Chrome screenshots of People and Status at desktop width and at 390px and compared them with the mockup header. The error banner was only checked by tests.
- `/review` found that the status page could show an old "OK" on a second visit while asking again, that the cold start line was too faint on the frame, and that the offline and no retry options had no test. It also found a wrong count of failed commands in these notes. All were fixed, the behaviour changes test first. The new option tests passed at once, so Claude removed each option to see them fail. That showed the reconnect option did nothing the network mode did not already do, so it was removed.

## Spec 09 notes

- The draft listed eight open questions with proposals, and I accepted them all. Planning the build then showed three gaps, one of them a contradiction Claude had written itself: a search added no history entry, yet the manual test expected Back to restore the full list. All three were settled before any code, which added one test.
- Tests that passed as soon as they were written: trying a failed list again, a new search starting at page 1, the search box filled from the URL, the number on a filter pill, and the headcount bar ignoring the filters. Claude broke the code on purpose to see each one fail, then restored it. They have a test commit and no green commit.
- The history is less clean than usual in two places. A script wrote a dash in a test file in the wrong encoding, so the green step of the page footer stopped. The test commits for Next and Previous (`d9c2247`) and for a page past the end (`a7f8be3`) then each carried the code of the step before, and a later test commit fixes the dash. Claude tried to rebuild those commits, the permission check denied the reset, and the history was left as it is. Later, chained steps ran on after a failed one, so `560b1d2`, named "expect Outliers only in the Pay position menu", holds code for the Pay position menu and no test. The commit helper then refused code in a test step.
- jsdom does not apply the styles, so Claude screenshotted the People screen in headless Edge against a mock API at desktop, tablet and phone widths. On the phone the filter pills stacked one per line, so the panel padding was reduced. Open menus were not checked this way.
- `/review`, run by Claude on its own code, found that paging and sorting dropped the keyboard focus, that Ctrl+Shift+K and AltGr+K were taken as the search shortcut, and that a link with spaces around its search jumped to page 1. It also found a half tested case, two untested parts of the search box and tests that used the real clock. All were fixed, the behaviour changes test first. The tests that passed at once were proven by breaking the code. The smaller remarks were left.

## Spec 10 notes

- The draft listed five open questions with proposals, and I accepted them all by answering "go". The biggest was dropping the form preview, because the API has no preview and the web app computes no net salary. The decisions were written into the spec before any code.
- Fast mode, but not one commit per test case: the red and green commits are per group (detail card, fields and country change, saving, deleting, keyboard and mobile) because there are 49 cases. Each group has one `test` commit with every failing test and one `feat` commit that turns them green.
- Tests that passed as soon as they were written: five of the seven keyboard and mobile tests (the form name, the labels, the focus coming back to the add and Edit buttons, the mobile sheet), because earlier code already did them. Claude did not break the code to see them fail, so they are the weakest tests of the spec.
- Two shell commands with several heredocs and a Python script failed to parse and ran nothing, once at the start of the form code and once for the toast. Claude then wrote the files with the file tools. Another failure was `python3`, which on this machine only opens the Microsoft Store; `python` works.
- The tests found three real bugs before any browser was used: the "discard changes?" question never appeared because the form's dirty flag was read inside the click handler instead of while rendering; a toast's Retry could not be clicked while the delete dialog was open, because an open dialog switches off the pointer for the rest of the page; and Escape on a phone closed the form sheet without asking, because the sheet handled it. One more was in the test fake: it counted the PATCH of an employee as a request for that employee, so the "asks again" test saw three requests instead of two.
- jsdom does not apply styles, so nothing about the layout, the notch shapes, the sheet height or the sticky Save bar was seen. The manual test of the spec, at 390px, 800px and desktop, is what checks them. The build also warns that the bundle is over 500 kB; it was not looked into.
- The ADR lists a shadcn `Select`. Claude used native selects instead, and removed the select package it had added first. The spec's decisions 12 to 14 record this, the currency code on the deduction line, and the toast pointer fix.
- After the first build the user looked at it and asked for changes. The toast text was too small, so Claude drew three sets of toasts and dialogs on a page to choose from and applied the user's pick (cards with a detail line). The pointer stayed an arrow on buttons, the ↗ on the card duplicated Edit (the user agreed to a pencil), and the dropdowns and the locked Department looked wrong. Claude could only guess at the dropdown problem from the code, because it never saw the screen. None of these visual fixes were checked in a browser by Claude.
- `/review` found a bar that divided by zero for a group of 5 or more on one salary, an edit form that said "could not load" for a deleted employee, and untested parts (the panel parameters, the changed-country salary, a failed form load). The new tests passed at once, so Claude broke `changesOf` to see the country test fail. The 420 line form was split into the form, its fields and a save hook.
- A second `/review` found that a 500 from the API left the form with no message at all, because every failed answer is an `ApiError` and only field messages were handled. The test came first and failed. The fix also shared one API client between the employee and reference data requests. The nits round before it changed the history (closing a form replaces its entry) and made the added toast's "View" button read the address when pressed. Those were tested first as well.
- The last nits round looked at the build warning. Claude did not build `main` to compare, so it does not know how much this branch added. Loading the employee form only when it opens cut the main bundle from 605 kB to 558 kB (190 kB to 174 kB gzipped). The bundle is still over the 500 kB warning, from React, the router, the query library and Zod, so the warning stays. The same round put the focus on the add button after a delete (test first) and removed a type cast from the field messages.

## Spec 11 notes

- Two gaps in the design came up before the spec could be written: no mockup shows the country figures, and the mobile mockup has no drill-down. `/create-spec` stopped at the design gate and asked for a decision. I answered "go" and then "go with best option in ux wise", so Claude chose the layout itself (a table above the matrix, a bottom sheet on a phone, no notch, compact plot axis) and wrote the choices into the spec, widening rule DP3 for the axis. Nothing was drawn; these choices have not been looked at on a screen.
- `/build` first stopped because the spec was still `draft`; the status was set to `approved` and committed, then the plan was approved in plan mode.
- Fast mode again, with commits per group of test cases and not per case (formatting, matrix, country figures, drill-down, outliers, states, phone). The spec has 51 cases.
- Tests that passed at once: the matrix scrolling inside its card, the card names, the arrow link names and the search shortcut, because earlier code already did them. The legend test was written red and fixed.
- A shell command with several heredocs failed to parse and ran nothing, as in earlier specs, so the files were written with the file tools. Prettier reformatted test files after they were written, so some test commits are a little different from what the red run showed.
- The "Back closes the sheet" test needed `fireEvent` and a text query: an open Radix dialog hides the rest of the page from the accessibility tree and the pointer, so the stand-in browser button could not be found by role.
- A spec change during the build: the sheet reuses the ↗ links of the cards instead of getting a second pair of "View people" buttons.
- jsdom applies no styles, so the layout, the notch masks and the plot were not seen. The manual test of the spec, in a browser at 390px, 800px and desktop, is what checks them.
- After the first look the user asked for polish. The intro text said "column" and "tile", which a phone does not have, so it was reworded. An attempt to give the drill-down the same height as the outliers card left a gap inside it and was reverted at the user's request. The outliers card then got a cap of five rows, a dot matching the box plot and the gap to the median, test first, and was checked in headless Chrome against a mock API at desktop width. Dot colours on the white card are pale and were not tuned.

## Spec 12 notes

- The spec grew from a mobile layout fix into mobile UI and performance through the conversation: the user pasted a redesign brief from another AI chat, asked for the mobile screens to be drawn on a canvas before any code, and added the logo link, favicon, slow first load and the cache. I sorted the brief against earlier design decisions and kept only the parts that did not undo them. The spec carries the committed PNGs of the design instead of a canvas link, after the user spotted an artifact link in it.
- The notch X took three tries. A grey ring appeared round the lime X because the dimmed page showed through the cut-out; I tried a plain button, and the user rejected it with "this is not notch now. it is simple button". They then chose the original notch with 2px of space on the right, which is what was built.
- My first "waking up the server" card was rejected: the end user should not read about servers. It became one quiet line after 3 seconds.
- Fast mode, with one red and one green commit per group of cases (API headers, cache and loading, logo, card and sheets, phone People, phone Pay bands, favicon) and not per case. The spec has 52 cases.
- Tests that passed at once: the "never cached" API cases (nothing cached them yet), and the mobile sheet's single Close button. The error handler also had to remove the header, found when the 400 of `/api/pay-bands?unknown=1` carried `max-age`.
- I dropped `keepPreviousData` for the drill-down against the spec text, because it would show one group's numbers under another group's title; the spec was amended (decision 11).
- Larger shell commands with heredocs failed to parse again, so files were written with the file tools. Python edits wrote files that Prettier rejected until they were reformatted, so lint was run before each commit.
- The favicon PNGs and the ICO were generated once with headless Chrome and a throwaway Python script that is not in the repo; only the results are committed.
- jsdom has no styles, so the tests cannot see layout. Afterwards I rendered the Pay bands sheet in headless Chrome (at 500px, the narrowest it goes) with a mock API, and compared it with the design image. That found the outlier rows overflowing, a busy outlier list that did not match the design (I had built a white card, and had wrongly removed the avatar), and an axis that started at 0. All were fixed. The People header, the pill row fade, the detail sheet and the desktop layout were not seen by me; the user looked at them and reported the oversized search box, also fixed. The manual test on the deployed URL is still to be done.

## Spec 13 notes

- A docs-only spec, so there were no unit tests. Each test case is a check I run and tick (links, commands, statuses, secrets, a clean clone, the deployed app), and the commits are per group of fixes, not red and green.
- Before writing the README I asked for the assessment text and gave it to Claude only as input for suggestions, not for changes. It pointed out the biggest gap, a video demo, and the prompts and trade-off artifacts. The video is mine to record after this spec; the prompts are `CLAUDE.md`, `.claude/commands/` and the specs, linked from the README.
- Claude measured the deployed API with `curl` and put the numbers in `docs/performance.md`. It said plainly that the cold start was not measured, because the servers were awake, and left the number for me to take after 15 idle minutes instead of guessing one.
- The checks found one stale sentence (architecture said the web app "arrives in spec 08") and one gap (pnpm prints an "Ignored build scripts" message that suggests a command nobody needs). My first stale-wording search missed "arrive" and only the second, wider search found it.
- The screenshots came from headless Chrome against the deployed app. The first phone shot was wrong: Chrome's screenshot flag will not go below about 500px, so the page was laid out wider and cut off. An iframe of 390px showed only loading rows, so Claude drove Chrome through its debugging protocol with a short script (not committed) and checked each image by looking at it. The Pay bands image was reduced to 256 colours to fit the 300 kB limit.
- The screenshots showed "9,999 people" on the deployed app. The seed makes 10,000, so one row was probably deleted while I tested the delete flow on the live database. Claude reported it and did not run `seed:reset --force`, which would delete every employee on the production branch.
- Claude cloned the branch into a scratch folder and ran install, lint, the 580 unit tests and the build. It did not run `migrate`, `seed:reset` or the integration tests, because they need a database and the integration tests empty the test table. The README steps for those are tested by earlier specs, not by this clean clone.
- Claude never saw the interactive behaviour on the deployed app (edit, add, delete, the Excel export, the keyboard shortcut). Those checks are mine.

## Closing summary

- **What worked:** writing the spec, then the plan, before any code, with the business rules and design decisions in files Claude reads at the start of each session. Test first kept the AI honest: most bugs it made were found by a failing test, not by me. Small commits per step made each review short.
- **What I corrected:** design details Claude could not see (the notch button, the toast size, the dropdowns), a "waking up the server" message that spoke to the end user about servers, and several places where it copied business rules into the web app or tested only what it had just written.
- **Where the AI was weakest:** anything visual. jsdom has no styles, so layout was checked by me or by headless Chrome screenshots after the fact. Shell commands with several heredocs often failed to parse, so files were written with the file tools.
- **What I would change:** record the video and run the manual test on the deployed app earlier, after each UI spec, not at the end; and add a small end-to-end test of the deployed pages so a visual regression does not rely on my eyes.
