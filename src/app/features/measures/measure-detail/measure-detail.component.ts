import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';
import { MatTooltipModule } from '@angular/material/tooltip';
import { HedisService } from '../../../core/services/hedis.service';
import { FilterStateService } from '../../../core/services/filter-state.service';
import { HedisMeasure, HEDIS_DOMAIN_LABELS } from '../../../core/models/hedis-measure.model';
import { getClinicalInfo } from '../../../core/data/measure-clinical-info';
import { Member } from '../../../core/models/member.model';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ScoreGaugeComponent } from '../../../shared/components/score-gauge/score-gauge.component';
import { CopyButtonComponent } from '../../../shared/components/copy-button/copy-button.component';
import { RateFormatPipe } from '../../../shared/pipes/rate-format.pipe';
import { ClickableRowDirective } from '../../../shared/directives/clickable-row.directive';

@Component({
  selector: 'app-measure-detail',
  standalone: true,
  imports: [
    CommonModule,
    DecimalPipe,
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
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    FormsModule,
    StatusBadgeComponent,
    ScoreGaugeComponent,
    CopyButtonComponent,
    BaseChartDirective,
    RateFormatPipe,
  ],
  template: `
    <div class="measure-detail">
      <div class="back-nav">
        <button mat-button routerLink="/measures">
          <mat-icon>arrow_back</mat-icon> Measures
        </button>
        @if (measure()?.dataSource === 'hybrid' || measure()?.dataSource === 'medical_record') {
          <a mat-stroked-button [routerLink]="['/measures', measure()?.measureId, 'chase-list']" class="chase-link">
            <mat-icon>checklist</mat-icon> Chase List
          </a>
        }
      </div>

      @if (loading()) {
        <div class="spinner-center"><mat-spinner></mat-spinner></div>
      } @else if (measure()) {
        <!-- Header -->
        <mat-card class="detail-header mb-4">
          <mat-card-content>
            <div class="header-row">
              <div class="header-info">
                <div class="header-top">
                  <span class="measure-id-badge">{{ measure()!.measureId }}</span>
                  <app-copy-button [value]="measure()!.measureId" tooltip="Copy measure ID"></app-copy-button>
                  <app-status-badge [status]="measure()!.status"></app-status-badge>
                  <span class="source-chip">{{ measure()!.dataSource | titlecase }}</span>
                  <button mat-icon-button class="fav-btn"
                          (click)="toggleFavorite()"
                          [attr.aria-label]="isFavorite() ? 'Remove from favorites' : 'Add to favorites'"
                          [matTooltip]="isFavorite() ? 'Remove from favorites' : 'Add to favorites'">
                    <mat-icon [class.is-fav]="isFavorite()">{{ isFavorite() ? 'star' : 'star_border' }}</mat-icon>
                  </button>
                </div>
                <h1 class="measure-title">{{ measure()!.name }}</h1>
                <p class="text-muted">{{ measure()!.description }}</p>
                <div class="domain-label text-muted">
                  <mat-icon style="font-size:16px;vertical-align:middle">category</mat-icon>
                  {{ domainLabel() }}
                </div>
              </div>

              <div class="gauge-area">
                <app-score-gauge
                  [rate]="measure()!.rate"
                  [benchmark]="measure()!.benchmark"
                  [size]="160">
                </app-score-gauge>
              </div>
            </div>

            <!-- Score breakdown -->
            <div class="score-breakdown">
              <div class="score-item">
                <div class="score-val">{{ measure()!.numerator | number }}</div>
                <div class="score-lbl">Numerator</div>
              </div>
              <div class="score-sep">/</div>
              <div class="score-item">
                <div class="score-val">{{ measure()!.denominator | number }}</div>
                <div class="score-lbl">Denominator</div>
              </div>
              <div class="score-sep">=</div>
              <div class="score-item highlight">
                <div class="score-val rate">{{ measure()!.rate | rateFormat }}</div>
                <div class="score-lbl">Rate</div>
              </div>
              @if (measure()!.benchmark) {
                <div class="score-item benchmark">
                  <div class="score-val">{{ (measure()!.benchmark ?? 0) | rateFormat }}</div>
                  <div class="score-lbl">Benchmark</div>
                </div>
              }
              @if (yoyDelta() !== null) {
                <div class="score-item yoy" [class.up]="yoyDelta()! >= 0" [class.down]="yoyDelta()! < 0">
                  <div class="score-val">
                    <mat-icon>{{ yoyDelta()! >= 0 ? 'trending_up' : 'trending_down' }}</mat-icon>
                    {{ yoyDelta()! >= 0 ? '+' : '' }}{{ yoyDelta() | number:'1.1-1' }} pts
                  </div>
                  <div class="score-lbl">vs Prior Year</div>
                </div>
              }
            </div>

            <!-- NCQA Percentile Bar -->
            <div class="percentile-section">
              <div class="percentile-header">
                <span class="section-title-sm">NCQA National Percentile</span>
                <span class="percentile-badge" [ngClass]="percentileTier()">{{ percentileLabel() }}</span>
              </div>
              <div class="percentile-bar">
                <div class="tier tier-25"></div>
                <div class="tier tier-50"></div>
                <div class="tier tier-75"></div>
                <div class="tier tier-90"></div>
                <div class="marker" [style.left.%]="percentilePosition()">
                  <div class="marker-line"></div>
                  <div class="marker-label">You {{ measure()!.rate | rateFormat }}</div>
                </div>
              </div>
              <div class="percentile-legend">
                <span>25th ({{ percentiles().p25 | rateFormat }})</span>
                <span>50th ({{ percentiles().p50 | rateFormat }})</span>
                <span>75th ({{ percentiles().p75 | rateFormat }})</span>
                <span>90th ({{ percentiles().p90 | rateFormat }})</span>
              </div>
            </div>
          </mat-card-content>
        </mat-card>

        <!-- Tabs -->
        <mat-tab-group>
          <mat-tab label="About">
            <div class="tab-content">
              <mat-card>
                <mat-card-content>
                  <p class="info-summary">{{ clinicalInfo().summary }}</p>

                  @for (section of clinicalInfo().sections; track section.heading) {
                    <h3 class="info-heading">{{ section.heading }}:</h3>
                    @if (section.body) { <p>{{ section.body }}</p> }
                    @if (section.bullets?.length) {
                      <ul class="info-bullets">
                        @for (b of section.bullets; track b.label) {
                          <li>
                            <strong>{{ b.label }}:</strong>
                            @if (b.text) { <span> {{ b.text }}</span> }
                            @if (b.subBullets?.length) {
                              <ul class="info-subbullets">
                                @for (sb of b.subBullets; track sb.label) {
                                  <li><strong>{{ sb.label }}:</strong> {{ sb.text }}</li>
                                }
                              </ul>
                            }
                          </li>
                        }
                      </ul>
                    }
                  }

                  <h3 class="info-heading why-heading">Why {{ measure()!.name }} Matters</h3>
                  <p>{{ clinicalInfo().whyItMatters }}</p>
                </mat-card-content>
              </mat-card>
            </div>
          </mat-tab>

          <mat-tab label="Trend">
            <div class="tab-content">
              <mat-card>
                <mat-card-header><mat-card-title>Rate Trend (Last 3 Years)</mat-card-title></mat-card-header>
                <mat-card-content>
                  <div class="trend-chart-wrap">
                    <canvas baseChart
                      [type]="'line'"
                      [data]="trendChartData()"
                      [options]="trendChartOptions">
                    </canvas>
                  </div>
                </mat-card-content>
              </mat-card>
            </div>
          </mat-tab>

          <mat-tab label="Stratification">
            <div class="tab-content">
              <mat-card>
                <mat-card-header>
                  <mat-card-title>Rate Stratification</mat-card-title>
                  <mat-card-subtitle>NCQA requires many measures to be reported by age, product line, and race/ethnicity</mat-card-subtitle>
                </mat-card-header>
                <mat-card-content>
                  <div class="strat-grid">
                    <div class="strat-col">
                      <h4 class="strat-title">By Age</h4>
                      <table class="strat-table">
                        <thead>
                          <tr><th>Age Band</th><th>Num</th><th>Denom</th><th>Rate</th></tr>
                        </thead>
                        <tbody>
                          @for (b of ageBands(); track b.label) {
                            <tr>
                              <td>{{ b.label }}</td>
                              <td>{{ b.numerator | number }}</td>
                              <td>{{ b.denominator | number }}</td>
                              <td class="rate-cell" [class.below]="b.rate < (measure()!.benchmark ?? 0)">{{ b.rate | rateFormat }}</td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>

                    <div class="strat-col">
                      <h4 class="strat-title">By Product Line</h4>
                      <table class="strat-table">
                        <thead>
                          <tr><th>Product</th><th>Num</th><th>Denom</th><th>Rate</th></tr>
                        </thead>
                        <tbody>
                          @for (b of productBands(); track b.label) {
                            <tr>
                              <td>{{ b.label }}</td>
                              <td>{{ b.numerator | number }}</td>
                              <td>{{ b.denominator | number }}</td>
                              <td class="rate-cell" [class.below]="b.rate < (measure()!.benchmark ?? 0)">{{ b.rate | rateFormat }}</td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>

                    <div class="strat-col">
                      <h4 class="strat-title">By Race / Ethnicity</h4>
                      <table class="strat-table">
                        <thead>
                          <tr><th>Group</th><th>Num</th><th>Denom</th><th>Rate</th></tr>
                        </thead>
                        <tbody>
                          @for (b of raceBands(); track b.label) {
                            <tr>
                              <td>{{ b.label }}</td>
                              <td>{{ b.numerator | number }}</td>
                              <td>{{ b.denominator | number }}</td>
                              <td class="rate-cell" [class.below]="b.rate < (measure()!.benchmark ?? 0)">{{ b.rate | rateFormat }}</td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <p class="strat-note text-muted">
                    <mat-icon>info</mat-icon>
                    Rates marked red fall below the NCQA benchmark of {{ (measure()!.benchmark ?? 0) | rateFormat }}.
                    Tracking disparities is required for HEDIS Health Equity reporting.
                  </p>
                </mat-card-content>
              </mat-card>
            </div>
          </mat-tab>

          <mat-tab label="Denominator Members">
            <div class="tab-content">
              @if (loadingMembers()) {
                <div class="spinner-center"><mat-spinner diameter="36"></mat-spinner></div>
              } @else {
                <!-- Search -->
                <div class="members-search-row mb-3">
                  <mat-form-field appearance="outline" class="members-search">
                    <mat-label>Search members</mat-label>
                    <input matInput [ngModel]="memberSearch()" (ngModelChange)="memberSearch.set($event); memberPageIndex.set(0)"
                           placeholder="Name, plan, or provider…">
                    <mat-icon matSuffix>search</mat-icon>
                  </mat-form-field>
                  <span class="text-muted members-count">{{ filteredMembers().length }} members</span>
                </div>

                <mat-card>
                  <mat-card-content class="p-0">
                    <table mat-table [dataSource]="pagedMembers()" matSort (matSortChange)="onMemberSortChange($event)" aria-label="Denominator members">
                      <ng-container matColumnDef="name">
                        <th mat-header-cell *matHeaderCellDef mat-sort-header>Name</th>
                        <td mat-cell *matCellDef="let m">{{ m.firstName }} {{ m.lastName }}</td>
                      </ng-container>
                      <ng-container matColumnDef="dob">
                        <th mat-header-cell *matHeaderCellDef mat-sort-header>DOB</th>
                        <td mat-cell *matCellDef="let m">{{ m.dateOfBirth | date:'MM/dd/yyyy' }}</td>
                      </ng-container>
                      <ng-container matColumnDef="plan">
                        <th mat-header-cell *matHeaderCellDef mat-sort-header>Plan</th>
                        <td mat-cell *matCellDef="let m">{{ m.plan }}</td>
                      </ng-container>
                      <ng-container matColumnDef="provider">
                        <th mat-header-cell *matHeaderCellDef mat-sort-header>Provider</th>
                        <td mat-cell *matCellDef="let m">{{ m.providerName }}</td>
                      </ng-container>
                      <tr mat-header-row *matHeaderRowDef="memberCols"></tr>
                      <tr mat-row *matRowDef="let r; columns: memberCols"
                          appClickableRow
                          [routerLink]="['/members', r.id]" style="cursor:pointer"></tr>
                    </table>
                    <mat-paginator [length]="filteredMembers().length"
                                   [pageSize]="memberPageSize()"
                                   [pageIndex]="memberPageIndex()"
                                   [pageSizeOptions]="[10, 20, 50]"
                                   (page)="onMemberPage($event)">
                    </mat-paginator>
                  </mat-card-content>
                </mat-card>
              }
            </div>
          </mat-tab>
        </mat-tab-group>
      }
    </div>
  `,
  styles: [`
    .back-nav { margin-bottom: 12px; display: flex; gap: 8px; align-items: center; }
    .chase-link { margin-left: 8px; }
    .spinner-center { display: flex; justify-content: center; padding: 48px; }

    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 16px;
    }
    .header-info { flex: 1; min-width: 240px; }

    .header-top {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
      flex-wrap: wrap;
    }

    .measure-id-badge {
      background: #E3F2FD;
      color: #1565C0;
      padding: 3px 10px;
      border-radius: 4px;
      font-size: 0.85rem;
      font-weight: 700;
    }

    .source-chip {
      background: #F3E5F5;
      color: #6A1B9A;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.75rem;
    }

    .measure-title { font-size: 1.4rem; font-weight: 700; margin: 8px 0 4px; color: #005F6B; }

    .gauge-area { display: flex; justify-content: center; }

    .score-breakdown {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid #ECEFF1;
      flex-wrap: wrap;
    }
    .score-item {
      text-align: center;
      &.highlight .score-val.rate { color: #005F6B; }
      &.benchmark .score-val { color: #546E7A; }
      &.yoy .score-val { display: inline-flex; align-items: center; gap: 4px; font-size: 1.1rem; }
      &.yoy mat-icon { font-size: 20px; width: 20px; height: 20px; }
      &.yoy.up   .score-val { color: #2E7D32; }
      &.yoy.down .score-val { color: #C62828; }
    }
    .score-val { font-size: 1.5rem; font-weight: 700; }
    .score-lbl { font-size: 0.75rem; color: #78909C; }
    .score-sep { font-size: 1.5rem; color: #B0BEC5; }

    .percentile-section {
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid #ECEFF1;
    }
    .percentile-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    .section-title-sm { font-size: 0.85rem; font-weight: 600; color: #37474F; }
    .percentile-badge {
      padding: 3px 10px;
      border-radius: 12px;
      font-size: 0.72rem;
      font-weight: 700;
      &.top   { background: #E8F5E9; color: #1B5E20; }
      &.high  { background: #E0F7FA; color: #005F6B; }
      &.mid   { background: #FFF8E1; color: #E65100; }
      &.low   { background: #FFF3E0; color: #BF360C; }
      &.below { background: #FFEBEE; color: #C62828; }
    }
    .percentile-bar {
      position: relative;
      display: flex;
      height: 10px;
      border-radius: 5px;
      overflow: hidden;
      background: #ECEFF1;
      margin-bottom: 24px;

      .tier { flex: 1; }
      .tier-25 { background: #FFCDD2; }
      .tier-50 { background: #FFE0B2; }
      .tier-75 { background: #C8E6C9; }
      .tier-90 { background: #A5D6A7; }
    }
    .marker {
      position: absolute;
      top: -4px;
      transform: translateX(-50%);

      .marker-line {
        width: 2px;
        height: 18px;
        background: #005F6B;
        margin: 0 auto;
      }
      .marker-label {
        position: absolute;
        top: 22px;
        left: 50%;
        transform: translateX(-50%);
        white-space: nowrap;
        font-size: 0.7rem;
        font-weight: 600;
        color: #005F6B;
        background: #fff;
        padding: 1px 6px;
        border-radius: 3px;
        border: 1px solid #B2EBF2;
      }
    }
    .percentile-legend {
      display: flex;
      justify-content: space-between;
      font-size: 0.7rem;
      color: #78909C;
    }

    .tab-content { padding: 16px 0; }

    .fav-btn mat-icon { color: #90A4AE; transition: color 0.15s, transform 0.15s; }
    .fav-btn mat-icon.is-fav { color: #F9A825; transform: scale(1.1); }
    .fav-btn:hover mat-icon { color: #F9A825; }

    .info-summary {
      font-size: 0.95rem;
      line-height: 1.6;
      color: #37474F;
      margin: 0 0 20px;
    }
    .info-heading {
      font-size: 1rem;
      font-weight: 700;
      color: #005F6B;
      margin: 20px 0 10px;
    }
    .info-heading.why-heading {
      border-top: 1px solid #ECEFF1;
      padding-top: 16px;
    }
    .info-bullets {
      margin: 0 0 16px;
      padding-left: 20px;
      line-height: 1.7;
      color: #37474F;

      li { margin-bottom: 8px; }
      strong { color: #263238; }
    }
    .info-subbullets {
      margin: 6px 0 0;
      padding-left: 20px;
      list-style: circle;

      li { margin-bottom: 4px; font-size: 0.93rem; }
    }

    .strat-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;

      @media (max-width: 1000px) { grid-template-columns: 1fr; }
    }
    .strat-col { min-width: 0; }
    .strat-title {
      font-size: 0.85rem;
      font-weight: 700;
      color: #005F6B;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin: 0 0 8px;
    }
    .strat-table {
      width: 100%;
      font-size: 0.82rem;
      border-collapse: collapse;

      th, td {
        padding: 6px 8px;
        text-align: left;
        border-bottom: 1px solid #ECEFF1;
      }
      th {
        font-weight: 600;
        color: #78909C;
        background: #F5F7FA;
      }
      td.rate-cell { font-weight: 600; color: #2E7D32; text-align: right; }
      td.rate-cell.below { color: #C62828; }
      th:not(:first-child), td:not(:first-child) { text-align: right; }
    }
    .strat-note {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      margin: 16px 0 0;
      font-size: 0.8rem;
      line-height: 1.5;

      mat-icon { font-size: 16px; width: 16px; height: 16px; margin-top: 2px; flex-shrink: 0; }
    }

    .members-search-row {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .members-search { width: 320px; }
    .members-count { font-size: 0.85rem; }

    .trend-chart-wrap {
      height: 260px;
      position: relative;
      padding: 8px 0 4px;
    }
  `],
})
export class MeasureDetailComponent implements OnInit {
  private readonly route        = inject(ActivatedRoute);
  private readonly hedisService = inject(HedisService);
  private readonly filterState  = inject(FilterStateService);

