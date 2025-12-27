import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData, ChartOptions } from 'chart.js';
import { HedisService } from '../../core/services/hedis.service';
import { CareGapService } from '../../core/services/care-gap.service';
import { AbstractionService } from '../../core/services/abstraction.service';
import { AuthService } from '../../core/auth/auth.service';
import { HedisMeasure, HEDIS_DOMAIN_LABELS, HedisDomain } from '../../core/models/hedis-measure.model';
import { CareGap } from '../../core/models/care-gap.model';
import { RateFormatPipe } from '../../shared/pipes/rate-format.pipe';
import { HelpTipComponent } from '../../shared/components/help-tip/help-tip.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    BaseChartDirective,
    RateFormatPipe,
    HelpTipComponent,
  ],
  template: `
    <div class="dash">

      <!-- Page header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">Dashboard</h1>
          <span class="dash-year">Measurement Year 2026</span>
        </div>
        <span class="page-subtitle" style="padding-top:6px">{{ today | date:'MMMM d, yyyy' }}</span>
      </div>

      <!-- KPIs: admin / quality_analyst / auditor -->
      @if (showMeasures()) {
        <div class="kpi-row">
          <div class="stat-card" style="--accent:#1976D2">
            <div class="stat-icon-wrap" style="background:#E3F2FD">
              <mat-icon style="color:#1976D2">analytics</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-value">{{ totalMeasures() }}</div>
              <div class="stat-label">
                Total Measures
                <app-help-tip text="Count of HEDIS measures currently tracked for the active measurement year."></app-help-tip>
              </div>
            </div>
          </div>
          <div class="stat-card" style="--accent:#2E7D32">
            <div class="stat-icon-wrap" style="background:#E8F5E9">
              <mat-icon style="color:#2E7D32">check_circle</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-value">{{ onTrack() }}</div>
              <div class="stat-label">
                On Track
                <app-help-tip text="Measures whose current rate meets or exceeds the NCQA benchmark."></app-help-tip>
              </div>
            </div>
            <div class="stat-sub">of {{ totalMeasures() }} measures</div>
          </div>
          <div class="stat-card" style="--accent:#E65100">
            <div class="stat-icon-wrap" style="background:#FFF3E0">
              <mat-icon style="color:#E65100">fact_check</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-value">{{ openGaps() }}</div>
              <div class="stat-label">
                Open Care Gaps
                <app-help-tip text="Unmet services for eligible members that count toward a HEDIS numerator. Closing gaps improves rates."></app-help-tip>
              </div>
            </div>
            <div class="stat-sub">{{ highPriorityGaps() }} high priority</div>
          </div>
          <div class="stat-card" style="--accent:#6A1B9A">
            <div class="stat-icon-wrap" style="background:#F3E5F5">
              <mat-icon style="color:#6A1B9A">pending_actions</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-value">{{ pendingAbstractions() }}</div>
              <div class="stat-label">
                Pending Abstractions
                <app-help-tip text="Medical records awaiting manual chart review to extract numerator-qualifying data."></app-help-tip>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- KPIs: provider -->
      @if (isProvider()) {
        <div class="kpi-row">
          <div class="stat-card" style="--accent:#E65100">
            <div class="stat-icon-wrap" style="background:#FFF3E0">
              <mat-icon style="color:#E65100">fact_check</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-value">{{ openGaps() }}</div>
              <div class="stat-label">Open Care Gaps</div>
            </div>
          </div>
          <div class="stat-card" style="--accent:#C62828">
            <div class="stat-icon-wrap" style="background:#FFEBEE">
              <mat-icon style="color:#C62828">priority_high</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-value">{{ highPriorityGaps() }}</div>
              <div class="stat-label">High Priority Gaps</div>
            </div>
          </div>
          <div class="stat-card" style="--accent:#1976D2">
            <div class="stat-icon-wrap" style="background:#E3F2FD">
              <mat-icon style="color:#1976D2">sync</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-value">{{ inProgressGaps() }}</div>
              <div class="stat-label">In Progress</div>
            </div>
          </div>
          <div class="stat-card" style="--accent:#2E7D32">
            <div class="stat-icon-wrap" style="background:#E8F5E9">
              <mat-icon style="color:#2E7D32">check_circle</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-value">{{ closedGaps() }}</div>
              <div class="stat-label">Resolved Gaps</div>
            </div>
          </div>
        </div>
      }

      <!-- KPIs: abstractor -->
      @if (isAbstractor()) {
        <div class="kpi-row">
          <div class="stat-card" style="--accent:#546E7A">
            <div class="stat-icon-wrap" style="background:#ECEFF1">
              <mat-icon style="color:#546E7A">hourglass_empty</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-value">{{ pendingAbstractions() }}</div>
              <div class="stat-label">Pending</div>
            </div>
          </div>
          <div class="stat-card" style="--accent:#1976D2">
            <div class="stat-icon-wrap" style="background:#E3F2FD">
              <mat-icon style="color:#1976D2">pending_actions</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-value">{{ inProgressAbstractions() }}</div>
              <div class="stat-label">In Progress</div>
            </div>
          </div>
          <div class="stat-card" style="--accent:#E65100">
            <div class="stat-icon-wrap" style="background:#FFF3E0">
              <mat-icon style="color:#E65100">rate_review</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-value">{{ needsReviewAbstractions() }}</div>
              <div class="stat-label">Awaiting QA Review</div>
            </div>
          </div>
          <div class="stat-card" style="--accent:#C62828">
            <div class="stat-icon-wrap" style="background:#FFEBEE">
              <mat-icon style="color:#C62828">cancel</mat-icon>
            </div>
            <div class="stat-body">
              <div class="stat-value">{{ rejectedAbstractions() }}</div>
              <div class="stat-label">Rejected — Needs Fix</div>
            </div>
          </div>
        </div>
      }

      <!-- Charts row: admin / quality_analyst / auditor only -->
      @if (showCharts() && !loadingMeasures()) {
        <div class="charts-row">
          <div class="panel">
            <div class="panel-header">
              <span class="panel-title">Domain Performance</span>
              <span class="panel-sub">Avg rate by domain</span>
            </div>
            <div class="chart-wrap">
              <canvas baseChart
                [type]="'bar'"
                [data]="domainBarData()"
                [options]="domainBarOptions">
              </canvas>
            </div>
          </div>
          <div class="panel">
            <div class="panel-header">
              <span class="panel-title">Status Distribution</span>
              <span class="panel-sub">Measures by status</span>
            </div>
            <div class="chart-wrap donut-wrap">
              <canvas baseChart
                [type]="'doughnut'"
                [data]="statusDonutData()"
                [options]="statusDonutOptions">
              </canvas>
            </div>
          </div>
        </div>

        <div class="charts-row">
          <div class="panel">
            <div class="panel-header">
              <span class="panel-title">Rate Trend (3 Years)</span>
              <span class="panel-sub">Portfolio average rate over time</span>
            </div>
            <div class="chart-wrap">
              <canvas baseChart
                [type]="'line'"
                [data]="rateTrendData()"
                [options]="rateTrendOptions">
              </canvas>
            </div>
          </div>
          <div class="panel">
            <div class="panel-header">
              <span class="panel-title">Care Gap Funnel</span>
              <span class="panel-sub">Status breakdown of care gaps</span>
            </div>
            <div class="chart-wrap">
              <canvas baseChart
                [type]="'bar'"
                [data]="gapFunnelData()"
                [options]="gapFunnelOptions">
              </canvas>
            </div>
          </div>
        </div>
      }

      <!-- Main grid -->
      <div class="main-grid" [class.two-col]="!showMeasures()">

        <!-- Measures snapshot: admin / quality_analyst / auditor -->
        @if (showMeasures()) {
          <div class="panel">
            <div class="panel-header">
              <span class="panel-title">Measures Snapshot</span>
              <a class="panel-link" routerLink="/measures">View all</a>
            </div>
            @if (loadingMeasures()) {
              <div class="spinner-center"><mat-spinner diameter="36"></mat-spinner></div>
            } @else {
              <div class="measure-list">
                @for (m of measures().slice(0, 9); track m.measureId) {
                  <a class="measure-row" [routerLink]="['/measures', m.measureId]">
                    <span class="mid">{{ m.measureId }}</span>
                    <span class="mname">{{ m.name }}</span>
                    <span class="mrate" [class.good]="m.rate >= 75" [class.warn]="m.rate < 75">
                      {{ m.rate | rateFormat }}
                    </span>
                    <span class="mbadge" [ngClass]="statusClass(m.status)">{{ statusLabel(m.status) }}</span>
                  </a>
                }
              </div>
            }
          </div>
        }

        <!-- Top care gaps: admin / quality_analyst / provider / auditor -->
        @if (showCareGaps()) {
          <div class="panel">
            <div class="panel-header">
              <span class="panel-title">Top Care Gaps</span>
              <a class="panel-link" routerLink="/care-gaps">View all</a>
            </div>
            @if (loadingGaps()) {
              <div class="spinner-center"><mat-spinner diameter="36"></mat-spinner></div>
            } @else {
              <div class="gap-list">
                @for (g of topGaps(); track g.id) {
                  <a class="gap-row" [routerLink]="['/care-gaps', g.id]">
                    <span class="gpriority" [ngClass]="g.priority">{{ g.priority[0].toUpperCase() }}</span>
                    <div class="ginfo">
                      <span class="gmember">{{ g.memberName }}</span>
                      <span class="gmeasure">{{ g.measureName }}</span>
                    </div>
                    <mat-icon class="gap-arrow">chevron_right</mat-icon>
                  </a>
                }
              </div>
            }
          </div>
        }

        <!-- My abstractions queue: abstractor only -->
        @if (isAbstractor()) {
          <div class="panel">
            <div class="panel-header">
              <span class="panel-title">My Abstraction Queue</span>
              <a class="panel-link" routerLink="/abstraction">View all</a>
            </div>
            <div class="abs-list">
              @for (a of topAbstractions(); track a.id) {
                <a class="abs-row" [routerLink]="['/abstraction', a.id]">
                  <div class="abs-info">
                    <span class="abs-member">{{ a.memberName }}</span>
                    <span class="abs-measure">{{ a.measureName }}</span>
                  </div>
                  <span class="abs-badge" [ngClass]="absStatusClass(a.status)">{{ absStatusLabel(a.status) }}</span>
                </a>
              } @empty {
                <div class="empty-state">
                  <mat-icon>done_all</mat-icon>
                  <span>Queue is clear</span>
                </div>
              }
            </div>
          </div>
        }

        <!-- Recent activity -->
        <div class="panel">
          <div class="panel-header">
            <span class="panel-title">Recent Activity</span>
          </div>
          <div class="activity-feed">
            @for (a of recentActivity(); track a.id) {
              <div class="feed-item">
                <div class="feed-dot" [class]="a.type"></div>
                <div class="feed-body">
                  <span class="feed-text">{{ a.title }}</span>
                  <span class="feed-meta">{{ a.meta }}</span>
                </div>
              </div>
            } @empty {
              <div class="empty-state">
                <mat-icon>history</mat-icon>
                <span>No recent activity</span>
              </div>
            }
          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .dash { max-width: 1200px; }

    .dash-year {
      display: inline-block;
      margin-top: 6px;
      font-size: 0.8rem;
      background: #E3F2FD;
      color: #1565C0;
      padding: 2px 10px;
      border-radius: 12px;
      font-weight: 500;
    }

    /* KPI row */
    .kpi-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 24px;

      @media (max-width: 900px) { grid-template-columns: repeat(2, 1fr); }
      @media (max-width: 500px) { grid-template-columns: 1fr; }
    }

    .stat-card {
      background: #fff;
      border-radius: 10px;
      padding: 18px 20px;
      display: flex;
      align-items: center;
      gap: 14px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.08);
      border-top: 3px solid var(--accent);
      position: relative;
    }
    .stat-icon-wrap {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .stat-body { flex: 1; }
    .stat-value { font-size: 1.75rem; font-weight: 700; color: #212121; line-height: 1; }
    .stat-label { font-size: 0.78rem; color: #78909C; margin-top: 4px; }
    .stat-sub {
      position: absolute;
      bottom: 10px;
      right: 14px;
      font-size: 0.7rem;
      color: #90A4AE;
    }

    /* Charts row */
    .charts-row {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 16px;
      margin-bottom: 16px;

      @media (max-width: 900px) { grid-template-columns: 1fr; }
    }

    .chart-wrap {
      padding: 16px 20px 20px;
      height: 240px;
      position: relative;
    }
    .donut-wrap { height: 260px; }

    /* Main grid */
    .main-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 16px;

      &.two-col { grid-template-columns: 1fr 1fr; }

      @media (max-width: 1100px) { grid-template-columns: 1fr 1fr !important; }
      @media (max-width: 700px)  { grid-template-columns: 1fr !important; }
    }

    .panel {
      background: #fff;
      border-radius: 10px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.08);
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .panel-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      padding: 16px 20px 12px;
      border-bottom: 1px solid #F0F4F8;
    }
    .panel-title { font-size: 0.95rem; font-weight: 600; color: #37474F; }
    .panel-sub   { font-size: 0.75rem; color: #90A4AE; }
    .panel-link  { font-size: 0.78rem; color: #00838F; text-decoration: none; &:hover { text-decoration: underline; } }

    .spinner-center { display: flex; justify-content: center; padding: 32px; }

    /* Measures list */
    .measure-list { display: flex; flex-direction: column; }
    .measure-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 20px;
      border-bottom: 1px solid #F5F5F5;
      text-decoration: none;
      color: inherit;
      transition: background 0.12s;
      &:last-child { border-bottom: none; }
      &:hover { background: #F9FAFB; }
    }
    .mid {
      font-size: 0.7rem;
      background: #E3F2FD;
      color: #1565C0;
      padding: 2px 6px;
      border-radius: 4px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .mname {
      flex: 1;
      font-size: 0.83rem;
      color: #37474F;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .mrate {
      font-size: 0.83rem;
      font-weight: 700;
      flex-shrink: 0;
      &.good { color: #2E7D32; }
      &.warn { color: #E65100; }
    }
    .mbadge {
      font-size: 0.68rem;
      padding: 2px 8px;
      border-radius: 10px;
      font-weight: 600;
      white-space: nowrap;
      flex-shrink: 0;
      &.on-track    { background: #E8F5E9; color: #2E7D32; }
      &.at-risk     { background: #FFF8E1; color: #F57F17; }
      &.below       { background: #FFEBEE; color: #C62828; }
      &.not-started { background: #ECEFF1; color: #546E7A; }
      &.submitted   { background: #E3F2FD; color: #1565C0; }
    }

    /* Care gaps */
    .gap-list { display: flex; flex-direction: column; }
    .gap-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 16px;
      border-bottom: 1px solid #F5F5F5;
      text-decoration: none;
      color: inherit;
      transition: background 0.12s;
      &:last-child { border-bottom: none; }
      &:hover { background: #F9FAFB; }
    }
    .gpriority {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.7rem;
      font-weight: 700;
      flex-shrink: 0;
      &.high   { background: #FFEBEE; color: #C62828; }
      &.medium { background: #FFF8E1; color: #E65100; }
      &.low    { background: #ECEFF1; color: #546E7A; }
    }
    .ginfo    { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .gmember  { font-size: 0.85rem; font-weight: 500; color: #37474F; }
    .gmeasure { font-size: 0.75rem; color: #90A4AE; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .gap-arrow { font-size: 18px; width: 18px; height: 18px; color: #B0BEC5; flex-shrink: 0; }

    /* Abstraction queue */
    .abs-list { display: flex; flex-direction: column; }
    .abs-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 16px;
      border-bottom: 1px solid #F5F5F5;
      text-decoration: none;
      color: inherit;
      transition: background 0.12s;
      &:last-child { border-bottom: none; }
      &:hover { background: #F9FAFB; }
    }
    .abs-info    { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .abs-member  { font-size: 0.85rem; font-weight: 500; color: #37474F; }
    .abs-measure { font-size: 0.75rem; color: #90A4AE; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .abs-badge {
      font-size: 0.68rem;
      padding: 2px 8px;
      border-radius: 10px;
      font-weight: 600;
      white-space: nowrap;
      flex-shrink: 0;
      &.pending     { background: #ECEFF1; color: #546E7A; }
      &.in-progress { background: #E3F2FD; color: #1565C0; }
      &.rejected    { background: #FFEBEE; color: #C62828; }
    }

    /* Activity feed */
    .activity-feed { padding: 8px 20px 16px; display: flex; flex-direction: column; gap: 0; }
    .feed-item {
      display: flex;
      gap: 12px;
      padding: 10px 0;
      border-bottom: 1px solid #F5F5F5;
      &:last-child { border-bottom: none; }
    }
    .feed-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      margin-top: 5px;
      flex-shrink: 0;
      &.complete { background: #43A047; }
      &.review   { background: #FFA726; }
      &.gap      { background: #1976D2; }
    }
    .feed-body { display: flex; flex-direction: column; gap: 2px; }
    .feed-text { font-size: 0.85rem; color: #37474F; }
    .feed-meta { font-size: 0.75rem; color: #90A4AE; }

    .empty-state {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 24px 20px;
      color: #90A4AE;
      font-size: 0.85rem;
      mat-icon { font-size: 20px; width: 20px; height: 20px; }
    }
  `],
})
export class DashboardComponent implements OnInit {
  private readonly hedisService       = inject(HedisService);
  private readonly careGapService     = inject(CareGapService);
  private readonly abstractionService = inject(AbstractionService);
  private readonly auth               = inject(AuthService);

