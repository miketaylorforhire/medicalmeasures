import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from '../auth/auth.service';

export type AuditAction = 'create' | 'update' | 'delete' | 'approve' | 'submit' | 'login' | 'logout';
export type AuditEntity = 'report' | 'measure' | 'care_gap' | 'abstraction' | 'user' | 'auth';

export interface AuditEntry {
  id: string;
  timestamp: Date;
  userId: string;
  userName: string;
  action: AuditAction;
  entity: AuditEntity;
  entityId: string;
  entityLabel?: string;
  details?: string;
}

const STORAGE_KEY = 'mm_audit_log';
const MAX_ENTRIES = 500;

@Injectable({ providedIn: 'root' })
export class AuditLogService {
  private readonly auth = inject(AuthService);

  readonly entries = signal<AuditEntry[]>(this.load());

  private load(): AuditEntry[] {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return this.seed();
    try {
      return JSON.parse(raw).map((e: AuditEntry) => ({ ...e, timestamp: new Date(e.timestamp) }));
    } catch {
      return this.seed();
    }
  }

  private seed(): AuditEntry[] {
    const now = Date.now();
    return [
      { id: 'a1', timestamp: new Date(now - 1000 * 60 * 30),     userId: 'u1', userName: 'Linda Park',  action: 'approve', entity: 'report',      entityId: 'r101',   entityLabel: 'HEDIS 2025 Final Report' },
      { id: 'a2', timestamp: new Date(now - 1000 * 60 * 60 * 2), userId: 'u2', userName: 'Sarah Chen',  action: 'update',  entity: 'measure',     entityId: 'CBP',    entityLabel: 'Controlling High Blood Pressure', details: 'Updated numerator from 1800 to 1820' },
      { id: 'a3', timestamp: new Date(now - 1000 * 60 * 60 * 5), userId: 'u3', userName: 'Marcus Webb', action: 'submit',  entity: 'abstraction', entityId: 'ab-042' },
      { id: 'a4', timestamp: new Date(now - 1000 * 60 * 60 * 8), userId: 'u1', userName: 'Linda Park',  action: 'create',  entity: 'report',      entityId: 'r102',   entityLabel: 'HEDIS 2026 Final Report' },
      { id: 'a5', timestamp: new Date(now - 1000 * 60 * 60 * 24),userId: 'u2', userName: 'Sarah Chen',  action: 'update',  entity: 'care_gap',    entityId: 'cg-017', details: 'Status changed to closed' },
    ];
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.entries().slice(0, MAX_ENTRIES)));
    } catch { /* quota */ }
  }

  log(action: AuditAction, entity: AuditEntity, entityId: string, opts: { entityLabel?: string; details?: string } = {}): void {
    const user = this.auth.currentUser();
    const entry: AuditEntry = {
      id: 'a' + Date.now().toString(36),
      timestamp: new Date(),
      userId: user?.id ?? 'anonymous',
      userName: user?.name ?? 'Anonymous',
      action,
      entity,
      entityId,
      entityLabel: opts.entityLabel,
      details: opts.details,
    };
    this.entries.update(list => [entry, ...list].slice(0, MAX_ENTRIES));
    this.persist();
  }

  clear(): void {
    this.entries.set([]);
    localStorage.removeItem(STORAGE_KEY);
  }
}
