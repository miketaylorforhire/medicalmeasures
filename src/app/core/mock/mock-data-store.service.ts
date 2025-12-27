import { Injectable } from '@angular/core';
import { MOCK_CARE_GAPS } from './mock-care-gaps';
import { MOCK_ABSTRACTIONS } from './mock-abstractions';
import { MOCK_REPORTS } from './mock-reports';
import { CareGap, CareGapStatus } from '../models/care-gap.model';
import { AbstractionRecord, AbstractionStatus, AbstractionDataElement } from '../models/abstraction.model';
import { HedisReport } from '../models/report.model';

const STORAGE_KEY = 'mm_mock_store';

@Injectable({ providedIn: 'root' })
export class MockDataStore {
  careGaps: CareGap[];
  abstractions: AbstractionRecord[];
  reports: HedisReport[];

  constructor() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Rebuild care gaps from static schema, overlaying saved mutable state
        const savedGaps: CareGap[] = parsed.careGaps ?? [];
        this.careGaps = this.cloneCareGaps().map(gap => {
          const savedGap = savedGaps.find(g => g.id === gap.id);
          if (!savedGap) return gap;
          return {
            ...gap,
            status:     savedGap.status     ?? gap.status,
            assignedTo: savedGap.assignedTo ?? gap.assignedTo,
            notes:      savedGap.notes      ?? gap.notes,
          };
        });
        // Rebuild abstractions from static schema, overlaying saved mutable state
        const savedAbs: AbstractionRecord[] = parsed.abstractions ?? [];
        this.abstractions = this.cloneAbstractions().map(rec => {
          const saved = savedAbs.find(a => a.id === rec.id);
          if (!saved) return rec;
          return {
            ...rec,
            status:    saved.status    ?? rec.status,
            auditTrail: saved.auditTrail ?? rec.auditTrail,
            dataElements: rec.dataElements.map(el => {
              const savedEl = saved.dataElements?.find(s => s.elementId === el.elementId);
              return savedEl ? { ...el, value: savedEl.value, compliant: savedEl.compliant, notes: savedEl.notes } : el;
            }),
          };
        });
        // Rehydrate reports — dates come back as strings from JSON
        const savedReports: HedisReport[] = (parsed.reports ?? []).map((r: HedisReport) => ({
          ...r,
          createdAt:   new Date(r.createdAt),
          submittedAt: r.submittedAt ? new Date(r.submittedAt) : undefined,
        }));
        // Merge: keep seed records updated, append any user-created ones
        const seedIds = new Set(MOCK_REPORTS.map(r => r.id));
        const userCreated = savedReports.filter(r => !seedIds.has(r.id));
        this.reports = [
          ...this.cloneReports().map(r => {
            const s = savedReports.find(sr => sr.id === r.id);
            return s ? { ...r, status: s.status, submittedAt: s.submittedAt } : r;
          }),
          ...userCreated,
        ];
      } catch {
        this.careGaps     = this.cloneCareGaps();
        this.abstractions = this.cloneAbstractions();
        this.reports      = this.cloneReports();
      }
    } else {
      this.careGaps     = this.cloneCareGaps();
      this.abstractions = this.cloneAbstractions();
      this.reports      = this.cloneReports();
    }
  }

  // ── Care Gaps ──────────────────────────────────────────────────────────────

  updateCareGapStatus(id: string, status: CareGapStatus): void {
    const gap = this.careGaps.find(g => g.id === id);
    if (gap) { gap.status = status; this.persist(); }
  }

  assignCareGap(id: string, assignedTo: string): void {
    const gap = this.careGaps.find(g => g.id === id);
    if (gap) { gap.assignedTo = assignedTo; this.persist(); }
  }

  addCareGapNote(id: string, note: string): void {
    const gap = this.careGaps.find(g => g.id === id);
    if (gap) { gap.notes = gap.notes ? `${gap.notes}\n${note}` : note; this.persist(); }
  }

  // ── Abstractions ───────────────────────────────────────────────────────────

  saveAbstractionElements(id: string, dataElements: AbstractionDataElement[]): void {
    const rec = this.abstractions.find(a => a.id === id);
    if (rec) {
      rec.dataElements = dataElements;
      if (rec.status === 'pending') rec.status = 'in_progress';
      this.persist();
    }
  }

  updateAbstractionStatus(id: string, status: AbstractionStatus, user = 'System', details?: string): void {
    const rec = this.abstractions.find(a => a.id === id);
    if (rec) {
      rec.status = status;
      rec.auditTrail.push({ timestamp: new Date(), user, action: status, details });
      this.persist();
    }
  }

  // ── Reports ────────────────────────────────────────────────────────────────

  createReport(payload: Partial<HedisReport>): HedisReport {
    const report: HedisReport = {
      ...payload as HedisReport,
      id: `R_${Date.now()}`,
      createdAt: new Date(),
    };
    this.reports.push(report);
    this.persist();
    return report;
  }

  updateReport(id: string, payload: Partial<HedisReport>): HedisReport | null {
    const idx = this.reports.findIndex(r => r.id === id);
    if (idx === -1) return null;
    this.reports[idx] = { ...this.reports[idx], ...payload, id };
    this.persist();
    return this.reports[idx];
  }

  approveReport(id: string): boolean {
    const r = this.reports.find(r => r.id === id);
    if (!r) return false;
    r.status = 'approved';
    this.persist();
    return true;
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  private cloneReports(): HedisReport[] {
    return MOCK_REPORTS.map(r => ({ ...r, measures: r.measures.map(m => ({ ...m })) }));
  }

  private cloneCareGaps(): CareGap[] {
    return MOCK_CARE_GAPS.map(g => ({ ...g }));
  }

  private cloneAbstractions(): AbstractionRecord[] {
    return MOCK_ABSTRACTIONS.map(a => ({
      ...a,
      dataElements: a.dataElements.map(de => ({ ...de })),
      auditTrail:   a.auditTrail.map(e  => ({ ...e  })),
    }));
  }

  private persist(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      careGaps:     this.careGaps,
      abstractions: this.abstractions,
      reports:      this.reports,
    }));
  }

  /** Call from dev console or a settings page to wipe stored data */
  reset(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.careGaps     = this.cloneCareGaps();
    this.abstractions = this.cloneAbstractions();
    this.reports      = this.cloneReports();
  }
}
