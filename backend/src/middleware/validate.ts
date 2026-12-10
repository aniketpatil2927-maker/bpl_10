import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      const firstMessage = parsed.error.issues[0]?.message || 'Validation failed.';
      res.status(400).json({
        success: false,
        message: firstMessage,
        errors: fieldErrors,
      });
      return;
    }
    req.body = parsed.data;
    next();
  };
}
