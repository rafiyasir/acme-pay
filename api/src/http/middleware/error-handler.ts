import type { ErrorRequestHandler } from 'express';
import { z } from 'zod';
import { ConflictError, NotFoundError, ValidationError } from '../../domain/errors.js';
import { logger } from '../../logger.js';
import { errorBody } from '../error-body.js';

// Zod reports all unknown keys as one issue, so it is split to name each field.
function toFieldDetails(error: z.ZodError) {
  return error.issues.flatMap((issue) => {
    if (issue.code === 'unrecognized_keys') {
      return issue.keys.map((key) => ({ field: key, message: 'This field is not accepted' }));
    }
    // An empty path means the body itself is wrong.
    return { field: issue.path.join('.') || 'body', message: issue.message };
  });
}

// The one place errors are turned into responses. The real error is logged,
// never sent, so clients cannot see stack traces or internals.
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  // Part of a download is already out, so no error response can follow. Cutting the connection
  // makes the download fail instead of looking complete.
  if (res.headersSent) {
    // The client closing the connection is not a fault of the API.
    if (error.code !== 'ERR_STREAM_PREMATURE_CLOSE') {
      logger.error({ err: error }, 'unexpected error');
    }
    res.destroy();
    return;
  }

  // A route may have asked the browser to keep its answer. An error is never kept.
  res.removeHeader('Cache-Control');

  if (error instanceof z.ZodError) {
    const details = toFieldDetails(error);
    res.status(400).json(errorBody('VALIDATION_ERROR', 'Invalid request', details));
    return;
  }

  if (error instanceof ValidationError) {
    const details = [{ field: error.field, message: error.message }];
    res.status(400).json(errorBody('VALIDATION_ERROR', 'Invalid request', details));
    return;
  }

  if (error instanceof ConflictError) {
    const details = [{ field: error.field, message: error.message }];
    res.status(409).json(errorBody('CONFLICT', error.message, details));
    return;
  }

  if (error instanceof NotFoundError) {
    res.status(404).json(errorBody('NOT_FOUND', error.message));
    return;
  }

  // The type express.json() gives its error when it cannot parse the body.
  if (error.type === 'entity.parse.failed') {
    res.status(400).json(errorBody('VALIDATION_ERROR', 'Request body is not valid JSON'));
    return;
  }

  // Express marks other mistakes by the client with a 4xx status, such as a malformed URL
  // or a body that is too large.
  if (error.status >= 400 && error.status < 500) {
    res.status(400).json(errorBody('VALIDATION_ERROR', 'Request could not be read'));
    return;
  }

  logger.error({ err: error }, 'unexpected error');
  res.status(500).json(errorBody('INTERNAL_ERROR', 'Something went wrong'));
};
