import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HedisMeasure } from '../models/hedis-measure.model';
import { Member } from '../models/member.model';

@Injectable({ providedIn: 'root' })
export class HedisService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/measures`;

  getMeasures(): Observable<HedisMeasure[]> {
    return this.http.get<HedisMeasure[]>(this.base);
  }

  getMeasure(measureId: string): Observable<HedisMeasure> {
    return this.http.get<HedisMeasure>(`${this.base}/${measureId}`);
  }

  getMeasureMembers(measureId: string): Observable<{ data: Member[]; total: number }> {
    return this.http.get<{ data: Member[]; total: number }>(`${this.base}/${measureId}/members`);
  }

  recalculate(measureId: string): Observable<{ success: boolean }> {
    return this.http.post<{ success: boolean }>(`${this.base}/${measureId}/recalculate`, {});
  }
}
