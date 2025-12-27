import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Member } from '../models/member.model';
import { CareGap } from '../models/care-gap.model';
import { AbstractionRecord } from '../models/abstraction.model';

@Injectable({ providedIn: 'root' })
export class MemberService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/members`;

  getMembers(params?: { search?: string; plan?: string }): Observable<{ data: Member[]; total: number }> {
    let queryParams = '';
    if (params?.search) queryParams += `?search=${encodeURIComponent(params.search)}`;
    if (params?.plan)   queryParams += `${queryParams ? '&' : '?'}plan=${encodeURIComponent(params.plan)}`;
    return this.http.get<{ data: Member[]; total: number }>(`${this.base}${queryParams}`);
  }

  getMember(id: string): Observable<Member> {
    return this.http.get<Member>(`${this.base}/${id}`);
  }

  getMemberCareGaps(id: string): Observable<CareGap[]> {
    return this.http.get<CareGap[]>(`${this.base}/${id}/care-gaps`);
  }

  getMemberAbstractions(id: string): Observable<AbstractionRecord[]> {
    return this.http.get<AbstractionRecord[]>(`${this.base}/${id}/abstractions`);
  }

  updateMember(id: string, patch: Partial<Member>): Observable<Member> {
    return this.http.put<Member>(`${this.base}/${id}`, patch);
  }
}
