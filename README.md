# acme-pay

Salary management for ACME's HR manager: manage 10,000 employees across 6 countries and see how the organisation pays people. It replaces the Excel sheet with a web app and an API.

## Try it

- Web app: https://acme-pay-pi.vercel.app (opens at `/people`)
- API docs (Swagger): https://acme-pay-1ro3.onrender.com/api/docs
- Health check: https://acme-pay-1ro3.onrender.com/api/health

The app and API run on free tiers that sleep after 15 minutes without a visit. The first request after a pause can take about a minute while they wake up; the app shows its usual loading rows and one quiet "Still loading" line (see "Keeping the servers awake" below).

## The HR questions and where they are answered

The six questions come from [requirements](docs/requirements.md). The numbers come from SQL (`percentile_cont`, `GROUP BY`), not from the browser.

| Question | Where |
|---|---|
| What do we pay in each country? | Pay bands, "By country" table |
| What does a role earn in a country? | Pay bands, the role by country matrix and its drill-down (median, middle 50%) |
| Is this person paid in line with peers? | People, the "vs median" column and the detail card; the Pay position filter |
| Who is paid unusually high or low? | Pay bands, the outliers card; People, "Outliers only" |
| What does an employee take home? | People, the detail card (gross to net, monthly and annual) |
| What does each country cost? | Pay bands, "By country" table (total payroll in local currency) |

Also: create, edit and delete employees, search (name, email, code), filters, sort, server-side pagination, a CSV export of the filtered list, and Ctrl K or ⌘K to focus the search.

## Screenshots

From the deployed app. People with an employee's detail card (gross to net, position against peers):

![People with the detail card open](docs/screenshots/people.png)

Pay bands: country figures, the role by country matrix, the drill-down and the outliers:

![Pay bands with the Software Engineer in India drill-down and outliers](docs/screenshots/pay-bands.png)

People on a phone (390px wide):

<img src="docs/screenshots/people-phone.png" alt="People on a phone" width="300">

## Run it locally

Needs Node 24 (`.nvmrc`) and pnpm 10 (`corepack enable` picks the right version).

