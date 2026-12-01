import { z } from 'zod';

const envSchema = z.object({
  VITE_API_URL: z.url({ protocol: /^https?$/ }),
});

export function readConfig(env: Record<string, unknown>) {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid web configuration:\n${z.prettifyError(result.error)}`);
  }
  return { apiUrl: result.data.VITE_API_URL };
}
