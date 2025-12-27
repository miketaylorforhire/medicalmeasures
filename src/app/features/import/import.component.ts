import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { ImportService, ImportPreview, ImportResult } from '../../core/services/import.service';

interface UploadState {
  file: File | null;
  preview: ImportPreview | null;
  previewing: boolean;
  importing: boolean;
  result: ImportResult | null;
  dragOver: boolean;
}

function emptyState(): UploadState {
  return { file: null, preview: null, previewing: false, importing: false, result: null, dragOver: false };
}

@Component({
  selector: 'app-import',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, MatTableModule, MatChipsModule,
  ],
  template: `
    <div class="import-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Data Import</h1>
          <p class="page-subtitle">Upload CSV files to replace your organization's members and care gaps</p>
        </div>
      </div>

      <div class="import-grid">

        <!-- Members -->
        <mat-card class="import-card">
          <mat-card-header>
            <div mat-card-avatar class="card-avatar">
              <mat-icon>people</mat-icon>
            </div>
            <mat-card-title>Member Roster</mat-card-title>
            <mat-card-subtitle>Replace all members with rows from your CSV file</mat-card-subtitle>
          </mat-card-header>

          <mat-card-content>
            <div class="template-row">
              <span class="template-hint">Not sure of the format?</span>
              <button mat-button color="primary" (click)="svc.downloadTemplate('members')">
                <mat-icon>download</mat-icon> Download Template
              </button>
            </div>

            <div class="column-list">
              <strong>Required columns:</strong>
              member_id, first_name, last_name, date_of_birth (YYYY-MM-DD), gender (M/F), plan
              <br>
              <strong>Optional:</strong> provider_name, eligibility_start, eligibility_end
            </div>

            <!-- Drop zone -->
            @if (!members().result) {
              <div class="drop-zone"
                   [class.drag-over]="members().dragOver"
                   [class.has-file]="members().file"
                   (dragover)="$event.preventDefault(); patch(members, { dragOver: true })"
                   (dragleave)="patch(members, { dragOver: false })"
                   (drop)="onDrop($event, 'members')">
                @if (members().previewing) {
                  <mat-spinner diameter="32"></mat-spinner>
                  <span>Validating file…</span>
                } @else if (members().file) {
                  <mat-icon class="zone-icon file-icon">description</mat-icon>
                  <span class="file-name">{{ members().file!.name }}</span>
                  <span class="file-size">{{ formatSize(members().file!.size) }}</span>
                  <button mat-button (click)="clearFile('members')">
                    <mat-icon>close</mat-icon> Remove
                  </button>
                } @else {
                  <mat-icon class="zone-icon">upload_file</mat-icon>
                  <span>Drag a CSV here, or</span>
                  <button mat-stroked-button color="primary" (click)="memberInput.click()">
                    Browse file
                  </button>
                }
                <input #memberInput type="file" accept=".csv" hidden
                       (change)="onFileSelected($event, 'members')">
              </div>
            }

            <!-- Validation errors -->
            @if (members().preview?.errors?.length) {
              <div class="error-list">
                <div class="error-header">
                  <mat-icon>error_outline</mat-icon>
                  <span>{{ members().preview!.errors.length }} validation error(s) — these rows will be skipped</span>
                  <button mat-stroked-button class="err-download"
                          (click)="svc.downloadErrorReport('members', members().preview!.errors)">
                    <mat-icon>download</mat-icon> Error Report
                  </button>
                </div>
                <div class="error-scroll" role="region" aria-label="Validation errors" tabindex="0">
                  @for (e of members().preview!.errors; track e) {
                    <div class="error-item">
                      <mat-icon>warning_amber</mat-icon>
                      <span>{{ e }}</span>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Preview table -->
            @if (members().preview && !members().preview!.errors.length) {
              <div class="preview-section">
                <div class="preview-header">
                  <span>Preview — first {{ members().preview!.rows.length }} of {{ members().preview!.total }} rows</span>
                </div>
                <div class="table-scroll">
                  <table mat-table [dataSource]="members().preview!.rows">
                    @for (col of memberCols; track col) {
                      <ng-container [matColumnDef]="col">
                        <th mat-header-cell *matHeaderCellDef>{{ col }}</th>
                        <td mat-cell *matCellDef="let row">{{ row[col] }}</td>
                      </ng-container>
                    }
                    <tr mat-header-row *matHeaderRowDef="memberCols"></tr>
                    <tr mat-row *matRowDef="let row; columns: memberCols"></tr>
                  </table>
                </div>
              </div>
            }

            <!-- Result -->
            @if (members().result) {
              <div class="result-box success">
                <mat-icon>check_circle</mat-icon>
                <span>Successfully imported <strong>{{ members().result!.imported }}</strong> members.</span>
                <button mat-button (click)="resetUpload('members')">Import another file</button>
              </div>
            }
          </mat-card-content>

          @if (!members().result) {
            <mat-card-actions align="end">
              <button mat-flat-button color="primary"
                      [disabled]="!canImport(members())"
                      (click)="doImport('members')">
                @if (members().importing) {
                  <mat-spinner diameter="18"></mat-spinner>
                } @else {
                  <mat-icon>publish</mat-icon>
                }
                Import Members
              </button>
            </mat-card-actions>
          }
        </mat-card>

        <!-- Care Gaps -->
        <mat-card class="import-card">
          <mat-card-header>
            <div mat-card-avatar class="card-avatar">
              <mat-icon>fact_check</mat-icon>
            </div>
            <mat-card-title>Care Gaps</mat-card-title>
            <mat-card-subtitle>Replace all care gaps with rows from your CSV file</mat-card-subtitle>
          </mat-card-header>

          <mat-card-content>
            <div class="template-row">
              <span class="template-hint">Not sure of the format?</span>
              <button mat-button color="primary" (click)="svc.downloadTemplate('care-gaps')">
                <mat-icon>download</mat-icon> Download Template
              </button>
            </div>

            <div class="column-list">
              <strong>Required columns:</strong>
              member_id, member_name, measure_id, measure_name, status (open/in_progress/closed/excluded),
              priority (high/medium/low), due_date (YYYY-MM-DD)
              <br>
              <strong>Optional:</strong> assigned_to, notes
            </div>

            @if (!careGaps().result) {
              <div class="drop-zone"
                   [class.drag-over]="careGaps().dragOver"
                   [class.has-file]="careGaps().file"
                   (dragover)="$event.preventDefault(); patch(careGaps, { dragOver: true })"
                   (dragleave)="patch(careGaps, { dragOver: false })"
                   (drop)="onDrop($event, 'care-gaps')">
                @if (careGaps().previewing) {
                  <mat-spinner diameter="32"></mat-spinner>
                  <span>Validating file…</span>
                } @else if (careGaps().file) {
                  <mat-icon class="zone-icon file-icon">description</mat-icon>
                  <span class="file-name">{{ careGaps().file!.name }}</span>
                  <span class="file-size">{{ formatSize(careGaps().file!.size) }}</span>
                  <button mat-button (click)="clearFile('care-gaps')">
                    <mat-icon>close</mat-icon> Remove
                  </button>
                } @else {
                  <mat-icon class="zone-icon">upload_file</mat-icon>
                  <span>Drag a CSV here, or</span>
                  <button mat-stroked-button color="primary" (click)="gapInput.click()">
                    Browse file
                  </button>
                }
                <input #gapInput type="file" accept=".csv" hidden
                       (change)="onFileSelected($event, 'care-gaps')">
              </div>
            }

            @if (careGaps().preview?.errors?.length) {
              <div class="error-list">
                <div class="error-header">
                  <mat-icon>error_outline</mat-icon>
                  <span>{{ careGaps().preview!.errors.length }} validation error(s) — these rows will be skipped</span>
                  <button mat-stroked-button class="err-download"
                          (click)="svc.downloadErrorReport('care-gaps', careGaps().preview!.errors)">
                    <mat-icon>download</mat-icon> Error Report
                  </button>
                </div>
                <div class="error-scroll" role="region" aria-label="Validation errors" tabindex="0">
                  @for (e of careGaps().preview!.errors; track e) {
                    <div class="error-item">
                      <mat-icon>warning_amber</mat-icon>
                      <span>{{ e }}</span>
                    </div>
                  }
                </div>
              </div>
            }

            @if (careGaps().preview && !careGaps().preview!.errors.length) {
              <div class="preview-section">
                <div class="preview-header">
                  <span>Preview — first {{ careGaps().preview!.rows.length }} of {{ careGaps().preview!.total }} rows</span>
                </div>
                <div class="table-scroll">
                  <table mat-table [dataSource]="careGaps().preview!.rows">
                    @for (col of gapCols; track col) {
                      <ng-container [matColumnDef]="col">
                        <th mat-header-cell *matHeaderCellDef>{{ col }}</th>
                        <td mat-cell *matCellDef="let row">{{ row[col] }}</td>
                      </ng-container>
                    }
                    <tr mat-header-row *matHeaderRowDef="gapCols"></tr>
                    <tr mat-row *matRowDef="let row; columns: gapCols"></tr>
                  </table>
                </div>
              </div>
            }

            @if (careGaps().result) {
              <div class="result-box success">
                <mat-icon>check_circle</mat-icon>
                <span>Successfully imported <strong>{{ careGaps().result!.imported }}</strong> care gaps.</span>
                <button mat-button (click)="resetUpload('care-gaps')">Import another file</button>
              </div>
            }
          </mat-card-content>

          @if (!careGaps().result) {
            <mat-card-actions align="end">
              <button mat-flat-button color="primary"
                      [disabled]="!canImport(careGaps())"
                      (click)="doImport('care-gaps')">
                @if (careGaps().importing) {
                  <mat-spinner diameter="18"></mat-spinner>
                } @else {
                  <mat-icon>publish</mat-icon>
                }
                Import Care Gaps
              </button>
            </mat-card-actions>
          }
        </mat-card>

      </div>
    </div>
  `,
  styles: [`
    .import-page { max-width: 1100px; }

    .page-header {
      margin-bottom: 28px;
      h1 { margin: 0; font-size: 1.75rem; font-weight: 700; color: #005F6B; }
      p  { margin: 4px 0 0; color: #78909C; font-size: 0.9rem; }
    }

    .import-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;

      @media (max-width: 900px) { grid-template-columns: 1fr; }
    }

    .import-card { display: flex; flex-direction: column; }

    .card-avatar {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: #E0F7FA;
      mat-icon { color: #005F6B; }
    }

    .template-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;

      .template-hint { font-size: 0.82rem; color: #90A4AE; }
    }

    .column-list {
      font-size: 0.8rem;
      color: #546E7A;
      background: #F5F7FA;
      border: 1px solid #ECEFF1;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 16px;
      line-height: 1.6;
    }

    .drop-zone {
      border: 2px dashed #B0BEC5;
      border-radius: 10px;
      padding: 28px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      text-align: center;
      color: #78909C;
      font-size: 0.875rem;
      cursor: default;
      transition: border-color 0.15s, background 0.15s;
      min-height: 140px;
      justify-content: center;

      &.drag-over {
        border-color: #00838F;
        background: #E0F7FA;
        color: #005F6B;
      }

      &.has-file {
        border-color: #00838F;
        border-style: solid;
        background: #F0FDFD;
      }
    }

    .zone-icon {
      font-size: 40px;
      width: 40px;
      height: 40px;
      color: #B0BEC5;

      &.file-icon { color: #00838F; font-size: 36px; }
    }

    .file-name { font-weight: 500; color: #37474F; }
    .file-size { font-size: 0.78rem; color: #90A4AE; }

    .error-list {
      margin-top: 12px;
      background: #FFF8F8;
      border: 1px solid #FFCDD2;
      border-radius: 8px;
      padding: 10px 14px;

      .error-header {
        display: flex;
        align-items: center;
        gap: 6px;
        font-weight: 600;
        color: #C62828;
        font-size: 0.85rem;
        margin-bottom: 8px;
        > span { flex: 1; }
        mat-icon { font-size: 18px; width: 18px; height: 18px; }
      }

      .err-download { font-size: 0.75rem; padding: 0 10px; }
      .err-download mat-icon { font-size: 14px; width: 14px; height: 14px; margin-right: 2px; }

      .error-scroll {
        max-height: 180px;
        overflow-y: auto;
        border-top: 1px dashed #FFCDD2;
        padding-top: 6px;
      }

      .error-item {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.8rem;
        color: #B71C1C;
        padding: 4px 0;

        mat-icon { font-size: 14px; width: 14px; height: 14px; color: #E65100; flex-shrink: 0; }
      }
    }

    .preview-section { margin-top: 16px; }

    .preview-header {
      font-size: 0.8rem;
      color: #78909C;
      margin-bottom: 8px;
      font-style: italic;
    }

    .table-scroll {
      overflow-x: auto;
      border: 1px solid #ECEFF1;
      border-radius: 6px;

      table { width: 100%; }

      th { font-size: 0.75rem; font-weight: 600; color: #546E7A; white-space: nowrap; }
      td { font-size: 0.78rem; white-space: nowrap; max-width: 160px; overflow: hidden; text-overflow: ellipsis; }
    }

    .result-box {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 14px 16px;
      border-radius: 8px;
      font-size: 0.875rem;
      margin-top: 8px;

      &.success {
        background: #F1F8E9;
        border: 1px solid #C5E1A5;
        color: #2E7D32;
        mat-icon { color: #388E3C; }
      }

      button { margin-left: auto; }
    }

    mat-card-actions {
      padding: 8px 16px 12px;
      button { gap: 6px; }
      mat-spinner { display: inline-block; }
    }
  `],
})
export class ImportComponent {
  readonly svc = inject(ImportService);

