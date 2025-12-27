import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

interface Shortcut {
  keys: string[];
  label: string;
}

interface ShortcutGroup {
  title: string;
  items: Shortcut[];
}

const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = IS_MAC ? '⌘' : 'Ctrl';

const GROUPS: ShortcutGroup[] = [
  {
    title: 'Navigation',
    items: [
      { keys: [MOD, 'K'], label: 'Open global search' },
      { keys: ['?'],       label: 'Show this shortcut help' },
      { keys: ['Esc'],     label: 'Close dialog or dropdown' },
    ],
  },
  {
    title: 'Search Dialog',
    items: [
      { keys: ['↑'], label: 'Previous result' },
      { keys: ['↓'], label: 'Next result' },
      { keys: ['↵'], label: 'Open selected result' },
    ],
  },
];

@Component({
  selector: 'app-shortcuts-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatIconModule, MatButtonModule],
  template: `
    <div class="shortcuts-dialog">
      <div class="header">
        <h2><mat-icon>keyboard</mat-icon> Keyboard Shortcuts</h2>
        <button mat-icon-button (click)="ref.close()" aria-label="Close">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      @for (group of groups; track group.title) {
        <div class="group">
          <h3>{{ group.title }}</h3>
          @for (sc of group.items; track sc.label) {
            <div class="row">
              <div class="keys">
                @for (k of sc.keys; track $index; let last = $last) {
                  <kbd>{{ k }}</kbd>
                  @if (!last && sc.keys.length > 1) { <span class="plus">+</span> }
                }
              </div>
              <div class="label">{{ sc.label }}</div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .shortcuts-dialog { min-width: 360px; }

    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;

      h2 {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0;
        font-size: 1.1rem;
        color: #37474F;
      }

      mat-icon { color: #005F6B; }
    }

    .group {
      margin-bottom: 16px;

      h3 {
        font-size: 0.75rem;
        font-weight: 700;
        color: #78909C;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin: 0 0 6px;
      }
    }

    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 0;
      border-bottom: 1px solid #F5F5F5;

      &:last-child { border-bottom: none; }

      .label { font-size: 0.88rem; color: #455A64; }
      .keys { display: flex; align-items: center; gap: 3px; }
      .plus { font-size: 0.75rem; color: #90A4AE; }

      kbd {
        background: #F5F7FA;
        border: 1px solid #CFD8DC;
        border-radius: 4px;
        padding: 2px 7px;
        font-family: monospace;
        font-size: 0.78rem;
        color: #37474F;
        box-shadow: 0 1px 0 #CFD8DC;
      }
    }
  `],
})
export class ShortcutsDialogComponent {
  constructor(public ref: MatDialogRef<ShortcutsDialogComponent>) {}
  groups = GROUPS;
}
