import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { filter } from 'rxjs/operators';
import { Member } from '../../core/models/member.model';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-member-edit-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title>
      <mat-icon>edit</mat-icon>
      Edit Member
    </h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="edit-form">
        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>First Name</mat-label>
            <input matInput formControlName="firstName">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Last Name</mat-label>
            <input matInput formControlName="lastName">
          </mat-form-field>
        </div>

        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Gender</mat-label>
            <mat-select formControlName="gender">
              <mat-option value="M">Male</mat-option>
              <mat-option value="F">Female</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Plan</mat-label>
            <input matInput formControlName="plan">
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Provider Name</mat-label>
          <input matInput formControlName="providerName">
        </mat-form-field>

        <p class="note text-muted">
          <mat-icon>info</mat-icon>
          Member ID and DOB are not editable. Contact an administrator for corrections.
        </p>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="tryClose()">Cancel</button>
      <button mat-raised-button color="primary" [disabled]="form.invalid || !form.dirty" (click)="save()">
        Save Changes
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    h2 { display: flex; align-items: center; gap: 8px; mat-icon { color: #005F6B; } }

    .edit-form { padding-top: 8px; display: flex; flex-direction: column; gap: 4px; min-width: 440px; }
    .form-row { display: flex; gap: 12px; mat-form-field { flex: 1; } }
    .full-width { width: 100%; }

    .note {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.78rem;
      margin: 4px 0 0;

      mat-icon { font-size: 14px; width: 14px; height: 14px; }
    }

    @media (max-width: 520px) {
      .edit-form { min-width: 0; }
      .form-row { flex-direction: column; gap: 0; }
    }
  `],
})
export class MemberEditDialogComponent implements OnInit {
  readonly ref  = inject(MatDialogRef<MemberEditDialogComponent>);
  readonly data = inject<Member>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);

  form = this.fb.nonNullable.group({
    firstName:    [this.data.firstName,    Validators.required],
    lastName:     [this.data.lastName,     Validators.required],
    gender:       [this.data.gender],
    plan:         [this.data.plan,         Validators.required],
    providerName: [this.data.providerName ?? ''],
  });

  ngOnInit(): void {
    this.ref.backdropClick().subscribe(() => this.tryClose());
    this.ref.keydownEvents()
      .pipe(filter(e => e.key === 'Escape'))
      .subscribe(() => this.tryClose());
  }

  tryClose(): void {
    if (!this.form.dirty) {
      this.ref.close();
      return;
    }
    this.dialog.open(ConfirmDialogComponent, {
      width: '380px',
      maxWidth: '95vw',
      data: {
        title: 'Discard changes?',
        message: 'You have unsaved changes. Close without saving?',
        confirmLabel: 'Discard',
        destructive: true,
      },
    }).afterClosed().subscribe(ok => {
      if (ok) this.ref.close();
    });
  }

  save(): void {
    if (this.form.invalid) return;
    this.ref.close(this.form.getRawValue());
  }
}
