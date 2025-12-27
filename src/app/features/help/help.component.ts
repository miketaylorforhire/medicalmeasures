import { Component, inject, signal, computed } from '@angular/core';
import { AuthService, UserRole } from '../../core/auth/auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';

interface Term {
  term: string;
  acronym?: string;
  definition: string;
  category: string;
  allowedRoles?: UserRole[];
}

const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.platform) ? 'Cmd+K' : 'Ctrl+K';

const TERMS: Term[] = [
  // Core (A–Z)
  { term: 'HEDIS', acronym: 'Healthcare Effectiveness Data and Information Set', category: 'Core', definition: 'A set of standardized performance measures developed by NCQA used by health plans to measure care quality and service.' },
  { term: 'Measurement Year', category: 'Core', definition: 'The calendar year during which clinical services are tracked. Plans report HEDIS results based on care delivered in this window.' },
  { term: 'NCQA', acronym: 'National Committee for Quality Assurance', category: 'Core', definition: 'The non-profit organization that develops and maintains HEDIS measures and accredits health plans.' },
  { term: 'Star Rating', category: 'Core', definition: 'CMS\'s 1–5 star quality rating for Medicare Advantage plans. Many Star measures align directly with HEDIS, linking performance to plan revenue.' },
  // Measures (A–Z)
  { term: 'Benchmark', category: 'Measures', definition: 'A published performance target — typically NCQA\'s national 50th, 75th, or 90th percentile — used to evaluate a plan\'s standing.' },
  { term: 'Denominator', category: 'Measures', definition: 'The total pool of members who qualify for a measure based on age, enrollment, and clinical criteria.' },
  { term: 'Exception', category: 'Measures', definition: 'A member who may be removed from the denominator based on a clinician-documented reason. Unlike exclusions, exceptions require evidence.' },
  { term: 'Exclusion', category: 'Measures', definition: 'A member automatically removed from the denominator due to a clinical condition (e.g., hospice). No documentation is required.' },
  { term: 'NCQA Percentile', category: 'Measures', definition: 'National performance benchmarks published by NCQA — 25th, 50th, 75th, and 90th percentiles. Plans compare their rate against these to gauge standing.' },
  { term: 'Numerator', category: 'Measures', definition: 'The count of eligible members who received the required service or met the measure criteria. Higher numerator = better performance.' },
  { term: 'Rate', category: 'Measures', definition: 'Performance expressed as a percentage: Numerator ÷ Denominator × 100.' },
  { term: 'Year-over-Year (YoY)', category: 'Measures', definition: 'Change in a measure\'s rate compared to the prior measurement year, shown in percentage points. Positive YoY indicates improvement.' },
  // Data (A–Z)
  { term: 'Administrative Method', category: 'Data', definition: 'Rate calculation using only claims and encounter data — no medical record review.' },
  { term: 'Hybrid Method', category: 'Data', definition: 'Combines administrative data with medical record review (abstraction) to calculate rates. Generally yields higher rates than admin-only.' },
  { term: 'Hybrid Sample', category: 'Data', definition: 'A randomized sample of members (typically 411) drawn from the denominator for hybrid measures. Only members in the sample require chart chasing.' },
  { term: 'Supplemental Data', category: 'Data', definition: 'Data from sources outside claims — such as EHRs, lab feeds, or immunization registries — used to close gaps without full abstraction.' },
  // Workflow (A–Z)
  { term: 'Abstraction', category: 'Workflow', definition: 'Manual review of medical records to extract clinical data that satisfies numerator criteria not captured in claims.' },
  { term: 'Care Gap', category: 'Workflow', definition: 'A specific unmet service for an eligible member required by a HEDIS measure. Closing gaps improves the numerator count.' },
  { term: 'Chase List', category: 'Workflow', definition: 'The prioritized list of members whose medical records must be retrieved and abstracted for hybrid measures. Used to track record-request progress.' },
  { term: 'Outreach', category: 'Workflow', definition: 'Proactive member engagement (calls, letters, portal messages) to schedule needed services before year-end.' },
  { term: 'Prospective Closure', category: 'Workflow', definition: 'Closing a gap before the service occurs — typically by scheduling an appointment or preventive visit.' },
  { term: 'Provider Attribution', category: 'Workflow', definition: 'Assigning a member to a primary care provider for accountability reporting and coordinated outreach.' },
  { term: 'Retrospective Closure', category: 'Workflow', definition: 'Closing a gap after the service is already completed, by submitting claims or supplemental data.' },
  // App (A–Z)
  { term: 'Audit Log', category: 'App', allowedRoles: ['admin', 'auditor'], definition: 'Settings → Audit Log. Tracks every create, update, approve, and delete action with user, timestamp, and details. Export to CSV for compliance.' },
  { term: 'Care Gap Funnel', category: 'App', definition: 'Dashboard chart breaking care gaps into Open, In Progress, Closed, and Excluded buckets for a quick workflow snapshot.' },
  { term: 'Global Search', category: 'App', definition: `Press ${SHORTCUT} to open a unified search across members, measures, reports, and care gaps.` },
  { term: 'Report Export', category: 'App', definition: 'On any report detail page, click Export PDF to download a submission-ready PDF with measure table and summary stats.' },
  { term: 'User Management', category: 'App', allowedRoles: ['admin'], definition: 'Admin-only page at Settings → Manage Users for adding, editing, deactivating, and deleting users and assigning roles.' },
];

const CATEGORIES = ['All', 'Core', 'Measures', 'Data', 'Workflow', 'App'];