  // ── Role helpers ───────────────────────────────────────────────────────────
  readonly showMeasures = computed(() =>
    ['admin', 'quality_analyst', 'auditor'].includes(this.auth.role() ?? '')
  );
  readonly showCharts = computed(() =>
    ['admin', 'quality_analyst', 'auditor'].includes(this.auth.role() ?? '')
  );
  readonly showCareGaps = computed(() =>
    ['admin', 'quality_analyst', 'provider', 'auditor'].includes(this.auth.role() ?? '')
  );
  readonly isProvider   = computed(() => this.auth.role() === 'provider');
  readonly isAbstractor = computed(() => this.auth.role() === 'abstractor');

  // ── Data signals ───────────────────────────────────────────────────────────
  measures     = signal<HedisMeasure[]>([]);
  gaps         = signal<CareGap[]>([]);
  abstractions = signal<any[]>([]);

  loadingMeasures = signal(true);
  loadingGaps     = signal(true);

  today = new Date();

  // ── KPI computeds ──────────────────────────────────────────────────────────
  totalMeasures           = computed(() => this.measures().length);
  onTrack                 = computed(() => this.measures().filter(m => m.status === 'on_track').length);
  openGaps                = computed(() => this.gaps().filter(g => g.status === 'open' || g.status === 'in_progress').length);
  highPriorityGaps        = computed(() => this.gaps().filter(g => g.priority === 'high' && (g.status === 'open' || g.status === 'in_progress')).length);
  inProgressGaps          = computed(() => this.gaps().filter(g => g.status === 'in_progress').length);
  closedGaps              = computed(() => this.gaps().filter(g => g.status === 'closed' || g.status === 'excluded').length);
  pendingAbstractions     = computed(() => this.abstractions().filter(a => a.status === 'pending' || a.status === 'in_progress').length);
  inProgressAbstractions  = computed(() => this.abstractions().filter(a => a.status === 'in_progress').length);
  needsReviewAbstractions = computed(() => this.abstractions().filter(a => a.status === 'needs_review').length);
  rejectedAbstractions    = computed(() => this.abstractions().filter(a => a.status === 'rejected').length);

