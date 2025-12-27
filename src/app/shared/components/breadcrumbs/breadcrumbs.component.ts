import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { filter } from 'rxjs/operators';

interface Crumb {
  label: string;
  link?: string;
}

const LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  measures: 'Measures',
  'chase-list': 'Chase List',
  'care-gaps': 'Care Gaps',
  abstraction: 'Abstraction',
  reports: 'Reports',
  edit: 'Edit',
  new: 'New',
  members: 'Members',
  profile: 'Profile',
  import: 'Import',
  settings: 'Settings',
  users: 'User Management',
  'audit-log': 'Audit Log',
  help: 'Help',
  'forgot-password': 'Forgot Password',
  'reset-password': 'Reset Password',
};

@Component({
  selector: 'app-breadcrumbs',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule],
  template: `
    @if (crumbs().length > 1) {
      <nav class="crumbs" aria-label="Breadcrumb">
        @for (c of crumbs(); track $index; let last = $last) {
          @if (c.link && !last) {
            <a [routerLink]="c.link">{{ c.label }}</a>
          } @else {
            <span [class.current]="last">{{ c.label }}</span>
          }
          @if (!last) {
            <mat-icon class="sep">chevron_right</mat-icon>
          }
        }
      </nav>
    }
  `,
  styles: [`
    .crumbs {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 0.8rem;
      color: #78909C;
      padding: 12px 24px 0;
      flex-wrap: wrap;

      a {
        color: #005F6B;
        text-decoration: none;
        &:hover { text-decoration: underline; }
      }

      .current { color: #37474F; font-weight: 500; }

      .sep { font-size: 16px; width: 16px; height: 16px; color: #B0BEC5; }
    }
  `],
})
export class BreadcrumbsComponent {
  private readonly router = inject(Router);

  crumbs = signal<Crumb[]>(this.build(this.router.url));

  constructor() {
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(e => this.crumbs.set(this.build(e.urlAfterRedirects)));
  }

  private build(url: string): Crumb[] {
    const path = url.split('?')[0].split('#')[0];
    const parts = path.split('/').filter(Boolean);
    if (!parts.length) return [];

    const crumbs: Crumb[] = [{ label: 'Home', link: '/dashboard' }];
    let built = '';
    parts.forEach((seg, i) => {
      built += '/' + seg;
      const isLast = i === parts.length - 1;
      const label = LABELS[seg] ?? this.labelFromId(seg, parts[i - 1]);
      crumbs.push({ label, link: isLast ? undefined : built });
    });
    return crumbs;
  }

  private labelFromId(seg: string, parent: string | undefined): string {
    // Heuristic: if the parent was a known list, treat seg as an id
    if (parent && LABELS[parent]) return this.prettifyId(seg);
    return LABELS[seg] ?? this.prettifyId(seg);
  }

  private prettifyId(seg: string): string {
    // Uppercase HEDIS codes (2–4 letters), otherwise leave as-is
    if (/^[A-Z]{2,4}$/.test(seg)) return seg;
    return seg.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }
}
