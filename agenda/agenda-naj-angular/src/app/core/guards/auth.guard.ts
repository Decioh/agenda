import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.user()) {
    return true;
  }

  if (authService.getToken()) {
    return authService.fetchCurrentUser().pipe(
      map((user) => (user ? true : router.createUrlTree(['/login']))),
    );
  }

  return router.createUrlTree(['/login']);
};

export const mediadorGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isMediador()) {
    return true;
  }

  if (!authService.user() && authService.getToken()) {
    return authService.fetchCurrentUser().pipe(
      map((user) =>
        String(user?.user_type ?? '') === '1' ? true : router.createUrlTree(['/assistidos']),
      ),
    );
  }

  return router.createUrlTree(['/assistidos']);
};
