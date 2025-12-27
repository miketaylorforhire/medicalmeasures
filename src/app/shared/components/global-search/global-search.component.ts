import { Component, inject, signal, computed, ViewChild, ElementRef, AfterViewInit, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { HedisService } from '../../../core/services/hedis.service';
import { CareGapService } from '../../../core/services/care-gap.service';
import { ReportService } from '../../../core/services/report.service';
import { MemberService } from '../../../core/services/member.service';
import { HedisMeasure } from '../../../core/models/hedis-measure.model';
import { CareGap } from '../../../core/models/care-gap.model';
import { HedisReport } from '../../../core/models/report.model';
import { Member } from '../../../core/models/member.model';

interface SearchResult {
  kind: 'member' | 'measure' | 'report' | 'care_gap';
  title: string;
  subtitle?: string;
  icon: string;
  link: any[];
}

@Component({
  selector: 'app-global-search',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatDialogModule,
    MatIconModule, MatFormFieldModule, MatInputModule,
  ],
  template: `
    <div class="search-dialog">
      <div class="search-input-wrap">
        <mat-icon class="search-icon">search</mat-icon>
        <input #searchInput
               [ngModel]="query()"
               (ngModelChange)="query.set($event); selectedIdx.set(0)"
               (keydown)="onKey($event)"
               placeholder="Search members, measures, reports, care gaps..."
               class="search-input"
               autocomplete="off">
        <button class="close-btn" (click)="close()" aria-label="Close">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <div class="results-list">
        @if (!query()) {
          <div class="empty-state">
            <mat-icon>search</mat-icon>
            <div>Start typing to search across the app.</div>
            <div class="hint">↑ ↓ to navigate · ↵ to open · Esc to close</div>
          </div>
        } @else if (!results().length) {
          <div class="empty-state">
            <mat-icon>search_off</mat-icon>
            <div>No results for "{{ query() }}"</div>
          </div>
        } @else {
          @for (r of results(); track $index; let i = $index) {
            <button class="result-item"
                    [class.selected]="i === selectedIdx()"
                    (click)="open(r)"
                    (mouseenter)="selectedIdx.set(i)">
              <div class="result-icon" [ngClass]="r.kind">
                <mat-icon>{{ r.icon }}</mat-icon>
              </div>
              <div class="result-text">
                <div class="result-title">{{ r.title }}</div>
                @if (r.subtitle) { <div class="result-sub">{{ r.subtitle }}</div> }
              </div>
              <span class="result-kind">{{ kindLabel(r.kind) }}</span>
            </button>
          }
        }
      </div>
    </div>
  `,
  styles: [`
    :host ::ng-deep .mat-mdc-dialog-surface { padding: 0 !important; }

    .search-dialog {
      width: 600px;
      max-width: 92vw;
      max-height: 72vh;
      display: flex;
      flex-direction: column;
    }

    .search-input-wrap {
      display: flex;
      align-items: center;
      padding: 16px 20px;
      border-bottom: 1px solid #ECEFF1;
      gap: 12px;
    }
    .search-icon { color: #78909C; }
    .search-input {
      flex: 1;
      border: none;
      outline: none;
      font-size: 1rem;
      font-family: Roboto, sans-serif;
      background: transparent;
      color: #212121;
    }
    .close-btn {
      background: none;
      border: none;
      cursor: pointer;
      color: #78909C;
      padding: 4px;
      display: flex;
      &:hover { color: #455A64; }
    }

    .results-list {
      flex: 1;
      overflow-y: auto;
      padding: 8px 0;
    }

    .empty-state {
      text-align: center;
      padding: 48px 24px;
      color: #78909C;

      mat-icon { font-size: 48px; width: 48px; height: 48px; opacity: 0.4; margin-bottom: 12px; }
      .hint { font-size: 0.75rem; margin-top: 8px; color: #B0BEC5; }
    }

    .result-item {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      padding: 12px 20px;
      background: none;
      border: none;
      cursor: pointer;
      font-family: Roboto, sans-serif;
      text-align: left;

      &.selected { background: #E0F7FA; }
    }

    .result-icon {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      mat-icon { font-size: 20px; width: 20px; height: 20px; }

      &.member   { background: #E3F2FD; color: #1565C0; }
      &.measure  { background: #F3E5F5; color: #6A1B9A; }
      &.report   { background: #E8F5E9; color: #2E7D32; }
      &.care_gap { background: #FFF3E0; color: #E65100; }
    }

    .result-text { flex: 1; min-width: 0; }
    .result-title { font-size: 0.9rem; font-weight: 500; color: #212121; }
    .result-sub { font-size: 0.75rem; color: #78909C; margin-top: 2px; }

    .result-kind {
      font-size: 0.68rem;
      font-weight: 600;
      text-transform: uppercase;
      color: #90A4AE;
      padding: 2px 8px;
      border-radius: 10px;
      background: #F5F5F5;
      letter-spacing: 0.3px;
    }
  `],
})
export class GlobalSearchComponent implements OnInit, AfterViewInit {
  private readonly ref          = inject(MatDialogRef<GlobalSearchComponent>);
  private readonly router       = inject(Router);
  private readonly memberSvc    = inject(MemberService);
  private readonly hedisSvc     = inject(HedisService);
  private readonly careGapSvc   = inject(CareGapService);
  private readonly reportSvc    = inject(ReportService);