  isFavorite(): boolean {
    const m = this.measure();
    return m ? this.filterState.isFavorite(m.measureId) : false;
  }

  toggleFavorite(): void {
    const m = this.measure();
    if (m) this.filterState.toggleFavorite(m.measureId);
  }

  measure        = signal<HedisMeasure | null>(null);
  members        = signal<Member[]>([]);
  loading        = signal(true);
  loadingMembers = signal(true);
  memberCols = ['name', 'dob', 'plan', 'provider'];

  memberSearch    = signal('');
  memberPageIndex = signal(0);
  memberPageSize  = signal(10);
  memberSortCol   = signal<string>('');
  memberSortDir   = signal<'asc' | 'desc'>('asc');

  filteredMembers = computed(() => {
    const s = this.memberSearch().toLowerCase();
    if (!s) return this.members();
    return this.members().filter(m =>
      `${m.firstName} ${m.lastName}`.toLowerCase().includes(s) ||
      m.plan.toLowerCase().includes(s) ||
      (m.providerName ?? '').toLowerCase().includes(s)
    );
  });

  pagedMembers = computed(() => {
    const col = this.memberSortCol();
    const dir = this.memberSortDir();
    let data = this.filteredMembers().slice();
    if (col) {
      data.sort((a, b) => {
        const av = col === 'name' ? `${a.firstName} ${a.lastName}`
                 : col === 'dob' ? new Date(a.dateOfBirth ?? 0).getTime()
                 : (a as any)[col === 'provider' ? 'providerName' : col] ?? '';
        const bv = col === 'name' ? `${b.firstName} ${b.lastName}`
                 : col === 'dob' ? new Date(b.dateOfBirth ?? 0).getTime()
                 : (b as any)[col === 'provider' ? 'providerName' : col] ?? '';
        const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
        return dir === 'asc' ? cmp : -cmp;
      });
    }
    const start = this.memberPageIndex() * this.memberPageSize();
    return data.slice(start, start + this.memberPageSize());
  });

