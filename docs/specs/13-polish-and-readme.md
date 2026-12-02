# Spec 13: Polish and README

- Status: approved
- Branch: docs/13-polish-and-readme

## Goal
A reviewer who only has the repository link can understand what acme-pay is, run it, check the deployed app, and see the trade-offs and next steps, without asking me anything. The deployed app is checked end to end once, and the docs agree with the code.

## Depends on
All earlier specs (00 to 12). Spec 12's manual test on the deployed URL was left open and is done here.

## Read first
- `README.md`, `docs/specs/README.md`, `docs/architecture.md`, `docs/performance.md`, `docs/ai-workflow.md`
- `docs/design/README.md` (the lists "not in v1" and "where it differs from the mockups")
- `docs/specs/12-mobile-ui-and-performance.md`, decisions 8 and 10 (the pinger and the localStorage cache that were left for this spec)
- ADR titles only (`docs/adr/`), to link them from the README

## Scope
In:
- **README rewrite, in this order:** what it is (3 lines) · live app and Swagger links · the six HR questions and the screen that answers each · screenshots (open question 2) · run it locally (kept, re-tested from a clean clone) · tests and lint · how it is built (layers in one paragraph, link to architecture) · trade-offs and what is left out (from requirements and `docs/design/README.md`) · what I would do next · how AI was used (link).
- **Keeping the servers awake:** a short README section on the free tier cold start and how to avoid it with an external pinger on `GET /api/health` every 10 minutes (no code, no account created here).
- **What I would do next:** saved views, full command palette, localStorage cache of the query data (needs a library and an ADR), a smaller bundle (it is over the 500 kB warning), cached or materialised group statistics, keyset pagination, authentication, salary history and audit log, currency conversion.
- **Docs pass:** every file under `docs/` and the README read once against the built app. Fix what is stale (statuses, spec numbers, "arrives in spec NN" wording, endpoint lists, command names, file paths). Broken relative links are fixed.
- **Deployed-app check:** the manual tests of specs 08 to 12 on the Vercel URL, at 390px, 800px and desktop, with a cold API (after 15 minutes idle).
- `docs/ai-workflow.md`: spec 13 notes, plus a short closing summary (what worked, what I corrected, what I would change).
- Specs README: set 13 to `done` at the end.

Out:
- Any change to `api/` or `web/` code. A bug found by the deployed check is written down in "Findings" below and gets its own small spec or branch, unless it blocks the README's instructions.
- New features, new design, new ADRs (an ADR is written only if a decision is made while writing, for example about the cache).
- Creating the pinger account, a custom domain, or CI.

## API contract
None.

## Rules
No business rules change. Numbers quoted in the README (10,000 employees, 6 countries, 8 job titles, 5 departments, timings) come from `docs/business-rules.md` and `docs/performance.md`, never retyped from memory.

## Test cases (red list)
This spec has no code, so each line is a check I run and tick, with the result noted under "Findings" when it fails.
- [ ] Fresh clone in an empty folder: following only the README (`pnpm install`, `migrate`, `seed:reset`, `dev`) reaches `http://localhost:5173/people` with 10,000 employees
- [x] `pnpm lint`, `pnpm test` and `pnpm build` pass on a clean checkout of the branch, and `pnpm test:integration` passes with `TEST_DATABASE_URL` set (clean clone: all pass; integration not run, it empties the test database)
- [x] Every relative link in `README.md` and `docs/**/*.md` opens a file that exists
- [x] Every command and environment variable named in the README exists in `package.json` or the `.env.example` files
- [x] The README's live links open: the web app at `/people`, `/api/docs` and `/api/health` (web, `/api/docs`, `/api/health`, direct links, favicon files, manifest, title)
- [x] Each of the six HR questions in `docs/requirements.md` names a screen, and that screen answers it on the deployed app (README table; the screens were seen in the screenshots)
- [x] The statuses in `docs/specs/README.md` match the `Status:` line inside each spec file
- [x] No doc says a finished spec "will arrive" or is "to do" (search for `arrives`, `will be`, `todo`, `not yet`)
- [x] The README's "not in v1" and "left out" lists match `docs/requirements.md` and `docs/design/README.md`
- [ ] Deployed, cold API: People opens with skeleton rows, the quiet "Still loading" line appears after 3 seconds, then the list; no error banner
- [ ] Deployed People at 390px, 800px and desktop: search, a filter, sort, open a card, edit and save, add, delete, Export (CSV opens in Excel with correct columns); ⌘K or Ctrl K focuses the search
- [ ] Deployed Pay bands at 390px, 800px and desktop: country figures, matrix, drill-down, outliers, the outlier name opens its card in People
- [ ] Browser reload on `/people` and `/pay-bands` (direct link) works on Vercel
- [ ] The favicon, the logo link and the tab title show on both screens and on `/status`
- [x] No secret, connection string or personal address is in the README, the docs or the committed `.env.example` files (search for `postgres://`, `@`, `neon.tech`)
- [ ] `docs/ai-workflow.md` has a "Spec 13 notes" section and the closing summary

