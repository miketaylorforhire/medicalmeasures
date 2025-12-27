/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { CareGapService } from './care-gap.service';

describe('CareGapService', () => {
  let service: CareGapService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CareGapService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getCareGaps fetches paged list', () => {
    service.getCareGaps().subscribe(res => {
      expect(res.total).toBe(2);
      expect(res.data.length).toBe(2);
    });
    http.expectOne(r => r.url.endsWith('/care-gaps')).flush({ data: [{}, {}], total: 2 });
  });

  it('updateStatus issues PUT with status payload', () => {
    service.updateStatus('cg-1', 'closed').subscribe(res => expect(res.success).toBeTrue());
    const req = http.expectOne(r => r.url.endsWith('/care-gaps/cg-1/status'));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ status: 'closed' });
    req.flush({ success: true });
  });

  it('assign issues PUT with assignedTo payload', () => {
    service.assign('cg-1', 'Sarah Chen').subscribe();
    const req = http.expectOne(r => r.url.endsWith('/care-gaps/cg-1/assign'));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ assignedTo: 'Sarah Chen' });
    req.flush({ success: true });
  });

  it('addNote issues POST with note body', () => {
    service.addNote('cg-1', 'Called member').subscribe();
    const req = http.expectOne(r => r.url.endsWith('/care-gaps/cg-1/notes'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ note: 'Called member' });
    req.flush({ success: true });
  });
});
