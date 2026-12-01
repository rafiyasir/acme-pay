import type { DataSource } from 'typeorm';
import type { PayGroup } from '../application/ports/pay-statistics.js';
import { MIN_BAND_HEADCOUNT, scoredEmployees } from './scored-employees.js';

// Leaves the value null for a group too small to show a band (P6).
function fromBandSize(value: string) {
  return `CASE WHEN headcount >= ${MIN_BAND_HEADCOUNT} THEN ${value} END`;
}

// Aggregates the scored employees, one row per job title and country.
const GROUPS = `
  ${scoredEmployees()}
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

export class TypeormPayStatistics {
  constructor(private readonly dataSource: DataSource) {}

  async payBands() {
    const groups: PayGroup[] = await this.dataSource.query(GROUPS);
    return { countries: [], groups };
  }
}