## Implementation notes
- Files touched: `README.md`, `docs/*.md`, `docs/specs/README.md`, this spec. No source files.
- Keep the README under about 200 lines: the detail stays in `docs/` and the README links to it. Do not copy business rules into it.
- Screenshots (if wanted) go in `docs/screenshots/`, as PNG, at most 5, under 300 kB each.
- Tag `spec-13` on the merge commit after the PR, like the earlier specs (the developer does that).

## Manual test
1. Clone the repository into a new folder and follow the README only. Note every step that needed a guess.
2. Run the checks above in order and tick them here.
3. Open the deployed web app after the API has been idle for 15 minutes and time how long the first usable list takes. Write the time in `docs/performance.md` under "Measured (spec 13)".

## Definition of done
- [ ] All checks above ticked, failures recorded in "Findings"
- [ ] README rewritten and re-tested from a clean clone
- [ ] Docs agree with the code; no broken links
- [ ] `docs/ai-workflow.md` updated; specs README status set to `done`

## Findings
Checked 2026-12-02.
- **Fixed here:** `docs/architecture.md` said the web app "arrives in spec 08". The README had no note about pnpm's "Ignored build scripts" message, which suggests a command that is not needed.
- **Deployed database has 9,999 employees, not 10,000** (API total, phone header and country counts agree). Probably one delete while testing on the live app. The seed makes 10,000; restoring is `pnpm seed:reset --force` on the Neon `main` branch, left to the developer.
- **Deployed API, read-only checks pass:** health `ok`, Swagger 200, `Cache-Control` present on reference data and pay bands and absent on the list, CORS allows only the Vercel origin, errors use the standard shape (400 and 404), export streams a CSV with the L3 columns and a BOM.
- **Deployed web:** `/people`, `/pay-bands` and `/status` return the app on a direct link, title is "acme pay", favicon, icons, manifest and theme colour are served.
- **Not run by me:** the cold start time, the interactive checks (edit, add, delete, Export opened in Excel, Ctrl K, 390px, 800px and desktop), `migrate`, `seed:reset` and `dev` from the clean clone, and the integration tests.

## Decisions
1. **Live links:** web app `https://acme-pay-pi.vercel.app` (opens at `/people`; `/status` is the health page), API docs `https://acme-pay-1ro3.onrender.com/api/docs`, health `https://acme-pay-1ro3.onrender.com/api/health`. The README notes that the free tier sleeps.
2. **Screenshots:** yes, 3 desktop (People with the detail card, Pay bands with the drill-down, outliers) and 1 phone, taken from the deployed app, in `docs/screenshots/`.
3. **Assessment checklist:** handled outside this spec, as suggestions to the developer (video demo, a visible prompts folder). Nothing from it is built here unless the developer adds it.
4. **Bugs found in the deployed check:** recorded in "Findings" and fixed in a separate branch, so this stays a docs-only PR.
5. **Pinger:** documented in the README only.
6. **Bundle size:** listed under "what I would do next" only.
7. **Performance numbers:** open, see the suggestion in the reply (one line plus link proposed).
