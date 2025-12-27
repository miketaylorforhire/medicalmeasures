import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { HedisService } from '../../../core/services/hedis.service';
import { HedisMeasure } from '../../../core/models/hedis-measure.model';
import { Member } from '../../../core/models/member.model';
import { AuditLogService } from '../../../core/services/audit-log.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

export type ChaseStatus = 'pending' | 'requested' | 'received' | 'abstracted' | 'unable_to_contact';

interface ChaseItem {
  member: Member;
  status: ChaseStatus;
  assignedTo?: string;
  lastContact?: Date;
  notes?: string;
}

const STATUS_LABELS: Record<ChaseStatus, string> = {
  pending:           'Pending',
  requested:         'Records Requested',
  received:          'Records Received',
  abstracted:        'Abstracted',
  unable_to_contact: 'Unable to Contact',
};

@Component({
  selector: 'app-chase-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule, MatTableModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatProgressSpinnerModule, MatChipsModule,
  ],
  template: `
    <div class="chase-page">
      <div class="back-nav">
        <button mat-button [routerLink]="['/measures', measureId]">
          <mat-icon>arrow_back</mat-icon> Measure Detail
        </button>
      </div>

      @if (loading()) {
        <div class="spinner-center"><mat-spinner></mat-spinner></div>
      } @else if (measure()) {
        <div class="page-header">
          <div>
            <h1 class="page-title">Hybrid Chase List — {{ measure()!.measureId }}</h1>
            <p class="page-subtitle">{{ measure()!.name }}</p>
          </div>
          <div class="page-header-actions">
            <button mat-stroked-button (click)="exportCsv()">
              <mat-icon>download</mat-icon> Export
            </button>
            <button mat-raised-button color="primary" (click)="regenerateSample()">
              <mat-icon>shuffle</mat-icon> Regenerate Sample
            </button>
          </div>
        </div>

        <div class="summary-row">
          <div class="summary-card">
            <div class="sum-val">{{ sampleSize() }}</div>
            <div class="sum-lbl">Sample Size</div>
          </div>
          <div class="summary-card">
            <div class="sum-val">{{ hitCount() }}</div>
            <div class="sum-lbl">Administrative Hits</div>
          </div>
          <div class="summary-card">
            <div class="sum-val">{{ chaseNeeded() }}</div>
            <div class="sum-lbl">Chase Required</div>
          </div>
          <div class="summary-card highlight">
            <div class="sum-val">{{ completionPct() }}%</div>
            <div class="sum-lbl">Chase Progress</div>
          </div>
        </div>

        <mat-card class="filter-card">
          <mat-card-content>
            <div class="filters">
              <mat-form-field appearance="outline">
                <mat-label>Search</mat-label>
                <input matInput [(ngModel)]="search" placeholder="Name or member ID">
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Status</mat-label>
                <mat-select [(ngModel)]="statusFilter">
                  <mat-option value="">All</mat-option>
                  <mat-option value="pending">Pending</mat-option>
                  <mat-option value="requested">Records Requested</mat-option>
                  <mat-option value="received">Records Received</mat-option>
                  <mat-option value="abstracted">Abstracted</mat-option>
                  <mat-option value="unable_to_contact">Unable to Contact</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-content class="p-0">
            <table mat-table [dataSource]="filtered()" aria-label="Chase list">
              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef>Member</th>
                <td mat-cell *matCellDef="let row">
                  <div class="member-cell">
                    <a [routerLink]="['/members', row.member.id]" class="member-link">
                      {{ row.member.firstName }} {{ row.member.lastName }}
                    </a>
                    <div class="member-id">{{ row.member.memberId }}</div>
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="dob">
                <th mat-header-cell *matHeaderCellDef>DOB</th>
                <td mat-cell *matCellDef="let row">{{ row.member.dateOfBirth | date:'MM/dd/yyyy' }}</td>
              </ng-container>
              <ng-container matColumnDef="provider">
                <th mat-header-cell *matHeaderCellDef>Provider</th>
                <td mat-cell *matCellDef="let row">{{ row.member.providerName || '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Status</th>
                <td mat-cell *matCellDef="let row">
                  <span class="chase-chip" [ngClass]="row.status">{{ statusLabel(row.status) }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="lastContact">
                <th mat-header-cell *matHeaderCellDef>Last Contact</th>
                <td mat-cell *matCellDef="let row">{{ row.lastContact ? (row.lastContact | date:'MM/dd/yyyy') : '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let row">
                  <button mat-icon-button (click)="advance(row)" aria-label="Advance status">
                    <mat-icon>arrow_forward</mat-icon>
                  </button>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="cols"></tr>
              <tr mat-row *matRowDef="let r; columns: cols"></tr>

              <tr class="mat-row" *matNoDataRow>
                <td class="mat-cell no-data-cell" [attr.colspan]="cols.length">No members match.</td>
              </tr>
            </table>
          </mat-card-content>
        </mat-card>
      }
    </div>
  `,
  styles: [`
    .back-nav { margin-bottom: 12px; }
    .spinner-center { display: flex; justify-content: center; padding: 48px; }

    .summary-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 16px;
    }
    .summary-card {
      background: #fff;
      border-radius: 8px;
      padding: 16px;
      text-align: center;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
      &.highlight { border-left: 4px solid #005F6B; }
    }
    .sum-val { font-size: 1.6rem; font-weight: 700; color: #005F6B; }
    .sum-lbl { font-size: 0.75rem; color: #78909C; margin-top: 2px; }

    .filter-card { margin-bottom: 16px; }
    .filters { display: flex; gap: 12px; flex-wrap: wrap; }
    .filters mat-form-field { flex: 1; min-width: 200px; }

    .member-cell .member-link { color: #005F6B; text-decoration: none; font-weight: 500; }
    .member-cell .member-link:hover { text-decoration: underline; }
    .member-id { font-size: 0.72rem; color: #90A4AE; font-family: monospace; }

    .chase-chip {
      display: inline-flex;
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 0.72rem;
      font-weight: 600;

      &.pending           { background: #ECEFF1; color: #455A64; }
      &.requested         { background: #FFF8E1; color: #E65100; }
      &.received          { background: #E3F2FD; color: #1565C0; }
      &.abstracted        { background: #E8F5E9; color: #2E7D32; }
      &.unable_to_contact { background: #FFEBEE; color: #C62828; }
    }

    .no-data-cell { padding: 24px 16px; color: #78909c; font-size: 0.9rem; text-align: center; }

    @media (max-width: 700px) {
      .summary-row { grid-template-columns: repeat(2, 1fr); }
    }
  `],
})
export class ChaseListComponent implements OnInit {
  private readonly route    = inject(ActivatedRoute);
  private readonly hedis    = inject(HedisService);
  private readonly snack    = inject(MatSnackBar);
  private readonly auditLog = inject(AuditLogService);
  private readonly dialog   = inject(MatDialog);

