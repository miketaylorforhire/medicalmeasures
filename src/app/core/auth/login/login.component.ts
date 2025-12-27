import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="login-page">

      <!-- Left brand panel -->
      <div class="brand-panel">
        <div class="brand-content">
          <div class="brand-logo">
            <mat-icon class="brand-icon">monitor_heart</mat-icon>
          </div>
          <h1 class="brand-name">MedicalMeasures</h1>
          <p class="brand-tagline">HEDIS Quality Reporting Platform</p>

          <div class="brand-stats">
            <div class="stat">
              <span class="stat-val">98+</span>
              <span class="stat-lbl">HEDIS Measures</span>
            </div>
            <div class="stat-divider"></div>
            <div class="stat">
              <span class="stat-val">Real-Time</span>
              <span class="stat-lbl">Rate Tracking</span>
            </div>
            <div class="stat-divider"></div>
            <div class="stat">
              <span class="stat-val">NCQA</span>
              <span class="stat-lbl">Compliant</span>
            </div>
          </div>

          <div class="brand-features">
            <div class="feature-item">
              <mat-icon>verified</mat-icon>
              <span>Automated measure calculation</span>
            </div>
            <div class="feature-item">
              <mat-icon>groups</mat-icon>
              <span>Care gap management &amp; outreach</span>
            </div>
            <div class="feature-item">
              <mat-icon>description</mat-icon>
              <span>Submission-ready reporting</span>
            </div>
          </div>
        </div>

        <div class="brand-footer">
          &copy; {{ year }} MedicalMeasures &mdash; Healthcare Analytics
        </div>
      </div>

      <!-- Right form panel -->
      <div class="form-panel">
        <div class="form-inner">
          <div class="form-header">
            <h2>Welcome</h2>
            <p>Sign in to your account to continue</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Email</mat-label>
              <input matInput formControlName="email" autocomplete="email" type="email">
              <mat-icon matSuffix>person_outline</mat-icon>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Password</mat-label>
              <input matInput [type]="showPass() ? 'text' : 'password'"
                     formControlName="password" autocomplete="current-password">
              <button mat-icon-button matSuffix type="button"
                      [attr.aria-label]="showPass() ? 'Hide password' : 'Show password'"
                      (click)="showPass.set(!showPass())">
                <mat-icon>{{ showPass() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
            </mat-form-field>

            @if (error()) {
              <div class="login-error">
                <mat-icon>error_outline</mat-icon>
                <span>{{ error() }}</span>
              </div>
            }

            <button mat-raised-button color="primary" type="submit"
                    class="full-width login-btn" [disabled]="loading()">
              @if (loading()) {
                <mat-spinner diameter="20"></mat-spinner>
              } @else {
                Sign In
              }
            </button>

            <div class="forgot-link">
              <a routerLink="/forgot-password">Forgot password?</a>
            </div>
          </form>

          <div class="demo-hint">
            <span class="hint-title">Demo accounts &mdash; click to fill:</span>
            <div class="hint-roles">
              <span class="hint-role" (click)="setDemo('admin@medicalmeasures.com')">
                <mat-icon>admin_panel_settings</mat-icon> admin
              </span>
              <span class="hint-role" (click)="setDemo('qa@medicalmeasures.com')">
                <mat-icon>fact_check</mat-icon> qa
              </span>
              <span class="hint-role" (click)="setDemo('abstractor@medicalmeasures.com')">
                <mat-icon>assignment_ind</mat-icon> abstractor
              </span>
              <span class="hint-role" (click)="setDemo('provider@medicalmeasures.com')">
                <mat-icon>local_hospital</mat-icon> provider
              </span>
              <span class="hint-role" (click)="setDemo('auditor@medicalmeasures.com')">
                <mat-icon>policy</mat-icon> auditor
              </span>
            </div>
          </div>
        </div>
      </div>

    </div>
  `,
  styles: [`
    :host { display: block; height: 100vh; }

    .login-page {
      display: flex;
      height: 100%;
      min-height: 100vh;
    }

    /* ── Left brand panel ─────────────────────────────── */
    .brand-panel {
      flex: 1;
      background: linear-gradient(160deg, #006064 0%, #00838F 45%, #00BCD4 100%);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 48px 40px 32px;
      position: relative;
      overflow: hidden;
    }

    .brand-panel::before {
      content: '';
      position: absolute;
      top: -80px;
      right: -80px;
      width: 320px;
      height: 320px;
      border-radius: 50%;
      background: rgba(0,188,212,0.12);
      pointer-events: none;
    }
    .brand-panel::after {
      content: '';
      position: absolute;
      bottom: -60px;
      left: -60px;
      width: 240px;
      height: 240px;
      border-radius: 50%;
      background: rgba(0,188,212,0.08);
      pointer-events: none;
    }

    .brand-content { position: relative; z-index: 1; }

    .brand-logo {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 72px;
      height: 72px;
      border-radius: 20px;
      background: rgba(0,188,212,0.2);
      border: 1px solid rgba(0,188,212,0.35);
      margin-bottom: 20px;
    }
    .brand-icon {
      font-size: 40px;
      width: 40px;
      height: 40px;
      color: #00E5FF;
    }

    .brand-name {
      font-size: 2.25rem;
      font-weight: 800;
      color: #fff;
      letter-spacing: -0.5px;
      margin: 0 0 6px;
    }

    .brand-tagline {
      font-size: 0.95rem;
      color: rgba(255,255,255,0.6);
      margin: 0 0 36px;
      letter-spacing: 0.3px;
    }

    .brand-stats {
      display: flex;
      align-items: center;
      gap: 20px;
      padding: 20px 24px;
      background: rgba(255,255,255,0.07);
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 12px;
      margin-bottom: 36px;
    }
    .stat { text-align: center; flex: 1; }
    .stat-val {
      display: block;
      font-size: 1.3rem;
      font-weight: 700;
      color: #00E5FF;
      line-height: 1;
      margin-bottom: 4px;
    }
    .stat-lbl {
      font-size: 0.72rem;
      color: rgba(255,255,255,0.55);
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .stat-divider {
      width: 1px;
      height: 36px;
      background: rgba(255,255,255,0.15);
    }

    .brand-features { display: flex; flex-direction: column; gap: 14px; }
    .feature-item {
      display: flex;
      align-items: center;
      gap: 12px;
      color: rgba(255,255,255,0.8);
      font-size: 0.88rem;
    }
    .feature-item mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      color: #005F6B;
      flex-shrink: 0;
    }

    .brand-footer {
      position: relative;
      z-index: 1;
      font-size: 0.75rem;
      color: rgba(255,255,255,0.35);
    }

    /* ── Right form panel ─────────────────────────────── */
    .form-panel {
      width: 480px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #F5F7FA;
      padding: 32px 24px;
    }

    .form-inner {
      width: 100%;
      max-width: 380px;
    }

    .form-header {
      margin-bottom: 28px;
      h2 {
        font-size: 1.75rem;
        font-weight: 700;
        color: #005F6B;
        margin: 0 0 6px;
      }
      p {
        font-size: 0.9rem;
        color: #78909C;
        margin: 0;
      }
    }

    .full-width { width: 100%; }

    .login-btn {
      height: 48px;
      margin-top: 4px;
      font-size: 1rem;
      font-weight: 600;
      letter-spacing: 0.3px;
    }

    .forgot-link {
      text-align: center;
      margin-top: 12px;
      font-size: 0.85rem;

      a {
        color: #005F6B;
        text-decoration: none;
        font-weight: 500;
        &:hover { text-decoration: underline; }
      }
    }

    .login-error {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #FFEBEE;
      color: #C62828;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 0.875rem;
      margin-bottom: 12px;
      border-left: 3px solid #C62828;

      mat-icon { font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
    }

    .demo-hint {
      margin-top: 24px;
      padding-top: 20px;
      border-top: 1px solid #ECEFF1;

      .hint-title {
        display: block;
        font-size: 0.78rem;
        color: #90A4AE;
        margin-bottom: 10px;
        text-transform: uppercase;
        letter-spacing: 0.4px;
      }

      .hint-roles {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }

      .hint-role {
        display: flex;
        align-items: center;
        gap: 4px;
        background: #fff;
        border: 1px solid #CFD8DC;
        color: #37474F;
        padding: 5px 12px;
        border-radius: 8px;
        font-size: 0.8rem;
        cursor: pointer;
        font-weight: 500;
        transition: all 0.15s;

        mat-icon { font-size: 15px; width: 15px; height: 15px; color: #00838F; }

        &:hover {
          background: #E0F7FA;
          border-color: #005F6B;
          color: #006064;
        }
      }
    }

    mat-spinner { margin: 0 auto; }

    /* ── Responsive ───────────────────────────────────── */
    @media (max-width: 768px) {
      .login-page { flex-direction: column; }
      .brand-panel {
        flex: none;
        padding: 32px 24px 24px;
        .brand-stats, .brand-features { display: none; }
        .brand-tagline { margin-bottom: 0; }
      }
      .form-panel { width: 100%; flex: 1; }
    }
  `],
})
export class LoginComponent {
  private readonly auth   = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb     = inject(FormBuilder);

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  readonly year = new Date().getFullYear();

  loading  = signal(false);
  error    = signal<string | null>(null);
  showPass = signal(false);

  setDemo(email: string): void {
    this.form.patchValue({ email, password: 'Demo@1234' });
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set(null);
    const { email, password } = this.form.value;
    this.auth.login(email!, password!).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: () => {
        this.error.set('Invalid credentials. Please try again.');
        this.loading.set(false);
      },
    });
  }
}
