import { Directive, Input } from '@angular/core';

@Directive({
  selector: '[appClickableRow]',
  standalone: true,
  host: {
    'class': 'clickable-row',
    '[attr.tabindex]': 'enabled ? 0 : null',
    '[attr.role]': 'enabled ? "button" : null',
    '(keydown.enter)': 'activate($event)',
    '(keydown.space)': 'activate($event)',
  },
})
export class ClickableRowDirective {
  private _enabled = true;

  @Input() set appClickableRow(v: boolean | '' | null | undefined) {
    this._enabled = v !== false && v !== null && v !== undefined;
  }

  get enabled(): boolean {
    return this._enabled;
  }

  activate(e: Event): void {
    if (!this._enabled) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).click();
  }
}
