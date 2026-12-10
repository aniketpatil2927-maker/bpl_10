import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { logger } from '../utils/logger';

export class AppError extends Error {
  statusCode: number;
  code?: string;

  constructor(message: string, statusCode = 400, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

const DB_UNAVAILABLE_CODES = new Set([
  'ECONNREFUSED',
  'PROTOCOL_CONNECTION_LOST',
  'ETIMEDOUT',
  'ENOTFOUND',
  'ECONNRESET',
  'EHOSTUNREACH',
  'ER_CON_COUNT_ERROR',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
]);

function isDatabaseUnavailableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: string }).code;
  return Boolean(code && DB_UNAVAILABLE_CODES.has(code));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.code ? { code: err.code } : {}),
    });
    return;
  }

  if (isDatabaseUnavailableError(err)) {
    logger.error('Database temporarily unavailable', err);
    res.status(503).json({
      success: false,
      message: 'Database temporarily unavailable. Please try again.',
    });
    return;
  }

  logger.error('Unhandled server error', err);
  if (env.nodeEnv !== 'production' && err instanceof Error && err.stack) {
    console.error(err.stack);
  }

  res.status(500).json({
    success: false,
    message: 'Something went wrong',
  });
}
