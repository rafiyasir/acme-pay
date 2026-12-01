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

  it('ignores unknown parameters and values that are not allowed', () => {
    const query =
      'colour=red&country=FR&country=IN&jobTitle=Astronaut&department=Legal&position=top' +
      '&outliersOnly=yes&sort=salary%3Bdrop&order=up&page=0';

    const params = readPeopleParams(new URLSearchParams(query));

    expect(writePeopleParams(params).toString()).toBe('country=IN');
  });

  it.each(['page=-1', 'page=2.5', 'page=two', `search=${'a'.repeat(255)}`, 'search=%00'])(
    'ignores %s',
    (query) => {
      const params = readPeopleParams(new URLSearchParams(query));

      expect(writePeopleParams(params).toString()).toBe('');
    },
  );

  it('trims the search, as the API does', () => {
    const params = readPeopleParams(new URLSearchParams('search=+rao+&page=3'));

    expect(writePeopleParams(params).toString()).toBe('search=rao&page=3');
  });
});