  onMemberSortChange(sort: Sort): void {
    this.memberSortCol.set(sort.active);
    this.memberSortDir.set(sort.direction || 'asc');
    this.memberPageIndex.set(0);
  }

  domainLabel() {
    const m = this.measure();
    return m ? (HEDIS_DOMAIN_LABELS[m.domain] ?? m.domain) : '';
  }

  clinicalInfo = computed(() => getClinicalInfo(this.measure()?.measureId ?? ''));

  ageBands = computed(() => this.buildBands(
    ['18–44', '45–64', '65–74', '75–85'],
    [0.35, 0.30, 0.20, 0.15],
    [-2.5, 1.8, 3.2, -4.1],
  ));

  productBands = computed(() => this.buildBands(
    ['Commercial', 'Medicaid', 'Medicare', 'Exchange'],
    [0.40, 0.25, 0.25, 0.10],
    [2.0, -3.5, 1.2, -0.8],
  ));

  raceBands = computed(() => this.buildBands(
    ['White', 'Black/African American', 'Hispanic/Latino', 'Asian', 'Other/Unknown'],
    [0.48, 0.18, 0.15, 0.10, 0.09],
    [1.5, -4.8, -2.2, 2.8, -1.1],
  ));

  private buildBands(
    labels: string[],
    denomWeights: number[],
    rateDeltas: number[],
  ): { label: string; numerator: number; denominator: number; rate: number }[] {
    const m = this.measure();
    if (!m) return [];
    return labels.map((label, i) => {
      const denominator = Math.round(m.denominator * denomWeights[i]);
      const rate = Math.max(0, Math.min(100, +(m.rate + rateDeltas[i]).toFixed(1)));
      const numerator = Math.round(denominator * rate / 100);
      return { label, numerator, denominator, rate };
    });
  }

