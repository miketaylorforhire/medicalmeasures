import { Routes } from '@angular/router';
import { AbstractionQueueComponent } from './abstraction-queue/abstraction-queue.component';
import { AbstractionFormComponent } from './abstraction-form/abstraction-form.component';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';

export const ABSTRACTION_ROUTES: Routes = [
  {
    path: '',
    component: AbstractionQueueComponent,
  },
  {
    path: ':id',
    component: AbstractionFormComponent,
    canDeactivate: [unsavedChangesGuard],
  },
];
