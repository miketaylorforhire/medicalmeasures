import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule, Sort } from '@angular/material/sort';
import { HedisService } from '../../../core/services/hedis.service';
import { HedisMeasure, HedisDomain, HEDIS_DOMAIN_LABELS } from '../../../core/models/hedis-measure.model';
import { FilterStateService } from '../../../core/services/filter-state.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { RateFormatPipe } from '../../../shared/pipes/rate-format.pipe';
import { ClickableRowDirective } from '../../../shared/directives/clickable-row.directive';

@Component({
  selector: 'app-measure-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ClickableRowDirective,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatTooltipModule,
    MatPaginatorModule,
    MatTableModule,
    MatSortModule,
    StatusBadgeComponent,
    RateFormatPipe,
  ],
  template: `
    <div class="measures-page">
      <div class="page-header">
        <h1 class="page-title">HEDIS Measures</h1>
      </div>

      <!-- Filter bar -->
      <mat-card class="filter-bar mb-4">
        <mat-card-content>
          <div class="row g-2 align-items-center">
            <div class="col-12 col-md-4">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Search</mat-label>
                <input matInput [ngModel]="search()" (ngModelChange)="onSearchChange($event)" placeholder="Measure name or ID…">
                <mat-icon matSuffix>search</mat-icon>
              </mat-form-field>
            </div>
            <div class="col-12 col-md-3">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Domain</mat-label>
                <mat-select [ngModel]="selectedDomain()" (ngModelChange)="onFilterChange(selectedDomain, $event)">
                  <mat-option value="">All Domains</mat-option>
                  @for (d of domainOptions; track d.value) {
                    <mat-option [value]="d.value">{{ d.label }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>
            </div>
            <div class="col-12 col-md-3">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Status</mat-label>
                <mat-select [ngModel]="selectedStatus()" (ngModelChange)="onFilterChange(selectedStatus, $event)">
                  <mat-option value="">All Statuses</mat-option>
                  <mat-option value="on_track">On Track</mat-option>
                  <mat-option value="at_risk">At Risk</mat-option>
                  <mat-option value="below_threshold">Below Threshold</mat-option>
                  <mat-option value="not_started">Not Started</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
            <div class="col-12 col-md-2 d-flex gap-2 align-items-center">
              <button mat-icon-button
                      [color]="favoritesOnly() ? 'primary' : ''"
                      (click)="toggleFavoritesOnly()"
                      [matTooltip]="favoritesOnly() ? 'Show all measures' : 'Show favorites only'"
                      aria-label="Toggle favorites filter">
                <mat-icon [class.is-fav]="favoritesOnly()">{{ favoritesOnly() ? 'star' : 'star_border' }}</mat-icon>
              </button>
              <button mat-icon-button [color]="viewMode() === 'card' ? 'primary' : ''"
                      (click)="setViewMode('card')" matTooltip="Card view" aria-label="Card view">
                <mat-icon>grid_view</mat-icon>
              </button>
              <button mat-icon-button [color]="viewMode() === 'table' ? 'primary' : ''"
                      (click)="setViewMode('table')" matTooltip="Table view" aria-label="Table view">
                <mat-icon>table_rows</mat-icon>
              </button>
            </div>
          </div>
        </mat-card-content>
      </mat-card>

      @if (loading()) {
        <div class="spinner-center"><mat-spinner></mat-spinner></div>
      } @else if (viewMode() === 'card') {
        <!-- Card grid -->
        <div class="row g-3">
          @for (m of paginated(); track m.id) {
            <div class="col-12 col-sm-6 col-xl-4">
              <mat-card class="measure-card status-card" [ngClass]="m.status"
                        [routerLink]="['/measures', m.measureId]">
                <mat-card-content>
                  <div class="card-top">
                    <span class="measure-id-badge">{{ m.measureId }}</span>
                    <app-status-badge [status]="m.status"></app-status-badge>
                    <button mat-icon-button class="card-fav"
                            (click)="toggleFavorite($event, m.measureId)"
                            [attr.aria-label]="isFavorite(m.measureId) ? 'Remove from favorites' : 'Add to favorites'">
                      <mat-icon [class.is-fav]="isFavorite(m.measureId)">
                        {{ isFavorite(m.measureId) ? 'star' : 'star_border' }}
                      </mat-icon>
                    </button>
                  </div>
                  <div class="measure-name">{{ m.name }}</div>
                  <div class="rate-display">
                    <span class="rate-big">{{ m.rate | rateFormat }}</span>
                    @if (m.benchmark) {
                      <span class="benchmark text-muted"> / {{ m.benchmark | rateFormat }} benchmark</span>
                    }
                  </div>
                  <div class="card-meta text-muted">
                    <mat-icon style="font-size:14px;width:14px;height:14px">category</mat-icon>
                    {{ domainLabel(m.domain) }}
                  </div>
                  <div class="trend-mini">
                    @for (t of (m.trend ?? []); track $index) {
                      <div class="trend-bar" [style.height.px]="t * 0.3"
                           [style.background]="t >= 75 ? '#2E7D32' : t >= 60 ? '#F57F17' : '#C62828'">
                      </div>
                    }
                  </div>
                </mat-card-content>
              </mat-card>
            </div>
          }
        </div>
      } @else {
        <!-- Table view -->
        <mat-card>
          <mat-card-content class="p-0">
            <table mat-table [dataSource]="paginated()" matSort (matSortChange)="onSortChange($event)" aria-label="HEDIS measures">
              <ng-container matColumnDef="favorite">
                <th mat-header-cell *matHeaderCellDef aria-label="Favorite"></th>
                <td mat-cell *matCellDef="let m" class="fav-cell">
                  <button mat-icon-button
                          (click)="toggleFavorite($event, m.measureId)"
                          [attr.aria-label]="isFavorite(m.measureId) ? 'Remove from favorites' : 'Add to favorites'">
                    <mat-icon [class.is-fav]="isFavorite(m.measureId)">
                      {{ isFavorite(m.measureId) ? 'star' : 'star_border' }}
                    </mat-icon>
                  </button>
                </td>
              </ng-container>
              <ng-container matColumnDef="measureId">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>ID</th>
                <td mat-cell *matCellDef="let m"><span class="measure-id-badge">{{ m.measureId }}</span></td>
              </ng-container>
              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Measure Name</th>
                <td mat-cell *matCellDef="let m">{{ m.name }}</td>
              </ng-container>
              <ng-container matColumnDef="domain">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Domain</th>
                <td mat-cell *matCellDef="let m" class="text-muted small-cell">{{ domainLabel(m.domain) }}</td>
              </ng-container>
              <ng-container matColumnDef="rate">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Rate</th>
                <td mat-cell *matCellDef="let m"><strong>{{ m.rate | rateFormat }}</strong></td>
              </ng-container>
              <ng-container matColumnDef="benchmark">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Benchmark</th>
                <td mat-cell *matCellDef="let m" class="text-muted">{{ m.benchmark ? (m.benchmark | rateFormat) : '—' }}</td>
              </ng-container>
              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Status</th>
                <td mat-cell *matCellDef="let m"><app-status-badge [status]="m.status"></app-status-badge></td>
              </ng-container>
              <ng-container matColumnDef="dataSource">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Data Source</th>
                <td mat-cell *matCellDef="let m" class="text-muted small-cell">{{ m.dataSource | titlecase }}</td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
              <tr mat-row *matRowDef="let r; columns: displayedColumns"
                  appClickableRow
                  [routerLink]="['/measures', r.measureId]" class="clickable-row"></tr>
            </table>
          </mat-card-content>
        </mat-card>
      }

      @if (!loading() && filtered().length === 0) {
        <div class="no-results text-muted">No measures match your filters.</div>
      }

      @if (!loading() && filtered().length > 0) {
        <mat-paginator
          [length]="filtered().length"
          [pageIndex]="pageIndex()"
          [pageSize]="pageSize()"
          [pageSizeOptions]="[10, 20, 50]"
          showFirstLastButtons
          (page)="onPage($event)">
        </mat-paginator>
      }
    </div>
  `,
  styles: [`
    .spinner-center { display: flex; justify-content: center; padding: 48px; }

    mat-icon.is-fav { color: #F9A825; }

    .fav-cell {
      width: 44px;
      padding-right: 0 !important;
    }
    .fav-cell button { width: 36px; height: 36px; line-height: 36px; }

    .card-fav {
      margin-left: auto;
    }
    .filter-bar mat-card-content { padding-bottom: 0 !important; }
    .full-width { width: 100%; }

    .measure-card {
      cursor: pointer;
      transition: box-shadow 0.2s, transform 0.1s;
      &:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.12); transform: translateY(-1px); }
    }

    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }

    .measure-id-badge {
      background: #E3F2FD;
      color: #1565C0;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 0.8rem;
      font-weight: 600;
    }

    .measure-name {
      font-size: 0.95rem;
      font-weight: 600;
      color: #37474F;
      margin-bottom: 8px;
      line-height: 1.3;
    }

    .rate-display { margin-bottom: 6px; }
    .rate-big { font-size: 1.6rem; font-weight: 700; color: #005F6B; }
    .benchmark { font-size: 0.8rem; }

    .card-meta {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 0.75rem;
      margin-bottom: 10px;
    }

    .trend-mini {
      display: flex;
      align-items: flex-end;
      gap: 3px;
      height: 24px;
    }
    .trend-bar {
      width: 8px;
      border-radius: 2px 2px 0 0;
      min-height: 4px;
    }

    .clickable-row { cursor: pointer; }
    .small-cell { font-size: 0.85rem; }

    .no-results { text-align: center; padding: 48px; font-size: 1rem; }

    mat-paginator { border-top: 1px solid #E0E0E0; margin-top: 16px; }
  `],
})
export class MeasureListComponent implements OnInit {
  private readonly hedisService = inject(HedisService);
  private readonly filterState  = inject(FilterStateService);

