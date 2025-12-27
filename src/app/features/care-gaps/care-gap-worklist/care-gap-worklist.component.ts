import { Component, effect, inject, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { CareGapService } from '../../../core/services/care-gap.service';
import { CareGap, CareGapStatus } from '../../../core/models/care-gap.model';
import { FilterStateService } from '../../../core/services/filter-state.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ClickableRowDirective } from '../../../shared/directives/clickable-row.directive';

const ASSIGNEES = ['Sarah Chen', 'Marcus Webb', 'Priya Patel', 'Jordan Reyes', 'Unassigned'];

@Component({
  selector: 'app-care-gap-worklist',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ClickableRowDirective,
    MatCardModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatSnackBarModule,
    MatTooltipModule,
    MatMenuModule,
  ],
  template: `
    <div class="worklist-page">
      <div class="page-header">
        <h1 class="page-title">Care Gaps Worklist</h1>
        <div class="page-header-actions">
          <button mat-stroked-button [matMenuTriggerFor]="viewsMenu">
            <mat-icon>bookmark</mat-icon> Views
          </button>
          <mat-menu #viewsMenu="matMenu">
            <button mat-menu-item (click)="openSaveView()">
              <mat-icon>bookmark_add</mat-icon>
              <span>Save current view…</span>
            </button>
            <button mat-menu-item (click)="clearFilters()">
              <mat-icon>filter_alt_off</mat-icon>
              <span>Clear all filters</span>
            </button>
            @if (savedViews().length) {
              <div class="menu-divider"></div>
              @for (v of savedViews(); track v.id) {
                <div class="saved-view-row">
                  <button mat-menu-item (click)="applyView(v.id)" class="saved-view-apply">
                    <mat-icon>bookmark</mat-icon>
                    <span>{{ v.name }}</span>
                  </button>
                  <button mat-icon-button (click)="deleteView(v.id); $event.stopPropagation()" aria-label="Delete view">
                    <mat-icon>close</mat-icon>
                  </button>
                </div>
              }
            }
          </mat-menu>
          <button mat-stroked-button color="primary" (click)="exportCsv()">
            <mat-icon>download</mat-icon> Export CSV
          </button>
        </div>
      </div>

      <!-- Filters -->
      <mat-card class="mb-3">
        <mat-card-content>
          <div class="row g-2">
            <div class="col-12 col-md-4">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Search member or measure</mat-label>
                <input matInput [ngModel]="search()" (ngModelChange)="search.set($event)">
                <mat-icon matSuffix>search</mat-icon>
              </mat-form-field>
            </div>
            <div class="col-6 col-md-2">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Status</mat-label>
                <mat-select [ngModel]="filterStatus()" (ngModelChange)="filterStatus.set($event)">
                  <mat-option value="">All</mat-option>
                  <mat-option value="open">Open</mat-option>
                  <mat-option value="in_progress">In Progress</mat-option>
                  <mat-option value="closed">Closed</mat-option>
                  <mat-option value="excluded">Excluded</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
            <div class="col-6 col-md-2">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Priority</mat-label>
                <mat-select [ngModel]="filterPriority()" (ngModelChange)="filterPriority.set($event)">
                  <mat-option value="">All</mat-option>
                  <mat-option value="high">High</mat-option>
                  <mat-option value="medium">Medium</mat-option>
                  <mat-option value="low">Low</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
          </div>
        </mat-card-content>
      </mat-card>

      <!-- Bulk action bar -->
      @if (selectedCount > 0) {
        <div class="bulk-bar mb-2">
          <span class="bulk-count">{{ selectedCount }} selected</span>

          <mat-form-field appearance="outline" class="bulk-field">
            <mat-label>Set status</mat-label>
            <mat-select [(ngModel)]="bulkStatus">
              <mat-option value="open">Open</mat-option>
              <mat-option value="in_progress">In Progress</mat-option>
              <mat-option value="closed">Closed</mat-option>
              <mat-option value="excluded">Excluded</mat-option>
            </mat-select>
          </mat-form-field>
          <button mat-stroked-button (click)="applyBulkStatus()" [disabled]="!bulkStatus">Apply</button>

          <mat-form-field appearance="outline" class="bulk-field">
            <mat-label>Assign to</mat-label>
            <mat-select [(ngModel)]="bulkAssignee">
              @for (a of assignees; track a) {
                <mat-option [value]="a">{{ a }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <button mat-stroked-button (click)="applyBulkAssign()" [disabled]="!bulkAssignee">Assign</button>

          <button mat-stroked-button (click)="exportSelected()">
            <mat-icon>download</mat-icon> Export
          </button>

          <button mat-icon-button matTooltip="Clear selection" aria-label="Clear selection" (click)="clearSelection()">
            <mat-icon>close</mat-icon>
          </button>
        </div>
      }

      <!-- Table -->
      <mat-card>
        <mat-card-content class="p-0">
          @if (loading()) {
            <div class="spinner-center"><mat-spinner></mat-spinner></div>
          } @else {
            <div class="table-responsive">
              <table mat-table [dataSource]="dataSource" matSort aria-label="Care gap worklist">

                <ng-container matColumnDef="select">
                  <th mat-header-cell *matHeaderCellDef>
                    <mat-checkbox (change)="toggleAll($event.checked)"
                                  [checked]="allSelected"
                                  [indeterminate]="someSelected"></mat-checkbox>
                  </th>
                  <td mat-cell *matCellDef="let g" (click)="$event.stopPropagation()">
                    <mat-checkbox [(ngModel)]="selected[g.id]"></mat-checkbox>
                  </td>
                </ng-container>

                <ng-container matColumnDef="memberName">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Member</th>
                  <td mat-cell *matCellDef="let g">
                    <a [routerLink]="['/members', g.memberId]"
                       (click)="$event.stopPropagation()"
                       class="member-name">{{ g.memberName }}</a>
                    <div class="text-muted" style="font-size:0.75rem">{{ g.memberDob | date:'MM/dd/yyyy' }}</div>
                  </td>
                </ng-container>

                <ng-container matColumnDef="plan">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Plan</th>
                  <td mat-cell *matCellDef="let g" class="text-muted" style="font-size:0.85rem">{{ g.plan }}</td>
                </ng-container>

                <ng-container matColumnDef="measureName">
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

                <ng-container matColumnDef="assignedTo">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Assigned To</th>
                  <td mat-cell *matCellDef="let g" style="font-size:0.85rem">{{ g.assignedTo ?? '—' }}</td>
                </ng-container>

                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let g" (click)="$event.stopPropagation()">
                    <button mat-icon-button color="primary" [routerLink]="['/care-gaps', g.id]"
                            matTooltip="View detail" aria-label="View care gap detail">
                      <mat-icon>open_in_new</mat-icon>
                    </button>
                  </td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="displayedColumns; sticky: true"></tr>
                <tr mat-row *matRowDef="let row; columns: displayedColumns"
                    appClickableRow
                    [routerLink]="['/care-gaps', row.id]" style="cursor:pointer"></tr>
                <tr class="mat-mdc-row" *matNoDataRow>
                  <td [attr.colspan]="displayedColumns.length" class="no-data">No records found.</td>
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
    .saved-view-row {
      display: flex;
      align-items: center;
      .saved-view-apply { flex: 1; }
    }
    .menu-divider { height: 1px; background: #ECEFF1; margin: 4px 0; }

    .full-width { width: 100%; }
    .spinner-center { display: flex; justify-content: center; padding: 48px; }
    .table-responsive { overflow-x: auto; }
    .member-name { font-size: 0.9rem; }
    .text-danger { color: #C62828; font-weight: 600; }
    .no-data { padding: 32px; text-align: center; color: #78909C; }

    .bulk-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      padding: 10px 16px;
      background: #E3F2FD;
      border-radius: 8px;
      border: 1px solid #90CAF9;
    }

    .bulk-count {
      font-weight: 600;
      font-size: 0.9rem;
      color: #1565C0;
      margin-right: 8px;
      white-space: nowrap;
    }

    .bulk-field {
      width: 160px;
      .mat-mdc-form-field-subscript-wrapper { display: none; }
    }
  `],
})
export class CareGapWorklistComponent implements OnInit {
  private readonly svc         = inject(CareGapService);
  private readonly filterState = inject(FilterStateService);
  private readonly snackBar    = inject(MatSnackBar);
  private readonly auth        = inject(AuthService);

