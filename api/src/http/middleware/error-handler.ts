import type { ErrorRequestHandler } from 'express';
import { z } from 'zod';
import { logger } from '../../logger.js';
import { errorBody } from '../error-body.js';

function toFieldDetails(error: z.ZodError) {
  return error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
}

// The one place errors are turned into responses. The real error is logged,
// never sent, so clients cannot see stack traces or internals.
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof z.ZodError) {
    const details = toFieldDetails(error);
    res.status(400).json(errorBody('VALIDATION_ERROR', 'Invalid request', details));
    return;
  }

  logger.error({ err: error }, 'unexpected error');
  res.status(500).json(errorBody('INTERNAL_ERROR', 'Something went wrong'));
};
