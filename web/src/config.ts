import { z } from 'zod';

const envSchema = z.object({
  VITE_API_URL: z.url({ protocol: /^https?$/ }),
});

export function readConfig(env: Record<string, unknown>) {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid web configuration:\n${z.prettifyError(result.error)}`);
  }
  // Request paths start with a slash, so a trailing one here would double it.
  return { apiUrl: result.data.VITE_API_URL.replace(/\/+$/, '') };
}

// Read when the app loads, so a wrong setting fails at startup and not on the first request.
export const config = readConfig(import.meta.env);
