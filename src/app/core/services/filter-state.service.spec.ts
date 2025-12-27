/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { FilterStateService } from './filter-state.service';

describe('FilterStateService', () => {
  let service: FilterStateService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(FilterStateService);
  });

  it('initializes with empty filters', () => {
    expect(service.cgSearch()).toBe('');
    expect(service.cgFilterStatus()).toBe('');
    expect(service.cgFilterPriority()).toBe('');
  });

  it('persists filter changes to localStorage', (done) => {
    service.cgSearch.set('diabetes');
    service.cgFilterStatus.set('open');
    setTimeout(() => {
      const raw = localStorage.getItem('mm_cg_filters');
      expect(raw).toBeTruthy();
      const parsed = JSON.parse(raw!);
      expect(parsed.search).toBe('diabetes');
      expect(parsed.status).toBe('open');
      done();
    }, 10);
  });

  it('saves, applies, and deletes named views', () => {
    service.cgSearch.set('hypertension');
    service.cgFilterStatus.set('open');
    service.cgFilterPriority.set('high');

    const view = service.saveCgView('Open HTN High Pri');
    expect(service.cgSavedViews().length).toBe(1);
    expect(view.name).toBe('Open HTN High Pri');

    service.clearCgFilters();
    expect(service.cgSearch()).toBe('');

    service.applyCgView(view.id);
    expect(service.cgSearch()).toBe('hypertension');
    expect(service.cgFilterStatus()).toBe('open');
    expect(service.cgFilterPriority()).toBe('high');

    service.deleteCgView(view.id);
    expect(service.cgSavedViews().length).toBe(0);
  });

  it('replaces existing view with same name instead of duplicating', () => {
    service.cgSearch.set('first');
    service.saveCgView('My View');
    service.cgSearch.set('second');
    service.saveCgView('My View');
    expect(service.cgSavedViews().length).toBe(1);
    expect(service.cgSavedViews()[0].filters.search).toBe('second');
  });

  it('clearCgFilters resets all three fields', () => {
    service.cgSearch.set('x');
    service.cgFilterStatus.set('open');
    service.cgFilterPriority.set('low');
    service.clearCgFilters();
    expect(service.cgSearch()).toBe('');
    expect(service.cgFilterStatus()).toBe('');
    expect(service.cgFilterPriority()).toBe('');
  });
});
