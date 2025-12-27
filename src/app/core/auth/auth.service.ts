import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { delay, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export type UserRole = 'abstractor' | 'quality_analyst' | 'admin' | 'provider' | 'auditor';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http   = inject(HttpClient);
  private readonly router = inject(Router);

  readonly currentUser = signal<AuthUser | null>(this.loadUser());
  readonly role        = signal<UserRole | null>(this.loadRole());

  private loadUser(): AuthUser | null {
    const raw = localStorage.getItem('mm_user');
    return raw ? JSON.parse(raw) : null;
  }

  private loadRole(): UserRole | null {
    return (localStorage.getItem('mm_role') as UserRole) ?? null;
  }

  isAuthenticated(): boolean {
    return !!localStorage.getItem('mm_token');
  }

  getToken(): string | null {
    return localStorage.getItem('mm_token');
  }

  login(email: string, password: string) {
    return this.http
      .post<{ access_token: string; role: UserRole; id: string; name: string; email: string }>(
        `${environment.apiUrl}/auth/login`,
        { email, password }
      )
      .pipe(
        tap(res => {
          const user: AuthUser = { id: res.id, name: res.name, email: res.email };
          localStorage.setItem('mm_token', res.access_token);
          localStorage.setItem('mm_role', res.role);
          localStorage.setItem('mm_user', JSON.stringify(user));
          this.currentUser.set(user);
          this.role.set(res.role);
        })
      );
  }

  logout(): void {
    localStorage.removeItem('mm_token');
    localStorage.removeItem('mm_role');
    localStorage.removeItem('mm_user');
    this.currentUser.set(null);
    this.role.set(null);
    this.router.navigate(['/login']);
  }

  hasRole(role: UserRole): boolean {
    return this.role() === role || this.role() === 'admin';
  }

  requestPasswordReset(_email: string) {
    return of({ sent: true }).pipe(delay(600));
  }

  resetPassword(_token: string, _password: string) {
    return of({ updated: true }).pipe(delay(600));
  }

  updateUser(partial: Partial<AuthUser>): void {
    const current = this.currentUser();
    if (!current) return;
    const updated = { ...current, ...partial };
    localStorage.setItem('mm_user', JSON.stringify(updated));
    this.currentUser.set(updated);
  }
}
