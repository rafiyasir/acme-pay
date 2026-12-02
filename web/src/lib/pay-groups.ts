import type { PayBands, PayGroup } from '@/api/pay-bands';
import type { ReferenceData } from '@/api/reference-data';
import { formatAmount, formatPeople } from './format';
import { COUNTRY_NAMES } from './options';

// A group is named by its country and job title (P1).
export interface GroupKey {
  country: string;
  jobTitle: string;
}

export function findGroup(bands: PayBands, country: string, jobTitle: string) {
  return bands.groups.find((group) => group.country === country && group.jobTitle === jobTitle);
}

// The group a screen opens on: the one with most people. A tie goes to the first tile of the
// matrix, which is read row by row (job title, then country), not in the order of the response.
export function largestGroup(bands: PayBands, reference: ReferenceData): PayGroup | undefined {
  let largest: PayGroup | undefined;

  for (const { name } of reference.jobTitles) {
    for (const { code } of reference.countries) {
      const group = findGroup(bands, code, name);
      if (group && (!largest || group.headcount > largest.headcount)) {
        largest = group;
      }
    }
  }
  return largest;
}

// A little room above the highest value of a column, so its tile does not end at the edge.
const HEADROOM = 1.06;

// The end of one country's scale. Currencies differ, so every country has its own (design README).
export function columnTop(bands: PayBands, country: string) {
  const highest = bands.groups
    .filter((group) => group.country === country)
    .map((group) => (group.whiskerHigh ?? group.median).amount);
  return Math.max(...highest, 1) * HEADROOM;
}

// What a screen reader hears. The full median is here because the tile shows it compact (DP3).
export function groupLabel(group: PayGroup) {
  const outliers =
    group.outlierCount === null
      ? 'too few people for a band'
      : group.outlierCount === 0
        ? 'no outliers'
        : `${group.outlierCount} outliers`;

  return `${group.jobTitle} in ${COUNTRY_NAMES[group.country]}: median ${formatAmount(group.median)}, ${formatPeople(group.headcount)}, ${outliers}`;
}
