import { Routes } from '@angular/router';

export const MEASURES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./measure-list/measure-list.component').then(m => m.MeasureListComponent),
  },
  {
    path: ':measureId',
    loadComponent: () => import('./measure-detail/measure-detail.component').then(m => m.MeasureDetailComponent),
  },
  {
    path: ':measureId/chase-list',
    loadComponent: () => import('./chase-list/chase-list.component').then(m => m.ChaseListComponent),
  },
];
