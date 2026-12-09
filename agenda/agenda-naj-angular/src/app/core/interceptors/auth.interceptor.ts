import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const authReq = req.clone({
    setHeaders: headers,
    withCredentials: environment.authMode === 'cookie',
  });

  return next(authReq).pipe(
    catchError((err: unknown) => {
      const isAuthAttempt =
        req.url.includes('/auth/login') || req.url.includes('/auth/register');

      if (err instanceof HttpErrorResponse && err.status === 401 && !isAuthAttempt) {
        authService.clearSession();
        if (!router.url.startsWith('/login')) {
          void router.navigate(['/login'], { queryParams: { reason: 'expired' } });
        }
      }
      return throwError(() => err);
    }),
  );
};
