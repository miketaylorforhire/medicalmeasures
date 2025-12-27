import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDialog, MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { UserRole } from '../../../core/auth/auth.service';
import { AuditLogService } from '../../../core/services/audit-log.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: Date;
}

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  quality_analyst: 'Quality Analyst',
  abstractor: 'Abstractor',
  provider: 'Provider',
  auditor: 'Auditor',
};

const seed: ManagedUser[] = [
  { id: 'u1', name: 'Linda Park',    email: 'admin@medicalmeasures.com',       role: 'admin',           active: true,  createdAt: new Date('2024-01-15') },
  { id: 'u2', name: 'Sarah Chen',    email: 'qa@medicalmeasures.com',          role: 'quality_analyst', active: true,  createdAt: new Date('2024-02-20') },
  { id: 'u3', name: 'Marcus Webb',   email: 'abstractor@medicalmeasures.com',  role: 'abstractor',      active: true,  createdAt: new Date('2024-03-08') },
  { id: 'u4', name: 'Jordan Reyes',  email: 'provider@medicalmeasures.com',    role: 'provider',        active: true,  createdAt: new Date('2024-04-11') },
  { id: 'u5', name: 'Priya Patel',   email: 'auditor@medicalmeasures.com',     role: 'auditor',         active: false, createdAt: new Date('2024-05-02') },
];

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule, MatTableModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatDialogModule, MatChipsModule,
  ],
  template: `
    <div class="user-mgmt-page">
      <div class="back-nav">
        <button mat-button routerLink="/settings">
          <mat-icon>arrow_back</mat-icon> Settings
        </button>
      </div>

      <div class="page-header">
        <div>
          <h1 class="page-title">User Management</h1>
          <p class="page-subtitle">Manage users, roles, and access</p>
        </div>
        <div class="page-header-actions">
          <button mat-raised-button color="primary" (click)="openEditor()">
            <mat-icon>person_add</mat-icon> Add User
          </button>
        </div>
      </div>

      <mat-card>
        <mat-card-content class="p-0">
          <table mat-table [dataSource]="users()" aria-label="Users">
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Name</th>
              <td mat-cell *matCellDef="let u">{{ u.name }}</td>
            </ng-container>
            <ng-container matColumnDef="email">
              <th mat-header-cell *matHeaderCellDef>Email</th>
              <td mat-cell *matCellDef="let u">{{ u.email }}</td>
            </ng-container>
            <ng-container matColumnDef="role">
              <th mat-header-cell *matHeaderCellDef>Role</th>
              <td mat-cell *matCellDef="let u">
                <span class="role-chip" [ngClass]="u.role">{{ roleLabel(u.role) }}</span>
              </td>
            </ng-container>
            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef>Status</th>
              <td mat-cell *matCellDef="let u">
                <span class="status-chip" [ngClass]="u.active ? 'on-track' : 'not-started'">
                  {{ u.active ? 'Active' : 'Inactive' }}
                </span>
              </td>
            </ng-container>
            <ng-container matColumnDef="createdAt">
              <th mat-header-cell *matHeaderCellDef>Created</th>
              <td mat-cell *matCellDef="let u">{{ u.createdAt | date:'MM/dd/yyyy' }}</td>
            </ng-container>
            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let u" class="actions-cell">
                <button mat-icon-button (click)="openEditor(u)" aria-label="Edit">
                  <mat-icon>edit</mat-icon>
                </button>
                <button mat-icon-button (click)="toggleActive(u)" [attr.aria-label]="u.active ? 'Deactivate' : 'Activate'">
                  <mat-icon>{{ u.active ? 'toggle_on' : 'toggle_off' }}</mat-icon>
                </button>
                <button mat-icon-button color="warn" (click)="remove(u)" aria-label="Delete">
                  <mat-icon>delete</mat-icon>
                </button>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="cols"></tr>
            <tr mat-row *matRowDef="let r; columns: cols"></tr>
          </table>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .back-nav { margin-bottom: 12px; }
    .actions-cell { white-space: nowrap; }

    @media (max-width: 600px) {
      .role-chip { font-size: 0.65rem; padding: 2px 6px; }
    }

    .role-chip {
      display: inline-flex;
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 0.72rem;
      font-weight: 600;

      &.admin           { background: #FFEBEE; color: #C62828; }
      &.quality_analyst { background: #E3F2FD; color: #1565C0; }
      &.abstractor      { background: #F3E5F5; color: #6A1B9A; }
      &.provider        { background: #E8F5E9; color: #2E7D32; }
      &.auditor         { background: #FFF8E1; color: #8B3A00; } // AA contrast
    }

    ::ng-deep .mat-mdc-row:has(.actions-cell) { cursor: default !important; }
    ::ng-deep .mat-mdc-row:hover { background: transparent !important; }
  `],
})
export class UserManagementComponent {
  private readonly dialog   = inject(MatDialog);
  private readonly snack    = inject(MatSnackBar);
  private readonly auditLog = inject(AuditLogService);

