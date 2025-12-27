import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AbstractionRecord } from '../models/abstraction.model';

@Injectable({ providedIn: 'root' })
export class AbstractionService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/abstractions`;

  getAbstractions(): Observable<{ data: AbstractionRecord[]; total: number }> {
    return this.http.get<{ data: AbstractionRecord[]; total: number }>(this.base);
  }

  getAbstraction(id: string): Observable<AbstractionRecord> {
    return this.http.get<AbstractionRecord>(`${this.base}/${id}`);
  }

  save(id: string, record: Partial<AbstractionRecord>): Observable<AbstractionRecord> {
    return this.http.put<AbstractionRecord>(`${this.base}/${id}`, record);
  }

  submit(id: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(`${this.base}/${id}/submit`, {});
  }

  reject(id: string, reason: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(`${this.base}/${id}/reject`, { reason });
  }
}
