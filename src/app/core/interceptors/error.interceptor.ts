import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snack = inject(MatSnackBar);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 401) {
        const msg = extractMessage(err);
        snack.open(msg, 'Dismiss', {
          duration: 5000,
          panelClass: ['error-snack'],
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
      }
      return throwError(() => err);
    })
  );
};

function extractMessage(err: HttpErrorResponse): string {
  if (err.status === 0) return 'Network error — check your connection.';
  if (err.status === 403) return 'You do not have permission to do that.';
  if (err.status === 404) return 'Resource not found.';
  if (err.status >= 500) return 'Server error — please try again.';
  return err.error?.message || err.message || 'Something went wrong.';
}
