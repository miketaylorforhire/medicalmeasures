import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CopyButtonComponent } from '../../shared/components/copy-button/copy-button.component';
import { MemberEditDialogComponent } from './member-edit-dialog.component';
import { MemberService } from '../../core/services/member.service';
import { AuditLogService } from '../../core/services/audit-log.service';
import { AuthService } from '../../core/auth/auth.service';
import { Member } from '../../core/models/member.model';
import { CareGap, CareGapStatus } from '../../core/models/care-gap.model';
import { AbstractionRecord, AbstractionStatus } from '../../core/models/abstraction.model';
import { ClickableRowDirective } from '../../shared/directives/clickable-row.directive';

@Component({
  selector: 'app-member-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ClickableRowDirective,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatTableModule,
    MatSortModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    CopyButtonComponent,
  ],
  template: `
    <div class="member-detail">
      <div class="back-nav">
        <button mat-button (click)="goBack()">
          <mat-icon>arrow_back</mat-icon> Back
        </button>
      </div>

      @if (loading()) {
        <div class="spinner-center"><mat-spinner></mat-spinner></div>
      } @else if (member()) {
        <!-- Header card -->
        <mat-card class="header-card mb-4">
          <mat-card-content>
            <div class="header-row">
              <div class="avatar">{{ initials() }}</div>
              <div class="header-info">
                <h1 class="member-name">{{ member()!.firstName }} {{ member()!.lastName }}</h1>
                <div class="member-id text-muted">
                  ID: {{ member()!.memberId }}
                  <app-copy-button [value]="member()!.memberId" tooltip="Copy member ID"></app-copy-button>
                </div>
                <div class="meta-chips">
                  <span class="meta-chip plan">{{ member()!.plan }}</span>
                  <span class="meta-chip gender">{{ genderLabel() }}</span>
                  @if (eligibilityActive()) {
                    <span class="meta-chip active">Eligible</span>
                  } @else {
                    <span class="meta-chip inactive">Ineligible</span>
                  }
                </div>
              </div>
              @if (member()!.riskScore !== undefined) {
                <div class="risk-block">
                  <div class="risk-val" [ngClass]="riskClass()">{{ member()!.riskScore!.toFixed(2) }}</div>
                  <div class="risk-lbl">Risk Score</div>
                </div>
              }
              @if (canEdit()) {
                <button mat-stroked-button (click)="openEdit()" class="edit-btn">
                  <mat-icon>edit</mat-icon> Edit
                </button>
              }
            </div>
          </mat-card-content>
        </mat-card>

        <!-- Demographics + Eligibility -->
        <div class="row g-3 mb-4">
          <div class="col-12 col-md-6">
            <mat-card class="h-100">
              <mat-card-header><mat-card-title>Demographics</mat-card-title></mat-card-header>
              <mat-card-content>
                <table class="info-table">
                  <tr>
                    <td class="info-label">Date of Birth</td>
                    <td>{{ member()!.dateOfBirth | date:'MMMM d, yyyy' }} ({{ age() }} yrs)</td>
                  </tr>
                  <tr>
                    <td class="info-label">Gender</td>
                    <td>{{ genderLabel() }}</td>
                  </tr>
                  <tr>
                    <td class="info-label">Plan</td>
                    <td>{{ member()!.plan }}</td>
                  </tr>
                  @if (member()!.providerName) {
                    <tr>
                      <td class="info-label">Provider</td>
                      <td>{{ member()!.providerName }}</td>
                    </tr>
                  }
                </table>
              </mat-card-content>
            </mat-card>
          </div>
          <div class="col-12 col-md-6">
            <mat-card class="h-100">
              <mat-card-header><mat-card-title>Eligibility</mat-card-title></mat-card-header>
              <mat-card-content>
                <table class="info-table">
                  <tr>
                    <td class="info-label">Start Date</td>
                    <td>{{ member()!.eligibilityStart | date:'MM/dd/yyyy' }}</td>
                  </tr>
                  <tr>
                    <td class="info-label">End Date</td>
                    <td>{{ member()!.eligibilityEnd ? (member()!.eligibilityEnd | date:'MM/dd/yyyy') : 'Active' }}</td>
                  </tr>
                  <tr>
                    <td class="info-label">Status</td>
                    <td>
                      @if (eligibilityActive()) {
                        <span class="meta-chip active">Eligible</span>
                      } @else {
                        <span class="meta-chip inactive">Termed</span>
                      }
                    </td>
                  </tr>
                  <tr>
                    <td class="info-label">Open Gaps</td>
                    <td><strong>{{ member()!.careGapCount }}</strong></td>
                  </tr>
                </table>
              </mat-card-content>
            </mat-card>
          </div>
        </div>

        <!-- Tabs -->
        <mat-tab-group>
          <mat-tab [label]="'Care Gaps (' + careGaps().length + ')'">
            @if (loadingGaps()) {
              <div class="spinner-center"><mat-spinner diameter="36"></mat-spinner></div>
            } @else if (careGaps().length === 0) {
              <div class="empty-state text-muted">No care gaps on record.</div>
            } @else {
              <div class="tab-content">
                <table mat-table [dataSource]="sortedGaps()" matSort (matSortChange)="onGapSortChange($event)" aria-label="Member care gaps">
                  <ng-container matColumnDef="measure">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>Measure</th>
                    <td mat-cell *matCellDef="let g" style="font-size:0.85rem">{{ g.measureName }}</td>
                  </ng-container>
                  <ng-container matColumnDef="gapType">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>Gap Type</th>
                    <td mat-cell *matCellDef="let g" style="font-size:0.85rem">{{ g.gapType }}</td>
                  </ng-container>
                  <ng-container matColumnDef="dueDate">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>Due Date</th>
                    <td mat-cell *matCellDef="let g">
                      <span [class.text-danger]="isOverdue(g)">{{ g.dueDate | date:'MM/dd/yyyy' }}</span>
                    </td>
                  </ng-container>
                  <ng-container matColumnDef="priority">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>Priority</th>
                    <td mat-cell *matCellDef="let g">
                      <span class="priority-chip" [ngClass]="g.priority">{{ g.priority }}</span>
                    </td>
                  </ng-container>
                  <ng-container matColumnDef="status">
                    <th mat-header-cell *matHeaderCellDef mat-sort-header>Status</th>
                    <td mat-cell *matCellDef="let g">
                      <span class="status-chip" [ngClass]="statusClass(g.status)">{{ statusLabel(g.status) }}</span>
                    </td>
                  </ng-container>
                  <ng-container matColumnDef="actions">
                    <th mat-header-cell *matHeaderCellDef></th>
                    <td mat-cell *matCellDef="let g">
                      <button mat-icon-button color="primary" [routerLink]="['/care-gaps', g.id]" aria-label="View care gap">
                        <mat-icon>open_in_new</mat-icon>
                      </button>
                    </td>
                  </ng-container>
                  <tr mat-header-row *matHeaderRowDef="gapCols"></tr>
                  <tr mat-row *matRowDef="let row; columns: gapCols"
                      appClickableRow
                      [routerLink]="['/care-gaps', row.id]" style="cursor:pointer"></tr>
                </table>
              </div>
            }
          </mat-tab>

          <mat-tab [label]="'Abstractions (' + abstractions().length + ')'">
            @if (loadingAbstractions()) {
              <div class="spinner-center"><mat-spinner diameter="36"></mat-spinner></div>
            } @else if (abstractions().length === 0) {
              <div class="empty-state text-muted">No abstraction records found.</div>
            } @else {
              <div class="tab-content">
                <table mat-table [dataSource]="abstractions()" aria-label="Member abstractions">
                  <ng-container matColumnDef="id">
                    <th mat-header-cell *matHeaderCellDef>ID</th>
                    <td mat-cell *matCellDef="let a"><span class="abs-id">{{ a.id }}</span></td>
                  </ng-container>
                  <ng-container matColumnDef="measure">
                    <th mat-header-cell *matHeaderCellDef>Measure</th>
                    <td mat-cell *matCellDef="let a" style="font-size:0.85rem">{{ a.measureName }}</td>
                  </ng-container>
                  <ng-container matColumnDef="provider">
                    <th mat-header-cell *matHeaderCellDef>Provider</th>
                    <td mat-cell *matCellDef="let a" style="font-size:0.85rem">{{ a.providerName }}</td>
                  </ng-container>
                  <ng-container matColumnDef="recordDate">
                    <th mat-header-cell *matHeaderCellDef>Record Date</th>
                    <td mat-cell *matCellDef="let a">{{ a.recordDate | date:'MM/dd/yyyy' }}</td>
                  </ng-container>
                  <ng-container matColumnDef="abstractor">
                    <th mat-header-cell *matHeaderCellDef>Abstractor</th>
                    <td mat-cell *matCellDef="let a" style="font-size:0.85rem">{{ a.assignedAbstractor ?? '—' }}</td>
                  </ng-container>
                  <ng-container matColumnDef="absStatus">
                    <th mat-header-cell *matHeaderCellDef>Status</th>
                    <td mat-cell *matCellDef="let a">
                      <span class="status-chip" [ngClass]="absStatusClass(a.status)">{{ absStatusLabel(a.status) }}</span>
                    </td>
                  </ng-container>
                  <ng-container matColumnDef="absActions">
                    <th mat-header-cell *matHeaderCellDef></th>
                    <td mat-cell *matCellDef="let a">
                      <button mat-icon-button color="primary" [routerLink]="['/abstraction', a.id]" aria-label="View abstraction">
                        <mat-icon>open_in_new</mat-icon>
                      </button>
                    </td>
                  </ng-container>
                  <tr mat-header-row *matHeaderRowDef="absCols"></tr>
                  <tr mat-row *matRowDef="let row; columns: absCols"
                      [appClickableRow]="canSeeAbstractions()"
                      [routerLink]="canSeeAbstractions() ? ['/abstraction', row.id] : null"
                      [style.cursor]="canSeeAbstractions() ? 'pointer' : 'default'"></tr>
                </table>
              </div>
            }
          </mat-tab>
        </mat-tab-group>
      }
    </div>
  `,
  styles: [`
    .back-nav { margin-bottom: 12px; }
    .spinner-center { display: flex; justify-content: center; padding: 48px; }

    /* Header */
    .header-card { }
    .header-row {
      display: flex;
      align-items: center;
      gap: 20px;
      flex-wrap: wrap;
    }

    .avatar {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      background: #007C91;
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.4rem;
      font-weight: 700;
      flex-shrink: 0;
    }

    .header-info { flex: 1; min-width: 180px; }
    .member-name { font-size: 1.4rem; font-weight: 700; margin: 0 0 2px; color: #005F6B; }
    .member-id { font-size: 0.8rem; margin-bottom: 8px; }

    .meta-chips { display: flex; gap: 6px; flex-wrap: wrap; }
    .meta-chip {
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 0.75rem;
      font-weight: 600;
    }
    .meta-chip.plan     { background: #E3F2FD; color: #1565C0; }
    .meta-chip.gender   { background: #F3E5F5; color: #6A1B9A; }
    .meta-chip.active   { background: #E8F5E9; color: #2E7D32; }
    .meta-chip.inactive { background: #FFEBEE; color: #C62828; }

    .risk-block { text-align: center; min-width: 80px; }
    .risk-val { font-size: 2rem; font-weight: 700; }
    .risk-val.low    { color: #2E7D32; }
    .risk-val.medium { color: #F57F17; }
    .risk-val.high   { color: #C62828; }
    .risk-lbl { font-size: 0.75rem; color: #78909C; }

    /* Info table */
    .info-table { width: 100%; border-collapse: collapse; }
    .info-table tr td { padding: 6px 0; border-bottom: 1px solid #ECEFF1; font-size: 0.9rem; }
    .info-table tr:last-child td { border-bottom: none; }
    .info-label { color: #78909C; width: 40%; font-size: 0.8rem; }

    .tab-content { padding: 0; }
    .empty-state { text-align: center; padding: 48px; font-size: 1rem; }
    .text-danger { color: #C62828; font-weight: 600; }
    .abs-id { font-size: 0.78rem; background: #F3E5F5; color: #6A1B9A; padding: 1px 6px; border-radius: 3px; font-family: monospace; }
  `],
})
export class MemberDetailComponent implements OnInit {
  private readonly route    = inject(ActivatedRoute);
  private readonly svc      = inject(MemberService);
  private readonly auth     = inject(AuthService);
  private readonly dialog   = inject(MatDialog);
  private readonly snack    = inject(MatSnackBar);
  private readonly auditLog = inject(AuditLogService);

