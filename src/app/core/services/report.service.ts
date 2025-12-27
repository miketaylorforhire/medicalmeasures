import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HedisReport } from '../models/report.model';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/reports`;

  getReports(): Observable<HedisReport[]> {
    return this.http.get<HedisReport[]>(this.base);
  }

  getReport(id: string): Observable<HedisReport> {
    return this.http.get<HedisReport>(`${this.base}/${id}`);
  }

  createReport(report: Partial<HedisReport>): Observable<HedisReport> {
    return this.http.post<HedisReport>(this.base, report);
  }

  updateReport(id: string, report: Partial<HedisReport>): Observable<HedisReport> {
    return this.http.put<HedisReport>(`${this.base}/${id}`, report);
  }

  approve(id: string): Observable<{ success: boolean }> {
    return this.http.put<{ success: boolean }>(`${this.base}/${id}/approve`, {});
  }
}
