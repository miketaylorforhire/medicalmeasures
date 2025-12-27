import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

interface DialogData {
  countdownSeconds: number;
}

@Component({
  selector: 'app-session-timeout-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="timeout-dialog">
      <div class="header">
        <mat-icon class="warn-icon">warning</mat-icon>
        <h2>Session About to Expire</h2>
      </div>

      <p class="body">
        For security, you'll be signed out in
        <strong>{{ remaining() }}</strong> second{{ remaining() === 1 ? '' : 's' }}
        due to inactivity.
      </p>

      <div class="progress-track">
        <div class="progress-fill" [style.width.%]="progressPct()"></div>
      </div>

      <div class="actions">
        <button mat-stroked-button (click)="logout()">Sign Out Now</button>
        <button mat-flat-button color="primary" (click)="stay()">
          <mat-icon>refresh</mat-icon> Stay Signed In
        </button>
      </div>
    </div>
  `,
  styles: [`
    .timeout-dialog { padding: 8px 4px; }

    .header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 8px;
    }
    .header h2 { margin: 0; font-size: 1.1rem; color: #37474F; }
    .warn-icon { color: #E65100; }

    .body { font-size: 0.9rem; color: #546E7A; margin: 4px 0 14px; line-height: 1.5; }

    .progress-track {
      height: 6px;
      background: #ECEFF1;
      border-radius: 3px;
      overflow: hidden;
      margin-bottom: 20px;
    }
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #E65100, #C62828);
      transition: width 1s linear;
    }

    .actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }
  `],
})
export class SessionTimeoutDialogComponent implements OnInit, OnDestroy {
  private readonly ref  = inject(MatDialogRef<SessionTimeoutDialogComponent>);
  private readonly data = inject<DialogData>(MAT_DIALOG_DATA);

  private total = this.data.countdownSeconds;
  remaining = signal(this.data.countdownSeconds);
  private tick: ReturnType<typeof setInterval> | null = null;

  progressPct = () => (this.remaining() / this.total) * 100;

  ngOnInit(): void {
    this.tick = setInterval(() => {
      const next = this.remaining() - 1;
      if (next <= 0) {
        this.remaining.set(0);
        this.logout();
      } else {
        this.remaining.set(next);
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.tick) clearInterval(this.tick);
  }

  stay():   void { this.ref.close('stay');   }
  logout(): void { this.ref.close('logout'); }
}
