import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { SettingsService, AppSettings } from '../../core/services/settings.service';
import { MockDataStore } from '../../core/mock/mock-data-store.service';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

const LANDING_PAGES = [
  { value: '/dashboard',   label: 'Dashboard' },
  { value: '/measures',    label: 'Measures' },
  { value: '/care-gaps',   label: 'Care Gaps' },
  { value: '/abstraction', label: 'Abstraction Queue' },
  { value: '/reports',     label: 'Reports' },
];

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    CommonModule, RouterModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatDividerModule,
    MatSlideToggleModule, MatSelectModule, MatFormFieldModule, MatSnackBarModule,
  ],
  template: `
    <div class="settings-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Settings</h1>
          <p class="page-subtitle">Manage your notification and display preferences</p>
        </div>
        <div class="page-header-actions">
          <a mat-stroked-button routerLink="/settings/audit-log">
            <mat-icon>history</mat-icon> Audit Log
          </a>
          <a mat-stroked-button routerLink="/settings/users">
            <mat-icon>group</mat-icon> Manage Users
          </a>
        </div>
      </div>

      <!-- Notification Preferences -->
      <mat-card class="settings-card">
        <mat-card-header>
          <mat-icon mat-card-avatar class="section-icon">notifications</mat-icon>
          <mat-card-title>Notification Preferences</mat-card-title>
          <mat-card-subtitle>Choose which alerts appear in your notification panel</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <div class="toggle-row">
            <div class="toggle-info">
              <div class="toggle-label">Care Gap Alerts</div>
              <div class="toggle-desc text-muted">High-priority care gaps that are due soon or overdue</div>
            </div>
            <mat-slide-toggle [(ngModel)]="notifPrefs.careGapAlerts" color="primary"></mat-slide-toggle>
          </div>
          <mat-divider></mat-divider>
          <div class="toggle-row">
            <div class="toggle-info">
              <div class="toggle-label">Abstraction Alerts</div>
              <div class="toggle-desc text-muted">Records pending review or returned as rejected</div>
            </div>
            <mat-slide-toggle [(ngModel)]="notifPrefs.abstractionAlerts" color="primary"></mat-slide-toggle>
          </div>
          <mat-divider></mat-divider>
          <div class="toggle-row">
            <div class="toggle-info">
              <div class="toggle-label">System Announcements</div>
              <div class="toggle-desc text-muted">HEDIS deadlines, NCQA updates, and platform notices</div>
            </div>
            <mat-slide-toggle [(ngModel)]="notifPrefs.systemAnnouncements" color="primary"></mat-slide-toggle>
          </div>
        </mat-card-content>
      </mat-card>

      <!-- Display Preferences -->
      <mat-card class="settings-card">
        <mat-card-header>
          <mat-icon mat-card-avatar class="section-icon">display_settings</mat-icon>
          <mat-card-title>Display Preferences</mat-card-title>
          <mat-card-subtitle>Control how the application looks and behaves</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <div class="toggle-row">
            <div class="toggle-info">
              <div class="toggle-label">Compact Mode</div>
              <div class="toggle-desc text-muted">Reduce padding and row height in data tables</div>
            </div>
            <mat-slide-toggle [(ngModel)]="displayPrefs.compactMode" color="primary"></mat-slide-toggle>
          </div>
          <mat-divider></mat-divider>
          <div class="select-row">
            <div class="toggle-info">
              <div class="toggle-label">Default Landing Page</div>
              <div class="toggle-desc text-muted">Page to navigate to after login</div>
            </div>
            <mat-form-field appearance="outline" class="landing-select">
              <mat-select [(ngModel)]="displayPrefs.defaultLandingPage">
                @for (p of landingPages; track p.value) {
                  <mat-option [value]="p.value">{{ p.label }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>
        </mat-card-content>
      </mat-card>

      <!-- Save -->
      <div class="save-row">
        <button mat-stroked-button (click)="resetToDefaults()">
          <mat-icon>restart_alt</mat-icon> Reset to Defaults
        </button>
        <button mat-flat-button color="primary" (click)="save()">
          <mat-icon>save</mat-icon> Save Settings
        </button>
      </div>

      <!-- Data Management -->
      <mat-card class="settings-card danger-card">
        <mat-card-header>
          <mat-icon mat-card-avatar class="section-icon warn">delete_forever</mat-icon>
          <mat-card-title>Data Management</mat-card-title>
          <mat-card-subtitle>Development tools — resets mock data store</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <div class="toggle-row">
            <div class="toggle-info">
              <div class="toggle-label">Reset Mock Data</div>
              <div class="toggle-desc text-muted">
                Clears all saved care gap, abstraction, and notification state and reloads from static mock data.
              </div>
            </div>
            <button mat-stroked-button color="warn" (click)="resetData()">
              <mat-icon>restart_alt</mat-icon> Reset
            </button>
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .settings-page { max-width: 760px; }

    .settings-header {
      margin-bottom: 24px;
      h1 { margin: 0; font-size: 1.75rem; font-weight: 700; color: #005F6B; }
      p  { margin: 4px 0 0; }
    }

    .settings-card {
      margin-bottom: 20px;

      mat-card-content { padding-top: 8px; }
    }

    .section-icon {
      color: #005F6B;
      background: #E0F7FA;
      border-radius: 50%;
      padding: 6px;
      font-size: 20px;
      width: 36px;
      height: 36px;

      &.warn { color: #C62828; background: #FFEBEE; }
    }

    .toggle-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 0;
      gap: 16px;
    }

    .select-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 0;
      gap: 16px;
    }

    .toggle-info { flex: 1; }

    .toggle-label {
      font-weight: 500;
      font-size: 0.9rem;
      color: #37474F;
    }

    .toggle-desc {
      font-size: 0.8rem;
      margin-top: 2px;
    }

    .landing-select {
      width: 180px;
      flex-shrink: 0;
    }

    .save-row {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      margin-bottom: 32px;
    }

    .danger-card { border-left: 4px solid #E53935; }
  `],
})
export class SettingsComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly mockStore       = inject(MockDataStore);
  private readonly snack           = inject(MatSnackBar);
  private readonly dialog          = inject(MatDialog);

  readonly landingPages = LANDING_PAGES;

  // Local mutable copies — bound to form controls
  notifPrefs   = { ...this.settingsService.settings().notifications };
  displayPrefs = { ...this.settingsService.settings().display };

  save(): void {
    this.settingsService.save({
      notifications: { ...this.notifPrefs },
      display:       { ...this.displayPrefs },
    });
    this.snack.open('Settings saved.', 'Dismiss', { duration: 3000 });
  }

  resetToDefaults(): void {
    this.notifPrefs   = { careGapAlerts: true, abstractionAlerts: true, systemAnnouncements: true };
    this.displayPrefs = { defaultLandingPage: '/dashboard', compactMode: false };
    this.snack.open('Reset to defaults — click Save to apply.', 'Dismiss', { duration: 4000 });
  }

  resetData(): void {
    this.dialog.open(ConfirmDialogComponent, {
      width: '380px',
      maxWidth: '95vw',
      data: {
        title: 'Reset mock data?',
        message: 'All local changes will be discarded. This cannot be undone.',
        confirmLabel: 'Reset',
        destructive: true,
      },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.mockStore.reset();
      localStorage.removeItem('mm_notifications_read');
      this.snack.open('Mock data reset. Reload the page to see fresh data.', 'Dismiss', { duration: 5000 });
    });
  }
}
