import { Component, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'app-copy-button',
  standalone: true,
  imports: [MatIconModule, MatTooltipModule],
  template: `
    <button type="button"
            class="copy-btn"
            (click)="copy($event)"
            [matTooltip]="copied() ? 'Copied!' : tooltip()"
            [attr.aria-label]="'Copy ' + (value() || 'value')">
      <mat-icon>{{ copied() ? 'check' : 'content_copy' }}</mat-icon>
    </button>
  `,
  styles: [`
    .copy-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      padding: 0;
      margin-left: 4px;
      background: none;
      border: none;
      cursor: pointer;
      color: #90A4AE;
      vertical-align: middle;
      border-radius: 3px;
      transition: background 0.12s, color 0.12s;

      &:hover { background: #ECEFF1; color: #005F6B; }

      mat-icon {
        font-size: 14px;
        width: 14px;
        height: 14px;
      }
    }
  `],
})
export class CopyButtonComponent {
  value = input.required<string>();
  tooltip = input<string>('Copy to clipboard');

  copied = signal(false);

  async copy(e: Event): Promise<void> {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(this.value());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1200);
    } catch { /* clipboard denied */ }
  }
}
