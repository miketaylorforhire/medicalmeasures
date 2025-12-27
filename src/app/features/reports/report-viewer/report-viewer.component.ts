import { Component, effect, inject, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ReportService } from '../../../core/services/report.service';
import { HedisReport } from '../../../core/models/report.model';
import { AuthService } from '../../../core/auth/auth.service';
import { ClickableRowDirective } from '../../../shared/directives/clickable-row.directive';

@Component({
  selector: 'app-report-viewer',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ClickableRowDirective,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    EmptyStateComponent,
  ],
  template: `
    <div class="reports-page">
      <div class="page-header">
        <h1 class="page-title">HEDIS Reports</h1>
        <div class="page-header-actions">
          @if (canCreate()) {
            <button mat-raised-button color="primary" routerLink="/reports/new">
              <mat-icon>add</mat-icon> New Report
            </button>
          }
        </div>
      </div>

      @if (loading()) {
        <div class="spinner-center"><mat-spinner></mat-spinner></div>
      } @else if (reports().length === 0) {
        <mat-card>
          <mat-card-content>
            <app-empty-state
              icon="description"
              title="No reports yet"
              message="HEDIS reports let you bundle measures into submission-ready packages. Create your first report to get started."
              [ctaLabel]="canCreate() ? 'Create New Report' : ''"
              [ctaLink]="['/reports/new']"
              ctaIcon="add">
            </app-empty-state>
          </mat-card-content>
        </mat-card>
      } @else {
        <mat-card>
          <mat-card-content class="p-0">
            <table mat-table [dataSource]="dataSource" matSort aria-label="HEDIS reports">
              <ng-container matColumnDef="reportName">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Report Name</th>
                <td mat-cell *matCellDef="let r">
                  {{ r.reportName }}
                </td>
              </ng-container>
              <ng-container matColumnDef="measurementYear">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Year</th>
                <td mat-cell *matCellDef="let r">{{ r.measurementYear }}</td>
              </ng-container>
              <ng-container matColumnDef="reportType">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Type</th>
                <td mat-cell *matCellDef="let r">
                  <span class="type-chip">{{ r.reportType | titlecase }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Status</th>
                <td mat-cell *matCellDef="let r">
                  <span class="status-chip" [ngClass]="statusClass(r.status)">{{ statusLabel(r.status) }}</span>
                </td>
              </ng-container>
              <ng-container matColumnDef="createdBy">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Created By</th>
                <td mat-cell *matCellDef="let r">{{ r.createdBy }}</td>
              </ng-container>
              <ng-container matColumnDef="createdAt">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Created</th>
                <td mat-cell *matCellDef="let r">{{ r.createdAt | date:'MM/dd/yyyy' }}</td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef></th>
                <td mat-cell *matCellDef="let r">
                  <button mat-icon-button [routerLink]="['/reports', r.id]" aria-label="Open report">
                    <mat-icon>open_in_new</mat-icon>
                  </button>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="cols"></tr>
              <tr mat-row *matRowDef="let row; columns: cols"
                  appClickableRow
                  [routerLink]="['/reports', row.id]" style="cursor:pointer"></tr>

              <tr class="mat-row" *matNoDataRow>
                <td class="mat-cell no-data-cell" [attr.colspan]="cols.length">No reports found.</td>
              </tr>
            </table>

            <mat-paginator [pageSizeOptions]="[10, 20, 50]" pageSize="10" showFirstLastButtons></mat-paginator>
          </mat-card-content>
        </mat-card>
      }
    </div>
  `,
  styles: [`
    .spinner-center { display: flex; justify-content: center; padding: 48px; }
    .type-chip {
      background: #E8EAF6;
      color: #283593;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.75rem;
    }
    .no-data-cell { padding: 24px 16px; color: #78909c; font-size: 0.9rem; }
  `],
})
export class ReportViewerComponent implements OnInit {
  private readonly svc  = inject(ReportService);
  private readonly auth = inject(AuthService);

  canCreate = () => this.auth.role() !== 'auditor';

  @ViewChild(MatSort) set sort(s: MatSort) { this.dataSource.sort = s; }
  @ViewChild(MatPaginator) set paginator(p: MatPaginator) { this.dataSource.paginator = p; }

  reports = signal<HedisReport[]>([]);
  loading = signal(true);
  cols = ['reportName', 'measurementYear', 'reportType', 'status', 'createdBy', 'createdAt', 'actions'];

  dataSource = new MatTableDataSource<HedisReport>([]);

  constructor() {
    effect(() => {
      this.dataSource.data = this.reports();
    });

    this.dataSource.sortingDataAccessor = (row, col) => {
      switch (col) {
        case 'reportName':       return row.reportName ?? '';
        case 'measurementYear':  return row.measurementYear ?? 0;
        case 'reportType':       return row.reportType ?? '';
        case 'status':           return row.status ?? '';
        case 'createdBy':        return row.createdBy ?? '';
        case 'createdAt':        return row.createdAt ? new Date(row.createdAt).getTime() : 0;
        default:                 return '';
      }
    };
  }

  ngOnInit(): void {
    this.svc.getReports().subscribe(r => {
      this.reports.set(r);
      this.loading.set(false);
    });
  }

  statusClass(s: string) {
    const m: Record<string, string> = {
      draft:     'not-started',
      in_review: 'at-risk',
      approved:  'on-track',
      submitted: 'submitted',
    };
    return m[s] ?? '';
  }

  statusLabel(s: string) {
    return { draft: 'Draft', in_review: 'In Review', approved: 'Approved', submitted: 'Submitted' }[s] ?? s;
  }
}
