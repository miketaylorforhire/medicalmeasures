import { Injectable, effect, signal } from '@angular/core';

export interface CgFilterState {
  search: string;
  status: string;
  priority: string;
}

export interface CgSavedView {
  id: string;
  name: string;
  filters: CgFilterState;
}

const CG_LAST_KEY  = 'mm_cg_filters';
const CG_VIEWS_KEY = 'mm_cg_saved_views';

function loadCgFilters(): CgFilterState {
  try {
    const raw = localStorage.getItem(CG_LAST_KEY);
    if (raw) return { search: '', status: '', priority: '', ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return { search: '', status: '', priority: '' };
}

function loadCgViews(): CgSavedView[] {
  try {
    const raw = localStorage.getItem(CG_VIEWS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

@Injectable({ providedIn: 'root' })
export class FilterStateService {
  // ── Care Gaps Worklist ─────────────────────────────────────────────────────
  private readonly initial = loadCgFilters();
  readonly cgSearch         = signal(this.initial.search);
  readonly cgFilterStatus   = signal(this.initial.status);
  readonly cgFilterPriority = signal(this.initial.priority);
  readonly cgSavedViews     = signal<CgSavedView[]>(loadCgViews());

  constructor() {
    effect(() => {
      const state: CgFilterState = {
        search:   this.cgSearch(),
        status:   this.cgFilterStatus(),
        priority: this.cgFilterPriority(),
      };
      try { localStorage.setItem(CG_LAST_KEY, JSON.stringify(state)); } catch { /* quota */ }
    });
    effect(() => {
      try { localStorage.setItem(CG_VIEWS_KEY, JSON.stringify(this.cgSavedViews())); } catch { /* quota */ }
    });
  }

  saveCgView(name: string): CgSavedView {
    const view: CgSavedView = {
      id: 'v' + Date.now().toString(36),
      name,
      filters: {
        search:   this.cgSearch(),
        status:   this.cgFilterStatus(),
        priority: this.cgFilterPriority(),
      },
    };
    this.cgSavedViews.update(list => [view, ...list.filter(v => v.name !== name)]);
    return view;
  }

  applyCgView(id: string): void {
    const view = this.cgSavedViews().find(v => v.id === id);
    if (!view) return;
    this.cgSearch.set(view.filters.search);
    this.cgFilterStatus.set(view.filters.status);
    this.cgFilterPriority.set(view.filters.priority);
  }

  deleteCgView(id: string): void {
    this.cgSavedViews.update(list => list.filter(v => v.id !== id));
  }

  clearCgFilters(): void {
    this.cgSearch.set('');
    this.cgFilterStatus.set('');
    this.cgFilterPriority.set('');
  }

  // ── Measure List ───────────────────────────────────────────────────────────
  readonly mlSearch         = signal('');
  readonly mlSelectedDomain = signal('');
  readonly mlSelectedStatus = signal('');
  readonly mlViewMode       = signal<'card' | 'table'>(
    (localStorage.getItem('ml_view_mode') as 'card' | 'table') ?? 'card'
  );
  readonly mlPageIndex      = signal(0);
  readonly mlPageSize       = signal(10);

  // ── Favorite Measures ──────────────────────────────────────────────────────
  readonly favoriteMeasures = signal<string[]>(loadFavorites());

  toggleFavorite(measureId: string): void {
    this.favoriteMeasures.update(list => {
      const next = list.includes(measureId)
        ? list.filter(id => id !== measureId)
        : [...list, measureId];
      try { localStorage.setItem('mm_fav_measures', JSON.stringify(next)); } catch { /* quota */ }
      return next;
    });
  }

  isFavorite(measureId: string): boolean {
    return this.favoriteMeasures().includes(measureId);
  }
}

function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem('mm_fav_measures');
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}
