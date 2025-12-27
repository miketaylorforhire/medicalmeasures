import { Component, input } from '@angular/core';
import { MeasureStatus } from '../../../core/models/hedis-measure.model';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span class="status-chip" [class]="cssClass()">{{ label() }}</span>`,
})
export class StatusBadgeComponent {
  status = input.required<MeasureStatus | string>();

  label() {
    const map: Record<string, string> = {
      on_track:        'On Track',
      at_risk:         'At Risk',
      below_threshold: 'Below Threshold',
      not_started:     'Not Started',
      submitted:       'Submitted',
    };
    return map[this.status()] ?? this.status();
  }

  cssClass() {
    const map: Record<string, string> = {
      on_track:        'on-track',
      at_risk:         'at-risk',
      below_threshold: 'below-threshold',
      not_started:     'not-started',
      submitted:       'submitted',
    };
    return map[this.status()] ?? '';
  }
}