  canEdit(): boolean {
    const role = this.auth.role();
    return role === 'admin' || role === 'quality_analyst';
  }

  openEdit(): void {
    const current = this.member();
    if (!current) return;
    const ref = this.dialog.open(MemberEditDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      data: current,
      disableClose: true,
    });
    ref.afterClosed().subscribe(patch => {
      if (!patch) return;
      this.svc.updateMember(current.id, patch).subscribe({
        next: updated => {
          this.member.set(updated);
          this.auditLog.log('update', 'user', current.id, {
            entityLabel: `${updated.firstName} ${updated.lastName}`,
            details: 'Member profile updated',
          });
          this.snack.open('Member updated', 'OK', { duration: 2500 });
        },
      });
    });
  }

  canSeeAbstractions = () => ['admin', 'quality_analyst', 'abstractor'].includes(this.auth.role() ?? '');

  member      = signal<Member | null>(null);
  careGaps    = signal<CareGap[]>([]);
  abstractions = signal<AbstractionRecord[]>([]);
  loading             = signal(true);
  loadingGaps         = signal(true);
  loadingAbstractions = signal(true);

  gapCols = ['measure', 'gapType', 'dueDate', 'priority', 'status', 'actions'];
  absCols = ['id', 'measure', 'provider', 'recordDate', 'abstractor', 'absStatus', 'absActions'];

  gapSortCol = signal<string>('');
  gapSortDir = signal<'asc' | 'desc'>('asc');

  sortedGaps = computed(() => {
    const col = this.gapSortCol();
    const dir = this.gapSortDir();
    const data = this.careGaps().slice();
    if (!col) return data;
    return data.sort((a, b) => {
      let av: string | number = col === 'dueDate' ? new Date(a.dueDate ?? 0).getTime()
                              : (a as any)[col === 'measure' ? 'measureName' : col] ?? '';
      let bv: string | number = col === 'dueDate' ? new Date(b.dueDate ?? 0).getTime()
                              : (b as any)[col === 'measure' ? 'measureName' : col] ?? '';
      const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
      return dir === 'asc' ? cmp : -cmp;
    });
  });

  onGapSortChange(sort: Sort): void {
    this.gapSortCol.set(sort.active);
    this.gapSortDir.set(sort.direction || 'asc');
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('memberId')!;
    this.svc.getMember(id).subscribe(m => {
      this.member.set(m);
      this.loading.set(false);
    });
    this.svc.getMemberCareGaps(id).subscribe(gaps => {
      this.careGaps.set(gaps);
      this.loadingGaps.set(false);
    });
    this.svc.getMemberAbstractions(id).subscribe(recs => {
      this.abstractions.set(recs);
      this.loadingAbstractions.set(false);
    });
  }

  goBack(): void { history.back(); }

  initials() {
    const m = this.member();
    return m ? `${m.firstName[0]}${m.lastName[0]}`.toUpperCase() : '';
  }

  age() {
    const dob = this.member()?.dateOfBirth;
    if (!dob) return '';
    const diff = Date.now() - new Date(dob).getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
  }

  genderLabel() {
    return { M: 'Male', F: 'Female' }[this.member()?.gender ?? 'M'] ?? '';
  }

  eligibilityActive() {
    const end = this.member()?.eligibilityEnd;
    return !end || new Date(end) >= new Date();
  }

  riskClass() {
    const r = this.member()?.riskScore ?? 0;
    if (r < 1.5) return 'low';
    if (r < 2.5) return 'medium';
    return 'high';
  }

  isOverdue(g: CareGap) {
    return !!g.dueDate && new Date(g.dueDate) < new Date() && g.status !== 'closed';
  }

  statusClass(s: CareGapStatus) {
    return { open: 'not-started', in_progress: 'at-risk', closed: 'on-track', excluded: 'not-started' }[s] ?? '';
  }

  statusLabel(s: CareGapStatus) {
    return { open: 'Open', in_progress: 'In Progress', closed: 'Closed', excluded: 'Excluded' }[s] ?? s;
  }

  absStatusClass(s: AbstractionStatus): string {
    const m: Record<string, string> = {
      pending: 'not-started', in_progress: 'at-risk', complete: 'on-track',
      needs_review: 'at-risk', rejected: 'below',
    };
    return m[s] ?? '';
  }

  absStatusLabel(s: AbstractionStatus): string {
    return { pending: 'Pending', in_progress: 'In Progress', complete: 'Complete', needs_review: 'Needs Review', rejected: 'Rejected' }[s] ?? s;
  }
}