  measures = signal<HedisMeasure[]>([]);
  loading  = signal(true);

  readonly search         = this.filterState.mlSearch;
  readonly selectedDomain = this.filterState.mlSelectedDomain;
  readonly selectedStatus = this.filterState.mlSelectedStatus;
  readonly viewMode       = this.filterState.mlViewMode;
  readonly pageIndex      = this.filterState.mlPageIndex;
  readonly pageSize       = this.filterState.mlPageSize;
  readonly favorites      = this.filterState.favoriteMeasures;

  favoritesOnly = signal(false);

  domainOptions = Object.entries(HEDIS_DOMAIN_LABELS).map(([value, label]) => ({ value, label }));
  displayedColumns = ['favorite', 'measureId', 'name', 'domain', 'rate', 'benchmark', 'status', 'dataSource'];

  isFavorite = (measureId: string) => this.favorites().includes(measureId);

  toggleFavorite(e: Event, measureId: string): void {
    e.stopPropagation();
    this.filterState.toggleFavorite(measureId);
  }

  toggleFavoritesOnly(): void {
    this.favoritesOnly.update(v => !v);
    this.pageIndex.set(0);
  }

  sortCol = signal<string>('');
  sortDir = signal<'asc' | 'desc'>('asc');

  filtered = computed(() => {
    const s = this.search().toLowerCase();
    const favsOnly = this.favoritesOnly();
    const favs = this.favorites();
    return this.measures().filter(m => {
      const matchSearch = !s || m.name.toLowerCase().includes(s) || m.measureId.toLowerCase().includes(s);
      const matchDomain = !this.selectedDomain() || m.domain === this.selectedDomain();
      const matchStatus = !this.selectedStatus() || m.status === this.selectedStatus();
      const matchFav = !favsOnly || favs.includes(m.measureId);
      return matchSearch && matchDomain && matchStatus && matchFav;
    });
  });

