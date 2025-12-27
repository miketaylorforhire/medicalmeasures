import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ReportService } from '../../../core/services/report.service';
import { AuditLogService } from '../../../core/services/audit-log.service';
import { HedisReport } from '../../../core/models/report.model';
import { AuthService } from '../../../core/auth/auth.service';
import { RateFormatPipe } from '../../../shared/pipes/rate-format.pipe';
import { ClickableRowDirective } from '../../../shared/directives/clickable-row.directive';

@Component({
  selector: 'app-report-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ClickableRowDirective,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatProgressSpinnerModule,
    RateFormatPipe,
  ],
  template: `
    <div class="detail-page">
      <div class="back-nav">
        <button mat-button routerLink="/reports">
          <mat-icon>arrow_back</mat-icon> Reports
        </button>
      </div>

      @if (loading()) {
        <div class="spinner-center"><mat-spinner></mat-spinner></div>
      } @else if (report()) {
        <!-- Header card -->
        <mat-card class="header-card mb-4">
          <mat-card-content>
            <div class="header-row">
              <div class="header-info">
                <h1 class="report-name">{{ report()!.reportName }}</h1>
                <div class="meta-row">
                  <span class="status-chip" [ngClass]="statusClass(report()!.status)">
                    {{ statusLabel(report()!.status) }}
                  </span>
                  <span class="meta-item">
                    <mat-icon class="meta-icon">calendar_today</mat-icon>
                    {{ report()!.measurementYear }}
                  </span>
                  <span class="meta-item">
                    <mat-icon class="meta-icon">category</mat-icon>
                    {{ report()!.reportType | titlecase }}
                  </span>
                  <span class="meta-item">
                    <mat-icon class="meta-icon">business</mat-icon>
                    {{ productLineLabel(report()!.productLine) }}
                  </span>
                </div>
                <div class="audit-row">
                  <span class="text-muted">Created by {{ report()!.createdBy }} on {{ report()!.createdAt | date:'MM/dd/yyyy' }}</span>
                  @if (report()!.submittedAt) {
                    <span class="text-muted"> &bull; Submitted {{ report()!.submittedAt | date:'MM/dd/yyyy' }}</span>
                  }
                </div>
              </div>

              <div class="header-actions">
                <button mat-stroked-button (click)="exportPdf()" class="export-btn">
                  <mat-icon>picture_as_pdf</mat-icon> Export PDF
                </button>
                @if (report()!.status === 'draft' && canEdit()) {
                  <button mat-raised-button color="primary" [routerLink]="['/reports', report()!.id, 'edit']">
                    <mat-icon>edit</mat-icon> Edit Report
                  </button>
                }
                @if ((report()!.status === 'in_review' || report()!.status === 'submitted') && canEdit()) {
                  <button mat-raised-button color="primary" (click)="approve()" [disabled]="approving()">
                    @if (approving()) {
                      <mat-spinner diameter="18" style="display:inline-block;margin-right:6px"></mat-spinner>
                    } @else {
                      <mat-icon>verified</mat-icon>
                    }
                    Approve
                  </button>
                }
                @if (report()!.status === 'approved') {
                  <div class="approved-badge">
                    <mat-icon>verified</mat-icon> Approved
                  </div>
                }
              </div>
            </div>

            <!-- Summary stats -->
            <div class="summary-stats">
              <div class="stat-item">
                <div class="stat-val">{{ report()!.measures.length }}</div>
                <div class="stat-lbl">Measures</div>
              </div>
              <div class="stat-item">
                <div class="stat-val">{{ avgRate() | rateFormat }}</div>
                <div class="stat-lbl">Avg Rate</div>
              </div>
              <div class="stat-item">
                <div class="stat-val">{{ totalNumerator() | number }}</div>
                <div class="stat-lbl">Total Numerator</div>
              </div>
              <div class="stat-item">
                <div class="stat-val">{{ totalDenominator() | number }}</div>
                <div class="stat-lbl">Total Denominator</div>
              </div>
            </div>
          </mat-card-content>
        </mat-card>

        <!-- Measures table -->
        <mat-card>
          <mat-card-header>
            <mat-card-title>Included Measures</mat-card-title>
          </mat-card-header>
          <mat-card-content class="p-0">
            <table mat-table [dataSource]="report()!.measures" aria-label="Included measures">
              <ng-container matColumnDef="measureId">
                <th mat-header-cell *matHeaderCellDef>ID</th>
                <td mat-cell *matCellDef="let m"><span class="mid">{{ m.measureId }}</span></td>
              </ng-container>
              <ng-container matColumnDef="measureName">
                <th mat-header-cell *matHeaderCellDef>Measure</th>
                <td mat-cell *matCellDef="let m">{{ m.measureName }}</td>
              </ng-container>
              <ng-container matColumnDef="numerator">
                <th mat-header-cell *matHeaderCellDef>Numerator</th>
                <td mat-cell *matCellDef="let m">{{ m.numerator | number }}</td>
              </ng-container>
              <ng-container matColumnDef="denominator">
                <th mat-header-cell *matHeaderCellDef>Denominator</th>
                <td mat-cell *matCellDef="let m">{{ m.denominator | number }}</td>
              </ng-container>
              <ng-container matColumnDef="rate">
                <th mat-header-cell *matHeaderCellDef>Rate</th>
                <td mat-cell *matCellDef="let m">{{ m.rate | rateFormat }}</td>
              </ng-container>
              <ng-container matColumnDef="dataSource">
                <th mat-header-cell *matHeaderCellDef>Source</th>
                <td mat-cell *matCellDef="let m">
                  <span class="source-chip">{{ m.dataSource | titlecase }}</span>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="cols"></tr>
              <tr mat-row *matRowDef="let r; columns: cols"
                  appClickableRow
                  (click)="goToMeasure(r)" class="clickable"></tr>

              <tr class="mat-row" *matNoDataRow>
                <td class="mat-cell no-data-cell" [attr.colspan]="cols.length">No measures in this report.</td>
              </tr>
            </table>
          </mat-card-content>
        </mat-card>
      } @else {
        <mat-card>
          <mat-card-content>
            <p class="text-muted">Report not found.</p>
          </mat-card-content>
        </mat-card>
      }
    </div>
  `,
  styles: [`
    .back-nav { margin-bottom: 12px; }
    .spinner-center { display: flex; justify-content: center; padding: 48px; }

    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      flex-wrap: wrap;
    }
    .header-info { flex: 1; }
    .header-actions { display: flex; align-items: flex-start; gap: 8px; padding-top: 4px; flex-wrap: wrap; }

    .report-name { font-size: 1.4rem; font-weight: 700; margin: 0 0 10px; color: #005F6B; }

    .meta-row {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }
    .meta-item {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 0.875rem;
      color: #546E7A;
    }
    .meta-icon { font-size: 16px; width: 16px; height: 16px; }

    .audit-row { font-size: 0.8rem; margin-top: 4px; }

    .summary-stats {
      display: flex;
      gap: 32px;
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid #ECEFF1;
      flex-wrap: wrap;
    }
    .stat-item { text-align: center; }
    .stat-val { font-size: 1.4rem; font-weight: 700; color: #005F6B; }
    .stat-lbl { font-size: 0.75rem; color: #78909C; margin-top: 2px; }

    .approved-badge {
      display: flex;
      align-items: center;
      gap: 6px;
      color: #2E7D32;
      font-weight: 600;
      font-size: 0.95rem;
      padding: 6px 0;
    }

    .mid {
      background: #E3F2FD;
      color: #1565C0;
      padding: 1px 6px;
      border-radius: 3px;
      font-size: 0.75rem;
    }
    .source-chip {
      background: #F3E5F5;
      color: #6A1B9A;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.75rem;
    }
    .no-data-cell { padding: 24px 16px; color: #78909c; font-size: 0.9rem; }

  `],
})
export class ReportDetailComponent implements OnInit {
  private readonly svc       = inject(ReportService);
  private readonly route     = inject(ActivatedRoute);
  private readonly router    = inject(Router);
  private readonly auth      = inject(AuthService);
  private readonly auditLog  = inject(AuditLogService);

