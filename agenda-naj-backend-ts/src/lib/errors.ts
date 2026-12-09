import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class ValidationError extends Error {
  constructor(
    public readonly fieldErrors: Record<string, string[]>,
    message?: string,
  ) {
    const first = Object.values(fieldErrors).flat()[0];
    super(message ?? first ?? 'Revise os campos destacados.');
  }
}

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function sendValidationError(
  res: Response,
  fieldErrors: Record<string, string[]>,
  message?: string,
): Response {
  const first = Object.values(fieldErrors).flat()[0];
  return res.status(422).json({
    message: message ?? first ?? 'Revise os campos destacados.',
    errors: fieldErrors,
  });
}

export function zodToFieldErrors(err: ZodError): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : '_form';
    if (!errors[key]) {
      errors[key] = [];
    }
    errors[key].push(issue.message);
  }
  return errors;
}

export function parsePositiveId(raw: string | undefined, label = 'id'): number {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) {
    throw new HttpError(404, `Recurso (${label}) não encontrado.`);
  }
  return num;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    sendValidationError(res, zodToFieldErrors(err));
    return;
  }

  if (err instanceof ValidationError) {
    sendValidationError(res, err.fieldErrors, err.message);
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message });
    return;
  }

  console.error(err);
  res.status(500).json({ message: 'Erro interno do servidor.' });
}
