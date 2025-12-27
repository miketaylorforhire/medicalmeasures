import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-reset-password',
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
            <mat-icon class="auth-icon">password</mat-icon>
            <h2>Reset Password</h2>
            <p class="auth-sub">Enter your new password below.</p>
          </div>

          @if (done()) {
            <div class="success-box">
              <mat-icon>check_circle</mat-icon>
              <div>
                <div class="success-title">Password updated</div>
                <div class="success-sub">You can now sign in with your new password.</div>
              </div>
            </div>
            <a mat-raised-button color="primary" routerLink="/login" class="full-width">Sign In</a>
          } @else {
            <form [formGroup]="form" (ngSubmit)="submit()">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>New Password</mat-label>
                <input matInput [type]="show() ? 'text' : 'password'" formControlName="password" autocomplete="new-password">
                <button mat-icon-button matSuffix type="button" (click)="toggleShow()"
                        [attr.aria-label]="show() ? 'Hide password' : 'Show password'">
                  <mat-icon>{{ show() ? 'visibility_off' : 'visibility' }}</mat-icon>
                </button>
              </mat-form-field>

              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Confirm Password</mat-label>
                <input matInput [type]="show() ? 'text' : 'password'" formControlName="confirm" autocomplete="new-password">
              </mat-form-field>

              @if (form.errors?.['mismatch'] && form.get('confirm')?.touched) {
                <div class="form-error">Passwords do not match.</div>
              }

              <button mat-raised-button color="primary" type="submit"
                      class="full-width" [disabled]="form.invalid">
                Update Password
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
    .form-error { color: #C62828; font-size: 0.8rem; margin: -8px 0 12px; }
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
export class ResetPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);

  done = signal(false);
  show = signal(false);

  toggleShow(): void { this.show.set(!this.show()); }

  form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirm: ['', Validators.required],
  }, { validators: matchValidator });

  submit(): void {
    if (this.form.invalid) return;
    const token = this.route.snapshot.queryParamMap.get('token') ?? '';
    this.auth.resetPassword(token, this.form.getRawValue().password).subscribe({
      next: () => this.done.set(true),
      error: () => this.done.set(true),
    });
  }
}

function matchValidator(group: AbstractControl) {
  const pw = group.get('password')?.value;
  const cf = group.get('confirm')?.value;
  return pw && cf && pw !== cf ? { mismatch: true } : null;
}
