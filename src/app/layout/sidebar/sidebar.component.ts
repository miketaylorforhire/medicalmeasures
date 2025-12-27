import { Component, computed, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatRippleModule } from '@angular/material/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService, UserRole } from '../../core/auth/auth.service';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  roles?: UserRole[]; // undefined = all roles
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard',   icon: 'dashboard',    route: '/dashboard' },
  { label: 'Measures',    icon: 'analytics',    route: '/measures',    roles: ['admin', 'quality_analyst', 'auditor'] },
  { label: 'Members',     icon: 'people',       route: '/members',     roles: ['admin', 'quality_analyst', 'provider', 'auditor', 'abstractor'] },
  { label: 'Care Gaps',   icon: 'fact_check',   route: '/care-gaps',   roles: ['admin', 'quality_analyst', 'provider', 'auditor'] },
  { label: 'Abstraction', icon: 'description',  route: '/abstraction', roles: ['admin', 'quality_analyst', 'abstractor'] },
  { label: 'Reports',     icon: 'summarize',    route: '/reports',     roles: ['admin', 'quality_analyst', 'auditor'] },
  { label: 'Import Data', icon: 'upload',       route: '/import',      roles: ['admin'] },
  { label: 'Help',        icon: 'help_outline', route: '/help' },
];

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatRippleModule, MatTooltipModule],
  template: `
    <div class="sidebar-inner" [class.collapsed]="collapsed()">
      <div class="sidebar-header">
        @if (!collapsed()) {
          <span class="nav-label brand">Main Navigation</span>
        }
      </div>

      <nav class="sidebar-nav">
        @for (item of navItems(); track item.route) {
          <a class="nav-item"
             [routerLink]="item.route"
             routerLinkActive="active"
             #rla="routerLinkActive"
             [attr.aria-current]="rla.isActive ? 'page' : null"
             matRipple
             [matTooltip]="collapsed() ? item.label : ''"
             matTooltipPosition="right"
             (click)="navClick.emit()">
            <mat-icon class="nav-icon">{{ item.icon }}</mat-icon>
            @if (!collapsed()) {
              <span class="nav-label">{{ item.label }}</span>
            }
          </a>
        }
      </nav>
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; height: 100%; }

    .sidebar-inner {
      height: 100%;
      background: #fff;
      color: #37474F;
      overflow: hidden;
      transition: width 0.3s;
      border-right: 1px solid #E0E0E0;
      display: flex;
      flex-direction: column;
    }

    .sidebar-header {
      height: 64px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      padding: 0 16px;
      background: #005F6B;

      @media (max-width: 768px) { display: none; }
    }

    .sidebar-nav {
      display: flex;
      flex-direction: column;
      padding: 8px 0;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      color: #546E7A;
      text-decoration: none;
      cursor: pointer;
      transition: background 0.15s, color 0.15s;
      border-left: 3px solid transparent;

      &:hover {
        background: #F5F5F5;
        color: #212121;
      }

      &.active {
        background: #E0F7FA;
        color: #00838F;
        border-left-color: #005F6B;
      }
    }

    .nav-icon { flex-shrink: 0; font-size: 20px; width: 20px; height: 20px; }

    .nav-label {
      font-size: 0.875rem;
      white-space: nowrap;

      &.brand {
        font-size: 0.7rem;
        text-transform: uppercase;
        letter-spacing: 1px;
        color: rgba(255,255,255,0.85);
      }
    }
  `],
})
export class SidebarComponent {
  private readonly auth = inject(AuthService);

  collapsed = input(false);
  navClick  = output<void>();

  navItems = computed(() => {
    const role = this.auth.role();
    return NAV_ITEMS.filter(item =>
      !item.roles || !role || item.roles.includes(role)
    );
  });
}
