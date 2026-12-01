import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { group, storeEmployees } from '../../test/store-employees.js';
import { connectTestDatabase, emptyTables } from '../../test/test-database.js';
import type { EmployeeInput } from '../domain/employee.js';
import { TypeormEmployeeDirectory } from './typeorm-employee-directory.js';
import { TypeormPayStatistics } from './typeorm-pay-statistics.js';

let dataSource: DataSource;
let statistics: TypeormPayStatistics;

function store(...people: Partial<EmployeeInput>[]) {
  return storeEmployees(dataSource, people);
}

// The only group of the stored employees.
async function onlyGroup() {
  const { groups } = await statistics.payBands();
  expect(groups).toHaveLength(1);
  return groups[0];
}

beforeAll(async () => {
  dataSource = await connectTestDatabase();
  statistics = new TypeormPayStatistics(dataSource);
});

beforeEach(async () => {
  await emptyTables(dataSource);
});

afterAll(async () => {
  await dataSource?.destroy();
});

describe('TypeormPayStatistics', () => {
  it('gives headcount, min, max and average per job title and country', async () => {
    await store(
      ...group([100_000]),
      ...group([200_000], { employmentType: 'part-time' }),
      ...group([600_000], { employmentType: 'contractor' }),
      ...group([80_000], { jobTitle: 'QA Engineer' }),
      ...group([90_000, 90_001], { country: 'US' }),
    );

    const { groups } = await statistics.payBands();

    expect(groups).toHaveLength(3);
    expect(groups).toEqual(
      expect.arrayContaining(
        [
          ['IN', 'Software Engineer', 3, 100_000, 600_000, 300_000],
          ['IN', 'QA Engineer', 1, 80_000, 80_000, 80_000],
          ['US', 'Software Engineer', 2, 90_000, 90_001, 90_000.5],
        ].map(([country, jobTitle, headcount, min, max, average]) =>
          expect.objectContaining({ country, jobTitle, headcount, min, max, average }),
        ),
      ),
    );
  });

  it('interpolates P25, median and P75', async () => {
    await store(...group([100_000, 200_000, 300_000, 400_000, 500_000, 600_000]));

    expect(await onlyGroup()).toMatchObject({ p25: 225_000, median: 350_000, p75: 475_000 });
  });

  it('ends the whiskers at the lowest and highest salary that are not outliers', async () => {
    // P25 is 205,000 and P75 is 235,000, so the limits are 160,000 and 280,000.
    await store(...group([10_000, 200_000, 210_000, 220_000, 230_000, 240_000, 900_000]));

    expect(await onlyGroup()).toMatchObject({
      min: 10_000,
      max: 900_000,
      whiskerLow: 200_000,
      whiskerHigh: 240_000,
    });
  });

  it('keeps salaries exactly on 1.5 × IQR as the whiskers', async () => {
    // P25 is 100,000 and P75 is 110,000, so the limits are 85,000 and 125,000.
    await store(...group([85_000, 100_000, 100_000, 105_000, 110_000, 110_000, 125_000]));

    expect(await onlyGroup()).toMatchObject({ whiskerLow: 85_000, whiskerHigh: 125_000 });
  });

  it('counts the outliers on both sides of a group', async () => {
    await store(
      ...group([84_999, 85_000, 100_000, 100_000, 105_000, 110_000, 110_000, 125_000, 125_001]),
      ...group([100_000, 101_000, 102_000, 103_000, 104_000], { jobTitle: 'QA Engineer' }),
    );

    const { groups } = await statistics.payBands();

    const counted = Object.fromEntries(groups.map((one) => [one.jobTitle, one.outlierCount]));
    expect(counted).toEqual({ 'Software Engineer': 2, 'QA Engineer': 0 });
  });

  it('gives a band, whiskers and an outlier count from 5 people', async () => {
    await store(
      ...group([100_000, 100_000, 100_000, 500_000], { jobTitle: 'QA Engineer' }),
      ...group([100_000, 100_000, 100_000, 100_000, 600_000]),
    );

    const { groups } = await statistics.payBands();

    const byTitle = Object.fromEntries(groups.map((one) => [one.jobTitle, one]));
    expect(byTitle['QA Engineer']).toMatchObject({
      median: 100_000,
      p25: null,
      p75: null,
      whiskerLow: null,
      whiskerHigh: null,
      outlierCount: null,
    });
    expect(byTitle['Software Engineer']).toMatchObject({
      p25: 100_000,
      p75: 100_000,
      whiskerLow: 100_000,
      whiskerHigh: 100_000,
      outlierCount: 1,
    });
  });

  it('lists groups by country and job title in lookup order, leaving out empty ones', async () => {
    await store(
      { country: 'SG', jobTitle: 'Data Analyst' },
      { country: 'US', jobTitle: 'QA Engineer' },
      { country: 'IN', jobTitle: 'Sales Executive' },
      { country: 'US', jobTitle: 'Engineering Manager' },
      { country: 'IN', jobTitle: 'Product Manager' },
      { country: 'IN', jobTitle: 'Data Analyst' },
      { country: 'IN', jobTitle: 'QA Engineer' },
    );

    const { groups } = await statistics.payBands();

    expect(groups.map(({ country, jobTitle }) => `${country} ${jobTitle}`)).toEqual([
      'IN QA Engineer',
      'IN Product Manager',
      'IN Data Analyst',
      'IN Sales Executive',
      'US Engineering Manager',
      'US QA Engineer',
      'SG Data Analyst',
    ]);
  });

  it('gives headcount and total payroll per country, in lookup order', async () => {
    await store(
      ...group([80_000], { country: 'SG' }),
      ...group([90_000], { country: 'US' }),
      ...group([100_000, 200_000]),
      ...group([300_000], { jobTitle: 'QA Engineer' }),
    );

    const { countries } = await statistics.payBands();

    expect(countries).toMatchObject([
      { country: 'IN', headcount: 3, totalPayroll: 600_000 },
      { country: 'US', headcount: 1, totalPayroll: 90_000 },
      { country: 'SG', headcount: 1, totalPayroll: 80_000 },
    ]);
  });

  it('gives min, max, average and median per country across its job titles', async () => {
    await store(
      ...group([100_000, 200_000]),
      ...group([600_000], { jobTitle: 'QA Engineer' }),
      ...group([90_000, 90_001], { country: 'US' }),
    );

    const { countries } = await statistics.payBands();

    expect(countries).toMatchObject([
      { country: 'IN', min: 100_000, max: 600_000, average: 300_000, median: 200_000 },
      { country: 'US', min: 90_000, max: 90_001, average: 90_000.5, median: 90_000.5 },
    ]);
  });

  it('gives an exact total payroll above the 32-bit integer limit', async () => {
    // 43 times the highest INR salary is 2,150,000,000, and the limit is 2,147,483,647.
    await store(...group(Array<number>(43).fill(50_000_000)));

    const { countries } = await statistics.payBands();

    expect(countries[0].totalPayroll).toBe(2_150_000_000);
  });

  it('finds one group with its outliers, highest salary first', async () => {
    // P25 is 100,000 and P75 is 100,250, so the limits are 99,625 and 100,625.
    await store(
      ...group(Array<number>(8).fill(100_000)),
      { fullName: 'First High', salary: 900_000 },
      { fullName: 'Second High', salary: 900_000 },
      ...group([101_000, 10_000]),
      ...group([100_000, 100_000, 100_000, 100_000, 700_000], { country: 'US' }),
    );

    const found = await statistics.findGroup('IN', 'Software Engineer');

    expect(found).toMatchObject({
      country: 'IN',
      jobTitle: 'Software Engineer',
      headcount: 12,
      median: 100_000,
      outlierCount: 4,
    });
    const outliers = found?.outliers.map((one) => [
      one.fullName,
      one.salary,
      one.vsMedianPercent,
      one.payPosition,
    ]);
    expect(outliers).toEqual([
      ['First High', 900_000, 800, 'above'],
      ['Second High', 900_000, 800, 'above'],
      // Outside the limits of a narrow band, yet within 2% of the median.
      ['Paid 101000', 101_000, 1, 'at'],
      ['Paid 10000', 10_000, -90, 'below'],
    ]);
    expect(found?.outliers[0]).toMatchObject({ code: 'EMP-00009', id: expect.any(String) });
  });

  it('names as outliers the employees the list returns with outliers only', async () => {
    await store(
      ...group([84_999, 85_000, 100_000, 100_000, 105_000, 110_000, 110_000, 125_000, 125_001]),
      ...group([100_000, 100_000, 100_000, 100_000, 600_000], { jobTitle: 'QA Engineer' }),
    );
    const listed = await new TypeormEmployeeDirectory(dataSource).list({
      countries: ['IN'],
      jobTitles: ['Software Engineer'],
      departments: [],
      positions: [],
      outliersOnly: true,
      sort: 'salary',
      order: 'desc',
      page: 1,
      pageSize: 100,
    });

    const found = await statistics.findGroup('IN', 'Software Engineer');

    expect(found?.outliers.map((one) => one.id)).toEqual(listed.rows.map((row) => row.employee.id));
    expect(listed.total).toBe(2);
  });

  it('finds nothing for a group with no employees', async () => {
    await store({ country: 'IN' });

    const found = await statistics.findGroup('SG', 'Software Engineer');

    expect(found).toBeNull();
  });

  it('returns empty country and group lists when there are no employees', async () => {
    const bands = await statistics.payBands();

    expect(bands).toEqual({ countries: [], groups: [] });
  });

  it('finds a group of 4 with no band and no outliers', async () => {
    await store(...group([100_000, 100_000, 100_000, 500_000]));

    const found = await statistics.findGroup('IN', 'Software Engineer');

    expect(found).toMatchObject({
      headcount: 4,
      median: 100_000,
      p25: null,
      p75: null,
      whiskerLow: null,
      whiskerHigh: null,
      outlierCount: null,
      outliers: [],
    });
  });
});