  percentiles = computed(() => {
    const m = this.measure();
    if (!m) return { p25: 0, p50: 0, p75: 0, p90: 0 };
    if (m.percentiles) {
      return {
        p25: m.percentiles.p25 ?? 0,
        p50: m.percentiles.p50 ?? 0,
        p75: m.percentiles.p75 ?? 0,
        p90: m.percentiles.p90 ?? 0,
      };
    }
    const anchor = m.benchmark ?? m.rate;
    return {
      p25: Math.max(0, anchor - 12),
      p50: Math.max(0, anchor - 5),
      p75: anchor,
      p90: Math.min(100, anchor + 6),
    };
  });

  yoyDelta = computed((): number | null => {
    const m = this.measure();
    if (!m?.trend || m.trend.length < 2) return null;
    const current = m.trend[m.trend.length - 1];
    const prior = m.trend[m.trend.length - 2];
    return +(current - prior).toFixed(1);
  });

  percentilePosition = computed((): number => {
    const m = this.measure();
    const p = this.percentiles();
    if (!m) return 0;
    const rate = m.rate;
    if (rate <= p.p25) return 5;
    if (rate <= p.p50) return 5 + ((rate - p.p25) / Math.max(0.1, p.p50 - p.p25)) * 25;
    if (rate <= p.p75) return 30 + ((rate - p.p50) / Math.max(0.1, p.p75 - p.p50)) * 30;
    if (rate <= p.p90) return 60 + ((rate - p.p75) / Math.max(0.1, p.p90 - p.p75)) * 30;
    return Math.min(98, 90 + ((rate - p.p90) / Math.max(0.1, 100 - p.p90)) * 8);
  });

