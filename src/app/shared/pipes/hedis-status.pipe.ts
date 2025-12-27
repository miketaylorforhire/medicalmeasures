import { Pipe, PipeTransform } from '@angular/core';
import { MeasureStatus } from '../../core/models/hedis-measure.model';

@Pipe({ name: 'hedisStatus', standalone: true })
export class HedisStatusPipe implements PipeTransform {
  transform(value: MeasureStatus | string): string {
    const map: Record<string, string> = {
      on_track:        'On Track',
      at_risk:         'At Risk',
      below_threshold: 'Below Threshold',
      not_started:     'Not Started',
      submitted:       'Submitted',
    };
    return map[value] ?? value;
  }
}