  users = signal<ManagedUser[]>([...seed]);
  cols = ['name', 'email', 'role', 'status', 'createdAt', 'actions'];

  roleLabel(role: UserRole): string { return ROLE_LABELS[role]; }

  openEditor(user?: ManagedUser): void {
    const ref = this.dialog.open(UserEditorDialog, {
      width: '440px',
      maxWidth: '95vw',
      data: user ? { ...user } : null,
    });
    ref.afterClosed().subscribe((result: Partial<ManagedUser> | undefined) => {
      if (!result) return;
      if (user) {
        this.users.update(list => list.map(u => u.id === user.id ? { ...u, ...result } : u));
        this.auditLog.log('update', 'user', user.id, { entityLabel: result.name ?? user.name });
        this.snack.open('User updated', 'OK', { duration: 2500 });
      } else {
        const newUser: ManagedUser = {
          id: 'u' + (Date.now() % 100000),
          name: result.name!,
          email: result.email!,
          role: result.role!,
          active: true,
          createdAt: new Date(),
        };
        this.users.update(list => [newUser, ...list]);
        this.auditLog.log('create', 'user', newUser.id, { entityLabel: newUser.name });
        this.snack.open('User created', 'OK', { duration: 2500 });
      }
    });
  }

  toggleActive(u: ManagedUser): void {
    this.users.update(list => list.map(x => x.id === u.id ? { ...x, active: !x.active } : x));
    this.auditLog.log('update', 'user', u.id, { entityLabel: u.name, details: u.active ? 'Deactivated' : 'Activated' });
  }

  remove(u: ManagedUser): void {
    this.dialog.open(ConfirmDialogComponent, {
      width: '380px',
      maxWidth: '95vw',
      data: {
        title: 'Delete user?',
        message: `Permanently delete ${u.name}? This cannot be undone.`,
        confirmLabel: 'Delete',
        destructive: true,
      },
    }).afterClosed().subscribe(ok => {
      if (!ok) return;
      this.users.update(list => list.filter(x => x.id !== u.id));
      this.auditLog.log('delete', 'user', u.id, { entityLabel: u.name });
      this.snack.open('User deleted', 'OK', { duration: 2500 });
    });
  }
}

@Component({
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data ? 'Edit User' : 'Add User' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="edit-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Full Name</mat-label>
          <input matInput formControlName="name">
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Email</mat-label>
          <input matInput type="email" formControlName="email">
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Role</mat-label>
          <mat-select formControlName="role">
            <mat-option value="admin">Admin</mat-option>
            <mat-option value="quality_analyst">Quality Analyst</mat-option>
            <mat-option value="abstractor">Abstractor</mat-option>
            <mat-option value="provider">Provider</mat-option>
            <mat-option value="auditor">Auditor</mat-option>
          </mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close()">Cancel</button>
      <button mat-raised-button color="primary" [disabled]="form.invalid" (click)="save()">Save</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .full-width { width: 100%; }
    .edit-form { display: flex; flex-direction: column; padding-top: 8px; }
  `],
})
export class UserEditorDialog {
  readonly ref = inject(MatDialogRef<UserEditorDialog>);
  readonly data = inject<ManagedUser | null>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder);

  form = this.fb.nonNullable.group({
    name:  [this.data?.name ?? '',  Validators.required],
    email: [this.data?.email ?? '', [Validators.required, Validators.email]],
    role:  [this.data?.role ?? 'quality_analyst' as UserRole, Validators.required],
  });

  save(): void {
    if (this.form.invalid) return;
    this.ref.close(this.form.getRawValue());
  }
}
