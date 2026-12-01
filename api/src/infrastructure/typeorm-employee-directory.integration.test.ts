import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { group, storeEmployees } from '../../test/store-employees.js';
import { connectTestDatabase, emptyTables } from '../../test/test-database.js';
import type {
  EmployeeExportQuery,
  EmployeeFilters,
  EmployeeListQuery,
} from '../application/ports/employee-directory.js';
import type { EmployeeInput } from '../domain/employee.js';
import { TypeormEmployeeDirectory } from './typeorm-employee-directory.js';

let dataSource: DataSource;
let directory: TypeormEmployeeDirectory;

function store(...people: Partial<EmployeeInput>[]) {
  return storeEmployees(dataSource, people);
}

function list(changes: Partial<EmployeeListQuery> = {}) {
  return directory.list({
    countries: [],
    jobTitles: [],
    departments: [],
    positions: [],
    outliersOnly: false,
    sort: 'name',
    order: 'asc',
    page: 1,
    pageSize: 100,
    ...changes,
  });
}

function counts(changes: Partial<EmployeeFilters> = {}) {
  return directory.countByFilterOption({
    countries: [],
    jobTitles: [],
    departments: [],
    positions: [],
    outliersOnly: false,
    ...changes,
  });
}

// Only the options somebody matches, which keeps the expectations short.
function nonZero(options: { value: string; count: number }[]) {
  return Object.fromEntries(
    options.filter(({ count }) => count > 0).map(({ value, count }) => [value, count]),
  );
}

async function namesFor(changes: Partial<EmployeeListQuery>) {
  const { rows } = await list(changes);
  return rows.map((row) => row.employee.fullName).sort();
}

// Reads in batches of 2, so that a few employees are enough to need several.
function exportRows(changes: Partial<EmployeeExportQuery> = {}) {
  return new TypeormEmployeeDirectory(dataSource, 2).exportRows({
    countries: [],
    jobTitles: [],
    departments: [],
    positions: [],
    outliersOnly: false,
    sort: 'name',
    order: 'asc',
    ...changes,
  });
}

async function exportBatches(changes: Partial<EmployeeExportQuery> = {}) {
  const batches = [];
  for await (const batch of exportRows(changes)) {
    batches.push(batch);
  }
  return batches;
}

