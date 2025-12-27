import { Component, inject, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AuditLogService, AuditEntry, AuditAction, AuditEntity } from '../../../core/services/audit-log.service';

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule, MatTableModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
  ],
  template: `
    <div class="audit-page">
      <div class="back-nav">
        <button mat-button routerLink="/settings">
          <mat-icon>arrow_back</mat-icon> Settings
        </button>
      </div>

      <div class="page-header">
        <div>
          <h1 class="page-title">Audit Log</h1>
          <p class="page-subtitle">Track who did what and when</p>
        </div>
        <div class="page-header-actions">
          <button mat-stroked-button (click)="exportCsv()">
            <mat-icon>download</mat-icon> Export CSV
          </button>
        </div>
      </div>

      <mat-card class="filter-card">
        <mat-card-content>
          <div class="filters">
            <mat-form-field appearance="outline">
              <mat-label>Search</mat-label>
              <input matInput [(ngModel)]="search" placeholder="User, entity, or details">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Action</mat-label>
              <mat-select [(ngModel)]="actionFilter">
                <mat-option value="">All</mat-option>
                <mat-option value="create">Create</mat-option>
                <mat-option value="update">Update</mat-option>
                <mat-option value="delete">Delete</mat-option>
                <mat-option value="approve">Approve</mat-option>
                <mat-option value="submit">Submit</mat-option>
                <mat-option value="login">Login</mat-option>
                <mat-option value="logout">Logout</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Entity</mat-label>
              <mat-select [(ngModel)]="entityFilter">
                <mat-option value="">All</mat-option>
                <mat-option value="report">Report</mat-option>
                <mat-option value="measure">Measure</mat-option>
                <mat-option value="care_gap">Care Gap</mat-option>
                <mat-option value="abstraction">Abstraction</mat-option>
                <mat-option value="user">User</mat-option>
                <mat-option value="auth">Auth</mat-option>
              </mat-select>
            </mat-form-field>
          </div>
        </mat-card-content>
      </mat-card>

      <mat-card>
        <mat-card-content class="p-0">
          <table mat-table [dataSource]="filtered()" aria-label="Audit log">
            <ng-container matColumnDef="timestamp">
              <th mat-header-cell *matHeaderCellDef>When</th>
              <td mat-cell *matCellDef="let e">{{ e.timestamp | date:'MM/dd/yyyy h:mm a' }}</td>
            </ng-container>
            <ng-container matColumnDef="userName">
              <th mat-header-cell *matHeaderCellDef>User</th>
              <td mat-cell *matCellDef="let e">{{ e.userName }}</td>
            </ng-container>
            <ng-container matColumnDef="action">
              <th mat-header-cell *matHeaderCellDef>Action</th>
              <td mat-cell *matCellDef="let e">
                <span class="action-chip" [ngClass]="e.action">{{ e.action | titlecase }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="entity">
              <th mat-header-cell *matHeaderCellDef>Entity</th>
              <td mat-cell *matCellDef="let e">{{ entityLabel(e.entity) }}</td>
            </ng-container>
            <ng-container matColumnDef="target">
              <th mat-header-cell *matHeaderCellDef>Target</th>
              <td mat-cell *matCellDef="let e">
                <div class="target">
                  <div class="target-id">{{ e.entityLabel || e.entityId }}</div>
                  @if (e.details) { <div class="target-details">{{ e.details }}</div> }
                </div>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let r; columns: cols"></tr>

            <tr class="mat-row" *matNoDataRow>
              <td class="mat-cell no-data-cell" [attr.colspan]="cols.length">No audit entries match.</td>
            </tr>
          </table>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .back-nav { margin-bottom: 12px; }
    .filter-card { margin-bottom: 16px; }
    .filters { display: flex; gap: 12px; flex-wrap: wrap; }
    .filters mat-form-field { flex: 1; min-width: 160px; }

    .action-chip {
      display: inline-flex;
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 0.72rem;
      font-weight: 600;

      &.create  { background: #E8F5E9; color: #2E7D32; }
      &.update  { background: #E3F2FD; color: #1565C0; }
      &.delete  { background: #FFEBEE; color: #C62828; }
      &.approve { background: #E0F7FA; color: #005F6B; }
      &.submit  { background: #F3E5F5; color: #6A1B9A; }
      &.login,
      &.logout  { background: #ECEFF1; color: #455A64; }
    }

    .target-id { font-weight: 500; color: #37474F; }
    .target-details { font-size: 0.75rem; color: #78909C; margin-top: 2px; }
    .no-data-cell { padding: 24px 16px; color: #78909c; font-size: 0.9rem; text-align: center; }

    ::ng-deep .mat-mdc-row:hover { background: transparent !important; cursor: default !important; }
  `],
})
export class AuditLogComponent {
  private readonly auditLog = inject(AuditLogService);

  cols = ['timestamp', 'userName', 'action', 'entity', 'target'];
  search = signal('');
  actionFilter = signal<AuditAction | ''>('');
  entityFilter = signal<AuditEntity | ''>('');

  entries = this.auditLog.entries;

  filtered = computed(() => {
    const q = this.search().toLowerCase().trim();
    const a = this.actionFilter();
    const e = this.entityFilter();
    return this.entries().filter(x => {
      if (a && x.action !== a) return false;
      if (e && x.entity !== e) return false;
      if (!q) return true;
      return (
        x.userName.toLowerCase().includes(q) ||
        x.entityId.toLowerCase().includes(q) ||
        (x.entityLabel ?? '').toLowerCase().includes(q) ||
        (x.details ?? '').toLowerCase().includes(q)
      );
    });
  });

  entityLabel(e: AuditEntity): string {
    return { report: 'Report', measure: 'Measure', care_gap: 'Care Gap', abstraction: 'Abstraction', user: 'User', auth: 'Auth' }[e] ?? e;
  }

  exportCsv(): void {
    const rows = this.filtered();
    const header = ['Timestamp', 'User', 'Action', 'Entity', 'Target', 'Details'];
    const csv = [
      header.join(','),
      ...rows.map((r: AuditEntry) => [
        r.timestamp.toISOString(),
        `"${r.userName}"`,
        r.action,
        r.entity,
        `"${r.entityLabel ?? r.entityId}"`,
        `"${(r.details ?? '').replace(/"/g, '""')}"`,
      ].join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