  measureId = '';
  measure  = signal<HedisMeasure | null>(null);
  loading  = signal(true);
  items    = signal<ChaseItem[]>([]);

  search       = signal('');
  statusFilter = signal<ChaseStatus | ''>('');

  cols = ['name', 'dob', 'provider', 'status', 'lastContact', 'actions'];

  sampleSize = computed(() => this.items().length);
  hitCount = computed(() => this.items().filter(i => i.status === 'abstracted' && !i.assignedTo).length);
  chaseNeeded = computed(() => this.items().filter(i => i.status !== 'abstracted').length);
  completionPct = computed(() => {
    const total = this.sampleSize();
    if (!total) return 0;
    return Math.round((this.items().filter(i => i.status === 'abstracted').length / total) * 100);
  });

  filtered = computed(() => {
    const q = this.search().toLowerCase().trim();
    const s = this.statusFilter();
    return this.items().filter(i => {
      if (s && i.status !== s) return false;
      if (!q) return true;
      const full = `${i.member.firstName} ${i.member.lastName} ${i.member.memberId}`.toLowerCase();
      return full.includes(q);
    });
  });

  statusLabel(s: ChaseStatus): string { return STATUS_LABELS[s]; }

  ngOnInit(): void {
    this.measureId = this.route.snapshot.paramMap.get('measureId')!;
    this.hedis.getMeasure(this.measureId).subscribe({
      next: m => {
        this.measure.set(m);
        this.loadSample();
      },
      error: () => this.loading.set(false),
    });
  }

  private loadSample(): void {
    this.hedis.getMeasureMembers(this.measureId).subscribe({
      next: res => {
        const sampled = this.selectSample(res.data, 411);
        this.items.set(sampled.map((member, i) => ({
          member,
          status: this.randomInitialStatus(i),
          lastContact: i % 3 === 0 ? new Date(Date.now() - i * 86400000) : undefined,
        })));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private selectSample(members: Member[], size: number): Member[] {
    const pool = [...members];
    const picked: Member[] = [];
    const target = Math.min(size, pool.length);
    for (let i = 0; i < target; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }
    return picked;
  }

  private randomInitialStatus(i: number): ChaseStatus {
    const order: ChaseStatus[] = ['abstracted', 'abstracted', 'received', 'requested', 'pending', 'unable_to_contact'];
    return order[i % order.length];
  }

  advance(row: ChaseItem): void {
    const flow: ChaseStatus[] = ['pending', 'requested', 'received', 'abstracted'];
    const idx = flow.indexOf(row.status);
    const next = idx === -1 || idx === flow.length - 1 ? row.status : flow[idx + 1];
    this.items.update(list => list.map(x => x.member.id === row.member.id ? { ...x, status: next, lastContact: new Date() } : x));
    this.auditLog.log('update', 'abstraction', row.member.id, {
      entityLabel: `${row.member.firstName} ${row.member.lastName}`,
      details: `Chase status → ${STATUS_LABELS[next]}`,
    });
  }

  regenerateSample(): void {
    this.dialog.open(ConfirmDialogComponent, {
      width: '380px',
      maxWidth: '95vw',
      data: {
        title: 'Regenerate sample?',
        message: 'Current chase progress will be lost.',
        confirmLabel: 'Regenerate',
        destructive: true,
      },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.loading.set(true);
      this.loadSample();
      this.snack.open('Sample regenerated', 'OK', { duration: 2500 });
      this.auditLog.log('update', 'measure', this.measureId, { entityLabel: this.measure()?.name, details: 'Hybrid sample regenerated' });
    });
  }

  exportCsv(): void {
    const rows = this.filtered();
    const header = ['Member ID', 'Name', 'DOB', 'Provider', 'Status', 'Last Contact'];
    const csv = [
      header.join(','),
      ...rows.map(r => [
        r.member.memberId,
        `"${r.member.firstName} ${r.member.lastName}"`,
        new Date(r.member.dateOfBirth).toLocaleDateString(),
        `"${r.member.providerName ?? ''}"`,
        r.status,
        r.lastContact ? r.lastContact.toISOString() : '',
      ].join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chase-list-${this.measureId}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
