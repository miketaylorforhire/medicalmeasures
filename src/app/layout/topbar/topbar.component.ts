import { Component, ElementRef, HostListener, computed, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { AppNotification } from '../../core/models/notification.model';
import { GlobalSearchComponent } from '../../shared/components/global-search/global-search.component';
import { ShortcutsDialogComponent } from '../../shared/components/shortcuts-dialog/shortcuts-dialog.component';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [
    CommonModule, RouterModule,
    MatIconModule, MatButtonModule, MatMenuModule,
    MatBadgeModule, MatDividerModule, MatTooltipModule,
  ],
  template: `
    <div class="topbar-inner">
      <!-- Toggle + Logo -->
      <div class="topbar-left">
        <button mat-icon-button (click)="toggleSidebar.emit()" class="menu-btn" aria-label="Toggle sidebar">
          <mat-icon>menu</mat-icon>
        </button>
        <a class="logo-text" routerLink="/dashboard">MedicalMeasures</a>
      </div>

      <div class="flex-spacer"></div>

      <!-- Search -->
      <button class="search-btn" (click)="openSearch()" [matTooltip]="'Search (' + shortcutLabel + ')'" aria-label="Search">
        <mat-icon>search</mat-icon>
        <span class="search-hint">Search <kbd>{{ shortcutLabel }}</kbd></span>
      </button>

      <!-- Right actions -->
      <div class="topbar-right">

        <!-- Notification Bell + Custom Dropdown -->
        <div class="notif-wrapper">
          <button class="bell-btn" (click)="toggleNotif()" aria-label="Notifications">
            <mat-icon
              [matBadge]="notifService.unreadCount()"
              [matBadgeHidden]="notifService.unreadCount() === 0"
              matBadgeColor="warn"
              matBadgeSize="small">
              notifications
            </mat-icon>
          </button>

          @if (notifOpen()) {
            <div class="notif-panel">
              <!-- Header -->
              <div class="np-header">
                <div class="np-title-row">
                  <span class="np-title">Notifications</span>
                  @if (notifService.unreadCount() > 0) {
                    <span class="np-count-badge">{{ notifService.unreadCount() }}</span>
                  }
                </div>
                <button class="np-mark-all" (click)="notifService.markAllRead()">
                  Mark all read
                </button>
              </div>

              <!-- Items -->
              <div class="np-list">
                @for (n of unreadNotifs(); track n.id) {
                  <div class="np-item" [class.is-unread]="!n.read" (click)="onNotifClick(n)">
                    <div class="np-icon-wrap" [ngClass]="n.severity">
                      <mat-icon>{{ n.severity === 'urgent' ? 'error' : n.severity === 'warning' ? 'warning' : 'info' }}</mat-icon>
                    </div>
                    <div class="np-text">
                      <div class="np-item-title">{{ n.title }}</div>
                      <div class="np-item-msg">{{ n.message }}</div>
                      <div class="np-item-time">{{ n.timestamp | date:'MMM d · h:mm a' }}</div>
                    </div>
                    @if (!n.read) {
                      <span class="np-dot"></span>
                    }
                  </div>
                } @empty {
                  <div class="np-empty">
                    <mat-icon class="np-empty-icon">done_all</mat-icon>
                    <div class="np-empty-title">You're all caught up!</div>
                    <div class="np-empty-sub">No new notifications</div>
                  </div>
                }
              </div>
              <a class="np-view-all" routerLink="/notifications" (click)="notifOpen.set(false)">
                View all notifications
                <mat-icon>arrow_forward</mat-icon>
              </a>
            </div>
          }
        </div>

        <!-- User Menu -->
        <div class="user-wrapper">
          <button class="user-btn" (click)="toggleUser()">
            <mat-icon>account_circle</mat-icon>
            <span class="user-name">{{ user()?.name ?? 'User' }}</span>
            <mat-icon>arrow_drop_down</mat-icon>
          </button>

          @if (userOpen()) {
            <div class="user-panel" (click)="$event.stopPropagation()">
              <div class="np-header">
                <div class="np-title-row">
                  <span class="np-title">{{ user()?.name ?? 'User' }}</span>
                </div>
              </div>
              <div class="np-list">
                <a class="np-action-item" routerLink="/profile" (click)="userOpen.set(false)">
                  <div class="np-icon-wrap info"><mat-icon>person</mat-icon></div>
                  <span>Profile</span>
                </a>
                @if (auth.role() === 'admin') {
                  <a class="np-action-item" routerLink="/settings" (click)="userOpen.set(false)">
                    <div class="np-icon-wrap info"><mat-icon>settings</mat-icon></div>
                    <span>Settings</span>
                  </a>
                }
                <div class="user-panel-divider"></div>
                <button class="np-action-item" (click)="auth.logout(); userOpen.set(false)">
                  <div class="np-icon-wrap info"><mat-icon>logout</mat-icon></div>
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: flex; height: 100%; width: 100%; position: relative; }

    .topbar-inner {
      flex: 1;
      display: flex;
      align-items: center;
      padding: 0 8px;
      background: #005F6B;
      color: #fff;
    }

    .topbar-left {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .logo-text {
      font-size: 1.4rem;
      font-weight: 700;
      letter-spacing: -0.3px;
      color: #fff;
      text-shadow: 0 1px 2px rgba(0,0,0,0.15);
      text-decoration: none;
      cursor: pointer;
      &:hover { opacity: 0.85; }
    }

    .menu-btn { color: #fff; }

    .search-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(255,255,255,0.12);
      border: 1px solid rgba(255,255,255,0.2);
      border-radius: 6px;
      color: #fff;
      cursor: pointer;
      padding: 6px 12px;
      font-family: Roboto, sans-serif;
      font-size: 0.85rem;
      transition: background 0.15s;
      &:hover { background: rgba(255,255,255,0.18); }

      mat-icon { font-size: 18px; width: 18px; height: 18px; }

      kbd {
        background: rgba(255,255,255,0.2);
        padding: 1px 6px;
        border-radius: 3px;
        font-size: 0.7rem;
        font-family: monospace;
        margin-left: 4px;
      }
    }

    @media (max-width: 700px) {
      .search-btn .search-hint { display: none; }
    }

    .topbar-right {
      display: flex;
      align-items: center;
      gap: 4px;
      color: #fff;
      button { color: #fff; }
    }

    .user-name {
      @media (max-width: 600px) { display: none; }
    }

    .flex-spacer { flex: 1; }

    /* ── User menu wrapper ── */
    .user-wrapper {
      position: static;
    }

    .user-btn {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 0.85rem;
      background: none;
      border: none;
      cursor: pointer;
      color: #fff;
      font-family: Roboto, sans-serif;
      padding: 6px 8px;
      border-radius: 4px;
      &:hover { background: rgba(255,255,255,0.1); }
    }

    .user-panel {
      position: absolute;
      top: 100%;
      right: 8px;
      width: 240px;
      max-width: calc(100% - 16px);
      background: #fff;
      border-radius: 8px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.15);
      z-index: 1000;
      overflow: hidden;
      color: #212121;
    }

    .np-action-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 13px 16px;
      font-size: 0.88rem;
      color: #37474F !important;
      font-family: Roboto, sans-serif;
      text-decoration: none;
      background: none;
      border: none;
      cursor: pointer;
      width: 100%;
      transition: background 0.12s;
      &:hover { background: #EDF3FF; }
    }

    .user-panel-divider {
      height: 1px;
      background: #ECEFF1;
      margin: 4px 0;
    }

    /* ── Notification wrapper ── */
    .notif-wrapper {
      position: static;
      display: flex;
      align-items: center;
    }

    .bell-btn {
      color: #fff;
      background: none;
      border: none;
      cursor: pointer;
      padding: 6px 8px;
      border-radius: 4px;
      display: flex;
      align-items: center;
      &:hover { background: rgba(255,255,255,0.1); }
    }

    .notif-panel {
      position: absolute;
      top: 100%;
      right: 8px;
      width: 380px;
      max-width: calc(100% - 16px);
      background: #fff;
      border-radius: 8px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.15);
      z-index: 1000;
      color: #212121;
    }


    /* Header */
    .np-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px 12px;
      border-bottom: 1px solid #ECEFF1;
      background: #fff;
    }

    .np-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .np-title {
      font-size: 1rem;
      font-weight: 700;
      color: #005F6B;
    }

    .np-count-badge {
      background: #007C91;
      color: #fff;
      font-size: 0.68rem;
      font-weight: 700;
      min-width: 20px;
      height: 20px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0 6px;
    }

    .np-mark-all {
      background: none;
      border: 1px solid #B2EBF2;
      cursor: pointer;
      font-size: 0.75rem;
      font-family: Roboto, sans-serif;
      font-weight: 500;
      color: #00838F !important;
      padding: 4px 10px;
      border-radius: 12px;
      transition: all 0.15s;
      &:hover { background: #E0F7FA; border-color: #005F6B; }
    }

    .np-list { padding: 8px 0; }

    .np-view-all {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 12px 16px;
      font-size: 0.85rem;
      font-weight: 600;
      color: #005F6B;
      text-decoration: none;
      border-top: 1px solid #ECEFF1;
      background: #FAFAFA;
      transition: background 0.12s;

      &:hover { background: #F0F4F5; }

      mat-icon { font-size: 16px; width: 16px; height: 16px; }
    }

    .np-item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 13px 16px;
      cursor: pointer;
      border-bottom: 1px solid #ECEFF1;
      transition: background 0.12s;
      background: #fff;

      &:last-child { border-bottom: none; }
      &.is-unread { background: #F7FAFF; }
      &:hover { background: #EDF3FF; }
    }

    .np-icon-wrap {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      mat-icon { font-size: 19px; width: 19px; height: 19px; }

      &.urgent  { background: #FFEBEE; color: #C62828; }
      &.warning { background: #FFF3E0; color: #E65100; }
      &.info    { background: #E3F2FD; color: #1565C0; }
    }

    .np-text { flex: 1; min-width: 0; }

    .np-item-title {
      font-size: 0.84rem;
      font-weight: 600;
      color: #005F6B;
      line-height: 1.35;
    }

    .np-item-msg {
      font-size: 0.78rem;
      color: #546E7A;
      margin-top: 3px;
      line-height: 1.5;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .np-item-time {
      font-size: 0.7rem;
      color: #90A4AE;
      margin-top: 5px;
    }

    .np-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #007C91;
      flex-shrink: 0;
      margin-top: 5px;
      box-shadow: 0 0 0 3px #B2EBF2;
    }

    .np-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 40px 24px;
      text-align: center;

      .np-empty-icon { font-size: 40px; width: 40px; height: 40px; color: #00838F; margin-bottom: 12px; }
      .np-empty-title { font-size: 0.95rem; font-weight: 600; color: #37474F; margin-bottom: 4px; }
      .np-empty-sub { font-size: 0.8rem; color: #90A4AE; }
    }
  `],
})
export class TopbarComponent {
  readonly auth         = inject(AuthService);
  readonly notifService = inject(NotificationService);
  private readonly router  = inject(Router);
  private readonly elRef   = inject(ElementRef);
  private readonly dialog  = inject(MatDialog);