  // ── Panel data ─────────────────────────────────────────────────────────────
  topGaps = computed(() =>
    [...this.gaps()]
      .filter(g => g.status === 'open' || g.status === 'in_progress')
      .sort((a, b) => {
        const p: Record<string, number> = { high: 0, medium: 1, low: 2 };
        return p[a.priority] - p[b.priority];
      })
      .slice(0, 8)
  );

  topAbstractions = computed(() =>
    this.abstractions()
      .filter(a => ['pending', 'in_progress', 'rejected'].includes(a.status))
      .slice(0, 8)
  );

  recentActivity = computed(() => {
    const role = this.auth.role();
    const events: { id: number; type: string; title: string; meta: string; ts: number }[] = [];
    let id = 0;

    if (role !== 'provider') {
      for (const abs of this.abstractions()) {
        for (const entry of abs.auditTrail ?? []) {
          const type = entry.action.toLowerCase().includes('complet') || entry.action === 'Updated'
            ? 'complete' : 'review';
          events.push({
            id:    ++id,
            type,
            title: `${abs.id} — ${entry.action}`,
            meta:  `${entry.user} · ${this.timeAgo(new Date(entry.timestamp))}`,
            ts:    new Date(entry.timestamp).getTime(),
          });
        }
      }
    }

    if (role !== 'abstractor') {
      for (const g of this.gaps()) {
        if (g.lastActivity) {
          const isAssigned = !!g.assignedTo;
          events.push({
            id:    ++id,
            type:  'gap',
            title: `${g.id} ${isAssigned ? 'assigned to ' + g.assignedTo : 'opened'} — ${g.measureName}`,
            meta:  `${g.providerName ?? 'System'} · ${this.timeAgo(new Date(g.lastActivity))}`,
            ts:    new Date(g.lastActivity).getTime(),
          });
        }
      }
    }

    return events.sort((a, b) => b.ts - a.ts).slice(0, 8);
  });