  paginated = computed(() => {
    const col = this.sortCol();
    const dir = this.sortDir();
    let data = this.filtered().slice();

    if (col) {
      data.sort((a, b) => {
        let av: string | number;
        let bv: string | number;
        switch (col) {
          case 'measureId':  av = a.measureId;       bv = b.measureId;       break;
          case 'name':       av = a.name;             bv = b.name;            break;
          case 'domain':     av = a.domain;           bv = b.domain;          break;
          case 'rate':       av = a.rate;             bv = b.rate;            break;
          case 'benchmark':  av = a.benchmark ?? 0;   bv = b.benchmark ?? 0;  break;
          case 'status':     av = a.status;           bv = b.status;          break;
          case 'dataSource': av = a.dataSource;       bv = b.dataSource;      break;
          default:           av = '';                 bv = '';
        }
        const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
        return dir === 'asc' ? cmp : -cmp;
      });
    }

    const start = this.pageIndex() * this.pageSize();
    return data.slice(start, start + this.pageSize());
  });

  domainLabel(d: HedisDomain) { return HEDIS_DOMAIN_LABELS[d] ?? d; }

  onSortChange(sort: Sort): void {
    this.sortCol.set(sort.active);
    this.sortDir.set(sort.direction || 'asc');
    this.pageIndex.set(0);
  }

  setViewMode(mode: 'card' | 'table'): void {
    this.filterState.mlViewMode.set(mode);
    localStorage.setItem('ml_view_mode', mode);
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.pageIndex.set(0);
  }

  onFilterChange(sig: ReturnType<typeof signal<string>>, value: string): void {
    sig.set(value);
    this.pageIndex.set(0);
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  ngOnInit(): void {
    this.hedisService.getMeasures().subscribe(m => {
      this.measures.set(m);
      this.loading.set(false);
    });
  }
}
