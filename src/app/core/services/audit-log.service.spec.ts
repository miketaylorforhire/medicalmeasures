/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { AuditLogService } from './audit-log.service';
import { AuthService } from '../auth/auth.service';
import { signal } from '@angular/core';

describe('AuditLogService', () => {
  let service: AuditLogService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthService,
          useValue: {
            currentUser: signal({ id: 'u1', name: 'Test User', email: 't@example.com' }),
          },
        },
      ],
    });
    service = TestBed.inject(AuditLogService);
  });

  it('seeds with initial entries', () => {
    expect(service.entries().length).toBeGreaterThan(0);
  });

  it('prepends a new entry on log()', () => {
    const before = service.entries().length;
    service.log('create', 'report', 'r999', { entityLabel: 'Test Report' });
    expect(service.entries().length).toBe(before + 1);
    expect(service.entries()[0].action).toBe('create');
    expect(service.entries()[0].entityId).toBe('r999');
    expect(service.entries()[0].userName).toBe('Test User');
  });

  it('persists to localStorage after log()', () => {
    service.log('approve', 'report', 'r1', { entityLabel: 'Annual Report' });
    const raw = localStorage.getItem('mm_audit_log');
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw!);
    expect(parsed[0].action).toBe('approve');
  });

  it('clear() empties entries and storage', () => {
    service.log('delete', 'user', 'u2');
    service.clear();
    expect(service.entries().length).toBe(0);
    expect(localStorage.getItem('mm_audit_log')).toBeNull();
  });
});