  // ── Charts ─────────────────────────────────────────────────────────────────
  domainSummary = computed(() => {
    const domains: Partial<Record<string, { sum: number; count: number }>> = {};
    for (const m of this.measures()) {
      if (!domains[m.domain]) domains[m.domain] = { sum: 0, count: 0 };
      domains[m.domain]!.sum   += m.rate;
      domains[m.domain]!.count += 1;
    }
    return Object.entries(domains).map(([domain, v]) => ({
      domain,
      label: HEDIS_DOMAIN_LABELS[domain as HedisDomain] ?? domain,
      rate: parseFloat((v!.sum / v!.count).toFixed(1)),
    }));
  });

  domainBarData = computed((): ChartData<'bar'> => {
    const summary = this.domainSummary();
    return {
      labels: summary.map(d => d.label),
      datasets: [
        {
          label: 'Rate',
          data: summary.map(d => d.rate),
          backgroundColor: summary.map(d => d.rate >= 75 ? 'rgba(67,160,71,0.85)' : 'rgba(255,167,38,0.85)'),
          borderRadius: 4,
        },
        {
          label: 'Benchmark (75%)',
          data: summary.map(() => 75),
          backgroundColor: 'rgba(176,190,197,0.4)',
          borderRadius: 4,
        },
      ],
    };
  });

