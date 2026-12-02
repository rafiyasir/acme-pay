import { z } from 'zod';
import { config } from '../config';

// Only what the form needs: the currency of a country and the department of a job title.
const referenceData = z.object({
  countries: z.array(z.object({ code: z.string(), currency: z.string() })),
  jobTitles: z.array(z.object({ name: z.string(), department: z.string() })),
});

export type ReferenceData = z.infer<typeof referenceData>;

export async function fetchReferenceData() {
  const response = await fetch(`${config.apiUrl}/api/reference-data`);
  if (!response.ok) {
    throw new Error(`/api/reference-data answered ${response.status}`);
  }
  return referenceData.parse(await response.json());
}
