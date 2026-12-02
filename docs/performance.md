# Performance notes

## Database
- Indexes: (country, job_title), (job_title), unique (lower(email)). A filter on country alone can use the first, so country has no index of its own.
- Aggregations in SQL with `percentile_cont`; never load all rows into Node.
- Search is a case-insensitive "contains" on three columns. A scan of 10,000 rows is fast; add a `pg_trgm` index only if measured slow.

## API
- Browser caching (spec 12): the reference data (`max-age=3600`) and the pay band answers (`max-age=60`) carry `Cache-Control: private` with `stale-while-revalidate`, so a reload can show them while the servers are still waking. Nothing else is cached; errors never are. After a save the web app asks the server again for 60 seconds.
- Pagination: offset, max page size 100. Keyset pagination is the scaling path beyond ~1M rows.
- The list and filter counts compute the group statistics on every request. A list request runs this twice (total and page), filter options three times. Postgres narrows the work to the filtered countries and job titles, which are the group columns, so no group's result changes; a search does not narrow it. Fine at 10,000 rows; the scaling path is to cache or materialise the statistics.

## Measured (spec 04, 2026-12-01)
Built API on a developer laptop, Neon `test` branch in Singapore, 10,000 seeded rows. Median of 5 requests, so network time to the database is included.

| Request | Time |
|---|---|
| `GET /api/employees` | 255 ms |
| `?search=emp-00412` | 234 ms |
| `?country=IN&country=US&department=Engineering&pageSize=100` | 238 ms |
| `?outliersOnly=true&sort=vsMedian&order=desc` | 236 ms |
| `?sort=salary&order=desc&page=500` | 260 ms |
| `GET /api/employees/filter-options` | 135 ms |

## Measured (spec 06, 2026-12-01)
Same setup as spec 04.

| Request | Time |
|---|---|
| `GET /api/employees/:id` | about 100 ms |

It computes the statistics of the employee's own group only. In the query plan for a US employee, Postgres found the group through the job title index, filtered it by country, and ran the query in under 1 ms, so the time is mostly the network.

## Measured (spec 07, 2026-12-01)
Same setup as spec 04.

| Request | Time |
|---|---|
| `GET /api/pay-bands` | 134 ms |
| `GET /api/pay-bands/group` (India, Software Engineer, 1,134 people) | 209 ms |

The matrix computes the statistics of every group and of every country in two queries that run at the same time. A group request computes only its own group, in two queries that run one after the other, so that an empty group costs one. That is two round trips to the database, which is probably why it is slower than the matrix (not measured separately); running them together is the first thing to change if it matters.

The seeded data has 172 outliers, at most 23 in one group, so a group's outliers are not paginated (spec 07, decision 4).

## Measured (spec 07b, 2026-12-01)
Same setup as spec 04. Times are for the whole download.

| Request | Rows | Size | First byte | Total |
|---|---|---|---|---|
| `GET /api/employees/export` | 10,000 | 1,031 KB | 402 ms | 2.0 s |
| `?country=IN&department=Engineering&sort=salary&order=desc` | 2,554 | 275 KB | 390 ms | 0.85 s |

The statistics and the sort run once, for the first batch. Each batch of 1,000 rows is then one more round trip to the database, which is probably most of the rest (not measured separately); a larger batch is the first thing to try if it matters. An export holds one of the 5 pooled connections until the client has the file or leaves (spec 07b, decision 2), or until the database ends it: its transaction is idle while the client is not reading, and the Neon `test` branch has `idle_in_transaction_session_timeout` at 5 minutes (other branches not checked). The download then fails and the reason is logged.

## Measured (spec 13, 2026-12-02): the deployed API
Render (Singapore) and Neon `main`, 10,000 seeded rows, called with `curl` from a developer laptop. Median of 5 requests, warm servers, so the time includes the network from the laptop to Render. These are slower than the local numbers above because every request now crosses the internet twice.

| Request | First byte | Total | Size |
|---|---|---|---|
| `GET /api/health` | 275 ms | 278 ms | 25 B |
| `GET /api/reference-data` | 288 ms | 288 ms | 0.7 KB |
| `GET /api/employees` | 489 ms | 489 ms | 4.4 KB |
| `?search=emp-00412` | 295 ms | 295 ms | 0.5 KB |
| `?country=IN&country=US&department=Engineering&pageSize=100` | 296 ms | 314 ms | 43 KB |
| `?outliersOnly=true&sort=vsMedian&order=desc` | 324 ms | 324 ms | 4.3 KB |
| `GET /api/employees/filter-options` | 328 ms | 328 ms | 0.7 KB |
| `GET /api/employees/:id` | 279 ms | 279 ms | 0.7 KB |
| `GET /api/pay-bands` | 311 ms | 320 ms | 22 KB |
| `GET /api/pay-bands/group` (India, Software Engineer) | 289 ms | 289 ms | 4.5 KB |
| `GET /api/employees/export` (10,000 rows) | 368 ms | 1.8 s | 1,031 KB |

`/api/health` does a database check and takes about 275 ms, so roughly 250 ms of every row is the round trip, and the real work is the difference from that. The default list is the slowest at about 200 ms above it, because it computes the group statistics twice (see "API" above).

The cold start (free tier asleep after 15 minutes) was **not measured**: the API was already awake. The first request of this run took 650 ms. Measure it after an idle period (spec 13, manual test step 3) before quoting a number.

## Frontend
- Server-side pagination and filters, debounced search, query caching.

## Web cache (spec 12)

TanStack Query keeps answers 30 seconds (pay bands and groups 5 minutes, filter options 1 minute) and in memory 10 minutes. The next screen, the next page and the group under the pointer are asked for ahead of time. Opening the app sends one `/api/health` request to wake the API and Neon. A request still pending after 3 seconds shows one quiet line.
