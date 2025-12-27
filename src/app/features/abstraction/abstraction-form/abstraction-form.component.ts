import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { AbstractionService } from '../../../core/services/abstraction.service';
import {
  AbstractionRecord,
  AbstractionDataElement,
  AbstractionStatus,
} from '../../../core/models/abstraction.model';
import {
  ConfirmDialogComponent,
  ConfirmDialogData,
} from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { CanDeactivateComponent } from '../../../core/guards/unsaved-changes.guard';

@Component({
  selector: 'app-abstraction-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatRadioModule,
    MatExpansionModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatDatepickerModule,
  ],
  template: `
    <div class="abs-form-page">
      <div class="back-nav">
        <button mat-button (click)="goBack()">
          <mat-icon>arrow_back</mat-icon>
          Queue
        </button>
      </div>

      @if (loading()) {
        <div class="spinner-center">
          <mat-spinner></mat-spinner>
        </div>
      } @else if (error()) {
        <div class="error-banner">
          Failed to load record. Please go back and try again.
        </div>
      } @else if (record()) {
        <div class="row g-3">
          <div class="col-12 col-lg-4">
            <mat-card class="context-card">
              <mat-card-header>
                <mat-card-title>Member Context</mat-card-title>
              </mat-card-header>

              <mat-card-content>
                <div class="context-item">
                  <div class="ctx-label">Member</div>
                  <div class="ctx-val">{{ record()!.memberName }}</div>
                </div>

                <mat-divider class="my-2"></mat-divider>

                <div class="context-item">
                  <div class="ctx-label">Measure</div>
                  <div class="ctx-val">{{ record()!.measureName }}</div>
                </div>

                <mat-divider class="my-2"></mat-divider>

                <div class="context-item">
                  <div class="ctx-label">Provider</div>
                  <div class="ctx-val">{{ record()!.providerName }}</div>
                </div>

                <mat-divider class="my-2"></mat-divider>

                <div class="context-item">
                  <div class="ctx-label">Record Date</div>
                  <div class="ctx-val">{{ record()!.recordDate | date:'MM/dd/yyyy' }}</div>
                </div>

                <mat-divider class="my-2"></mat-divider>

                <div class="context-item">
                  <div class="ctx-label">Status</div>
                  <div class="ctx-val">
                    <span class="status-chip" [ngClass]="statusClass(record()!.status)">
                      {{ statusLabel(record()!.status) }}
                    </span>
                  </div>
                </div>
              </mat-card-content>
            </mat-card>
          </div>

          <div class="col-12 col-lg-8">
            <mat-card class="mb-3">
              <mat-card-header>
                <mat-card-title>Data Elements</mat-card-title>
                <mat-card-subtitle>
                  Complete all fields and submit when done.
                </mat-card-subtitle>
              </mat-card-header>

              <mat-card-content>
                @for (el of elements(); track el.elementId) {
                  <div
                    class="data-element"
                    [class.compliant]="el.compliant === true"
                    [class.non-compliant]="el.compliant === false"
                  >
                    <div class="element-label">{{ el.label }}</div>

                    @if (el.type === 'date') {
                      <mat-form-field appearance="outline" class="full-width">
                        <mat-label>Value</mat-label>
                        <input
                          matInput
                          [matDatepicker]="picker"
                          [(ngModel)]="el.uiDate"
                          (dateChange)="onDateChange(el, $event.value)"
                        />
                        <mat-datepicker-toggle matIconSuffix [for]="picker"></mat-datepicker-toggle>
                        <mat-datepicker #picker></mat-datepicker>
                      </mat-form-field>
                    } @else {
                      <mat-form-field appearance="outline" class="full-width">
                        <mat-label>Value</mat-label>
                        <input
                          matInput
                          [(ngModel)]="el.value"
                        />
                      </mat-form-field>
                    }

                    <div class="compliance-row">
                      <span class="compliance-label">Compliant?</span>
                      <mat-radio-group [(ngModel)]="el.compliant">
                        <mat-radio-button [value]="true">Yes</mat-radio-button>
                        <mat-radio-button [value]="false">No</mat-radio-button>
                        <mat-radio-button [value]="null">N/A</mat-radio-button>
                      </mat-radio-group>
                    </div>

                    <mat-form-field appearance="outline" class="full-width">
                      <mat-label>Notes</mat-label>
                      <input
                        matInput
                        [(ngModel)]="el.notes"
                      />
                    </mat-form-field>

                    <mat-divider class="mb-3"></mat-divider>
                  </div>
                }
              </mat-card-content>
            </mat-card>

            <div class="action-row">
              <button mat-raised-button color="primary" (click)="submit()">
                <mat-icon>check_circle</mat-icon>
                Submit
              </button>

              <button mat-stroked-button color="accent" (click)="sendForReview()">
                <mat-icon>rate_review</mat-icon>
                Send for Review
              </button>

              <button mat-stroked-button color="warn" (click)="reject()">
                <mat-icon>cancel</mat-icon>
                Reject
              </button>
            </div>

            <mat-expansion-panel class="mt-3">
              <mat-expansion-panel-header>
                <mat-panel-title>Audit Trail</mat-panel-title>
              </mat-expansion-panel-header>

              <div class="audit-list">
                @for (entry of record()!.auditTrail; track entry.timestamp) {
                  <div class="audit-entry">
                    <mat-icon class="audit-icon">history</mat-icon>
                    <div>
                      <div class="audit-action">{{ entry.action }}</div>
                      <div class="text-muted" style="font-size:0.75rem">
                        {{ entry.user }} · {{ entry.timestamp | date:'MM/dd/yyyy HH:mm' }}
                      </div>
                      @if (entry.details) {
                        <div style="font-size:0.8rem">{{ entry.details }}</div>
                      }
                    </div>
                  </div>
                }
              </div>
            </mat-expansion-panel>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .error-banner { background: #fdecea; color: #b71c1c; padding: 12px 16px; border-radius: 4px; font-size: 0.9rem; }
    .back-nav { margin-bottom: 12px; }
    .spinner-center { display: flex; justify-content: center; align-items: center; padding: 48px; }
    .full-width { width: 100%; }

    .context-card { position: sticky; top: 24px; }
    .context-item { padding: 4px 0; }
    .ctx-label { font-size: 0.75rem; color: #78909C; text-transform: uppercase; }
    .ctx-val { font-size: 0.95rem; font-weight: 500; }

    .data-element {
      padding: 12px;
      border-radius: 6px;
      margin-bottom: 8px;
      border: 1px solid transparent;
    }

    .data-element.compliant {
      border-color: #C8E6C9;
      background: #F9FBE7;
    }

    .data-element.non-compliant {
      border-color: #FFCDD2;
      background: #FFF8F8;
    }

    .element-label { font-weight: 600; font-size: 0.9rem; margin-bottom: 8px; }

    .compliance-row {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 8px;
    }

    .compliance-label { font-size: 0.85rem; color: #546E7A; }
    mat-radio-group { display: flex; gap: 16px; }

    .action-row { display: flex; gap: 12px; flex-wrap: wrap; }

    .audit-list { display: flex; flex-direction: column; gap: 12px; }
    .audit-entry { display: flex; gap: 10px; align-items: flex-start; }
    .audit-icon { font-size: 16px; width: 16px; height: 16px; color: #78909C; margin-top: 2px; }
    .audit-action { font-size: 0.85rem; font-weight: 500; }
  `],
})
export class AbstractionFormComponent implements OnInit, CanDeactivateComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly svc = inject(AbstractionService);
  private readonly dialog = inject(MatDialog);
  readonly router = inject(Router);

  record = signal<AbstractionRecord | null>(null);
  elements = signal<Array<AbstractionDataElement & { uiDate?: Date | null }>>([]);
  loading = signal(true);
  error = signal(false);

  private snapshot: string | null = null;
  private navigatingAway = false;

  private takeSnapshot(): string {
    return JSON.stringify(this.elements().map(el => ({
      elementId: el.elementId,
      value:     el.value,
      compliant: el.compliant,
      notes:     el.notes,
    })));
  }

  private getPayload(): AbstractionDataElement[] {
    return this.elements().map(({ uiDate, ...rest }) => rest);
  }

  hasUnsavedChanges(): boolean {
    if (this.navigatingAway || this.snapshot === null) return false;
    return this.takeSnapshot() !== this.snapshot;
  }

  private get id(): string | null {
    return this.route.snapshot.paramMap.get('id');
  }

  ngOnInit(): void {
    const id = this.id;

    if (!id) {
      this.error.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(false);

    this.svc.getAbstraction(id).pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: (r) => {
        this.record.set(r);
        this.elements.set(
          (r.dataElements ?? []).map((el) => ({
            ...el,
            uiDate: el.type === 'date' && el.value ? new Date(el.value) : null,
          }))
        );
        this.snapshot = this.takeSnapshot();
      },
      error: (err) => {
        console.error('Failed to load abstraction:', err);
        this.error.set(true);
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/abstraction']);
  }

  onDateChange(el: AbstractionDataElement & { uiDate?: Date | null }, value: Date | null): void {
    el.uiDate = value;
    el.value = value ? value.toISOString().slice(0, 10) : '';
  }

  submit(): void {
    const id = this.id;
    if (!id) {
      this.error.set(true);
      return;
    }

    this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Submit Abstraction',
        message: 'Mark this abstraction as complete?',
        confirmLabel: 'Submit',
      } as ConfirmDialogData,
    }).afterClosed().subscribe((ok) => {
      if (!ok) return;

      this.svc.save(id, { dataElements: this.getPayload() } as any).pipe(
        switchMap(() => this.svc.submit(id))
      ).subscribe({
        next: () => {
          const rec = this.record();
          if (rec) {
            this.record.set({ ...rec, status: 'complete' });
          }
          this.navigatingAway = true;
          this.router.navigate(['/abstraction']);
        },
        error: (err) => {
          console.error('Submit failed:', err);
        },
      });
    });
  }

  sendForReview(): void {
    const id = this.id;
    if (!id) {
      this.error.set(true);
      return;
    }

    this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Send for Review',
        message: 'Send this record to the quality analyst queue?',
        confirmLabel: 'Send',
      } as ConfirmDialogData,
    }).afterClosed().subscribe((ok) => {
      if (!ok) return;

      this.svc.save(id, { dataElements: this.getPayload(), status: 'needs_review' } as any).subscribe({
        next: () => {
          const rec = this.record();
          if (rec) {
            this.record.set({ ...rec, status: 'needs_review' });
          }
          this.navigatingAway = true;
          this.router.navigate(['/abstraction']);
        },
        error: (err) => {
          console.error('Send for review failed:', err);
        },
      });
    });
  }

  reject(): void {
    const id = this.id;
    if (!id) {
      this.error.set(true);
      return;
    }

    this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Reject Record',
        message: 'Send this record back for correction?',
        confirmLabel: 'Reject',
        cancelLabel: 'Cancel',
      } as ConfirmDialogData,
    }).afterClosed().subscribe((ok) => {
      if (!ok) return;

      this.svc.save(id, { dataElements: this.getPayload() } as any).pipe(
        switchMap(() => this.svc.reject(id, 'Rejected by reviewer'))
      ).subscribe({
        next: () => {
          const rec = this.record();
          if (rec) {
            this.record.set({ ...rec, status: 'rejected' });
          }
          this.navigatingAway = true;
          this.router.navigate(['/abstraction']);
        },
        error: (err) => {
          console.error('Reject failed:', err);
        },
      });
    });
  }

  statusLabel(s: AbstractionStatus): string {
    const m: Record<AbstractionStatus, string> = {
      pending: 'Pending',
      in_progress: 'In Progress',
      complete: 'Complete',
      needs_review: 'Needs Review',
      rejected: 'Rejected',
    };
    return m[s] ?? s;
  }

  statusClass(s: AbstractionStatus): string {
    const m: Record<AbstractionStatus, string> = {
      pending: 'not-started',
      in_progress: 'at-risk',
      complete: 'on-track',
      needs_review: 'at-risk',
      rejected: 'below-threshold',
    };
    return m[s] ?? '';
  }
}