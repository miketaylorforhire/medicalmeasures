import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';

export const REPORTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./report-viewer/report-viewer.component').then(m => m.ReportViewerComponent),
  },
  {
    path: 'new',
    loadComponent: () => import('./report-builder/report-builder.component').then(m => m.ReportBuilderComponent),
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: ':id',
    loadComponent: () => import('./report-detail/report-detail.component').then(m => m.ReportDetailComponent),
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./report-builder/report-builder.component').then(m => m.ReportBuilderComponent),
    canDeactivate: [unsavedChangesGuard],
  },
];
