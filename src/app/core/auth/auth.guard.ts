import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, UserRole } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth   = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated()) return true;
  return router.createUrlTree(['/login']);
};

/** Restrict a route to specific roles. Admin always passes. */
export const roleGuard = (allowed: UserRole[]): CanActivateFn => () => {
  const auth   = inject(AuthService);
  const router = inject(Router);
  const role   = auth.role();
  if (role === 'admin' || (role && allowed.includes(role))) return true;
  return router.createUrlTree(['/dashboard']);
};