  @ViewChild('searchInput') searchInput!: ElementRef<HTMLInputElement>;

  query = signal('');
  selectedIdx = signal(0);

  private members  = signal<Member[]>([]);
  private measures = signal<HedisMeasure[]>([]);
  private reports  = signal<HedisReport[]>([]);
  private careGaps = signal<CareGap[]>([]);

  results = computed<SearchResult[]>(() => {
    const q = this.query().toLowerCase().trim();
    if (!q) return [];

    const out: SearchResult[] = [];

    for (const m of this.members()) {
      const full = `${m.firstName} ${m.lastName} ${m.memberId}`.toLowerCase();
      if (full.includes(q)) {
        out.push({
          kind: 'member',
          title: `${m.firstName} ${m.lastName}`,
          subtitle: `${m.memberId}`,
          icon: 'person',
          link: ['/members', m.id],
        });
      }
      if (out.length >= 6) break;
    }

    for (const m of this.measures()) {
      if (m.name.toLowerCase().includes(q) || m.measureId.toLowerCase().includes(q)) {
        out.push({
          kind: 'measure',
          title: m.name,
          subtitle: `${m.measureId} · ${m.rate.toFixed(1)}%`,
          icon: 'analytics',
          link: ['/measures', m.measureId],
        });
      }
      if (out.length >= 12) break;
    }

    for (const r of this.reports()) {
      if (r.reportName.toLowerCase().includes(q)) {
        out.push({
          kind: 'report',
          title: r.reportName,
          subtitle: `${r.measurementYear} · ${r.reportType}`,
          icon: 'description',
          link: ['/reports', r.id],
        });
      }
      if (out.length >= 16) break;
    }

    for (const g of this.careGaps()) {
      const label = `${g.memberName} ${g.measureName}`.toLowerCase();
      if (label.includes(q)) {
        out.push({
          kind: 'care_gap',
          title: `${g.measureName} — ${g.memberName}`,
          subtitle: `${g.priority} · ${g.status}`,
          icon: 'fact_check',
          link: ['/care-gaps', g.id],
        });
      }
      if (out.length >= 20) break;
    }

    return out.slice(0, 20);
  });

  ngOnInit(): void {
    this.memberSvc.getMembers().subscribe(res => this.members.set(res.data));
    this.hedisSvc.getMeasures().subscribe(ms => this.measures.set(ms));
    this.reportSvc.getReports().subscribe(rs => this.reports.set(rs));
    this.careGapSvc.getCareGaps().subscribe(res => this.careGaps.set(res.data));
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.searchInput?.nativeElement?.focus());
  }

  onKey(e: KeyboardEvent): void {
    const results = this.results();
    if (e.key === 'ArrowDown') { e.preventDefault(); this.selectedIdx.update(i => Math.min(i + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.selectedIdx.update(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') {
      const r = results[this.selectedIdx()];
      if (r) this.open(r);
    }
  }

  open(r: SearchResult): void {
    this.router.navigate(r.link);
    this.ref.close();
  }

  close(): void { this.ref.close(); }

  kindLabel(kind: SearchResult['kind']): string {
    return { member: 'Member', measure: 'Measure', report: 'Report', care_gap: 'Care Gap' }[kind];
  }
}
