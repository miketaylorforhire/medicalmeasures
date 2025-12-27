/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ReportService } from './report.service';
import { HedisReport } from '../models/report.model';

describe('ReportService', () => {
  let service: ReportService;
  let http: HttpTestingController;

  const fakeReport: HedisReport = {
    id: 'r1',
    reportName: 'Test Report',
    measurementYear: 2026,
    reportType: 'final',
    productLine: 'commercial',
    status: 'draft',
    measures: [],
    createdBy: 'Test',
    createdAt: new Date(),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReportService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getReports fetches list', () => {
    service.getReports().subscribe(list => {
      expect(list.length).toBe(1);
      expect(list[0].id).toBe('r1');
    });
    http.expectOne(r => r.url.endsWith('/reports')).flush([fakeReport]);
  });

  it('getReport fetches a single report by id', () => {
    service.getReport('r1').subscribe(r => expect(r.reportName).toBe('Test Report'));
    http.expectOne(r => r.url.endsWith('/reports/r1')).flush(fakeReport);
  });

  it('approve posts to /approve endpoint', () => {
    service.approve('r1').subscribe(res => expect(res.success).toBeTrue());
    const req = http.expectOne(r => r.url.endsWith('/reports/r1/approve'));
    expect(req.request.method).toBe('PUT');
    req.flush({ success: true });
  });
});
