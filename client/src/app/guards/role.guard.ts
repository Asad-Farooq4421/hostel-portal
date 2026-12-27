// Part 2: Login and roles
// A guard decides whether a page may open.
// Guards only make the website nicer to use. The real security is on the
// backend, because a user can change anything inside their own browser.
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from '../models/models';
import { AuthService } from '../services/auth.service';

export function roleGuard(role: Role): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const user = auth.currentUser();

    if (!user) return router.createUrlTree(['/login']);
    if (user.role !== role) return router.createUrlTree([auth.homePage()]);
    return true;
  };
}

// The opposite: someone already logged in does not need the login page.
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.currentUser() ? router.createUrlTree([auth.homePage()]) : true;
};