@Component({
  selector: 'app-help',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatCardModule,
    MatChipsModule,
    MatDividerModule,
  ],
  template: `
    <div class="help-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Help &amp; Glossary</h1>
          <p class="page-subtitle">HEDIS terminology reference for MedicalMeasures</p>
        </div>
      </div>

      <!-- Search + Filter -->
      <div class="search-row">
        <mat-form-field appearance="outline" class="search-field">
          <mat-label>Search terms…</mat-label>
          <input matInput [(ngModel)]="query" (ngModelChange)="onQuery($event)">
          <mat-icon matSuffix>search</mat-icon>
        </mat-form-field>

        <div class="category-chips">
          @for (cat of categories; track cat) {
            <button class="cat-chip" [class.active]="activeCategory() === cat"
                    (click)="activeCategory.set(cat)">
              {{ cat }}
            </button>
          }
        </div>
      </div>

      <!-- Results count -->
      <p class="result-count text-muted">
        {{ filtered().length }} {{ filtered().length === 1 ? 'term' : 'terms' }}
      </p>

      <!-- Terms -->
      <div class="terms-list">
        @for (term of filtered(); track term.term) {
          <div class="term-card">
            <div class="term-header">
              <span class="term-name">{{ term.term }}</span>
              <span class="term-category">{{ term.category }}</span>
            </div>
            @if (term.acronym) {
              <div class="term-acronym">{{ term.acronym }}</div>
            }
            <p class="term-def">{{ term.definition }}</p>
          </div>
        } @empty {
          <div class="no-results">
            <mat-icon>search_off</mat-icon>
            <p>No terms match your search.</p>
          </div>
        }
      </div>

      <!-- Formula quick-ref -->
      <mat-divider class="my-4"></mat-divider>
      <h2 class="section-title">Key Formulas</h2>
      <div class="formula-row">
        <div class="formula-box">
          <div class="formula-label">Performance Rate</div>
          <code>Numerator ÷ Denominator × 100</code>
        </div>
        <div class="formula-box">
          <div class="formula-label">Adjusted Denominator</div>
          <code>Eligible − Exclusions − Exceptions</code>
        </div>
        <div class="formula-box">
          <div class="formula-label">Gap Closure Rate</div>
          <code>Gaps Closed ÷ Total Open Gaps × 100</code>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .help-page { max-width: 900px; }

    .help-header {
      margin-bottom: 24px;
      h1 { margin: 0; font-size: 1.75rem; font-weight: 700; color: #005F6B; }
      p { margin: 4px 0 0; }
    }

    .search-row {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }

    .search-field { flex: 1; min-width: 220px; }

    .category-chips {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .cat-chip {
      padding: 6px 16px;
      border-radius: 20px;
      border: 1px solid #B0BEC5;
      background: #fff;
      color: #546E7A;
      font-size: 0.85rem;
      cursor: pointer;
      transition: all 0.15s;

      &:hover { border-color: #005F6B; color: #00838F; }
      &.active { background: #007C91; border-color: #005F6B; color: #fff; }
    }

    .result-count { margin: 0 0 16px; font-size: 0.85rem; }

    .terms-list {
      display: flex;
      flex-direction: column;
      gap: 1px;
      border: 1px solid #ECEFF1;
      border-radius: 8px;
      overflow: hidden;
    }

    .term-card {
      background: #fff;
      padding: 16px 20px;
      border-bottom: 1px solid #ECEFF1;

      &:last-child { border-bottom: none; }
      &:hover { background: #F9FAFB; }
    }

    .term-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 2px;
    }

    .term-name {
      font-size: 1rem;
      font-weight: 700;
      color: #005F6B;
    }

    .term-category {
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #fff;
      background: #007C91;
      padding: 2px 8px;
      border-radius: 10px;
      white-space: nowrap;
    }

    .term-acronym {
      font-size: 0.78rem;
      color: #78909C;
      font-style: italic;
      margin-bottom: 6px;
    }

    .term-def {
      margin: 4px 0 0;
      color: #37474F;
      font-size: 0.9rem;
      line-height: 1.6;
    }

    .no-results {
      text-align: center;
      padding: 48px;
      color: #90A4AE;
      mat-icon { font-size: 40px; width: 40px; height: 40px; }
      p { margin: 8px 0 0; }
    }

    .my-4 { margin: 32px 0; }

    h2.section-title { font-size: 1.1rem; font-weight: 600; color: #37474F; margin-bottom: 16px; }

    .formula-row {
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
    }

    .formula-box {
      flex: 1;
      min-width: 200px;
      background: #F5F5F5;
      border-radius: 8px;
      padding: 16px;

      .formula-label {
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: #78909C;
        margin-bottom: 8px;
      }

      code {
        font-size: 0.9rem;
        color: #005F6B;
        font-weight: 600;
      }
    }
  `],
})
export class HelpComponent {
  readonly categories = CATEGORIES;
  private readonly auth = inject(AuthService);

  activeCategory = signal('All');
  query = '';
  searchSignal = signal('');

  onQuery(val: string) {
    this.searchSignal.set(val.toLowerCase().trim());
  }

  filtered = computed(() => {
    const cat = this.activeCategory();
    const q = this.searchSignal();
    const role = this.auth.role();
    return TERMS.filter(t => {
      if (t.allowedRoles && (!role || !t.allowedRoles.includes(role))) return false;
      const matchesCat = cat === 'All' || t.category === cat;
      const matchesQ = !q ||
        t.term.toLowerCase().includes(q) ||
        t.definition.toLowerCase().includes(q) ||
        (t.acronym?.toLowerCase().includes(q) ?? false);
      return matchesCat && matchesQ;
    });
  });
}
