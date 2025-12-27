import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { NotificationService } from '../../core/services/notification.service';
import { AppNotification } from '../../core/models/notification.model';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    EmptyStateComponent,
  ],
  template: `
    <div class="notifications-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Notifications</h1>
          <p class="page-subtitle">
            {{ unreadCount() }} unread of {{ total() }} total
          </p>
        </div>
        <div class="page-header-actions">
          @if (unreadCount() > 0) {
            <button mat-stroked-button (click)="markAllRead()">
              <mat-icon>done_all</mat-icon> Mark all read
            </button>
          }
        </div>
      </div>

      <mat-card class="filter-card">
        <mat-card-content>
          <div class="filters">
            <mat-form-field appearance="outline">
              <mat-label>Search</mat-label>
              <input matInput [(ngModel)]="search" placeholder="Title or message">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Severity</mat-label>
              <mat-select [(ngModel)]="severityFilter">
                <mat-option value="">All</mat-option>
                <mat-option value="urgent">Urgent</mat-option>
                <mat-option value="warning">Warning</mat-option>
                <mat-option value="info">Info</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Read State</mat-label>
              <mat-select [(ngModel)]="readFilter">
                <mat-option value="">All</mat-option>
                <mat-option value="unread">Unread only</mat-option>
                <mat-option value="read">Read only</mat-option>
              </mat-select>
            </mat-form-field>
          </div>
        </mat-card-content>
      </mat-card>

      @if (filtered().length === 0) {
        <mat-card>
          <mat-card-content>
            <app-empty-state
              icon="notifications_off"
              title="No notifications match"
              message="Try clearing your filters or check back later.">
            </app-empty-state>
          </mat-card-content>
        </mat-card>
      } @else {
        <div class="notif-list">
          @for (n of filtered(); track n.id) {
            <mat-card class="notif-row" [class.unread]="!n.read" (click)="openNotif(n)">
              <mat-card-content>
                <div class="row-inner">
                  <div class="icon-wrap" [ngClass]="n.severity">
                    <mat-icon>{{ iconFor(n.severity) }}</mat-icon>
                  </div>
                  <div class="body">
                    <div class="title-row">
                      <div class="title">{{ n.title }}</div>
                      @if (!n.read) { <span class="unread-dot"></span> }
                    </div>
                    <div class="message">{{ n.message }}</div>
                    <div class="meta">{{ n.timestamp | date:'MMM d, y · h:mm a' }}</div>
                  </div>
                </div>
              </mat-card-content>
            </mat-card>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .notifications-page { max-width: 860px; }

    .filter-card { margin-bottom: 16px; }
    .filters { display: flex; gap: 12px; flex-wrap: wrap; }
    .filters mat-form-field { flex: 1; min-width: 180px; }

    .notif-list { display: flex; flex-direction: column; gap: 10px; }

    .notif-row {
      cursor: pointer;
      transition: box-shadow 0.15s, border-color 0.15s;
      border-left: 3px solid transparent;

      &:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
      &.unread { border-left-color: #00838F; background: #F7FBFC; }
    }

    .row-inner { display: flex; align-items: flex-start; gap: 14px; }

    .icon-wrap {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      mat-icon { font-size: 20px; width: 20px; height: 20px; }

      &.urgent  { background: #FFEBEE; color: #C62828; }
      &.warning { background: #FFF3E0; color: #E65100; }
      &.info    { background: #E3F2FD; color: #1565C0; }
    }

    .body { flex: 1; min-width: 0; }

    .title-row {
      display: flex;
      align-items: center;
      gap: 8px;

      .title { font-size: 0.95rem; font-weight: 600; color: #005F6B; }
      .unread-dot {
        width: 8px; height: 8px; border-radius: 50%;
        background: #00838F; box-shadow: 0 0 0 3px #B2EBF2;
      }
    }

    .message { font-size: 0.85rem; color: #546E7A; margin-top: 3px; line-height: 1.5; }
    .meta { font-size: 0.72rem; color: #90A4AE; margin-top: 6px; }
  `],
})
export class NotificationsComponent {
  private readonly svc    = inject(NotificationService);
  private readonly router = inject(Router);

  search         = signal('');
  severityFilter = signal<'urgent' | 'warning' | 'info' | ''>('');
  readFilter     = signal<'read' | 'unread' | ''>('');

  notifications = this.svc.notifications;
  unreadCount   = this.svc.unreadCount;
  total         = computed(() => this.notifications().length);

  filtered = computed(() => {
    const q = this.search().toLowerCase().trim();
    const sev = this.severityFilter();
    const rd = this.readFilter();
    return this.notifications().filter(n => {
      if (sev && n.severity !== sev) return false;
      if (rd === 'read' && !n.read) return false;
      if (rd === 'unread' && n.read) return false;
      if (!q) return true;
      return n.title.toLowerCase().includes(q) || n.message.toLowerCase().includes(q);
    });
  });

  iconFor(severity: string): string {
    return severity === 'urgent' ? 'error' : severity === 'warning' ? 'warning' : 'info';
  }

  openNotif(n: AppNotification): void {
    this.svc.markRead(n.id);
    if (n.link) this.router.navigateByUrl(n.link);
  }

  markAllRead(): void {
    this.svc.markAllRead();
  }
}
