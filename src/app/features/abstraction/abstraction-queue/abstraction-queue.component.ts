import { Component, computed, effect, inject, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AbstractionService } from '../../../core/services/abstraction.service';
import { AbstractionRecord, AbstractionStatus } from '../../../core/models/abstraction.model';
import { AuthService } from '../../../core/auth/auth.service';
import { ClickableRowDirective } from '../../../shared/directives/clickable-row.directive';

@Component({
  selector: 'app-abstraction-queue',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ClickableRowDirective,
    MatCardModule,
    MatTabsModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <div class="queue-page">
      <div class="page-header">
        <h1 class="page-title">Medical Record Abstraction</h1>
      </div>

      <mat-card>
        <mat-card-content class="p-0">

          <mat-tab-group (selectedTabChange)="onTabChange($event.index)">
            <mat-tab label="My Queue"></mat-tab>
            <mat-tab label="All Records"></mat-tab>
            <mat-tab label="Needs Review"></mat-tab>
          </mat-tab-group>

          @if (loading()) {
            <div class="spinner-center"><mat-spinner></mat-spinner></div>
          } @else if (loadError()) {
            <div class="error-banner">Failed to load records. Please refresh the page.</div>
          } @else {
            <div class="filter-bar">
              <mat-form-field appearance="outline" class="filter-search">
                <mat-label>Search member, provider, measure</mat-label>
                <input matInput [(ngModel)]="search" (ngModelChange)="applyFilter()">
                <mat-icon matSuffix>search</mat-icon>
              </mat-form-field>

              <mat-form-field appearance="outline" class="filter-select">
                <mat-label>Status</mat-label>
                <mat-select [(ngModel)]="filterStatus" (ngModelChange)="applyFilter()">
                  <mat-option value="">All</mat-option>
                  <mat-option value="pending">Pending</mat-option>
                  <mat-option value="in_progress">In Progress</mat-option>
                  <mat-option value="needs_review">Needs Review</mat-option>
                  <mat-option value="complete">Complete</mat-option>
                  <mat-option value="rejected">Rejected</mat-option>
                </mat-select>
              </mat-form-field>
            </div>

            <div class="table-responsive">
              <table mat-table [dataSource]="dataSource" matSort aria-label="Abstraction queue">

                <ng-container matColumnDef="memberName">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Member</th>
                  <td mat-cell *matCellDef="let r">
                    <a [routerLink]="['/members', r.memberId]"
                       (click)="$event.stopPropagation()">{{ r.memberName }}</a>
                  </td>
                </ng-container>

                <ng-container matColumnDef="providerName">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Provider</th>
                  <td mat-cell *matCellDef="let r">{{ r.providerName }}</td>
                </ng-container>

                <ng-container matColumnDef="measureName">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Measure</th>
                  <td mat-cell *matCellDef="let r" style="font-size:0.85rem">{{ r.measureName }}</td>
                </ng-container>

                <ng-container matColumnDef="recordDate">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Record Date</th>
                  <td mat-cell *matCellDef="let r">{{ r.recordDate | date:'MM/dd/yyyy' }}</td>
                </ng-container>

                <ng-container matColumnDef="status">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Status</th>
                  <td mat-cell *matCellDef="let r">
                    <span class="status-chip" [ngClass]="statusClass(r.status)">{{ statusLabel(r.status) }}</span>
                  </td>
                </ng-container>

                <ng-container matColumnDef="assignedAbstractor">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Assigned To</th>
                  <td mat-cell *matCellDef="let r" style="font-size:0.85rem">{{ r.assignedAbstractor ?? '—' }}</td>
                </ng-container>

                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let r">
                    <button mat-icon-button color="primary"
                            [routerLink]="['/abstraction', r.id]"
                            (click)="$event.stopPropagation()"
                            aria-label="Open abstraction">
                      <mat-icon>open_in_new</mat-icon>
                    </button>
                  </td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="cols"></tr>
                <tr mat-row *matRowDef="let row; columns: cols"
                    appClickableRow
                    [routerLink]="['/abstraction', row.id]"
                    style="cursor:pointer"></tr>

                <tr class="mat-row" *matNoDataRow>
                  <td class="mat-cell no-data-cell" [attr.colspan]="cols.length">No records found.</td>
                </tr>

              </table>
            </div>

            <mat-paginator [pageSizeOptions]="[10, 20, 50]" pageSize="10" showFirstLastButtons></mat-paginator>
          }

        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .spinner-center { display: flex; justify-content: center; padding: 48px; }
    .table-responsive { overflow-x: auto; }
    .error-banner { background: #fdecea; color: #b71c1c; padding: 16px; font-size: 0.9rem; }
    .no-data-cell { padding: 24px 16px; color: #78909c; font-size: 0.9rem; }

    .filter-bar {
      display: flex;
      gap: 12px;
      align-items: center;
      padding: 12px 16px 0;
      flex-wrap: wrap;
    }
    .filter-search { flex: 1; min-width: 220px; }
    .filter-select { width: 160px; }
  `],
})
export class AbstractionQueueComponent implements OnInit {
  private readonly svc  = inject(AbstractionService);
  private readonly auth = inject(AuthService);

  @ViewChild(MatSort) set sort(s: MatSort) { this.dataSource.sort = s; }
  @ViewChild(MatPaginator) set paginator(p: MatPaginator) { this.dataSource.paginator = p; }

  records     = signal<AbstractionRecord[]>([]);
  loading     = signal(true);
  loadError   = signal(false);
  selectedTab = signal(0);

  search       = '';
  filterStatus = '';

  cols = ['memberName', 'providerName', 'measureName', 'recordDate', 'status', 'assignedAbstractor', 'actions'];

  dataSource = new MatTableDataSource<AbstractionRecord>([]);

  myQueue = computed(() => {
    const role = this.auth.role();
    if (role === 'abstractor')      return this.records().filter(r => r.status === 'pending' || r.status === 'in_progress');
    if (role === 'quality_analyst') return this.records().filter(r => r.status === 'needs_review');
    return this.records();
  });

  needsReview = computed(() => this.records().filter(r => r.status === 'needs_review'));

  activeRecords = computed((): AbstractionRecord[] => {
    if (this.selectedTab() === 1) return this.records();
    if (this.selectedTab() === 2) return this.needsReview();
    return this.myQueue();
  });

  constructor() {
    this.dataSource.filterPredicate = (row: AbstractionRecord, filter: string) => {
      const { s, status } = JSON.parse(filter);
      const matchText = !s
        || row.memberName.toLowerCase().includes(s)
        || row.providerName.toLowerCase().includes(s)
        || row.measureName.toLowerCase().includes(s);
      const matchStatus = !status || row.status === status;
      return matchText && matchStatus;
    };

    effect(() => {
      this.dataSource.data = this.activeRecords();
      this.applyFilter();
      if (this.dataSource.paginator) this.dataSource.paginator.firstPage();
    });

    this.dataSource.sortingDataAccessor = (row, col) => {
      switch (col) {
        case 'memberName':         return row.memberName ?? '';
        case 'providerName':       return row.providerName ?? '';
        case 'measureName':        return row.measureName ?? '';
        case 'recordDate':         return row.recordDate ? new Date(row.recordDate).getTime() : 0;
        case 'status':             return row.status ?? '';
        case 'assignedAbstractor': return row.assignedAbstractor ?? '';
        default:                   return '';
      }
    };
  }

  onTabChange(index: number): void {
    this.selectedTab.set(index);
    this.search = '';
    this.filterStatus = '';
  }

  applyFilter(): void {
    this.dataSource.filter = JSON.stringify({
      s:      this.search.toLowerCase(),
      status: this.filterStatus,
    });
    if (this.dataSource.paginator) this.dataSource.paginator.firstPage();
  }

  ngOnInit(): void {
    this.svc.getAbstractions().subscribe({
      next: res => {
        this.records.set(res.data);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  statusClass(s: AbstractionStatus): string {
    const m: Record<AbstractionStatus, string> = {
      pending:      'not-started',
      in_progress:  'at-risk',
      complete:     'on-track',
      needs_review: 'at-risk',
      rejected:     'below-threshold',
    };
    return m[s] ?? 'not-started';
  }

  statusLabel(s: AbstractionStatus): string {
    const m: Record<AbstractionStatus, string> = {
      pending:      'Pending',
      in_progress:  'In Progress',
      complete:     'Complete',
      needs_review: 'Needs Review',
      rejected:     'Rejected',
    };
    return m[s] ?? s;
  }
}
