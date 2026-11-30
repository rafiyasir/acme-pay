import { z } from 'zod';

export const errorResponse = z.object({
  error: z.object({
    code: z.enum(['VALIDATION_ERROR', 'NOT_FOUND', 'CONFLICT', 'INTERNAL_ERROR']),
    message: z.string(),
    details: z.array(z.object({ field: z.string(), message: z.string() })),
  }),
});

// The responses and the docs share this type, so they cannot drift apart.
type ErrorDetails = z.infer<typeof errorResponse>['error'];

// The one error shape every endpoint returns.
export function errorBody(
  code: ErrorDetails['code'],
  message: string,
  details: ErrorDetails['details'] = [],
) {
  return { error: { code, message, details } };
}
