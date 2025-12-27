import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';

export const CARE_GAPS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./care-gap-worklist/care-gap-worklist.component').then(m => m.CareGapWorklistComponent),
  },
  {
    path: ':id',
    loadComponent: () => import('./care-gap-detail/care-gap-detail.component').then(m => m.CareGapDetailComponent),
    canDeactivate: [unsavedChangesGuard],
  },
];
