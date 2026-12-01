import type { DataSource } from 'typeorm';
import type {
  CountryPay,
  Outlier,
  PayGroup,
  PayStatistics,
} from '../application/ports/pay-statistics.js';
import { COUNTRIES, type Country } from '../domain/countries.js';
import { JOB_TITLES, type JobTitle } from '../domain/job-titles.js';
import { MIN_BAND_HEADCOUNT, scoredEmployees, VS_MEDIAN_PERCENT } from './scored-employees.js';

// Leaves the value null for a group too small to show a band (P6).
function fromBandSize(value: string) {
  return `CASE WHEN headcount >= ${MIN_BAND_HEADCOUNT} THEN ${value} END`;
}

// Aggregates scored employees, one row per job title and country.
const GROUP_FIGURES = `
  SELECT country, job_title AS "jobTitle", headcount::int AS headcount,
    min_salary AS min, max_salary AS max, avg(salary)::float8 AS average,
    median,
    ${fromBandSize('p25')} AS p25,
    ${fromBandSize('p75')} AS p75,
    ${fromBandSize('min(salary) FILTER (WHERE NOT is_outlier)')} AS "whiskerLow",
    ${fromBandSize('max(salary) FILTER (WHERE NOT is_outlier)')} AS "whiskerHigh",
    ${fromBandSize('count(*) FILTER (WHERE is_outlier)::int')} AS "outlierCount"
  FROM scored
  GROUP BY country, job_title, headcount, min_salary, max_salary, median, p25, p75
`;

const SCORED_ONE_GROUP = scoredEmployees('WHERE country = $1 AND job_title = $2');

// float8, because pg returns a bigint sum as text. It holds whole numbers exactly far beyond any payroll.
const COUNTRY_FIGURES = `
  SELECT country, count(*)::int AS headcount, sum(salary)::float8 AS "totalPayroll",
    min(salary) AS min, max(salary) AS max, avg(salary)::float8 AS average,
    percentile_cont(0.5) WITHIN GROUP (ORDER BY salary) AS median
  FROM employees
  GROUP BY country
  ORDER BY array_position($1::text[], country)
`;

export class TypeormPayStatistics implements PayStatistics {
  constructor(private readonly dataSource: DataSource) {}

  async payBands() {
    const [countries, groups]: [CountryPay[], PayGroup[]] = await Promise.all([
      this.dataSource.query(COUNTRY_FIGURES, [COUNTRIES]),
      this.dataSource.query(
        `${scoredEmployees()} ${GROUP_FIGURES}
         ORDER BY array_position($1::text[], country), array_position($2::text[], job_title)`,
        [COUNTRIES, JOB_TITLES],
      ),
    ]);
    return { countries, groups };
  }

  async findGroup(country: Country, jobTitle: JobTitle) {
    const params = [country, jobTitle];
    const [group]: PayGroup[] = await this.dataSource.query(
      `${SCORED_ONE_GROUP} ${GROUP_FIGURES}`,
      params,
    );
    if (!group) {
      return null;
    }
    // The code settles the order of equal salaries.
    const outliers: Outlier[] = await this.dataSource.query(
      `${SCORED_ONE_GROUP}
       SELECT id, code, full_name AS "fullName", salary,
         ${VS_MEDIAN_PERCENT} AS "vsMedianPercent", pay_position AS "payPosition"
       FROM scored WHERE is_outlier
       ORDER BY salary DESC, code`,
      params,
    );
    return { ...group, outliers };
  }
}
