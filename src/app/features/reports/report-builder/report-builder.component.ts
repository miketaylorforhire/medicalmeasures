import { Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatStepperModule } from '@angular/material/stepper';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ReportService } from '../../../core/services/report.service';
import { HedisService } from '../../../core/services/hedis.service';
import { AuthService } from '../../../core/auth/auth.service';
import { HedisMeasure, HEDIS_DOMAIN_LABELS, ProductLine, PRODUCT_LINE_LABELS } from '../../../core/models/hedis-measure.model';
import { HedisReport } from '../../../core/models/report.model';
import { RateFormatPipe } from '../../../shared/pipes/rate-format.pipe';
import { CanDeactivateComponent } from '../../../core/guards/unsaved-changes.guard';

@Component({
  selector: 'app-report-builder',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatStepperModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCheckboxModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    RateFormatPipe,
  ],
  template: `
    <div class="builder-page">
      <div class="back-nav">
        <button mat-button [routerLink]="isNew ? '/reports' : ['/reports', route.snapshot.paramMap.get('id')]">
          <mat-icon>arrow_back</mat-icon> {{ isNew ? 'Reports' : 'Report' }}
        </button>
      </div>

      <div class="page-header">
        <h1 class="page-title">{{ isNew ? 'New Report' : 'Edit Report' }}</h1>
      </div>

      <mat-stepper [linear]="true" #stepper>
        <!-- Step 1: Select Year + Type -->
        <mat-step label="Setup">
          <mat-card class="step-card">
            <mat-card-content>
              <div class="row g-3">
                <div class="col-12 col-md-4">
                  <mat-form-field appearance="outline" class="full-width">
                    <mat-label>Measurement Year</mat-label>
                    <mat-select [(ngModel)]="selectedYear">
                      <mat-option [value]="2026">2026</mat-option>
                      <mat-option [value]="2025">2025</mat-option>
                      <mat-option [value]="2024">2024</mat-option>
                    </mat-select>
                  </mat-form-field>
                </div>
                <div class="col-12 col-md-4">
                  <mat-form-field appearance="outline" class="full-width">
                    <mat-label>Report Type</mat-label>
                    <mat-select [(ngModel)]="selectedType">
                      <mat-option value="interim">Interim</mat-option>
                      <mat-option value="final">Final</mat-option>
                      <mat-option value="audit">Audit</mat-option>
                    </mat-select>
                  </mat-form-field>
                </div>
                <div class="col-12 col-md-4">
                  <mat-form-field appearance="outline" class="full-width">
                    <mat-label>Product Line</mat-label>
                    <mat-select [(ngModel)]="selectedProductLine">
                      @for (pl of productLineOptions; track pl.value) {
                        <mat-option [value]="pl.value">{{ pl.label }}</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
          <div class="step-actions">
            <button mat-raised-button color="primary" matStepperNext>Next</button>
          </div>
        </mat-step>

        <!-- Step 2: Select Measures -->
        <mat-step label="Measures">
          <mat-card class="step-card">
            <mat-card-header><mat-card-title>Select Measures</mat-card-title></mat-card-header>
            <mat-card-content>
              @if (loadingMeasures()) {
                <div class="spinner-center"><mat-spinner diameter="36"></mat-spinner></div>
              } @else {
                @for (domain of domainGroups(); track domain.domain) {
                  <div class="domain-group">
                    <div class="domain-header">{{ domain.label }}</div>
                    @for (m of domain.measures; track m.id) {
                      <div class="measure-check-item">
                        <mat-checkbox [(ngModel)]="selectedMeasures[m.id]">
                          <span class="measure-check-label">
                            <span class="mid">{{ m.measureId }}</span> {{ m.name }}
                          </span>
                        </mat-checkbox>
                      </div>
                    }
                  </div>
                }
              }
            </mat-card-content>
          </mat-card>
          <div class="step-actions">
            <button mat-button matStepperPrevious>Back</button>
            <button mat-raised-button color="primary" matStepperNext (click)="refreshReviewTable()">Next</button>
          </div>
        </mat-step>

        <!-- Step 3: Review Rates -->
        <mat-step label="Review">
          <mat-card class="step-card">
            <mat-card-header><mat-card-title>Review Measure Rates</mat-card-title></mat-card-header>
            <mat-card-content class="p-0">
              <table mat-table [dataSource]="reviewDataSource" matSort aria-label="Selected measures for review">
                <ng-container matColumnDef="measureId">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>ID</th>
                  <td mat-cell *matCellDef="let m"><span class="mid">{{ m.measureId }}</span></td>
                </ng-container>
                <ng-container matColumnDef="name">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Measure</th>
                  <td mat-cell *matCellDef="let m">{{ m.name }}</td>
                </ng-container>
                <ng-container matColumnDef="numerator">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Numerator</th>
                  <td mat-cell *matCellDef="let m">{{ m.numerator }}</td>
                </ng-container>
                <ng-container matColumnDef="denominator">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Denominator</th>
                  <td mat-cell *matCellDef="let m">{{ m.denominator }}</td>
                </ng-container>
                <ng-container matColumnDef="rate">
                  <th mat-header-cell *matHeaderCellDef mat-sort-header>Rate</th>
                  <td mat-cell *matCellDef="let m">{{ m.rate | rateFormat }}</td>
                </ng-container>

                <tr mat-header-row *matHeaderRowDef="reviewCols"></tr>
                <tr mat-row *matRowDef="let r; columns: reviewCols"></tr>
              </table>
              <mat-paginator [pageSizeOptions]="[10, 20, 50]" pageSize="10" showFirstLastButtons></mat-paginator>
            </mat-card-content>
          </mat-card>
          <div class="step-actions">
            <button mat-button matStepperPrevious>Back</button>
            <button mat-raised-button color="primary" matStepperNext>Preview</button>
          </div>
        </mat-step>

        <!-- Step 4: Submit -->
        <mat-step label="Submit">
          <mat-card class="step-card">
            <mat-card-header><mat-card-title>Pre-Submission Checklist</mat-card-title></mat-card-header>
            <mat-card-content>
              <div class="checklist">
                <div class="check-item">
                  <mat-icon [class]="hasMeasures ? 'check-ok' : 'check-fail'">
                    {{ hasMeasures ? 'check_circle' : 'cancel' }}
                  </mat-icon>
                  <span>{{ selectedMeasureList().length }} measures selected</span>
                </div>
                <div class="check-item">
                  <mat-icon [class]="allRated ? 'check-ok' : 'check-warn'">
                    {{ allRated ? 'check_circle' : 'warning' }}
                  </mat-icon>
                  <span>{{ allRated ? 'All measures have rates populated' : 'Some measures are missing rates' }}</span>
                </div>
              </div>
              <div class="submit-summary">
                <div><strong>Year:</strong> {{ selectedYear }}</div>
                <div><strong>Type:</strong> {{ selectedType | titlecase }}</div>
                <div><strong>Measures:</strong> {{ selectedMeasureList().length }}</div>
              </div>
              <div class="step-actions">
                <button mat-button matStepperPrevious>Back</button>
                <button mat-raised-button color="primary" (click)="saveReport()">
                  <mat-icon>save</mat-icon> Save Report
                </button>
                <button mat-raised-button color="warn" (click)="submitReport()" [disabled]="!canSubmit">
                  <mat-icon>send</mat-icon> Confirm & Submit
                </button>
              </div>
            </mat-card-content>
          </mat-card>
        </mat-step>
      </mat-stepper>
    </div>
  `,
  styles: [`
    .back-nav { margin-bottom: 12px; }
    .full-width { width: 100%; }
    .spinner-center { display: flex; justify-content: center; padding: 24px; }
    .step-card { margin-bottom: 16px; }
    .step-actions { display: flex; gap: 12px; margin-top: 16px; }

    .domain-group { margin-bottom: 16px; }
    .domain-header {
      font-size: 0.8rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #546E7A;
      padding: 8px 0 4px;
      border-bottom: 1px solid #ECEFF1;
      margin-bottom: 8px;
    }
    .measure-check-item { padding: 4px 0; }
    .measure-check-label { font-size: 0.875rem; }
    .mid {
      background: #E3F2FD;
      color: #1565C0;
      padding: 1px 6px;
      border-radius: 3px;
      font-size: 0.75rem;
      margin-right: 6px;
    }

    .checklist { display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px; }
    .check-item { display: flex; align-items: center; gap: 10px; font-size: 0.9rem; }
    .check-ok   { color: #2E7D32; }
    .check-warn { color: #F57F17; }
    .check-fail { color: #C62828; }

    .submit-summary {
      display: flex;
      gap: 24px;
      padding: 12px;
      background: #F5F5F5;
      border-radius: 6px;
      margin-bottom: 16px;
      font-size: 0.9rem;
    }
  `],
})
export class ReportBuilderComponent implements OnInit, CanDeactivateComponent {
  private readonly svc          = inject(ReportService);
  private readonly hedisService = inject(HedisService);
  private readonly auth         = inject(AuthService);
  readonly route                = inject(ActivatedRoute);
  private readonly router       = inject(Router);