  readonly shortcutLabel = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';

  @HostListener('document:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.openSearch();
      return;
    }
    // '?' shows keyboard shortcuts — ignore if user is typing in an input
    if (e.key === '?' && !this.isTypingTarget(e.target)) {
      e.preventDefault();
      this.openShortcuts();
    }
  }

  private isTypingTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
  }

  openShortcuts(): void {
    this.dialog.open(ShortcutsDialogComponent, {
      width: '420px',
      autoFocus: false,
    });
  }

  openSearch(): void {
    this.dialog.open(GlobalSearchComponent, {
      width: '600px',
      maxWidth: '92vw',
      panelClass: 'global-search-panel',
      autoFocus: false,
    });
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    if (!this.elRef.nativeElement.contains(e.target)) {
      this.notifOpen.set(false);
      this.userOpen.set(false);
    }
  }

  toggleSidebar = output<void>();
  user = this.auth.currentUser;
  notifOpen = signal(false);
  userOpen  = signal(false);

  readonly unreadNotifs = computed(() =>
    this.notifService.notifications().filter(n => !n.read).slice(0, 5)
  );

  toggleNotif(): void {
    this.notifOpen.update(v => !v);
    this.userOpen.set(false);
  }

  toggleUser(): void {
    this.userOpen.update(v => !v);
    this.notifOpen.set(false);
  }

  onNotifClick(n: AppNotification): void {
    this.notifService.markRead(n.id);
    this.notifOpen.set(false);
    if (n.link) this.router.navigateByUrl(n.link);
  }
}
