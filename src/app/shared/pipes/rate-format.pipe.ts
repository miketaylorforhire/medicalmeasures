import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'rateFormat', standalone: true })
export class RateFormatPipe implements PipeTransform {
  transform(value: number, decimals = 1): string {
    return `${value.toFixed(decimals)}%`;
  }
}
