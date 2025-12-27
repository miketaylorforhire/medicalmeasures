import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    CommonModule, RouterModule, ReactiveFormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule,
  ],
  template: `
    <div class="auth-page">
      <mat-card class="auth-card">
        <mat-card-content>
          <div class="auth-header">
            <mat-icon class="auth-icon">lock_reset</mat-icon>
            <h2>Forgot Password</h2>
            <p class="auth-sub">Enter your email and we'll send a reset link.</p>
          </div>

          @if (sent()) {
            <div class="success-box">
              <mat-icon>mark_email_read</mat-icon>
              <div>
                <div class="success-title">Check your inbox</div>
                <div class="success-sub">If an account exists for <strong>{{ form.value.email }}</strong>, a reset link has been sent.</div>
              </div>
            </div>
            <a mat-stroked-button routerLink="/login" class="full-width">Back to Sign In</a>
          } @else {
            <form [formGroup]="form" (ngSubmit)="submit()">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Email</mat-label>
                <input matInput type="email" formControlName="email" autocomplete="email">
                <mat-icon matSuffix>email</mat-icon>
              </mat-form-field>

              <button mat-raised-button color="primary" type="submit"
                      class="full-width" [disabled]="form.invalid">
                Send Reset Link
              </button>

              <div class="auth-links">
                <a routerLink="/login">Back to Sign In</a>
              </div>
            </form>
          }
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #005F6B 0%, #00897B 100%);
      padding: 24px;
    }
    .auth-card { width: 100%; max-width: 420px; border-radius: 12px; }
    .auth-header { text-align: center; margin-bottom: 24px; }
    .auth-icon { font-size: 48px; width: 48px; height: 48px; color: #005F6B; }
    .auth-header h2 { color: #005F6B; margin: 8px 0 4px; font-weight: 700; }
    .auth-sub { color: #78909C; font-size: 0.9rem; margin: 0; }
    .full-width { width: 100%; }
    .auth-links { text-align: center; margin-top: 16px; font-size: 0.85rem; }
    .auth-links a { color: #005F6B; text-decoration: none; font-weight: 500; }
    .auth-links a:hover { text-decoration: underline; }
    .success-box {
      display: flex;
      gap: 12px;
      padding: 16px;
      background: #E8F5E9;
      border-radius: 8px;
      margin-bottom: 16px;

      mat-icon { color: #2E7D32; flex-shrink: 0; }
      .success-title { font-weight: 600; color: #2E7D32; margin-bottom: 4px; }
      .success-sub { font-size: 0.85rem; color: #546E7A; }
    }
  `],
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  sent = signal(false);
  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.auth.requestPasswordReset(this.form.getRawValue().email).subscribe({
      next: () => this.sent.set(true),
      error: () => this.sent.set(true),
    });
  }
}
