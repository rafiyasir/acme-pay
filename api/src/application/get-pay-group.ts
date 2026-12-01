import type { Country } from '../domain/countries.js';
import { NotFoundError } from '../domain/errors.js';
import type { JobTitle } from '../domain/job-titles.js';
import type { PayStatistics } from './ports/pay-statistics.js';

export class GetPayGroup {
  constructor(private readonly statistics: PayStatistics) {}

  async execute(country: Country, jobTitle: JobTitle) {
    const group = await this.statistics.findGroup(country, jobTitle);
    if (!group) {
      throw new NotFoundError('No employees in this group');
    }
    return group;
  }
}
