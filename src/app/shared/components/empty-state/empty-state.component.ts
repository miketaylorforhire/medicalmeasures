import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, MatButtonModule],
  template: `
    <div class="empty">
      <div class="empty-icon-wrap">
        <mat-icon>{{ icon() || 'inbox' }}</mat-icon>
      </div>
      <h3 class="empty-title">{{ title() }}</h3>
      @if (message()) { <p class="empty-message">{{ message() }}</p> }
      @if (ctaLabel() && ctaLink()) {
        <a mat-raised-button color="primary" [routerLink]="ctaLink()" class="empty-cta">
          @if (ctaIcon()) { <mat-icon>{{ ctaIcon() }}</mat-icon> }
          {{ ctaLabel() }}
        </a>
      }
    </div>
  `,
  styles: [`
    .empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 56px 24px;
      color: #546E7A;
    }
    .empty-icon-wrap {
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: #E0F7FA;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 16px;

      mat-icon { font-size: 36px; width: 36px; height: 36px; color: #005F6B; }
    }
    .empty-title {
      margin: 0 0 6px;
      font-size: 1.1rem;
      font-weight: 700;
      color: #263238;
    }
    .empty-message {
      margin: 0 0 20px;
      font-size: 0.9rem;
      max-width: 420px;
      line-height: 1.5;
    }
    .empty-cta { margin-top: 4px; }
    .empty-cta mat-icon { margin-right: 6px; font-size: 18px; width: 18px; height: 18px; }
  `],
})
export class EmptyStateComponent {
  icon     = input<string>();
  title    = input.required<string>();
  message  = input<string>();
  ctaLabel = input<string>();
  ctaLink  = input<any[] | string>();
  ctaIcon  = input<string>();
}
