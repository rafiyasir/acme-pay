import type { PayStatistics } from './ports/pay-statistics.js';

export class GetPayBands {
  constructor(private readonly statistics: PayStatistics) {}

  execute() {
    return this.statistics.payBands();
  }
}
