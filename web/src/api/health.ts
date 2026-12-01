import { z } from 'zod';
import { config } from '../config';

const healthyBody = z.object({ status: z.literal('ok'), db: z.literal('ok') });
const degradedBody = z.object({ status: z.literal('degraded'), db: z.literal('down') });

export class DatabaseDownError extends Error {}

export async function fetchHealth() {
  const response = await fetch(`${config.apiUrl}/api/health`);
  const body: unknown = await response.json();

  // A 503 can also come from the host in front of the API, so check what it says.
  if (response.status === 503 && degradedBody.safeParse(body).success) {
    throw new DatabaseDownError();
  }
  if (response.status !== 200) {
    throw new Error(`Health check answered ${response.status}`);
  }
  return healthyBody.parse(body);
}
