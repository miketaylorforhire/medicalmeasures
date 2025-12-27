import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ImportPreview {
  rows: Record<string, string>[];
  total: number;
  errors: string[];
}

export interface ImportResult {
  imported: number;
  errors: string[];
}

@Injectable({ providedIn: 'root' })
export class ImportService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/import`;

  previewMembers(file: File): Observable<ImportPreview> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<ImportPreview>(`${this.base}/members/preview`, fd);
  }

  importMembers(file: File): Observable<ImportResult> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<ImportResult>(`${this.base}/members`, fd);
  }

  previewCareGaps(file: File): Observable<ImportPreview> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<ImportPreview>(`${this.base}/care-gaps/preview`, fd);
  }

  importCareGaps(file: File): Observable<ImportResult> {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<ImportResult>(`${this.base}/care-gaps`, fd);
  }

  downloadErrorReport(type: 'members' | 'care-gaps', errors: string[]): void {
    const header = 'Row,Error';
    const rows = errors.map(e => {
      const match = /^Row (\d+):\s*(.*)$/.exec(e);
      const rowNum = match?.[1] ?? '';
      const msg = (match?.[2] ?? e).replace(/"/g, '""');
      return `${rowNum},"${msg}"`;
    });
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}_import_errors_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  downloadTemplate(type: 'members' | 'care-gaps'): void {
    const configs: Record<string, { headers: string; example: string; filename: string }> = {
      members: {
        headers: 'member_id,first_name,last_name,date_of_birth,gender,plan,provider_name,eligibility_start,eligibility_end',
        example: 'M001,Jane,Doe,1975-03-15,F,Commercial,Dr. Smith,2026-01-01,',
        filename: 'members_template.csv',
      },
      'care-gaps': {
        headers: 'member_id,member_name,measure_id,measure_name,status,priority,due_date,assigned_to,notes',
        example: 'M001,Jane Doe,CBP,Controlling High Blood Pressure,open,high,2026-12-31,,',
        filename: 'care_gaps_template.csv',
      },
    };
    const cfg = configs[type];
    const blob = new Blob([`${cfg.headers}\n${cfg.example}\n`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = cfg.filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