  members  = signal<UploadState>(emptyState());
  careGaps = signal<UploadState>(emptyState());

  readonly memberCols = ['member_id', 'first_name', 'last_name', 'date_of_birth', 'gender', 'plan'];
  readonly gapCols    = ['member_id', 'member_name', 'measure_id', 'status', 'priority', 'due_date'];

  patch(s: typeof this.members | typeof this.careGaps, partial: Partial<UploadState>): void {
    s.update(v => ({ ...v, ...partial }));
  }

  formatSize(bytes: number): string {
    return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
  }

  canImport(s: UploadState): boolean {
    return !!s.file && !!s.preview && !s.preview.errors.length && !s.importing;
  }

  onFileSelected(event: Event, type: 'members' | 'care-gaps'): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) this.loadPreview(file, type);
    (event.target as HTMLInputElement).value = '';
  }

  onDrop(event: DragEvent, type: 'members' | 'care-gaps'): void {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    const s = type === 'members' ? this.members : this.careGaps;
    this.patch(s, { dragOver: false });
    if (file) this.loadPreview(file, type);
  }

  clearFile(type: 'members' | 'care-gaps'): void {
    const s = type === 'members' ? this.members : this.careGaps;
    s.set(emptyState());
  }

  resetUpload(type: 'members' | 'care-gaps'): void {
    const s = type === 'members' ? this.members : this.careGaps;
    s.set(emptyState());
  }

  private loadPreview(file: File, type: 'members' | 'care-gaps'): void {
    const s = type === 'members' ? this.members : this.careGaps;
    this.patch(s, { file, preview: null, previewing: true, result: null });

    const call = type === 'members'
      ? this.svc.previewMembers(file)
      : this.svc.previewCareGaps(file);

    call.subscribe({
      next: preview => this.patch(s, { preview, previewing: false }),
      error: ()      => this.patch(s, { previewing: false }),
    });
  }

  doImport(type: 'members' | 'care-gaps'): void {
    const s = type === 'members' ? this.members : this.careGaps;
    const file = s().file;
    if (!file) return;

    this.patch(s, { importing: true });

    const call = type === 'members'
      ? this.svc.importMembers(file)
      : this.svc.importCareGaps(file);

    call.subscribe({
      next: result => this.patch(s, { importing: false, result }),
      error: ()     => this.patch(s, { importing: false }),
    });
  }
}
