import { describe, expect, it } from 'vitest';
import { InMemoryPayStatistics, payGroupDetail } from '../../test/in-memory-pay-statistics.js';
import { GetPayGroup } from './get-pay-group.js';

describe('GetPayGroup', () => {
  it('returns the statistics and outliers of the group asked for', async () => {
    const group = payGroupDetail();
    const statistics = new InMemoryPayStatistics({ group });

    const result = await new GetPayGroup(statistics).execute('IN', 'Software Engineer');

    expect(result).toEqual(group);
    expect(statistics.groupAsked).toEqual({ country: 'IN', jobTitle: 'Software Engineer' });
  });
});