  private snapshot: string | null = null;
  private navigatingAway = false;

  @ViewChild(MatSort) set sort(s: MatSort) { this.reviewDataSource.sort = s; }
  @ViewChild(MatPaginator) set paginator(p: MatPaginator) { this.reviewDataSource.paginator = p; }

  measures        = signal<HedisMeasure[]>([]);
  loadingMeasures = signal(true);
  selectedMeasures: Record<string, boolean> = {};

  selectedYear: number = 2026;
  selectedType: 'interim' | 'final' | 'audit' = 'final';
  selectedProductLine: ProductLine = 'commercial';
  productLineOptions = (Object.keys(PRODUCT_LINE_LABELS) as ProductLine[]).map(v => ({ value: v, label: PRODUCT_LINE_LABELS[v] }));
  reviewCols = ['measureId', 'name', 'numerator', 'denominator', 'rate'];

  reviewDataSource = new MatTableDataSource<HedisMeasure>([]);

  get isNew() { return !this.route.snapshot.paramMap.get('id'); }

  private takeSnapshot(): string {
    return JSON.stringify({
      year: this.selectedYear,
      type: this.selectedType,
      productLine: this.selectedProductLine,
      measures: this.selectedMeasures,
    });
  }

  hasUnsavedChanges(): boolean {
    if (this.navigatingAway || this.snapshot === null) return false;
    return this.takeSnapshot() !== this.snapshot;
  }

