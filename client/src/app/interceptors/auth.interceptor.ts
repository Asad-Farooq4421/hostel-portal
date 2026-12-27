// Part 2: Login and roles
// Every request to the backend passes through here on its way out.
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const token = auth.getToken();

  // Attach the token, so the backend knows who is asking.
  // A request cannot be edited, so we make a copy with the extra header.
  if (token) {
    request = request.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      // 401 while logged in means the token has expired.
      if (error.status === 401 && token) auth.logout();
      return throwError(() => error);
    })
  );
};
