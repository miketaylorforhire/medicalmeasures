import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth/auth.guard';
import { ShellComponent } from './layout/shell/shell.component';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./core/auth/login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./core/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent),
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./core/auth/reset-password/reset-password.component').then(m => m.ResetPasswordComponent),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
      },
      {
        path: 'measures',
        canActivate: [roleGuard(['admin', 'quality_analyst', 'auditor'])],
        loadChildren: () => import('./features/measures/measures.routes').then(m => m.MEASURES_ROUTES),
      },
      {
        path: 'care-gaps',
        canActivate: [roleGuard(['admin', 'quality_analyst', 'provider', 'auditor'])],
        loadChildren: () => import('./features/care-gaps/care-gaps.routes').then(m => m.CARE_GAPS_ROUTES),
      },
      {
        path: 'abstraction',
        canActivate: [roleGuard(['admin', 'quality_analyst', 'abstractor'])],
        loadChildren: () => import('./features/abstraction/abstraction.routes').then(m => m.ABSTRACTION_ROUTES),
      },
      {
        path: 'reports',
        canActivate: [roleGuard(['admin', 'quality_analyst', 'auditor'])],
        loadChildren: () => import('./features/reports/reports.routes').then(m => m.REPORTS_ROUTES),
      },
      {
        path: 'members',
        canActivate: [roleGuard(['admin', 'quality_analyst', 'provider', 'auditor', 'abstractor'])],
        loadComponent: () => import('./features/members/member-list.component').then(m => m.MemberListComponent),
      },
      {
        path: 'members/:memberId',
        canActivate: [roleGuard(['admin', 'quality_analyst', 'provider', 'auditor', 'abstractor'])],
        loadComponent: () => import('./features/members/member-detail.component').then(m => m.MemberDetailComponent),
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent),
      },
      {
        path: 'import',
        canActivate: [roleGuard(['admin'])],
        loadComponent: () => import('./features/import/import.component').then(m => m.ImportComponent),
      },
      {
        path: 'settings',
        canActivate: [roleGuard(['admin'])],
        loadComponent: () => import('./features/settings/settings.component').then(m => m.SettingsComponent),
      },
      {
        path: 'settings/users',
        canActivate: [roleGuard(['admin'])],
        loadComponent: () => import('./features/settings/users/user-management.component').then(m => m.UserManagementComponent),
      },
      {
        path: 'settings/audit-log',
        canActivate: [roleGuard(['admin', 'auditor'])],
        loadComponent: () => import('./features/settings/audit-log/audit-log.component').then(m => m.AuditLogComponent),
      },
      {
        path: 'help',
        loadComponent: () => import('./features/help/help.component').then(m => m.HelpComponent),
      },
      {
        path: 'notifications',
        loadComponent: () => import('./features/notifications/notifications.component').then(m => m.NotificationsComponent),
      },
      {
        path: '**',
        loadComponent: () => import('./features/not-found/not-found.component').then(m => m.NotFoundComponent),
      },
    ],
  },
];