1. Create a free Postgres database on [Neon](https://neon.tech) (or use a local Postgres). Neon branches `dev` and `test` keep development and tests apart.
2. In `api/`, copy the variables from `.env.example` into two files (both gitignored):
   - `.env.development`: `DATABASE_URL`, `WEB_ORIGIN`, `PORT`
   - `.env.test`: `TEST_DATABASE_URL` only
   Use the direct connection string with `sslmode=require`.
3. Copy `web/.env.example` to `web/.env.development` (gitignored). The default `VITE_API_URL` points at the local API, and `WEB_ORIGIN` must be `http://localhost:5173`.
4. Install, create the table, fill it with 10,000 employees and start:

```
pnpm install
pnpm migrate
pnpm seed:reset
pnpm dev
```

If the table already has rows, `pnpm seed:reset` stops without changing them (see below).

`pnpm install` may print "Ignored build scripts: @scarf/scarf, esbuild". That is harmless: do not run `pnpm approve-builds`, everything works without it (checked on a clean clone: lint, 580 tests and the build pass).

| Command | What it does |
|---|---|
| `pnpm dev` | API and web app with reload. The API reads `api/.env.development`, the web app `web/.env.development` and runs on port 5173 |
| `pnpm test` | Unit tests of both packages (no network, no database) |
| `pnpm test:integration` | Repository tests against `TEST_DATABASE_URL`; refuses to run without it. They run migrations on that database and **empty the `employees` table**, so never point it at data you want to keep |
| `pnpm lint` | ESLint and Prettier check |
| `pnpm build` / `pnpm start` | Build both packages / run the built API (its variables come from the environment) |
| `pnpm migrate` | Run migrations on the branch in `DATABASE_URL`. Reads `api/.env.development` if it exists; a value set in the shell wins, so `DATABASE_URL=<branch url> pnpm migrate` targets any branch. Run it once per Neon branch |
| `pnpm seed:reset` | Fill the branch in `DATABASE_URL` with the same 10,000 generated employees every time (run `pnpm migrate` first). Reads the URL like `pnpm migrate` does. If the table has rows it changes nothing and asks for `--force`, which **deletes every employee**: check the host it prints and your `DATABASE_URL` before forcing |

The seed data is made up: salaries are illustrative, and part-time and contractor employees are paid like full-time ones, because the salary is gross annual.

Check it works: open `http://localhost:5173/people` to search, filter, sort and export the employees. `http://localhost:5173/status` shows API and database "OK". The API alone answers `GET http://localhost:3000/api/health` with `{ "status": "ok", "db": "ok" }`, and Swagger UI is at `/api/docs`.

## Tests and lint

```
pnpm lint              # ESLint and Prettier
pnpm test              # 580 unit tests: 257 in api (about 6 s) and 323 in web (about 30 s)
pnpm test:integration  # SQL and repositories against the Neon test branch
```

Unit tests use in-memory fakes and no network. Integration tests prove the SQL (search, filters, statistics, export) on a real Postgres. GitHub Actions runs lint, unit tests and the web build on every push.

## How it is built

A layered API (domain, application, infrastructure, http) in TypeScript with Express, TypeORM and Postgres, and a React web app (Vite, Tailwind, shadcn/ui, TanStack Query). Dependencies point inward and only `container.ts` wires them together. The code specs were built test first, with red, green and refactor commits (one per test case early on, one per group of cases in the web specs). See [architecture](docs/architecture.md), [the decisions](docs/adr/) and [performance notes](docs/performance.md).

On the deployed API, with 10,000 rows, the employee list answers in about 0.5 s, search and pay bands in about 0.3 s, and the full CSV export in about 2 s (measured in [performance](docs/performance.md); the times include the network from the laptop to the server).

## Trade-offs and what is left out

Left out on purpose, with reasons in [requirements](docs/requirements.md): authentication (one persona), currency conversion (comparisons stay within a country), a real tax engine (flat illustrative rates), salary history, pay equity by gender, bulk CSV import and an AI chat. Mockup features not in v1 (saved views, columns picker, the full command palette) are listed in the [design notes](docs/design/README.md).

Choices worth knowing:
- Salary is a whole number in local currency ([ADR-004](docs/adr/004-salary-as-integer.md)). No amounts are added across currencies ([ADR-003](docs/adr/003-local-currency-no-fx.md)).
- Statistics are computed on every request. That is fast at 10,000 rows; the scaling path is caching or a materialised view.
- Pagination is by offset, fine at this size; keyset pagination is the path to millions.
- The web cache lives in memory. A reload shows the last pay band answers through browser caching headers, not through a stored copy of the data.

## What I would do next

- Saved views and the full command palette (designed, not built).
- Keep the query cache across reloads (needs a persistence library and an ADR).
- Reduce the web bundle, which is over the 500 kB build warning.
- Cache or materialise the group statistics; keyset pagination.
- Authentication and roles, salary history with an audit log, optional currency conversion.

## Keeping the servers awake

On the free tiers Render sleeps after 15 minutes and Neon scales to zero. The app already calls `/api/health` when it opens, so they start waking early. To keep them awake for a demo, point an external pinger (for example UptimeRobot or cron-job.org) at `https://acme-pay-1ro3.onrender.com/api/health` every 10 minutes. Nothing in this repository does it.

## How AI was used

Claude Code built this from specs, test first, and I reviewed every step. The instructions it followed are in the repository: [CLAUDE.md](CLAUDE.md), the commands in [`.claude/commands/`](.claude/commands/) and the [specs](docs/specs/). [AI workflow](docs/ai-workflow.md) records what I delegated, what I kept, and where the AI was wrong and I corrected it.

## Documentation

| Read | Why |
|---|---|
| [Requirements](docs/requirements.md) | Goal, the HR questions answered, scope, and what was left out |
| [Business rules](docs/business-rules.md) | Salary, currency, deductions, statistics |
| [Architecture](docs/architecture.md) | Layers and request flow |
| [Design](docs/design/) | Design system and mockups |
| [Decisions (ADRs)](docs/adr/) | Trade-offs behind each choice |
| [Specs](docs/specs/) | How the work was sliced and built |
| [Performance](docs/performance.md) | Indexes, caching and measured timings |
| [AI workflow](docs/ai-workflow.md) | How AI was used, and where it was corrected |

## Following the history

Each finished spec is tagged `spec-NN` on its merge commit, so you can browse the project as it stood then or compare two specs. Merged branches are deleted. Their commits stay in `main` (merge commits, never squash) and in the closed pull requests.

## Deploying the API (Render)

Render builds from the repo root so it finds the pnpm workspace:

- Region: Singapore. Build command: `pnpm install --frozen-lockfile && pnpm --filter api build`. This builds on Render without `--prod=false` (tested). If a later build says `tsc` is not found, Render skipped dev dependencies: add `--prod=false` to the install. Start command: `pnpm --filter api start`.
- Build filter: `api/**`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, so web-only changes do not redeploy the API.
- `WEB_ORIGIN` is the bare origin, for example `https://acme-pay.vercel.app`, with no trailing slash (the API refuses to start otherwise).
- Environment variables (set in the dashboard, there is no local production file): `DATABASE_URL` (Neon `main` branch), `WEB_ORIGIN`, `PORT` if Render does not set it.
- **Cold start:** the free tier sleeps after 15 minutes idle and takes about a minute to wake, and Neon also scales to zero. The first request after a pause is slow.

## Deploying the web app (Vercel)

1. Import the repository in Vercel and set **Root Directory** to `web`. The Vite preset fills in the build settings, and Vercel finds the pnpm workspace above it.
2. Set `VITE_API_URL` to the Render address of the API. Vite writes it into the files at build time, so redeploy after changing it. Without it the build succeeds but the page stays blank, with the reason in the browser console.
3. On Render, set `WEB_ORIGIN` to the Vercel production origin. Preview deployments have other addresses, so the API refuses them.
4. Open `/status` on the Vercel address. `web/vercel.json` serves the app for every path, so a reload or a direct link works.
