import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopbarComponent } from '../topbar/topbar.component';
import { BreadcrumbsComponent } from '../../shared/components/breadcrumbs/breadcrumbs.component';
import { IdleTimeoutService } from '../../core/services/idle-timeout.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TopbarComponent, BreadcrumbsComponent],
  template: `
    <div class="app-shell">
      <!-- Overlay for mobile -->
      @if (mobileOpen()) {
        <div class="overlay" (click)="mobileOpen.set(false)"></div>
      }

      <!-- Sidebar -->
      <aside class="sidebar"
             [class.collapsed]="collapsed()"
             [class.mobile-open]="mobileOpen()">
        <app-sidebar [collapsed]="collapsed()" (navClick)="mobileOpen.set(false)"></app-sidebar>
      </aside>

      <!-- Main -->
      <div class="main-content">
        <header class="topbar">
          <app-topbar (toggleSidebar)="onToggle()"></app-topbar>
        </header>
        <app-breadcrumbs></app-breadcrumbs>
        <main class="page-content" id="main-content" tabindex="-1">
          <router-outlet></router-outlet>
        </main>
        <footer class="app-footer">
          {{ copyright.prefix }}<a [href]="copyright.url" target="_blank" rel="noopener">{{ copyright.label }}</a>
        </footer>
      </div>
    </div>
  `,
  styles: [`
    .overlay {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.4);
      z-index: 99;
    }

    .app-footer {
      flex-shrink: 0;
      text-align: right;
      padding: 10px 16px;
      font-size: 0.75rem;
      color: #90A4AE;
      border-top: 1px solid #ECEFF1;
      background: #fff;

      a {
        color: #005F6B;
        text-decoration: none;
        &:hover { text-decoration: underline; }
      }
    }

    @media (max-width: 768px) {
      .sidebar {
        position: fixed !important;
        height: 100%;
        transform: translateX(-100%);
        transition: transform 0.3s;
        z-index: 100;

        &.mobile-open { transform: translateX(0); }
      }
    }
  `],
})
export class ShellComponent implements OnInit {
  private readonly idleTimeout = inject(IdleTimeoutService);

  collapsed  = signal(false);
  mobileOpen = signal(false);

  ngOnInit(): void { this.idleTimeout.start(); }

  readonly copyright = (() => {
    const host = window.location.hostname;
    if (host.includes('thehillengroup.net'))
      return { prefix: '©2025 ', label: 'The Hillen Group, LLC', url: 'https://www.thehillengroup.net' };
    return { prefix: '©2025 ', label: 'mikeetaylor.com', url: 'https://www.mikeetaylor.com' };
  })();

  @HostListener('window:resize')
  onResize() {
    if (window.innerWidth > 768) this.mobileOpen.set(false);
  }

  onToggle(): void {
    if (window.innerWidth <= 768) {
      this.mobileOpen.update(v => !v);
    } else {
      this.collapsed.update(v => !v);
    }
  }
}