  loading = signal(true);

  readonly search         = this.filterState.cgSearch;
  readonly filterStatus   = this.filterState.cgFilterStatus;
  readonly filterPriority = this.filterState.cgFilterPriority;
  readonly savedViews     = this.filterState.cgSavedViews;

  openSaveView(): void {
    const name = prompt('Name for this view:');
    if (!name?.trim()) return;
    this.filterState.saveCgView(name.trim());
    this.snackBar.open(`View "${name.trim()}" saved`, 'OK', { duration: 2500 });
  }

  applyView(id: string): void {
    this.filterState.applyCgView(id);
  }

  deleteView(id: string): void {
    this.filterState.deleteCgView(id);
  }

  clearFilters(): void {
    this.filterState.clearCgFilters();
  }

  selected: Record<string, boolean> = {};
  bulkStatus  = '';
  bulkAssignee = '';
  assignees = ASSIGNEES;

  displayedColumns = ['select','memberName','plan','measureName','gapType','dueDate','priority','status','assignedTo','actions'];

  dataSource = new MatTableDataSource<CareGap>([]);

  @ViewChild(MatSort)      set sort(s: MatSort)      { this.dataSource.sort = s; }
  @ViewChild(MatPaginator) set paginator(p: MatPaginator) { this.dataSource.paginator = p; }

