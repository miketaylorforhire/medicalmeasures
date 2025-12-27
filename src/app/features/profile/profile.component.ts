import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatDividerModule, MatSnackBarModule,
  ],
  template: `
    <div class="profile-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">My Profile</h1>
          <p class="page-subtitle">View and update your account information</p>
        </div>
      </div>

      <div class="profile-layout">
        <!-- Avatar card -->
        <mat-card class="avatar-card">
          <mat-card-content>
            <div class="avatar-circle">{{ initials() }}</div>
            <div class="avatar-name">{{ auth.currentUser()?.name }}</div>
            <div class="role-badge" [ngClass]="auth.role() ?? 'user'">{{ roleLabel() }}</div>
            <div class="member-since text-muted">Member since January 2024</div>
          </mat-card-content>
        </mat-card>

        <!-- Edit card -->
        <mat-card class="edit-card">
          <mat-card-header>
            <mat-card-title>Account Information</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            <div class="form-fields">
              <mat-form-field appearance="outline">
                <mat-label>Full Name</mat-label>
                <input matInput
                       [value]="editName()"
                       (input)="editName.set($any($event.target).value)"
                       placeholder="Your full name">
                <mat-icon matSuffix>person</mat-icon>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Email Address</mat-label>
                <input matInput type="email"
                       [value]="editEmail()"
                       (input)="editEmail.set($any($event.target).value)"
                       placeholder="your@email.com">
                <mat-icon matSuffix>email</mat-icon>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Role</mat-label>
                <input matInput [value]="roleLabel()" readonly>
                <mat-icon matSuffix>badge</mat-icon>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>User ID</mat-label>
                <input matInput [value]="auth.currentUser()?.id ?? '—'" readonly>
                <mat-icon matSuffix>tag</mat-icon>
              </mat-form-field>
            </div>

            <mat-divider class="form-divider"></mat-divider>

            <div class="form-actions">
              <button mat-stroked-button (click)="resetForm()">Reset</button>
              <button mat-flat-button color="primary"
                      (click)="saveProfile()"
                      [disabled]="!isDirty()">
                <mat-icon>save</mat-icon> Save Changes
              </button>
            </div>
          </mat-card-content>
        </mat-card>
      </div>

      <!-- Quick stats -->
      <mat-card class="stats-card">
        <mat-card-header>
          <mat-card-title>Quick Stats</mat-card-title>
        </mat-card-header>
        <mat-card-content>
          <div class="stats-row">
            <div class="stat-box">
              <div class="stat-value">12</div>
              <div class="stat-label">Care Gaps Resolved</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">8</div>
              <div class="stat-label">Abstractions Completed</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">3</div>
              <div class="stat-label">Reports Submitted</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">94%</div>
              <div class="stat-label">Accuracy Rate</div>
            </div>
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .profile-page { max-width: 900px; }

    .profile-header {
      margin-bottom: 24px;
      h1 { margin: 0; font-size: 1.75rem; font-weight: 700; color: #005F6B; }
      p  { margin: 4px 0 0; }
    }

    .profile-layout {
      display: flex;
      gap: 24px;
      margin-bottom: 24px;
      align-items: flex-start;
      flex-wrap: wrap;
    }

    .avatar-card {
      width: 220px;
      min-width: 200px;
      flex-shrink: 0;

      mat-card-content {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding-top: 24px;
        gap: 10px;
        text-align: center;
      }
    }

    .avatar-circle {
      width: 88px;
      height: 88px;
      border-radius: 50%;
      background: #007C91;
      color: #fff;
      font-size: 2rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 12px rgba(0,188,212,0.35);
    }

    .avatar-name {
      font-weight: 600;
      font-size: 1rem;
      color: #005F6B;
    }

    .role-badge {
      padding: 3px 14px;
      border-radius: 12px;
      font-size: 0.72rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;

      &.admin           { background: #E8EAF6; color: #3949AB; }
      &.quality_analyst { background: #E0F2F1; color: #00695C; }
      &.abstractor      { background: #FFF8E1; color: #E65100; }
      &.user            { background: #ECEFF1; color: #546E7A; }
    }

    .member-since { font-size: 0.78rem; }

    .edit-card { flex: 1; min-width: 300px; }

    .form-fields {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-top: 16px;
      mat-form-field { width: 100%; }
    }

    .form-divider { margin: 16px 0; }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
    }

    .stats-card mat-card-content { padding-top: 16px; }

    .stats-row {
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
    }

    .stat-box {
      flex: 1;
      min-width: 120px;
      background: #F5F5F5;
      border-radius: 8px;
      padding: 16px;
      text-align: center;

      .stat-value { font-size: 1.75rem; font-weight: 700; color: #005F6B; }
      .stat-label { font-size: 0.78rem; color: #78909C; margin-top: 4px; }
    }
  `],
})
export class ProfileComponent {
  readonly auth  = inject(AuthService);
  private readonly snack = inject(MatSnackBar);

  editName  = signal(this.auth.currentUser()?.name  ?? '');
  editEmail = signal(this.auth.currentUser()?.email ?? '');

  initials = computed(() => {
    const name = this.auth.currentUser()?.name ?? 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  });

  roleLabel = computed(() => {
    switch (this.auth.role()) {
      case 'admin':           return 'Administrator';
      case 'quality_analyst': return 'Quality Analyst';
      case 'abstractor':      return 'Abstractor';
      default:                return 'User';
    }
  });

  isDirty = computed(() => {
    const u = this.auth.currentUser();
    return this.editName() !== (u?.name ?? '') || this.editEmail() !== (u?.email ?? '');
  });

  saveProfile(): void {
    this.auth.updateUser({ name: this.editName(), email: this.editEmail() });
    this.snack.open('Profile updated.', 'Dismiss', { duration: 3000 });
  }

  resetForm(): void {
    this.editName.set(this.auth.currentUser()?.name   ?? '');
    this.editEmail.set(this.auth.currentUser()?.email ?? '');
  }
}
