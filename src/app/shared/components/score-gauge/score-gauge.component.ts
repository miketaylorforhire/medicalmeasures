import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-score-gauge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="gauge-wrapper" [style.width.px]="size()" [style.height.px]="size() * 0.6">
      <svg [attr.width]="size()" [attr.height]="size() * 0.6" [attr.viewBox]="'0 0 ' + size() + ' ' + size() * 0.6" overflow="visible">
        <!-- Background arc -->
        <path [attr.d]="bgArc()" fill="none" stroke="#ECEFF1" [attr.stroke-width]="strokeWidth()"/>
        <!-- Value arc -->
        <path [attr.d]="valueArc()" fill="none" [attr.stroke]="color()" [attr.stroke-width]="strokeWidth()"
              stroke-linecap="round"/>
        <!-- Benchmark needle -->
        @if (benchmark()) {
          <line [attr.x1]="needleBase().x" [attr.y1]="needleBase().y"
                [attr.x2]="needleTip().x"  [attr.y2]="needleTip().y"
                stroke="#455A64" stroke-width="2" stroke-dasharray="4 2"/>
        }
        <!-- Rate text -->
        <text [attr.x]="cx()" [attr.y]="cy() + 10"
              text-anchor="middle" font-size="20" font-weight="700" [attr.fill]="color()">
          {{ rate() | number:'1.1-1' }}%
        </text>
      </svg>
    </div>
  `,
  styles: [`.gauge-wrapper { display: inline-block; }`],
})
export class ScoreGaugeComponent {
  rate      = input.required<number>();
  benchmark = input<number>();
  size      = input(180);

  cx = computed(() => this.size() / 2);
  cy = computed(() => this.size() * 0.55);
  r  = computed(() => this.size() * 0.4);
  strokeWidth = computed(() => this.size() * 0.08);

  private startAngle = -Math.PI;
  private endAngle   = 0;

  private polar(angle: number, radius?: number) {
    const r = radius ?? this.r();
    return {
      x: this.cx() + r * Math.cos(angle),
      y: this.cy() + r * Math.sin(angle),
    };
  }

  private arcPath(start: number, end: number): string {
    const s = this.polar(start);
    const e = this.polar(end);
    const large = end - start > Math.PI ? 1 : 0;
    return `M ${s.x} ${s.y} A ${this.r()} ${this.r()} 0 ${large} 1 ${e.x} ${e.y}`;
  }

  bgArc    = computed(() => this.arcPath(this.startAngle, this.endAngle));
  valueArc = computed(() => {
    const angle = this.startAngle + (this.rate() / 100) * Math.PI;
    return this.arcPath(this.startAngle, angle);
  });

  color = computed(() => {
    const r = this.rate();
    if (r >= 80) return '#2E7D32';
    if (r >= 60) return '#F57F17';
    return '#C62828';
  });

  needleBase = computed(() => {
    const angle = this.startAngle + ((this.benchmark() ?? 0) / 100) * Math.PI;
    return this.polar(angle, this.r() - this.strokeWidth());
  });
  needleTip = computed(() => {
    const angle = this.startAngle + ((this.benchmark() ?? 0) / 100) * Math.PI;
    return this.polar(angle, this.r() + this.strokeWidth() * 0.5);
  });
}
