import { z } from 'zod';
import { getJson } from './client';

// Only what the form needs: the currency of a country and the department of a job title.
const referenceData = z.object({
  countries: z.array(z.object({ code: z.string(), currency: z.string() })),
  jobTitles: z.array(z.object({ name: z.string(), department: z.string() })),
});

export type ReferenceData = z.infer<typeof referenceData>;

export async function fetchReferenceData() {
  return referenceData.parse(await getJson('/api/reference-data'));
}
