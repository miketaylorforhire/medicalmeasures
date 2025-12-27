import { Injectable, computed, effect, signal, inject } from '@angular/core';
import { AppNotification } from '../models/notification.model';
import { MockDataStore } from '../mock/mock-data-store.service';
import { SettingsService } from './settings.service';
import { AuthService } from '../auth/auth.service';

const READ_KEY = (userId: string) => `mm_notifications_read_${userId}`;

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly store    = inject(MockDataStore);
  private readonly settings = inject(SettingsService);
  private readonly auth     = inject(AuthService);

  private readonly readIds = signal<Set<string>>(this.loadReadIds());
  private readonly raw: AppNotification[] = this.build();

  constructor() {
    // Re-load read state whenever the logged-in user changes (login/logout/switch)
    effect(() => {
      const userId = this.auth.currentUser()?.id ?? 'guest';
      try {
        const stored = localStorage.getItem(READ_KEY(userId));
        this.readIds.set(stored ? new Set<string>(JSON.parse(stored)) : new Set());
      } catch {
        this.readIds.set(new Set());
      }
    }, { allowSignalWrites: true });
  }

  readonly notifications = computed(() => {
    const read  = this.readIds();
    const prefs = this.settings.settings().notifications;
    const role  = this.auth.role();
    return this.raw
      .map(n => ({ ...n, read: read.has(n.id) }))
      .filter(n => {
        if (n.roles && role && !n.roles.includes(role))              return false;
        if (n.type === 'care_gap'    && !prefs.careGapAlerts)        return false;
        if (n.type === 'abstraction' && !prefs.abstractionAlerts)    return false;
        if (n.type === 'system'      && !prefs.systemAnnouncements)  return false;
        return true;
      });
  });

  readonly unreadCount = computed(() => this.notifications().filter(n => !n.read).length);

  markRead(id: string): void {
    const s = new Set(this.readIds());
    s.add(id);
    this.readIds.set(s);
    localStorage.setItem(this.readKey(), JSON.stringify([...s]));
  }

  markAllRead(): void {
    const s = new Set(this.notifications().map(n => n.id));
    this.readIds.set(s);
    localStorage.setItem(this.readKey(), JSON.stringify([...s]));
  }

  private readKey(): string {
    return READ_KEY(this.auth.currentUser()?.id ?? 'guest');
  }

  private loadReadIds(): Set<string> {
    try {
      // auth signal not yet available at construction time — key resolved later via readKey()
      const userId = localStorage.getItem('mm_user')
        ? (JSON.parse(localStorage.getItem('mm_user')!) as { id: string }).id
        : 'guest';
      const raw = localStorage.getItem(READ_KEY(userId));
      return raw ? new Set<string>(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  }

  private build(): AppNotification[] {
    const now      = Date.now();
    const sevenDays = 7 * 86_400_000;
    const items: AppNotification[] = [];

    // ── Static system notifications ──────────────────────────────────────────
    // Only roles involved in HEDIS submission/oversight see deadline/update notices
    items.push({
      id: 'sys-001', type: 'system', severity: 'warning',
      roles: ['admin', 'quality_analyst', 'auditor'],
      title: 'HEDIS 2026 Submission Deadline',
      message: 'Annual submission deadline is November 15, 2026. Ensure all reports are finalized.',
      timestamp: new Date('2026-10-01'), read: false, link: '/reports',
    });
    items.push({
      id: 'sys-002', type: 'system', severity: 'info',
      roles: ['admin', 'quality_analyst', 'auditor'],
      title: 'NCQA Technical Update Available',
      message: 'NCQA released technical updates for BCS and CDC measures. Review before final submission.',
      timestamp: new Date('2026-03-15'), read: false, link: '/help',
    });

    // ── High-priority care gaps due soon or overdue ──────────────────────────
    // Dates may be strings when rehydrated from localStorage, so always coerce.
    this.store.careGaps
      .filter(g =>
        g.priority === 'high' &&
        (g.status === 'open' || g.status === 'in_progress') &&
        g.dueDate != null &&
        new Date(g.dueDate).getTime() < now + sevenDays
      )
      .slice(0, 5)
      .forEach(g => {
        const overdue = new Date(g.dueDate!).getTime() < now;
        items.push({
          id: `cg-${g.id}`, type: 'care_gap', severity: overdue ? 'urgent' : 'warning',
          roles: ['admin', 'quality_analyst', 'provider', 'auditor'],
          title: overdue ? 'Overdue Care Gap' : 'Care Gap Due Soon',
          message: `${g.memberName} — ${g.measureName} is ${overdue ? 'overdue' : 'due within 7 days'}.`,
          timestamp: new Date(g.lastActivity ?? new Date()), read: false, link: `/care-gaps/${g.id}`,
        });
      });

    // ── Abstractions needing review ──────────────────────────────────────────
    // QA task — abstractors submitted these and are waiting; only QA/admin/auditor act on them
    this.store.abstractions
      .filter(a => a.status === 'needs_review')
      .slice(0, 3)
      .forEach(a => items.push({
        id: `ab-review-${a.id}`, type: 'abstraction', severity: 'warning',
        roles: ['admin', 'quality_analyst', 'auditor'],
        title: 'Abstraction Needs Review',
        message: `${a.memberName} — ${a.measureName} is awaiting QA review.`,
        timestamp: new Date(a.recordDate), read: false, link: `/abstraction/${a.id}`,
      }));

    // ── Rejected abstractions ────────────────────────────────────────────────
    // Abstractor needs to fix their work; QA/admin also stay informed
    this.store.abstractions
      .filter(a => a.status === 'rejected')
      .slice(0, 3)
      .forEach(a => items.push({
        id: `ab-reject-${a.id}`, type: 'abstraction', severity: 'urgent',
        roles: ['admin', 'quality_analyst', 'abstractor'],
        title: 'Abstraction Rejected',
        message: `${a.memberName} — ${a.measureName} was rejected and needs correction.`,
        timestamp: new Date(a.recordDate), read: false, link: `/abstraction/${a.id}`,
      }));

    // Sort newest first
    return items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }
}
