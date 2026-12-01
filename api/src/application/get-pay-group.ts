import type { Country } from '../domain/countries.js';
import type { JobTitle } from '../domain/job-titles.js';
import type { PayStatistics } from './ports/pay-statistics.js';

export class GetPayGroup {
  constructor(private readonly statistics: PayStatistics) {}

  execute(country: Country, jobTitle: JobTitle) {
    return this.statistics.findGroup(country, jobTitle);
  }
}
