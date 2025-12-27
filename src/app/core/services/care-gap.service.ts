import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CareGap } from '../models/care-gap.model';

@Injectable({ providedIn: 'root' })
export class CareGapService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/care-gaps`;

  getCareGaps(): Observable<{ data: CareGap[]; total: number }> {
    return this.http.get<{ data: CareGap[]; total: number }>(this.base);
  }

  getCareGap(id: string): Observable<CareGap> {
    return this.http.get<CareGap>(`${this.base}/${id}`);
  }

  updateStatus(id: string, status: string): Observable<{ success: boolean }> {
    return this.http.put<{ success: boolean }>(`${this.base}/${id}/status`, { status });
  }

  assign(id: string, assignedTo: string): Observable<{ success: boolean }> {
    return this.http.put<{ success: boolean }>(`${this.base}/${id}/assign`, { assignedTo });
  }

  addNote(id: string, note: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(`${this.base}/${id}/notes`, { note });
  }
}
