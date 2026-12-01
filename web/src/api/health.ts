import { z } from 'zod';
import { config } from '../config';

const healthyBody = z.object({ status: z.literal('ok'), db: z.literal('ok') });

export async function fetchHealth() {
  const response = await fetch(`${config.apiUrl}/api/health`);
  return healthyBody.parse(await response.json());
}
