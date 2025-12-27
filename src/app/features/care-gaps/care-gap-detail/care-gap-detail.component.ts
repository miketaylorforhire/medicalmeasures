import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CareGapService } from '../../../core/services/care-gap.service';
import { CareGap } from '../../../core/models/care-gap.model';
import { AuthService } from '../../../core/auth/auth.service';
import { CanDeactivateComponent } from '../../../core/guards/unsaved-changes.guard';

@Component({
  selector: 'app-care-gap-detail',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="gap-detail">
      <div class="back-nav">
        <button mat-button routerLink="/care-gaps">
          <mat-icon>arrow_back</mat-icon> Care Gaps
        </button>
      </div>

      @if (loading()) {
        <div class="spinner-center"><mat-spinner></mat-spinner></div>
      } @else if (gap()) {
        <div class="row g-3">
          <!-- Left: Gap Info -->
          <div class="col-12 col-lg-8">
            <mat-card class="mb-3">
              <mat-card-header>
                <mat-card-title>Gap Details</mat-card-title>
                <mat-card-subtitle>{{ gap()!.measureName }}</mat-card-subtitle>
              </mat-card-header>
              <mat-card-content>
                <div class="detail-grid">
                  <div class="detail-item">
                    <div class="detail-label">Member</div>
                    <div class="detail-val">
                      <a [routerLink]="['/members', gap()!.memberId]" class="member-link">{{ gap()!.memberName }}</a>
                    </div>
                  </div>
                  <div class="detail-item">
                    <div class="detail-label">DOB</div>
                    <div class="detail-val">{{ gap()!.memberDob | date:'MM/dd/yyyy' }}</div>
                  </div>
                  <div class="detail-item">
                    <div class="detail-label">Plan</div>
                    <div class="detail-val">{{ gap()!.plan }}</div>
                  </div>
                  <div class="detail-item">
                    <div class="detail-label">Measure</div>
                    <div class="detail-val">{{ gap()!.measureName }}</div>
                  </div>
                  <div class="detail-item">
                    <div class="detail-label">Gap Type</div>
                    <div class="detail-val">{{ gap()!.gapType }}</div>
                  </div>
                  <div class="detail-item">
                    <div class="detail-label">Priority</div>
                    <div class="detail-val">
                      <span class="priority-chip" [ngClass]="gap()!.priority">{{ gap()!.priority }}</span>
                    </div>
                  </div>
                  <div class="detail-item">
                    <div class="detail-label">Due Date</div>
                    <div class="detail-val">{{ gap()!.dueDate | date:'MM/dd/yyyy' }}</div>
                  </div>
                  <div class="detail-item">
                    <div class="detail-label">Status</div>
                    <div class="detail-val">
                      <span class="status-chip" [ngClass]="gapStatusClass(gap()!.status)">
                        {{ gapStatusLabel(gap()!.status) }}
                      </span>
                    </div>
                  </div>
                </div>
              </mat-card-content>
            </mat-card>

            <!-- Notes -->
            <mat-card>
              <mat-card-header><mat-card-title>Notes</mat-card-title></mat-card-header>
              <mat-card-content>
                @if (gap()!.notes) {
                  <div class="existing-note">{{ gap()!.notes }}</div>
                }
                <mat-form-field appearance="outline" class="full-width mt-2">
                  <mat-label>Add a note</mat-label>
                  <textarea matInput [(ngModel)]="newNote" rows="3"></textarea>
                </mat-form-field>
                <button mat-raised-button color="primary" (click)="addNote()" [disabled]="!newNote">
                  Add Note
                </button>
              </mat-card-content>
            </mat-card>
          </div>

          <!-- Right: Actions (hidden for provider and auditor roles) -->
          @if (canEdit()) {
            <div class="col-12 col-lg-4">
              <mat-card class="action-card mb-3">
                <mat-card-header><mat-card-title>Update Status</mat-card-title></mat-card-header>
                <mat-card-content>
                  <mat-form-field appearance="outline" class="full-width">
                    <mat-label>Status</mat-label>
                    <mat-select [(ngModel)]="newStatus">
                      <mat-option value="open">Open</mat-option>
                      <mat-option value="in_progress">In Progress</mat-option>
                      <mat-option value="closed">Closed</mat-option>
                      <mat-option value="excluded">Excluded</mat-option>
                    </mat-select>
                  </mat-form-field>
                  <button mat-raised-button color="primary" class="full-width" (click)="updateStatus()">
                    Save Status
                  </button>
                </mat-card-content>
              </mat-card>

              <mat-card class="action-card">
                <mat-card-header><mat-card-title>Assignment</mat-card-title></mat-card-header>
                <mat-card-content>
                  <mat-form-field appearance="outline" class="full-width">
                    <mat-label>Assign To</mat-label>
                    <mat-select [(ngModel)]="assignee">
                      <mat-option value="Sarah Chen">Sarah Chen</mat-option>
                      <mat-option value="Marcus Webb">Marcus Webb</mat-option>
                      <mat-option value="Priya Patel">Priya Patel</mat-option>
                      <mat-option value="Jordan Reyes">Jordan Reyes</mat-option>
                      <mat-option value="">Unassigned</mat-option>
                    </mat-select>
                  </mat-form-field>
                  <button mat-raised-button color="accent" class="full-width" (click)="assign()">
                    Assign
                  </button>
                </mat-card-content>
              </mat-card>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .back-nav { margin-bottom: 12px; }
    .member-link { color: #005f6b; text-decoration: none; font-weight: 500; }
    .member-link:hover { text-decoration: underline; }
    .spinner-center { display: flex; justify-content: center; padding: 48px; }
    .full-width { width: 100%; }

    .detail-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      @media (max-width: 600px) { grid-template-columns: 1fr; }
    }
    .detail-label { font-size: 0.75rem; color: #78909C; text-transform: uppercase; letter-spacing: 0.5px; }
    .detail-val { font-size: 0.95rem; font-weight: 500; margin-top: 2px; }

    .action-card mat-card-content { padding-top: 12px; }

    .existing-note {
      background: #F5F5F5;
      border-left: 3px solid #1565C0;
      padding: 8px 12px;
      border-radius: 4px;
      font-size: 0.875rem;
      margin-bottom: 8px;
    }
  `],
})
export class CareGapDetailComponent implements OnInit, CanDeactivateComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly svc   = inject(CareGapService);
  private readonly auth  = inject(AuthService);

  readonly canEdit = () => {
    const r = this.auth.role();
    return r !== 'provider' && r !== 'auditor';
  };

  gap     = signal<CareGap | null>(null);
  loading = signal(true);
  newNote = '';
  newStatus = '';
  assignee  = '';

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.svc.getCareGap(id).subscribe(g => {
      this.gap.set(g);
      this.newStatus = g.status;
      this.assignee  = g.assignedTo ?? '';
      this.loading.set(false);
    });
  }

  updateStatus() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.svc.updateStatus(id, this.newStatus).subscribe(() => {
      const g = this.gap();
      if (g) this.gap.set({ ...g, status: this.newStatus as CareGap['status'] });
    });
  }

  assign() {
    const id = this.route.snapshot.paramMap.get('id')!;
    const assignedTo = this.assignee || undefined;
    this.svc.assign(id, this.assignee).subscribe(() => {
      const g = this.gap();
      if (g) this.gap.set({ ...g, assignedTo });
    });
  }

  gapStatusClass(s: string): string {
    const m: Record<string, string> = { open: 'not-started', in_progress: 'at-risk', closed: 'on-track', excluded: 'not-started' };
    return m[s] ?? '';
  }

  gapStatusLabel(s: string): string {
    return { open: 'Open', in_progress: 'In Progress', closed: 'Closed', excluded: 'Excluded' }[s] ?? s;
  }

  hasUnsavedChanges(): boolean {
    return this.newNote.trim().length > 0;
  }

  addNote() {
    if (!this.newNote) return;
    const id = this.route.snapshot.paramMap.get('id')!;
    const note = this.newNote;
    this.svc.addNote(id, note).subscribe(() => {
      const g = this.gap();
      if (g) this.gap.set({ ...g, notes: g.notes ? `${g.notes}\n${note}` : note });
    });
    this.newNote = '';
  }
}
