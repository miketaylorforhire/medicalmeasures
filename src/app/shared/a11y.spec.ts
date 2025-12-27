/// <reference types="jasmine" />
import axe from 'axe-core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';

import { ConfirmDialogComponent } from './components/confirm-dialog/confirm-dialog.component';
import { EmptyStateComponent } from './components/empty-state/empty-state.component';
import { StatusBadgeComponent } from './components/status-badge/status-badge.component';

const AXE_OPTIONS: axe.RunOptions = {
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
};

async function expectNoViolations(root: HTMLElement): Promise<void> {
  const results = await axe.run(root, AXE_OPTIONS);
  if (results.violations.length) {
    // eslint-disable-next-line no-console
    console.error('axe violations:', JSON.stringify(results.violations, null, 2));
  }
  expect(results.violations).toEqual([]);
}

describe('a11y: ConfirmDialogComponent', () => {
  let fixture: ComponentFixture<ConfirmDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmDialogComponent, NoopAnimationsModule],
      providers: [
        { provide: MatDialogRef, useValue: { close: () => {} } },
        { provide: MAT_DIALOG_DATA, useValue: { title: 'Delete user?', message: 'Permanently delete Jane Doe?', confirmLabel: 'Delete', destructive: true } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ConfirmDialogComponent);
    fixture.detectChanges();
  });

  it('has no WCAG 2.1 AA violations', async () => {
    await expectNoViolations(fixture.nativeElement);
  });
});

describe('a11y: EmptyStateComponent', () => {
  let fixture: ComponentFixture<EmptyStateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmptyStateComponent, NoopAnimationsModule],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(EmptyStateComponent);
    fixture.componentRef.setInput('title', 'No care gaps found');
    fixture.componentRef.setInput('message', 'Try adjusting your filters.');
    fixture.componentRef.setInput('icon', 'fact_check');
    fixture.componentRef.setInput('ctaLabel', 'Clear filters');
    fixture.componentRef.setInput('ctaLink', ['/care-gaps']);
    fixture.detectChanges();
  });

  it('has no WCAG 2.1 AA violations', async () => {
    await expectNoViolations(fixture.nativeElement);
  });
});

describe('a11y: StatusBadgeComponent', () => {
  it('at-risk status has no contrast violations', async () => {
    await TestBed.configureTestingModule({
      imports: [StatusBadgeComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(StatusBadgeComponent);
    fixture.componentRef.setInput('status', 'at_risk');
    fixture.detectChanges();
    await expectNoViolations(fixture.nativeElement);
  });

  it('below_threshold status has no contrast violations', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [StatusBadgeComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(StatusBadgeComponent);
    fixture.componentRef.setInput('status', 'below_threshold');
    fixture.detectChanges();
    await expectNoViolations(fixture.nativeElement);
  });
});
