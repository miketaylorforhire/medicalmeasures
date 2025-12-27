import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent, merge } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '../auth/auth.service';
import { SessionTimeoutDialogComponent } from '../../shared/components/session-timeout-dialog/session-timeout-dialog.component';

/** Total idle minutes before the user is logged out. */
const IDLE_MINUTES = 15;
/** Minutes before timeout when the warning dialog appears. */
const WARNING_MINUTES = 1;

@Injectable({ providedIn: 'root' })
export class IdleTimeoutService {
  private readonly auth    = inject(AuthService);
  private readonly dialog  = inject(MatDialog);
  private readonly destroy = inject(DestroyRef);

  private warnTimer:   ReturnType<typeof setTimeout> | null = null;
  private logoutTimer: ReturnType<typeof setTimeout> | null = null;
  private dialogRef: ReturnType<MatDialog['open']> | null = null;

  readonly active = signal(false);

  start(): void {
    if (this.active()) return;
    this.active.set(true);

    const events$ = merge(
      fromEvent(document, 'mousemove'),
      fromEvent(document, 'keydown'),
      fromEvent(document, 'click'),
      fromEvent(document, 'touchstart'),
      fromEvent(document, 'scroll', { capture: true }),
    );

    events$.pipe(takeUntilDestroyed(this.destroy)).subscribe(() => this.reset());
    this.reset();
  }

  stop(): void {
    this.active.set(false);
    this.clearTimers();
    this.closeDialog();
  }

  private reset(): void {
    if (this.dialogRef) return; // don't reset while warning is visible
    this.clearTimers();

    const warnMs   = (IDLE_MINUTES - WARNING_MINUTES) * 60 * 1000;
    const logoutMs = IDLE_MINUTES * 60 * 1000;

    this.warnTimer   = setTimeout(() => this.openWarning(), warnMs);
    this.logoutTimer = setTimeout(() => this.forceLogout(),  logoutMs);
  }

  private openWarning(): void {
    if (!this.auth.isAuthenticated()) return;
    this.dialogRef = this.dialog.open(SessionTimeoutDialogComponent, {
      width: '400px',
      disableClose: true,
      data: { countdownSeconds: WARNING_MINUTES * 60 },
    });
    this.dialogRef.afterClosed().subscribe(result => {
      this.dialogRef = null;
      if (result === 'stay') {
        this.reset();
      } else {
        this.forceLogout();
      }
    });
  }

  private forceLogout(): void {
    this.clearTimers();
    this.closeDialog();
    if (this.auth.isAuthenticated()) this.auth.logout();
  }

  private clearTimers(): void {
    if (this.warnTimer)   { clearTimeout(this.warnTimer);   this.warnTimer   = null; }
    if (this.logoutTimer) { clearTimeout(this.logoutTimer); this.logoutTimer = null; }
  }

  private closeDialog(): void {
    this.dialogRef?.close();
    this.dialogRef = null;
  }
}
