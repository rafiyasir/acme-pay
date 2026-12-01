import { describe, expect, it } from 'vitest';
import { readPeopleParams, writePeopleParams } from './people-params';

describe('people URL parameters', () => {
  it('reads every parameter from the URL and writes it back unchanged', () => {
    const query =
      'search=rao&country=IN&country=US&jobTitle=QA+Engineer&department=Engineering' +
      '&position=above&position=at&outliersOnly=true&sort=vsMedian&order=desc&page=3';

    const params = readPeopleParams(new URLSearchParams(query));

    expect(params).toEqual({
      search: 'rao',
      country: ['IN', 'US'],
      jobTitle: ['QA Engineer'],
      department: ['Engineering'],
      position: ['above', 'at'],
      outliersOnly: true,
      sort: 'vsMedian',
      order: 'desc',
      page: 3,
    });
    expect(writePeopleParams(params).toString()).toBe(query);
  });

  it('writes no defaults to the URL', () => {
    const params = readPeopleParams(new URLSearchParams());

    expect(writePeopleParams(params).toString()).toBe('');
  });
});
