import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
    });
    return;
  }

  if (err?.name === 'MulterError' || err?.message?.includes('Unsupported file type')) {
    res.status(400).json({
      success: false,
      message: err.message || 'File upload error',
    });
    return;
  }

  const statusCode = err.statusCode || 500;
  const isSafeOperationalError = err.name === 'AiServiceError' || Boolean(err.code?.startsWith?.('AI_'));
  const message = statusCode >= 500 && !isSafeOperationalError ? 'Internal server error' : err.message;
  if (statusCode >= 500) {
    console.error('[ServerError]', err.message || err);
  }

  res.status(statusCode).json({
    success: false,
    code: err.code || undefined,
    message,
  });
}
