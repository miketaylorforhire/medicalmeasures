import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
  selector: 'app-help-tip',
  standalone: true,
  imports: [MatIconModule, MatTooltipModule],
  template: `
    <mat-icon class="tip" [matTooltip]="text()" matTooltipPosition="above" matTooltipClass="help-tip-tooltip">
      help_outline
    </mat-icon>
  `,
  styles: [`
    .tip {
      font-size: 14px;
      width: 14px;
      height: 14px;
      color: #90A4AE;
      cursor: help;
      vertical-align: middle;
      margin-left: 4px;

      &:hover { color: #005F6B; }
    }
  `],
})
export class HelpTipComponent {
  text = input.required<string>();
}
