/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('starts unauthenticated when no token', () => {
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.currentUser()).toBeNull();
  });

  it('stores token and user after successful login', () => {
    service.login('admin@example.com', 'secret').subscribe();
    const req = http.expectOne(r => r.url.endsWith('/auth/login'));
    req.flush({
      access_token: 'tok-abc',
      role: 'admin',
      id: 'u1',
      name: 'Admin User',
      email: 'admin@example.com',
    });

    expect(service.isAuthenticated()).toBeTrue();
    expect(service.getToken()).toBe('tok-abc');
    expect(service.role()).toBe('admin');
    expect(service.currentUser()?.name).toBe('Admin User');
  });

  it('clears state on logout', () => {
    localStorage.setItem('mm_token', 'x');
    localStorage.setItem('mm_role', 'admin');
    localStorage.setItem('mm_user', JSON.stringify({ id: 'u1', name: 'A', email: 'a@b.c' }));
    service.logout();
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.currentUser()).toBeNull();
    expect(service.role()).toBeNull();
  });

  it('hasRole returns true for admin regardless of queried role', () => {
    service.login('admin@example.com', 'x').subscribe();
    http.expectOne(r => r.url.endsWith('/auth/login')).flush({
      access_token: 'tok', role: 'admin', id: 'u1', name: 'A', email: 'a@b.c',
    });
    expect(service.hasRole('quality_analyst')).toBeTrue();
  });

  it('requestPasswordReset returns success observable', (done) => {
    service.requestPasswordReset('x@y.com').subscribe(res => {
      expect(res.sent).toBeTrue();
      done();
    });
  });
});
