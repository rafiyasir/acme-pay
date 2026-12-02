import { z } from 'zod';
import { config } from '../config';

// A failed answer of the API: the status and the messages by field (the error shape).
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly details: { field: string; message: string }[] = [],
  ) {
    super(`The API answered ${status}`);
  }
}

// A removed employee, or an id that never was one (the API says 400 for that).
export function isGone(error: unknown) {
  return error instanceof ApiError && [400, 404].includes(error.status);
}

// The error shape of the API. Only the field messages are read.
const errorBody = z.object({
  error: z.object({ details: z.array(z.object({ field: z.string(), message: z.string() })) }),
});

export async function send(path: string, init?: RequestInit) {
  const response = await fetch(`${config.apiUrl}${path}`, init);
  if (!response.ok) {
    const body = errorBody.safeParse(await response.json().catch(() => null));
    throw new ApiError(response.status, body.success ? body.data.error.details : []);
  }
  return response;
}

export async function getJson(path: string, query = new URLSearchParams(), init?: RequestInit) {
  const queryString = query.size ? `?${query}` : '';
  return (await send(`${path}${queryString}`, init)).json();
}

export function writeJson(method: 'POST' | 'PATCH', path: string, body: unknown) {
  return send(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