  percentileTier = computed((): string => {
    const m = this.measure();
    const p = this.percentiles();
    if (!m) return 'below';
    if (m.rate >= p.p90) return 'top';
    if (m.rate >= p.p75) return 'high';
    if (m.rate >= p.p50) return 'mid';
    if (m.rate >= p.p25) return 'low';
    return 'below';
  });

  percentileLabel = computed((): string => {
    const m = this.measure();
    const p = this.percentiles();
    if (!m) return '';
    if (m.rate >= p.p90) return '≥ 90th percentile';
    if (m.rate >= p.p75) return '75th–90th percentile';
    if (m.rate >= p.p50) return '50th–75th percentile';
    if (m.rate >= p.p25) return '25th–50th percentile';
    return '< 25th percentile';
  });

  trendChartData = computed((): ChartData<'line'> => {
    const m = this.measure();
    if (!m?.trend?.length) return { labels: [], datasets: [] };
    const years = m.trend.map((_, i) => String(2022 + i));
    return {
      labels: years,
      datasets: [
        {
          label: 'Rate',
          data: m.trend,
          borderColor: '#005F6B',
          backgroundColor: 'rgba(26,35,126,0.08)',
          fill: true,
          tension: 0.3,
          pointBackgroundColor: '#005F6B',
          pointRadius: 5,
          pointHoverRadius: 7,
        },
        ...(m.benchmark ? [{
          label: 'Benchmark',
          data: m.trend.map(() => m.benchmark!),
          borderColor: '#B0BEC5',
          borderDash: [6, 4],
          pointRadius: 0,
          fill: false,
          tension: 0,
        }] : []),
      ],
    };
  });

  trendChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        min: 0,
        max: 100,
        ticks: { callback: (v) => `${v}%`, font: { size: 12 } },
        grid: { color: 'rgba(0,0,0,0.05)' },
      },
      x: { ticks: { font: { size: 12 } } },
    },
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: 12 }, boxWidth: 12 } },
      tooltip: {
        callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${(ctx.parsed.y ?? 0).toFixed(1)}%` },
      },
    },
  };

  onMemberPage(e: PageEvent) {
    this.memberPageIndex.set(e.pageIndex);
    this.memberPageSize.set(e.pageSize);
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('measureId')!;
    this.hedisService.getMeasure(id).subscribe(m => {
      this.measure.set(m);
      this.loading.set(false);
    });
    this.hedisService.getMeasureMembers(id).subscribe(res => {
      this.members.set(res.data);
      this.loadingMembers.set(false);
    });
  }
}