  constructor() {
    this.dataSource.filterPredicate = (row: CareGap, filter: string) => {
      const { s, status, priority } = JSON.parse(filter);
      return (!s || row.memberName.toLowerCase().includes(s) || row.measureName.toLowerCase().includes(s))
          && (!status   || row.status   === status)
          && (!priority || row.priority === priority);
    };

    this.dataSource.sortingDataAccessor = (row, col) => {
      if (col === 'dueDate') return row.dueDate ? new Date(row.dueDate).getTime() : 0;
      return (row as any)[col] ?? '';
    };

    effect(() => {
      this.dataSource.filter = JSON.stringify({
        s:        this.search().toLowerCase(),
        status:   this.filterStatus(),
        priority: this.filterPriority(),
      });
      if (this.dataSource.paginator) this.dataSource.paginator.firstPage();
    });
  }

  get selectedCount(): number {
    return Object.values(this.selected).filter(Boolean).length;
  }

  get allSelected(): boolean {
    return this.dataSource.filteredData.length > 0
        && this.dataSource.filteredData.every(g => this.selected[g.id]);
  }

  get someSelected(): boolean {
    const sel = this.dataSource.filteredData.filter(g => this.selected[g.id]).length;
    return sel > 0 && sel < this.dataSource.filteredData.length;
  }

  ngOnInit(): void {
    this.svc.getCareGaps().subscribe(res => {
      let data = res.data;
      if (this.auth.role() === 'provider') {
        const name = this.auth.currentUser()?.name;
        data = data.filter(g => g.providerName === name);
      }
      this.dataSource.data = data;
      this.loading.set(false);
    });
  }

  toggleAll(checked: boolean): void {
    this.dataSource.filteredData.forEach(g => this.selected[g.id] = checked);
  }

  clearSelection(): void {
    this.selected = {};
  }

  applyBulkStatus(): void {
    const ids = this.selectedIds();
    this.dataSource.data = this.dataSource.data.map(g =>
      ids.has(g.id) ? { ...g, status: this.bulkStatus as CareGapStatus } : g
    );
    this.snackBar.open(`Updated status for ${ids.size} gap(s).`, 'Dismiss', { duration: 3000 });
    this.clearSelection();
    this.bulkStatus = '';
  }

  applyBulkAssign(): void {
    const ids = this.selectedIds();
    const assignee = this.bulkAssignee === 'Unassigned' ? undefined : this.bulkAssignee;
    this.dataSource.data = this.dataSource.data.map(g =>
      ids.has(g.id) ? { ...g, assignedTo: assignee } : g
    );
    this.snackBar.open(`Assigned ${ids.size} gap(s) to ${this.bulkAssignee}.`, 'Dismiss', { duration: 3000 });
    this.clearSelection();
    this.bulkAssignee = '';
  }

  exportSelected(): void {
    const rows = this.dataSource.data
      .filter(g => this.selected[g.id])
      .map(g => [
        g.memberName, g.memberDob ? new Date(g.memberDob).toLocaleDateString() : '',
        g.measureName, g.gapType, g.priority, g.status, g.assignedTo ?? '',
      ]);
    this.writeCsv(rows, 'care-gaps-selected.csv');
  }

  exportCsv(): void {
    const rows = this.dataSource.filteredData.map(g => [
      g.memberName, g.memberDob ? new Date(g.memberDob).toLocaleDateString() : '',
      g.measureName, g.gapType, g.priority, g.status, g.assignedTo ?? '',
    ]);
    this.writeCsv(rows, 'care-gaps.csv');
  }

  isOverdue(g: CareGap): boolean {
    return !!g.dueDate && new Date(g.dueDate) < new Date() && g.status !== 'closed';
  }

  statusClass(s: CareGapStatus) {
    return { open: 'not-started', in_progress: 'at-risk', closed: 'on-track', excluded: 'not-started' }[s] ?? '';
  }

  statusLabel(s: CareGapStatus) {
    return { open: 'Open', in_progress: 'In Progress', closed: 'Closed', excluded: 'Excluded' }[s] ?? s;
  }

  private selectedIds(): Set<string> {
    return new Set(Object.entries(this.selected).filter(([, v]) => v).map(([k]) => k));
  }

  private writeCsv(rows: string[][], filename: string): void {
    const header = 'Member,DOB,Measure,Gap Type,Priority,Status,Assigned To\n';
    const csv    = header + rows.map(r => r.join(',')).join('\n');
    const blob   = new Blob([csv], { type: 'text/csv' });
    const url    = URL.createObjectURL(blob);
    const a      = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }
}
