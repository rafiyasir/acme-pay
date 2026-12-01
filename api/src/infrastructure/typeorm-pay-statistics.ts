import type { DataSource } from 'typeorm';
import type { PayGroup } from '../application/ports/pay-statistics.js';
import { scoredEmployees } from './scored-employees.js';

// Aggregates the scored employees, one row per job title and country.
const GROUPS = `
  ${scoredEmployees()}
  SELECT country, job_title AS "jobTitle", headcount::int AS headcount,
    min_salary AS min, max_salary AS max, avg(salary)::float8 AS average
  FROM scored
  GROUP BY country, job_title, headcount, min_salary, max_salary
`;

export class TypeormPayStatistics {
  constructor(private readonly dataSource: DataSource) {}

  async payBands() {
    const groups: PayGroup[] = await this.dataSource.query(GROUPS);
    return { countries: [], groups };
  }
}