  selectedMeasureList(): HedisMeasure[] {
    return this.measures().filter(m => this.selectedMeasures[m.id]);
  }

  get hasMeasures(): boolean { return this.selectedMeasureList().length > 0; }
  get allRated(): boolean { return this.selectedMeasureList().every(m => m.rate != null && m.rate > 0); }
  get canSubmit(): boolean { return this.hasMeasures && this.allRated; }

  refreshReviewTable(): void {
    this.reviewDataSource.data = this.selectedMeasureList();
    if (this.reviewDataSource.paginator) {
      this.reviewDataSource.paginator.firstPage();
    }
  }

  domainGroups() {
    const applicable = this.measures().filter(m =>
      !m.productLines || m.productLines.includes(this.selectedProductLine)
    );
    const groups: Record<string, { domain: string; label: string; measures: HedisMeasure[] }> = {};
    for (const m of applicable) {
      if (!groups[m.domain]) {
        groups[m.domain] = { domain: m.domain, label: HEDIS_DOMAIN_LABELS[m.domain] ?? m.domain, measures: [] };
      }
      groups[m.domain].measures.push(m);
    }
    return Object.values(groups);
  }

  ngOnInit(): void {
    const editId = this.route.snapshot.paramMap.get('id');

    this.hedisService.getMeasures().subscribe(m => {
      this.measures.set(m);

      if (editId) {
        // Edit mode: load existing report, pre-select only its measures
        this.svc.getReport(editId).subscribe(report => {
          this.selectedYear        = report.measurementYear;
          this.selectedType        = report.reportType;
          this.selectedProductLine = report.productLine;
          const ids = new Set(report.measures.map(ms => ms.measureId));
          m.forEach(x => this.selectedMeasures[x.id] = ids.has(x.measureId));
          this.reviewDataSource.data = this.selectedMeasureList();
          this.loadingMeasures.set(false);
          this.snapshot = this.takeSnapshot();
        });
      } else {
        // New mode: select all
        m.forEach(x => this.selectedMeasures[x.id] = true);
        this.reviewDataSource.data = m;
        this.loadingMeasures.set(false);
        this.snapshot = this.takeSnapshot();
      }
    });
  }

  saveReport(): void {
    const editId = this.route.snapshot.paramMap.get('id');
    const plLabel = PRODUCT_LINE_LABELS[this.selectedProductLine];
    const typeLabel = this.selectedType.charAt(0).toUpperCase() + this.selectedType.slice(1);
    const report: Partial<HedisReport> = {
      reportName:      `${this.selectedYear} ${plLabel} ${typeLabel} HEDIS Report`,
      measurementYear: this.selectedYear,
      reportType:      this.selectedType,
      productLine:     this.selectedProductLine,
      status:          'draft',
      ...(editId ? {} : { createdBy: this.auth.currentUser()?.name ?? 'Unknown' }),
      measures:        this.selectedMeasureList().map(m => ({
        measureId:   m.measureId,
        measureName: m.name,
        rate:        m.rate,
        numerator:   m.numerator,
        denominator: m.denominator,
        dataSource:  m.dataSource,
      })),
    };
    const save$ = editId
      ? this.svc.updateReport(editId, report)
      : this.svc.createReport(report);
    save$.subscribe(() => { this.navigatingAway = true; this.router.navigate(['/reports']); });
  }

  submitReport(): void {
    const editId = this.route.snapshot.paramMap.get('id');
    const plLabel = PRODUCT_LINE_LABELS[this.selectedProductLine];
    const typeLabel = this.selectedType.charAt(0).toUpperCase() + this.selectedType.slice(1);
    const report: Partial<HedisReport> = {
      reportName:      `${this.selectedYear} ${plLabel} ${typeLabel} HEDIS Report`,
      measurementYear: this.selectedYear,
      reportType:      this.selectedType,
      productLine:     this.selectedProductLine,
      status:          'submitted',
      ...(editId ? {} : { createdBy: this.auth.currentUser()?.name ?? 'Unknown' }),
      submittedAt:     new Date(),
      measures:        this.selectedMeasureList().map(m => ({
        measureId:   m.measureId,
        measureName: m.name,
        rate:        m.rate,
        numerator:   m.numerator,
        denominator: m.denominator,
        dataSource:  m.dataSource,
      })),
    };
    const save$ = editId
      ? this.svc.updateReport(editId, report)
      : this.svc.createReport(report);
    save$.subscribe(() => { this.navigatingAway = true; this.router.navigate(['/reports']); });
  }
}