  goToMeasure(row: { measureId: string }): void {
    this.router.navigate(['/measures', row.measureId]);
  }

  canEdit = () => this.auth.role() !== 'auditor';

  report   = signal<HedisReport | null>(null);
  loading  = signal(true);
  approving = signal(false);

  cols = ['measureId', 'measureName', 'numerator', 'denominator', 'rate', 'dataSource'];

  avgRate(): number {
    const m = this.report()?.measures ?? [];
    if (!m.length) return 0;
    return m.reduce((s, x) => s + x.rate, 0) / m.length;
  }

  totalNumerator(): number {
    return (this.report()?.measures ?? []).reduce((s, x) => s + x.numerator, 0);
  }

  totalDenominator(): number {
    return (this.report()?.measures ?? []).reduce((s, x) => s + x.denominator, 0);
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

  productLineLabel(pl: string) {
    const m: Record<string, string> = {
      commercial: 'Commercial', medicaid: 'Medicaid', medicare: 'Medicare', exchange: 'Exchange',
    };
    return m[pl] ?? pl;
  }

  exportPdf(): void {
    const r = this.report();
    if (!r) return;

    const doc = new jsPDF();
    const teal: [number, number, number] = [0, 95, 107];

    doc.setFontSize(18);
    doc.setTextColor(...teal);
    doc.text(r.reportName, 14, 18);

    doc.setFontSize(10);
    doc.setTextColor(80);
    doc.text(`Year: ${r.measurementYear}`, 14, 27);
    doc.text(`Type: ${r.reportType}`, 60, 27);
    doc.text(`Product: ${this.productLineLabel(r.productLine)}`, 100, 27);
    doc.text(`Status: ${this.statusLabel(r.status)}`, 150, 27);
    doc.text(`Created by ${r.createdBy} on ${new Date(r.createdAt).toLocaleDateString()}`, 14, 34);

    doc.setFontSize(11);
    doc.setTextColor(...teal);
    doc.text(
      `Measures: ${r.measures.length}   Avg Rate: ${(this.avgRate() * 100).toFixed(1)}%   ` +
      `Total Num: ${this.totalNumerator().toLocaleString()}   Total Denom: ${this.totalDenominator().toLocaleString()}`,
      14, 44
    );

    autoTable(doc, {
      startY: 50,
      head: [['ID', 'Measure', 'Numerator', 'Denominator', 'Rate', 'Source']],
      body: r.measures.map(m => [
        m.measureId,
        m.measureName,
        m.numerator.toLocaleString(),
        m.denominator.toLocaleString(),
        `${(m.rate * 100).toFixed(1)}%`,
        m.dataSource,
      ]),
      headStyles: { fillColor: teal, textColor: 255 },
      styles: { fontSize: 9 },
    });

    doc.save(`${r.reportName.replace(/\s+/g, '_')}.pdf`);
  }

  approve(): void {
    const r = this.report();
    if (!r) return;
    this.approving.set(true);
    this.svc.approve(r.id).subscribe({
      next: () => {
        this.report.set({ ...r, status: 'approved' });
        this.approving.set(false);
        this.auditLog.log('approve', 'report', r.id, { entityLabel: r.reportName });
      },
      error: () => this.approving.set(false),
    });
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.svc.getReport(id).subscribe({
      next: r => { this.report.set(r); this.loading.set(false); },
      error: () => { this.report.set(null); this.loading.set(false); },
    });
  }
}
