import { HttpErrorResponse } from '@angular/common/http';

export interface ParsedApiError {
  status: number;
  message: string;
  fieldErrors: Record<string, string[]>;
}

interface LaravelErrorBody {
  message?: string;
  errors?: Record<string, string[]>;
}

export function parseApiError(err: unknown, fallbackMessage: string): ParsedApiError {
  if (!(err instanceof HttpErrorResponse)) {
    return { status: 0, message: fallbackMessage, fieldErrors: {} };
  }

  const body = (err.error ?? {}) as LaravelErrorBody;
  const fieldErrors = err.status === 422 && body.errors ? body.errors : {};

  if (err.status === 401) {
    return {
      status: 401,
      message: 'Sessão expirada ou não autenticada. Faça login novamente.',
      fieldErrors: {},
    };
  }

  if (err.status === 403) {
    return {
      status: 403,
      message: body.message || 'Usuário não autorizado para esta ação.',
      fieldErrors: {},
    };
  }

  if (err.status === 422) {
    const firstFieldMessage = Object.values(fieldErrors).flat()[0];
    return {
      status: 422,
      message: firstFieldMessage || body.message || 'Revise os campos destacados.',
      fieldErrors,
    };
  }

  return {
    status: err.status,
    message: body.message || fallbackMessage,
    fieldErrors: {},
  };
}

export function firstFieldError(
  fieldErrors: Record<string, string[]>,
  field: string,
): string | null {
  const list = fieldErrors[field];
  return list && list.length > 0 ? list[0] : null;
}