  domainBarOptions: ChartOptions<'bar'> = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        min: 0,
        max: 100,
        ticks: { callback: (v) => `${v}%`, font: { size: 11 } },
        grid: { color: 'rgba(0,0,0,0.05)' },
      },
      y: { ticks: { font: { size: 11 } } },
    },
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: 11 }, boxWidth: 12 } },
      tooltip: { callbacks: { label: (ctx) => ` ${(ctx.parsed.x ?? 0).toFixed(1)}%` } },
    },
  };

  statusDonutData = computed((): ChartData<'doughnut'> => {
    const ms = this.measures();
    return {
      labels: ['On Track', 'At Risk', 'Below Threshold', 'Not Started'],
      datasets: [{
        data: [
          ms.filter(m => m.status === 'on_track').length,
          ms.filter(m => m.status === 'at_risk').length,
          ms.filter(m => m.status === 'below_threshold').length,
          ms.filter(m => m.status === 'not_started').length,
        ],
        backgroundColor: ['#43A047', '#FFA726', '#EF5350', '#90A4AE'],
        borderWidth: 2,
        borderColor: '#fff',
      }],
    };
  });

  statusDonutOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: 11 }, boxWidth: 12 } },
      tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${ctx.parsed}` } },
    },
  };

  rateTrendData = computed((): ChartData<'line'> => {
    const ms = this.measures().filter(m => m.trend && m.trend.length >= 3);
    if (!ms.length) return { labels: [], datasets: [] };
    const years = ['2024', '2025', '2026'];
    const avg = [0, 1, 2].map(i =>
      +(ms.reduce((s, m) => s + (m.trend?.[i] ?? 0), 0) / ms.length).toFixed(1)
    );
    const benchAvg = ms.reduce((s, m) => s + (m.benchmark ?? 0), 0) / ms.length;
    return {
      labels: years,
      datasets: [
        {
          label: 'Avg Rate',
          data: avg,
          borderColor: '#005F6B',
          backgroundColor: 'rgba(0,95,107,0.12)',
          fill: true,
          tension: 0.3,
          pointBackgroundColor: '#005F6B',
          pointRadius: 5,
        },
        {
          label: 'Benchmark',
          data: years.map(() => +benchAvg.toFixed(1)),
          borderColor: '#78909C',
          borderDash: [5, 5],
          pointRadius: 0,
          fill: false,
        },
      ],
    };
  });

  rateTrendOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: 11 }, boxWidth: 12 } },
      tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y}%` } },
    },
    scales: {
      y: { beginAtZero: false, ticks: { callback: (v) => `${v}%`, font: { size: 11 } } },
      x: { ticks: { font: { size: 11 } } },
    },
  };

  gapFunnelData = computed((): ChartData<'bar'> => {
    const gaps = this.gaps();
    const counts = {
      open:        gaps.filter(g => g.status === 'open').length,
      in_progress: gaps.filter(g => g.status === 'in_progress').length,
      closed:      gaps.filter(g => g.status === 'closed').length,
      excluded:    gaps.filter(g => g.status === 'excluded').length,
    };
    return {
      labels: ['Open', 'In Progress', 'Closed', 'Excluded'],
      datasets: [{
        label: 'Care Gaps',
        data: [counts.open, counts.in_progress, counts.closed, counts.excluded],
        backgroundColor: ['#EF5350', '#FFA726', '#43A047', '#90A4AE'],
        borderRadius: 6,
      }],
    };
  });

  gapFunnelOptions: ChartOptions<'bar'> = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (ctx) => ` ${ctx.parsed.x} gaps` } },
    },
    scales: {
      x: { beginAtZero: true, ticks: { font: { size: 11 }, precision: 0 } },
      y: { ticks: { font: { size: 11 } } },
    },
  };

  // ── Helpers ────────────────────────────────────────────────────────────────
  statusClass(s: string): string {
    const m: Record<string, string> = {
      on_track: 'on-track', at_risk: 'at-risk',
      below_threshold: 'below', not_started: 'not-started', submitted: 'submitted',
    };
    return m[s] ?? '';
  }

  statusLabel(s: string): string {
    const m: Record<string, string> = {
      on_track: 'On Track', at_risk: 'At Risk',
      below_threshold: 'Below', not_started: 'Not Started', submitted: 'Submitted',
    };
    return m[s] ?? s;
  }

  absStatusClass(s: string): string {
    const m: Record<string, string> = {
      pending: 'pending', in_progress: 'in-progress', rejected: 'rejected',
    };
    return m[s] ?? 'pending';
  }

  absStatusLabel(s: string): string {
    const m: Record<string, string> = {
      pending: 'Pending', in_progress: 'In Progress', rejected: 'Rejected',
    };
    return m[s] ?? s;
  }

  timeAgo(date: Date): string {
    const sec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (sec < 3600)  return `${Math.max(1, Math.floor(sec / 60))}m ago`;
    if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
    return `${Math.floor(sec / 86400)}d ago`;
  }

  // ── Init ───────────────────────────────────────────────────────────────────
  ngOnInit(): void {
    const role = this.auth.role();

    if (role !== 'provider' && role !== 'abstractor') {
      this.hedisService.getMeasures().subscribe(m => {
        this.measures.set(m);
        this.loadingMeasures.set(false);
      });
    } else {
      this.loadingMeasures.set(false);
    }

    if (role !== 'abstractor') {
      this.careGapService.getCareGaps().subscribe(res => {
        this.gaps.set(res.data);
        this.loadingGaps.set(false);
      });
    } else {
      this.loadingGaps.set(false);
    }

    if (role !== 'provider') {
      this.abstractionService.getAbstractions().subscribe(res => {
        this.abstractions.set(res.data);
      });
    }
  }
}