// Ends the database connection of a running export, found by the start of its latest statement.
async function endExportConnection(statement: string) {
  await vi.waitFor(
    async () => {
      const ended = await dataSource.query(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
         WHERE datname = current_database() AND pid <> pg_backend_pid() AND query LIKE $1`,
        [`${statement}%`],
      );
      expect(ended).toHaveLength(1);
    },
    { timeout: 10_000, interval: 100 },
  );
}

beforeAll(async () => {
  dataSource = await connectTestDatabase();
  directory = new TypeormEmployeeDirectory(dataSource);
});

beforeEach(async () => {
  await emptyTables(dataSource);
});

afterAll(async () => {
  await dataSource?.destroy();
});

describe('TypeormEmployeeDirectory', () => {
  it('matches the job titles of a filtered department', async () => {
    await store(
      { fullName: 'Software Person', jobTitle: 'Software Engineer' },
      { fullName: 'Testing Person', jobTitle: 'QA Engineer' },
      { fullName: 'Product Person', jobTitle: 'Product Manager' },
    );

    const names = await namesFor({ departments: ['Engineering'] });

    expect(names).toEqual(['Software Person', 'Testing Person']);
  });

  it('matches nobody for a department and a job title from another department', async () => {
    await store({ jobTitle: 'Software Engineer' }, { jobTitle: 'Product Manager' });

    const names = await namesFor({
      departments: ['Engineering'],
      jobTitles: ['Product Manager'],
    });

    expect(names).toEqual([]);
  });

  it('returns the first 10 employees by name and the total when nothing is asked', async () => {
    const numbers = [12, 3, 7, 1, 11, 5, 9, 2, 10, 4, 8, 6];
    await store(...numbers.map((n) => ({ fullName: `Person ${String(n).padStart(2, '0')}` })));

    const result = await list({ pageSize: 10 });

    expect(result.rows.map((row) => row.employee.fullName)).toEqual(
      Array.from({ length: 10 }, (_, i) => `Person ${String(i + 1).padStart(2, '0')}`),
    );
    expect(result.total).toBe(12);
  });

  it('returns the requested page, and no items with the real total past the end', async () => {
    await store(...[1, 2, 3, 4, 5].map((n) => ({ fullName: `Person ${n}` })));

    const second = await list({ page: 2, pageSize: 2 });
    const pastTheEnd = await list({ page: 4, pageSize: 2 });

    expect(second.rows.map((row) => row.employee.fullName)).toEqual(['Person 3', 'Person 4']);
    expect(pastTheEnd).toEqual({ rows: [], total: 5 });
  });

  it('searches for part of a full name, ignoring case', async () => {
    await store({ fullName: 'Asha Rao' }, { fullName: 'Ravi Iyer' });

    expect(await namesFor({ search: 'SHA R' })).toEqual(['Asha Rao']);
  });

  it('searches for part of an email, ignoring case', async () => {
    await store({ fullName: 'P Kumar', email: 'priya.k@acme.example' }, { fullName: 'Ravi Iyer' });

    expect(await namesFor({ search: 'PRIYA.K' })).toEqual(['P Kumar']);
  });

  it('searches for part of an employee code, ignoring case', async () => {
    await store({ fullName: 'First Person' }, { fullName: 'Second Person' });

    expect(await namesFor({ search: 'emp-00002' })).toEqual(['Second Person']);
  });

  it.each([
    ['%', 'Percent 100% Person'],
    ['_', 'Under_Score Person'],
    ['\\', 'Back\\Slash Person'],
  ])('searches for %s as an ordinary character', async (search, expected) => {
    await store(
      { fullName: 'Percent 100% Person' },
      { fullName: 'Under_Score Person' },
      { fullName: 'Back\\Slash Person' },
      { fullName: 'Plain Person' },
    );

    expect(await namesFor({ search })).toEqual([expected]);
  });

  it('matches any of several countries', async () => {
    await store(
      { fullName: 'In Person', country: 'IN' },
      { fullName: 'Us Person', country: 'US' },
      { fullName: 'De Person', country: 'DE' },
    );

    expect(await namesFor({ countries: ['IN', 'US'] })).toEqual(['In Person', 'Us Person']);
  });

  it('matches any of several job titles', async () => {
    await store(
      { fullName: 'Data Person', jobTitle: 'Data Analyst' },
      { fullName: 'Product Person', jobTitle: 'Product Manager' },
      { fullName: 'Sales Person', jobTitle: 'Sales Executive' },
    );

    const names = await namesFor({ jobTitles: ['Data Analyst', 'Product Manager'] });

    expect(names).toEqual(['Data Person', 'Product Person']);
  });

  it('returns only employees matching the search and every filter', async () => {
    await store(
      { fullName: 'Asha Match' },
      { fullName: 'Asha Abroad', country: 'US' },
      { fullName: 'Asha Tester', jobTitle: 'QA Engineer' },
      { fullName: 'Ravi Other' },
    );

    const names = await namesFor({
      search: 'asha',
      countries: ['IN'],
      jobTitles: ['Software Engineer'],
    });

    expect(names).toEqual(['Asha Match']);
  });

  it('computes the median per job title and country, averaging an even group', async () => {
    await store(
      ...group([1_000_000, 1_200_000, 1_400_000, 2_000_000]),
      ...group([900_000], { jobTitle: 'QA Engineer' }),
      ...group([100_000, 100_001], { country: 'US' }),
    );

    const { rows } = await list({ sort: 'name' });

    // Ordered by salary here, so the test does not depend on how names are sorted.
    const bySalary = rows.toSorted((a, b) => a.employee.salary.amount - b.employee.salary.amount);
    const standings = bySalary.map((row) => [
      row.employee.salary.amount,
      row.groupMedian,
      row.vsMedianPercent,
    ]);
    expect(standings).toEqual([
      [100_000, 100_000.5, 0],
      [100_001, 100_000.5, 0],
      [900_000, 900_000, 0],
      [1_000_000, 1_300_000, -23.1],
      [1_200_000, 1_300_000, -7.7],
      [1_400_000, 1_300_000, 7.7],
      [2_000_000, 1_300_000, 53.8],
    ]);
  });

  it('keeps the group median when search or filters hide members of the group', async () => {
    await store(...group([100_000, 200_000, 600_000]));

    const { rows } = await list({ search: 'Paid 600000' });

    expect(rows.map((row) => row.groupMedian)).toEqual([200_000]);
  });

  // Large INR salaries, so that multiplying them in SQL cannot overflow an integer unnoticed.
  it('counts a salary within 2% of the median as at it, boundaries included', async () => {
    await store(...group([29_399_999, 29_400_000, 30_000_000, 30_600_000, 30_600_001]));

    const { rows } = await list();

    expect(rows.map((row) => [row.employee.salary.amount, row.payPosition])).toEqual([
      [29_399_999, 'below'],
      [29_400_000, 'at'],
      [30_000_000, 'at'],
      [30_600_000, 'at'],
      [30_600_001, 'above'],
    ]);
  });

  it('filters by one or several pay positions, with the total to match', async () => {
    await store(...group([50_000, 99_000, 100_000, 101_000, 150_000]));

    const outside = await list({ positions: ['above', 'below'] });
    const at = await list({ positions: ['at'] });

    expect(outside.rows.map((row) => row.employee.salary.amount)).toEqual([150_000, 50_000]);
    expect(outside.total).toBe(2);
    expect(at.total).toBe(3);
  });

  it('keeps only salaries beyond 1.5 × IQR, not those exactly on a limit', async () => {
    // P25 is 100,000 and P75 is 110,000, so the limits are 85,000 and 125,000.
    await store(
      ...group([84_999, 85_000, 100_000, 100_000, 105_000, 110_000, 110_000, 125_000, 125_001]),
    );

    const names = await namesFor({ outliersOnly: true });

    expect(names).toEqual(['Paid 125001', 'Paid 84999']);
  });

  it('reports no outliers in a group of 4, and finds one in a group of 5', async () => {
    await store(
      ...group([100_000, 100_000, 100_000, 500_000], { jobTitle: 'QA Engineer' }),
      ...group([100_000, 100_000, 100_000, 100_000, 600_000]),
    );

    const names = await namesFor({ outliersOnly: true });

    expect(names).toEqual(['Paid 600000']);
  });

  it('sorts by name ignoring case, in both directions', async () => {
    await store({ fullName: 'bela' }, { fullName: 'Carl' }, { fullName: 'adam' });

    const ascending = await list({ sort: 'name', order: 'asc' });
    const descending = await list({ sort: 'name', order: 'desc' });

    expect(ascending.rows.map((row) => row.employee.fullName)).toEqual(['adam', 'bela', 'Carl']);
    expect(descending.rows.map((row) => row.employee.fullName)).toEqual(['Carl', 'bela', 'adam']);
  });

  it('sorts by hire date, in both directions', async () => {
    await store(
      { fullName: 'Middle', hireDate: '2022-05-01' },
      { fullName: 'Newest', hireDate: '2025-01-15' },
      { fullName: 'Oldest', hireDate: '2018-11-30' },
    );

    const ascending = await list({ sort: 'hireDate', order: 'asc' });
    const descending = await list({ sort: 'hireDate', order: 'desc' });

    expect(ascending.rows.map((row) => row.employee.fullName)).toEqual([
      'Oldest',
      'Middle',
      'Newest',
    ]);
    expect(descending.rows.map((row) => row.employee.fullName)).toEqual([
      'Newest',
      'Middle',
      'Oldest',
    ]);
  });

  it('sorts by salary within each currency, keeping currencies apart', async () => {
    await store(
      ...group([900_000, 1_500_000]),
      ...group([100_000, 50_000], { country: 'US' }),
      ...group([80_000], { country: 'CA' }),
    );

    const ascending = await list({ sort: 'salary', order: 'asc' });
    const descending = await list({ sort: 'salary', order: 'desc' });

    // CAD, then INR, then USD.
    expect(ascending.rows.map((row) => row.employee.salary.amount)).toEqual([
      80_000, 900_000, 1_500_000, 50_000, 100_000,
    ]);
    expect(descending.rows.map((row) => row.employee.salary.amount)).toEqual([
      80_000, 1_500_000, 900_000, 100_000, 50_000,
    ]);
  });

  it('sorts by the difference from the median across groups', async () => {
    await store(
      ...group([800_000, 1_000_000, 1_300_000]),
      ...group([90_000, 100_000, 110_000], { country: 'US' }),
    );

    const ascending = await list({ sort: 'vsMedian', order: 'asc' });
    const descending = await list({ sort: 'vsMedian', order: 'desc' });

    expect(ascending.rows.map((row) => row.vsMedianPercent)).toEqual([-20, -10, 0, 0, 10, 30]);
    expect(descending.rows.map((row) => row.vsMedianPercent)).toEqual([30, 10, 0, 0, -10, -20]);
  });

  it('orders equal sort values by code across two pages', async () => {
    await store(...[1, 2, 3, 4].map(() => ({ fullName: 'Same Name' })));

    const first = await list({ order: 'desc', page: 1, pageSize: 2 });
    const second = await list({ order: 'desc', page: 2, pageSize: 2 });

    const codes = [...first.rows, ...second.rows].map((row) => row.code);
    expect(codes).toEqual(['EMP-00001', 'EMP-00002', 'EMP-00003', 'EMP-00004']);
  });

  it('counts each country under the other filters, ignoring the country filter itself', async () => {
    await store(
      { country: 'IN' },
      { country: 'IN' },
      { country: 'US' },
      { country: 'DE', jobTitle: 'Product Manager' },
    );

    const { countries } = await counts({ countries: ['US'], jobTitles: ['Software Engineer'] });

    expect(countries).toEqual([
      { value: 'IN', count: 2 },
      { value: 'US', count: 1 },
      { value: 'GB', count: 0 },
      { value: 'DE', count: 0 },
      { value: 'CA', count: 0 },
      { value: 'SG', count: 0 },
    ]);
  });

  it('counts job titles and departments the same way, listing every value', async () => {
    await store(
      { jobTitle: 'Software Engineer' },
      { jobTitle: 'QA Engineer' },
      { jobTitle: 'Product Manager' },
      { jobTitle: 'Product Manager', country: 'US' },
    );

    const result = await counts({
      countries: ['IN'],
      jobTitles: ['Product Manager'],
      departments: ['Engineering'],
    });

    expect(result.jobTitles).toHaveLength(8);
    expect(result.departments).toHaveLength(5);
    // Job titles apply the department filter, departments apply the job title filter.
    expect(nonZero(result.jobTitles)).toEqual({ 'Software Engineer': 1, 'QA Engineer': 1 });
    expect(nonZero(result.departments)).toEqual({ Product: 1 });
  });

  it('applies search, pay position and outliers only to the filter counts', async () => {
    await store(
      ...group([100_000, 100_000, 100_000, 100_000, 600_000]),
      ...group([200_000], { country: 'US' }),
    );

    const searched = await counts({ search: 'Paid 200000' });
    const atMedian = await counts({ positions: ['at'] });
    const outliers = await counts({ outliersOnly: true });

    expect(nonZero(searched.countries)).toEqual({ US: 1 });
    expect(nonZero(atMedian.countries)).toEqual({ IN: 4, US: 1 });
    expect(nonZero(outliers.countries)).toEqual({ IN: 1 });
    expect(nonZero(outliers.jobTitles)).toEqual({ 'Software Engineer': 1 });
    expect(nonZero(outliers.departments)).toEqual({ Engineering: 1 });
  });

  it('sorts filtered employees by salary and pages through them', async () => {
    await store(
      ...group([300_000, 100_000, 200_000]),
      ...group([50_000], { country: 'US' }),
      ...group([400_000], { jobTitle: 'QA Engineer' }),
    );

    const result = await list({
      search: 'Paid',
      countries: ['IN', 'US'],
      jobTitles: ['Software Engineer'],
      sort: 'salary',
      page: 2,
      pageSize: 2,
    });

    // INR 100,000, 200,000 and 300,000 come first, then USD.
    expect(result.rows.map((row) => row.employee.salary.amount)).toEqual([300_000, 50_000]);
    expect(result.total).toBe(4);
  });

  it('includes every employment type in a group', async () => {
    await store(
      ...group([100_000]),
      ...group([200_000], { employmentType: 'part-time' }),
      ...group([600_000], { employmentType: 'contractor' }),
    );

    const { rows } = await list();

    expect(rows.map((row) => row.groupMedian)).toEqual([200_000, 200_000, 200_000]);
  });

  it('keeps the outlier limits when a search hides members of the group', async () => {
    await store(...group([100_000, 100_000, 100_000, 100_000, 600_000]));

    const names = await namesFor({ search: 'Paid 600000', outliersOnly: true });

    expect(names).toEqual(['Paid 600000']);
  });

  it('finds one employee with the median of their job title and country only', async () => {
    const [ashaId] = await store(
      { salary: 100_000 },
      { salary: 200_000, employmentType: 'part-time' },
      { salary: 600_000, employmentType: 'contractor' },
      ...group([900_000, 900_000], { country: 'US' }),
      ...group([900_000, 900_000], { jobTitle: 'QA Engineer' }),
    );

    const found = await directory.findById(ashaId);

    expect(found?.employee).toMatchObject({ id: ashaId, fullName: 'Asha Rao' });
    expect(found?.code).toBe('EMP-00001');
    expect(found?.groupMedian).toBe(200_000);
  });

  it('gives one employee the same median, vs median and position as the list', async () => {
    await store(
      ...group([100_000, 203_000, 200_000, 300_001]),
      ...group([900_000], { country: 'US' }),
    );
    const { rows } = await list();

    const found = await Promise.all(rows.map((row) => directory.findById(row.employee.id)));

    expect(found).toMatchObject(rows);
  });

  it('counts the whole group and gives its lowest and highest salary', async () => {
    const [, secondId] = await store(
      ...group([100_000, 200_000]),
      ...group([600_000], { employmentType: 'contractor' }),
      ...group([50_000, 900_000], { country: 'US' }),
      ...group([60_000, 800_000], { jobTitle: 'QA Engineer' }),
    );

    const found = await directory.findById(secondId);

    expect(found).toMatchObject({ groupHeadcount: 3, groupMin: 100_000, groupMax: 600_000 });
  });

  it('treats a group of one as its own median, min and max', async () => {
    const [id] = await store({ salary: 150_000 });

    const found = await directory.findById(id);

    expect(found).toMatchObject({
      groupHeadcount: 1,
      groupMedian: 150_000,
      groupMin: 150_000,
      groupMax: 150_000,
      vsMedianPercent: 0,
      payPosition: 'at',
    });
  });

  it('finds nothing for an unknown id', async () => {
    await store({});

    const found = await directory.findById('0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11');

    expect(found).toBeNull();
  });

  it('exports every employee once, in more than one batch', async () => {
    await store(...[1, 2, 3, 4, 5].map((n) => ({ fullName: `Person ${n}` })));

    const batches = await exportBatches();

    expect(batches.map((batch) => batch.length)).toEqual([2, 2, 1]);
    expect(batches.flat().map((row) => row.code)).toEqual([
      'EMP-00001',
      'EMP-00002',
      'EMP-00003',
      'EMP-00004',
      'EMP-00005',
    ]);
  });

  it('exports the same rows as the list for a search and filters', async () => {
    await store(
      { fullName: 'Asha Match' },
      { fullName: 'Asha Second', jobTitle: 'QA Engineer' },
      { fullName: 'Asha Third' },
      { fullName: 'Asha Abroad', country: 'US' },
      { fullName: 'Asha Product', jobTitle: 'Product Manager' },
      { fullName: 'Ravi Other' },
    );
    const filters: Partial<EmployeeFilters> = {
      search: 'asha',
      countries: ['IN'],
      departments: ['Engineering'],
    };

    const exported = (await exportBatches(filters)).flat();
    const listed = await list(filters);

    expect(exported.map((row) => row.employee.fullName)).toEqual([
      'Asha Match',
      'Asha Second',
      'Asha Third',
    ]);
    expect(exported).toEqual(listed.rows);
  });

  it('exports in the requested order across batches, with ties by code', async () => {
    await store(
      ...group([100_000, 300_000, 200_000, 300_000]),
      ...group([50_000], { country: 'US' }),
    );

    const exported = (await exportBatches({ sort: 'salary', order: 'desc' })).flat();

    // Each currency stays together: INR, then USD.
    expect(exported.map((row) => row.code)).toEqual([
      'EMP-00002',
      'EMP-00004',
      'EMP-00003',
      'EMP-00001',
      'EMP-00005',
    ]);
  });

  it('exports the median of the whole group when filters hide members', async () => {
    await store(...group([100_000, 200_000, 600_000]));

    const exported = (await exportBatches({ search: 'Paid 600000' })).flat();

    expect(exported.map((row) => row.groupMedian)).toEqual([200_000]);
  });

  it('exports no batch at all when nobody matches', async () => {
    await store({ fullName: 'Asha Rao' });

    expect(await exportBatches({ search: 'nobody' })).toEqual([]);
  });

  it('releases the connection when the reader stops after the first batch', async () => {
    await store({}, {}, {});

    // The pool has 5 connections, so a sixth export would wait forever if one were kept.
    for (let attempt = 1; attempt <= 6; attempt += 1) {
      for await (const batch of exportRows()) {
        expect(batch).toHaveLength(2);
        break;
      }
    }
  });

  it('exports the data as it was at the start, whatever changes in between', async () => {
    const [firstId, , , fourthId] = await store(
      ...[1, 2, 3, 4, 5].map((n) => ({ fullName: `Person ${n}`, salary: 100_000 })),
    );
    const batches = exportRows()[Symbol.asyncIterator]();
    const exported = [...(await batches.next()).value!];

    await dataSource.query('DELETE FROM employees WHERE id = $1', [firstId]);
    await dataSource.query('UPDATE employees SET salary = 900000 WHERE id = $1', [fourthId]);
    for (let next = await batches.next(); !next.done; next = await batches.next()) {
      exported.push(...next.value);
    }

    expect(exported.map((row) => [row.employee.fullName, row.employee.salary.amount])).toEqual(
      [1, 2, 3, 4, 5].map((n) => [`Person ${n}`, 100_000]),
    );
  });

  it('reports why when the connection is lost between two batches', async () => {
    await store({}, {}, {});
    const batches = exportRows()[Symbol.asyncIterator]();
    await batches.next();

    await endExportConnection('FETCH 2 FROM export_rows');

    await expect(batches.next()).rejects.toThrow(
      /terminating connection due to administrator command/,
    );
  });

  it('reports why when the connection is lost during a query', async () => {
    // A lock on the table keeps the export waiting inside its first statement.
    const locker = dataSource.createQueryRunner();
    await locker.startTransaction();
    try {
      await locker.query('LOCK TABLE employees');
      const failure = expect(exportBatches()).rejects.toThrow(
        /terminating connection due to administrator command/,
      );

      await endExportConnection('DECLARE export_rows');

      await failure;
    } finally {
      await locker.rollbackTransaction();
      await locker.release();
    }
  });
});
