import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { delay, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MOCK_MEASURES } from './mock-measures';
import { MOCK_MEMBERS } from './mock-members';

import { MockDataStore } from './mock-data-store.service';

type CareGapStatus = Parameters<MockDataStore['updateCareGapStatus']>[1];
type CareGapAssignedTo = Parameters<MockDataStore['assignCareGap']>[1];
type CareGapNote = Parameters<MockDataStore['addCareGapNote']>[1];
type AbstractionStatus = Parameters<MockDataStore['updateAbstractionStatus']>[1];
type AbstractionDataElements = Parameters<
  MockDataStore['saveAbstractionElements']
>[1];

export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!environment.useMock) return next(req);
  if (environment.apiUrl && !req.url.startsWith(environment.apiUrl)) return next(req);

  const store = inject(MockDataStore);

  const path = (environment.apiUrl
    ? req.url.replace(environment.apiUrl, '')
    : req.url
  ).split('?')[0];
  const segments = path.split('/').filter(Boolean);

  let handled = false;
  let status = 200;
  let body: unknown = null;

  // ── Auth ─────────────────────────────────────────────────────────────────
  if (path === '/auth/login' && req.method === 'POST') {
    handled = true;

    const creds = (req.body ?? {}) as { email?: string; password?: string };
    const raw = (creds.email ?? '').toLowerCase().trim();
    // Accept either full email (admin@...) or shortcode (admin)
    const key = raw.includes('@') ? raw.split('@')[0] : raw;

    type RoleMap = { role: string; name: string; id: string; email: string };
    const roleMap: Record<string, RoleMap> = {
      admin:      { role: 'admin',           name: 'Linda Park',          id: 'U001', email: 'admin@medicalmeasures.com' },
      qa:         { role: 'quality_analyst', name: 'Sarah Chen',          id: 'U002', email: 'qa@medicalmeasures.com' },
      analyst:    { role: 'quality_analyst', name: 'Sarah Chen',          id: 'U002', email: 'qa@medicalmeasures.com' },
      abstractor: { role: 'abstractor',      name: 'Marcus Webb',         id: 'U003', email: 'abstractor@medicalmeasures.com' },
      provider:   { role: 'provider',        name: 'Jordan Reyes',        id: 'U004', email: 'provider@medicalmeasures.com' },
      auditor:    { role: 'auditor',         name: 'Priya Patel',         id: 'U005', email: 'auditor@medicalmeasures.com' },
    };

    const matched = roleMap[key] ?? {
      role: 'quality_analyst',
      name: 'Demo User',
      id: 'U002',
      email: raw || 'demo@medicalmeasures.com',
    };

    body = {
      access_token: 'mock.jwt.token',
      role: matched.role,
      id: matched.id,
      name: matched.name,
      email: matched.email,
    };
  }

  // ── Measures ─────────────────────────────────────────────────────────────
  else if (path === '/measures' && req.method === 'GET') {
    handled = true;
    body = MOCK_MEASURES;
  } else if (
    segments[0] === 'measures' &&
    segments.length === 2 &&
    req.method === 'GET'
  ) {
    handled = true;

    const found = MOCK_MEASURES.find(m => m.measureId === segments[1]);
    if (found) {
      body = found;
    } else {
      status = 404;
      body = { message: `Measure ${segments[1]} not found` };
    }
  } else if (
    segments[0] === 'measures' &&
    segments.length === 3 &&
    segments[2] === 'members' &&
    req.method === 'GET'
  ) {
    handled = true;
    body = {
      data: MOCK_MEMBERS,
      total: MOCK_MEMBERS.length,
      page: 1,
      pageSize: MOCK_MEMBERS.length,
    };
  } else if (
    segments[0] === 'measures' &&
    segments.length === 3 &&
    segments[2] === 'recalculate' &&
    (req.method === 'POST' || req.method === 'PUT')
  ) {
    handled = true;
    body = { success: true };
  }

  // ── Members ──────────────────────────────────────────────────────────────
  else if (path === '/members' && req.method === 'GET') {
    handled = true;
    body = {
      data: MOCK_MEMBERS,
      total: MOCK_MEMBERS.length,
      page: 1,
      pageSize: 50,
    };
  } else if (
    segments[0] === 'members' &&
    segments.length === 2 &&
    req.method === 'GET'
  ) {
    handled = true;

    const found = MOCK_MEMBERS.find(m => m.id === segments[1]);
    if (found) {
      body = found;
    } else {
      status = 404;
      body = { message: `Member ${segments[1]} not found` };
    }
  } else if (
    segments[0] === 'members' &&
    segments.length === 2 &&
    req.method === 'PUT'
  ) {
    handled = true;
    const idx = MOCK_MEMBERS.findIndex(m => m.id === segments[1]);
    if (idx >= 0) {
      MOCK_MEMBERS[idx] = { ...MOCK_MEMBERS[idx], ...(req.body as object) };
      body = MOCK_MEMBERS[idx];
    } else {
      status = 404;
      body = { message: `Member ${segments[1]} not found` };
    }
  } else if (
    segments[0] === 'members' &&
    segments.length === 3 &&
    segments[2] === 'care-gaps' &&
    req.method === 'GET'
  ) {
    handled = true;
    body = store.careGaps.filter(g => g.memberId === segments[1]);
  } else if (
    segments[0] === 'members' &&
    segments.length === 3 &&
    segments[2] === 'abstractions' &&
    req.method === 'GET'
  ) {
    handled = true;
    body = store.abstractions.filter(a => a.memberId === segments[1]);
  }

  // ── Care Gaps ────────────────────────────────────────────────────────────
  else if (path === '/care-gaps' && req.method === 'GET') {
    handled = true;
    body = {
      data: store.careGaps,
      total: store.careGaps.length,
      page: 1,
      pageSize: 30,
    };
  } else if (
    segments[0] === 'care-gaps' &&
    segments.length === 2 &&
    req.method === 'GET'
  ) {
    handled = true;

    const found = store.careGaps.find(g => g.id === segments[1]);
    if (found) {
      body = found;
    } else {
      status = 404;
      body = { message: `Care gap ${segments[1]} not found` };
    }
  } else if (
    segments[0] === 'care-gaps' &&
    segments.length === 3 &&
    segments[2] === 'status' &&
    req.method === 'PUT'
  ) {
    handled = true;

    const payload = (req.body ?? {}) as { status?: CareGapStatus };
    if (payload.status !== undefined) {
      store.updateCareGapStatus(segments[1], payload.status);
    }

    body = { success: true };
  } else if (
    segments[0] === 'care-gaps' &&
    segments.length === 3 &&
    segments[2] === 'assign' &&
    req.method === 'PUT'
  ) {
    handled = true;

    const payload = (req.body ?? {}) as { assignedTo?: CareGapAssignedTo };
    if (payload.assignedTo !== undefined) {
      store.assignCareGap(segments[1], payload.assignedTo);
    }

    body = { success: true };
  } else if (
    segments[0] === 'care-gaps' &&
    segments.length === 3 &&
    segments[2] === 'notes' &&
    req.method === 'POST'
  ) {
    handled = true;

    const payload = (req.body ?? {}) as { note?: CareGapNote };
    if (payload.note !== undefined) {
      store.addCareGapNote(segments[1], payload.note);
    }

    body = { success: true };
  }

  // ── Abstractions ─────────────────────────────────────────────────────────
  else if (path === '/abstractions' && req.method === 'GET') {
    handled = true;
    body = {
      data: store.abstractions,
      total: store.abstractions.length,
      page: 1,
      pageSize: 20,
    };
  } else if (
    segments[0] === 'abstractions' &&
    segments.length === 2 &&
    req.method === 'GET'
  ) {
    handled = true;

    const found = store.abstractions.find(a => a.id === segments[1]);
    if (found) {
      body = found;
    } else {
      status = 404;
      body = { message: `Abstraction ${segments[1]} not found` };
    }
  } else if (
    segments[0] === 'abstractions' &&
    segments.length === 2 &&
    req.method === 'PUT'
  ) {
    handled = true;

    const patch = (req.body ?? {}) as {
      dataElements?: AbstractionDataElements;
      status?: AbstractionStatus;
    };

    if (patch.dataElements !== undefined) {
      store.saveAbstractionElements(segments[1], patch.dataElements);
    }

    if (patch.status !== undefined) {
      store.updateAbstractionStatus(segments[1], patch.status);
    }

    body = { success: true };
  } else if (
    segments[0] === 'abstractions' &&
    segments.length === 3 &&
    segments[2] === 'submit' &&
    (req.method === 'POST' || req.method === 'PUT')
  ) {
    handled = true;
    store.updateAbstractionStatus(segments[1], 'complete', 'User', 'Submitted');
    body = { success: true };
  } else if (
    segments[0] === 'abstractions' &&
    segments.length === 3 &&
    segments[2] === 'reject' &&
    (req.method === 'POST' || req.method === 'PUT')
  ) {
    handled = true;

    const payload = (req.body ?? {}) as { reason?: string };
    store.updateAbstractionStatus(
      segments[1],
      'rejected',
      'User',
      payload.reason
    );

    body = { success: true };
  }

  // ── Import ───────────────────────────────────────────────────────────────
  else if (segments[0] === 'import' && req.method === 'POST') {
    handled = true;
    const isMembers = segments[1] === 'members';
    if (path.endsWith('/preview')) {
      if (isMembers) {
        body = {
          rows: [
            { row: '1', member_id: 'M001', first_name: 'Jane',     last_name: 'Doe',      date_of_birth: '1975-03-15', gender: 'F', plan: 'Commercial' },
            { row: '2', member_id: 'M002', first_name: 'John',     last_name: 'Smith',    date_of_birth: '1980-06-22', gender: 'M', plan: 'Medicare' },
            { row: '3', member_id: 'M003', first_name: 'Maria',    last_name: 'Garcia',   date_of_birth: '1992-11-08', gender: 'F', plan: 'Medicaid' },
            { row: '4', member_id: 'M004', first_name: 'Robert',   last_name: 'Kim',      date_of_birth: '',           gender: 'M', plan: 'Commercial' },
            { row: '5', member_id: 'M005', first_name: 'Lisa',     last_name: 'Patel',    date_of_birth: '1965-02-19', gender: 'F', plan: 'Medicare' },
          ],
          total: 50,
          errors: [
            'Row 4: missing required field "date_of_birth"',
            'Row 12: invalid gender value "X" (expected M or F)',
            'Row 27: duplicate member_id "M019"',
          ],
        };
      } else {
        body = {
          rows: [
            { row: '1', member_id: 'M001', member_name: 'Jane Doe',    measure_id: 'CBP', measure_name: 'Controlling High Blood Pressure', status: 'open',        priority: 'high',   due_date: '2026-12-31' },
            { row: '2', member_id: 'M002', member_name: 'John Smith',  measure_id: 'BCS', measure_name: 'Breast Cancer Screening',         status: 'in_progress', priority: 'medium', due_date: '2026-09-30' },
            { row: '3', member_id: 'M003', member_name: 'Maria Garcia', measure_id: 'COL',measure_name: 'Colorectal Cancer Screening',     status: 'open',        priority: 'low',    due_date: '2026-11-15' },
          ],
          total: 28,
          errors: [
            'Row 8: invalid status value "pending" (expected open/in_progress/closed/excluded)',
            'Row 15: due_date not in YYYY-MM-DD format: "12/31/2026"',
          ],
        };
      }
    } else {
      body = { imported: isMembers ? 47 : 26, errors: [] };
    }
  }

  // ── Reports ──────────────────────────────────────────────────────────────
  else if (path === '/reports' && req.method === 'GET') {
    handled = true;
    body = store.reports;
  } else if (path === '/reports' && req.method === 'POST') {
    handled = true;
    const reportPayload = req.body !== null && typeof req.body === 'object'
      ? (req.body as Partial<import('../models/report.model').HedisReport>)
      : {};
    body = store.createReport(reportPayload);
  } else if (
    segments[0] === 'reports' &&
    segments.length === 2 &&
    req.method === 'GET'
  ) {
    handled = true;
    const found = store.reports.find(r => r.id === segments[1]);
    if (found) {
      body = found;
    } else {
      status = 404;
      body = { message: `Report ${segments[1]} not found` };
    }
  } else if (
    segments[0] === 'reports' &&
    segments.length === 2 &&
    req.method === 'PUT'
  ) {
    handled = true;
    const reportPayload = req.body !== null && typeof req.body === 'object'
      ? (req.body as Partial<import('../models/report.model').HedisReport>)
      : {};
    body = store.updateReport(segments[1], reportPayload) ?? { success: true };
  } else if (
    segments[0] === 'reports' &&
    segments.length === 3 &&
    segments[2] === 'approve' &&
    (req.method === 'POST' || req.method === 'PUT')
  ) {
    handled = true;
    store.approveReport(segments[1]);
    body = { success: true };
  } else if (segments[0] === 'reports') {
    handled = true;
    body = { success: true };
  }

  if (handled) {
    return of(new HttpResponse({ status, body })).pipe(delay(300));
  }

  console.error(`[MockAPI] Unhandled route: ${req.method} ${path}`);

  return throwError(
    () =>
      new HttpErrorResponse({
        status: 404,
        statusText: 'Mock route not found',
        url: req.url,
        error: {
          message: `Unhandled mock route: ${req.method} ${path}`,
        },
      })
  );
};