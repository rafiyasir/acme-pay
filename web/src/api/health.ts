import { z } from 'zod';
import { config } from '../config';

const healthyBody = z.object({ status: z.literal('ok'), db: z.literal('ok') });

export class DatabaseDownError extends Error {}

export async function fetchHealth() {
  const response = await fetch(`${config.apiUrl}/api/health`);
  if (response.status === 503) {
    throw new DatabaseDownError();
  }
  return healthyBody.parse(await response.json());
}
