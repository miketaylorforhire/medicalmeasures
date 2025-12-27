import { Component, computed, inject, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MemberService } from '../../core/services/member.service';
import { AuthService } from '../../core/auth/auth.service';
import { Member } from '../../core/models/member.model';
import { ClickableRowDirective } from '../../shared/directives/clickable-row.directive';

@Component({
  selector: 'app-member-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    ClickableRowDirective,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="page-header">
      <h1 class="page-title">Members</h1>
      <span class="member-count" *ngIf="!loading()">{{ dataSource.filteredData.length }} members</span>
    </div>

    <!-- Filters -->
    <mat-card class="filter-card mb-3">
      <mat-card-content>
        <div class="filter-row">
          <mat-form-field appearance="outline" class="search-field">
            <mat-label>Search name or ID</mat-label>
            <mat-icon matPrefix>search</mat-icon>
            <input matInput [(ngModel)]="searchText" (ngModelChange)="applyFilter()" placeholder="e.g. Robert Taylor">
            <button *ngIf="searchText" matSuffix mat-icon-button aria-label="Clear" (click)="searchText=''; applyFilter()">
              <mat-icon>close</mat-icon>
            </button>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Plan</mat-label>
            <mat-select [(ngModel)]="filterPlan" (ngModelChange)="applyFilter()">
              <mat-option value="">All Plans</mat-option>
              @for (p of plans; track p) {
                <mat-option [value]="p">{{ p }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Gender</mat-label>
            <mat-select [(ngModel)]="filterGender" (ngModelChange)="applyFilter()">
              <mat-option value="">All</mat-option>
              <mat-option value="M">Male</mat-option>
              <mat-option value="F">Female</mat-option>
              <mat-option value="U">Unknown</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field" *ngIf="showProviderFilter()">
            <mat-label>Provider</mat-label>
            <mat-select [(ngModel)]="filterProvider" (ngModelChange)="applyFilter()">
              <mat-option value="">All Providers</mat-option>
              @for (p of providers; track p) {
                <mat-option [value]="p">{{ p }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <button mat-stroked-button (click)="clearFilters()" *ngIf="hasActiveFilters()">
            <mat-icon>filter_alt_off</mat-icon> Clear
          </button>
        </div>
      </mat-card-content>
    </mat-card>

    @if (loading()) {
      <div class="spinner-center"><mat-spinner></mat-spinner></div>
    } @else {
      <mat-card>
        <mat-card-content class="p-0">
          <table mat-table [dataSource]="dataSource" matSort aria-label="Members">

            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Name</th>
              <td mat-cell *matCellDef="let m">
                <a [routerLink]="['/members', m.id]" class="member-link">
                  {{ m.firstName }} {{ m.lastName }}
                </a>
              </td>
            </ng-container>

            <ng-container matColumnDef="memberId">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Member ID</th>
              <td mat-cell *matCellDef="let m" class="id-cell">{{ m.memberId }}</td>
            </ng-container>

            <ng-container matColumnDef="dateOfBirth">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>DOB</th>
              <td mat-cell *matCellDef="let m">{{ m.dateOfBirth | date:'MM/dd/yyyy' }}</td>
            </ng-container>

            <ng-container matColumnDef="gender">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Gender</th>
              <td mat-cell *matCellDef="let m">
                <span class="gender-chip" [ngClass]="m.gender.toLowerCase()">
                  {{ genderLabel(m.gender) }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="plan">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Plan</th>
              <td mat-cell *matCellDef="let m">{{ m.plan }}</td>
            </ng-container>

            <ng-container matColumnDef="providerName">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Provider</th>
              <td mat-cell *matCellDef="let m">{{ m.providerName }}</td>
            </ng-container>

            <ng-container matColumnDef="careGapCount">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Open Gaps</th>
              <td mat-cell *matCellDef="let m">
                <span class="gap-count" [class.has-gaps]="m.careGapCount > 0">
                  {{ m.careGapCount }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="eligibility">
              <th mat-header-cell *matHeaderCellDef>Eligibility</th>
              <td mat-cell *matCellDef="let m">
                @if (isActive(m)) {
                  <span class="elig-chip active">Active</span>
                } @else {
                  <span class="elig-chip termed">Termed</span>
                }
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef></th>
              <td mat-cell *matCellDef="let m">
                <button mat-icon-button [routerLink]="['/members', m.id]" aria-label="View member">
                  <mat-icon>chevron_right</mat-icon>
                </button>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns"
                appClickableRow
                [routerLink]="['/members', row.id]" class="clickable-row"></tr>

            <tr class="mat-row" *matNoDataRow>
              <td class="mat-cell no-data-cell" [attr.colspan]="displayedColumns.length">
                No members match the current filters.
              </td>
            </tr>
          </table>

          <mat-paginator [pageSizeOptions]="[25, 50, 100]" pageSize="25" showFirstLastButtons></mat-paginator>
        </mat-card-content>
      </mat-card>
    }
  `,
  styles: [`
    .member-count {
      font-size: 0.85rem;
      color: #78909C;
      margin-left: 12px;
      align-self: center;
    }

    .filter-card mat-card-content { padding: 12px 16px 4px; }
    .filter-row {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
    }
    .search-field { flex: 1; min-width: 200px; }
    .filter-field { min-width: 160px; }

    .spinner-center { display: flex; justify-content: center; padding: 48px; }

    .member-link {
      color: #005F6B;
      text-decoration: none;
      &:hover { text-decoration: underline; }
    }

    .id-cell { font-size: 0.8rem; color: #78909C; font-family: monospace; }

    .gender-chip {
      padding: 2px 8px;
      border-radius: 10px;
      font-size: 0.75rem;
      font-weight: 600;
      &.m { background: #E3F2FD; color: #1565C0; }
      &.f { background: #FCE4EC; color: #AD1457; }
      &.u { background: #ECEFF1; color: #546E7A; }
    }

    .gap-count {
      font-weight: 600;
      &.has-gaps { color: #E65100; }
    }

    .elig-chip {
      padding: 2px 8px;
      border-radius: 10px;
      font-size: 0.75rem;
      font-weight: 600;
      &.active { background: #E8F5E9; color: #2E7D32; }
      &.termed  { background: #FFEBEE; color: #C62828; }
    }

    .clickable-row { cursor: pointer; }
    .clickable-row:hover { background: #E0F7FA; }

    .no-data-cell { padding: 32px 16px; color: #78909C; font-size: 0.9rem; text-align: center; }
  `],
})
export class MemberListComponent implements OnInit {
  private readonly svc  = inject(MemberService);
  private readonly auth = inject(AuthService);

  loading = signal(true);
  allMembers = signal<Member[]>([]);

  searchText    = '';
  filterPlan    = '';
  filterGender  = '';
  filterProvider = '';

  plans: string[]    = [];
  providers: string[] = [];

  displayedColumns = ['name', 'memberId', 'dateOfBirth', 'gender', 'plan', 'providerName', 'careGapCount', 'eligibility', 'actions'];

  dataSource = new MatTableDataSource<Member>([]);

  @ViewChild(MatSort) set sort(s: MatSort) {
    this.dataSource.sort = s;
    if (s) {
      this.dataSource.sortingDataAccessor = (row, col) => {
        switch (col) {
          case 'name':        return `${row.firstName} ${row.lastName}`;
          case 'dateOfBirth': return row.dateOfBirth ? new Date(row.dateOfBirth).getTime() : 0;
          default:            return (row as any)[col] ?? '';
        }
      };
    }
  }

  @ViewChild(MatPaginator) set paginator(p: MatPaginator) {
    this.dataSource.paginator = p;
  }

  showProviderFilter = computed(() => {
    const role = this.auth.role();
    return role !== 'provider';
  });

  ngOnInit(): void {
    this.svc.getMembers().subscribe(res => {
      let members = res.data;

      // Provider sees only their own patients
      if (this.auth.role() === 'provider') {
        const name = this.auth.currentUser()?.name;
        members = members.filter(m => m.providerName === name);
      }

      this.allMembers.set(members);
      this.plans     = [...new Set(members.map(m => m.plan).filter(Boolean))].sort() as string[];
      this.providers = [...new Set(members.map(m => m.providerName).filter(Boolean))].sort() as string[];
      this.dataSource.data = members;
      this.loading.set(false);
    });
  }

  applyFilter(): void {
    const search = this.searchText.trim().toLowerCase();
    this.dataSource.data = this.allMembers().filter(m => {
      const name = `${m.firstName} ${m.lastName}`.toLowerCase();
      if (search && !name.includes(search) && !m.memberId.toLowerCase().includes(search)) return false;
      if (this.filterPlan     && m.plan !== this.filterPlan)           return false;
      if (this.filterGender   && m.gender !== this.filterGender)       return false;
      if (this.filterProvider && m.providerName !== this.filterProvider) return false;
      return true;
    });
    this.dataSource.paginator?.firstPage();
  }

  clearFilters(): void {
    this.searchText    = '';
    this.filterPlan    = '';
    this.filterGender  = '';
    this.filterProvider = '';
    this.applyFilter();
  }

  hasActiveFilters(): boolean {
    return !!(this.searchText || this.filterPlan || this.filterGender || this.filterProvider);
  }

  genderLabel(g: string) {
    return { M: 'Male', F: 'Female', U: 'Unknown' }[g] ?? g;
  }

  isActive(m: Member): boolean {
    return !m.eligibilityEnd || new Date(m.eligibilityEnd) >= new Date();
  }
}
