import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

export function notFoundHandler(req, _res, next) {
  next(
    new AppError(
      `Route not found: ${req.method} ${req.originalUrl}`,
      404,
      'NOT_FOUND'
    )
  );
}

// Express recognizes error-handling middleware by its 4 parameters (err, req, res, next)
export function errorHandler(err, _req, res, _next) {
  // Malformed JSON sent in request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Invalid JSON payload in request body.',
      },
    });
  }

  // Known operational errors thrown with AppError
  if (err instanceof AppError) {
    const payload = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
    };

    if (err.details) {
      payload.error.details = err.details;
    }

    return res.status(err.statusCode).json(payload);
  }

  // Unexpected errors (log details on server, return safe message to client)
  console.error('[Unhandled Error]', err);

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: env.isProduction
        ? 'An unexpected server error occurred.'
        : err.message || 'An unexpected server error occurred.',
    },
  });
}
