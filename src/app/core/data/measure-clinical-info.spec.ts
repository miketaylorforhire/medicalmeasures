/// <reference types="jasmine" />
import { getClinicalInfo, MEASURE_CLINICAL_INFO, GENERIC_CLINICAL_INFO } from './measure-clinical-info';

describe('measure-clinical-info', () => {
  it('returns the specific entry for known measure ids', () => {
    const info = getClinicalInfo('CBP');
    expect(info).toBe(MEASURE_CLINICAL_INFO['CBP']);
    expect(info.summary).toContain('Blood Pressure');
  });

  it('falls back to generic info for unknown ids', () => {
    const info = getClinicalInfo('XYZ-not-a-measure');
    expect(info).toBe(GENERIC_CLINICAL_INFO);
  });

  it('falls back to generic info for empty id', () => {
    expect(getClinicalInfo('')).toBe(GENERIC_CLINICAL_INFO);
  });

  it('every seeded measure has a non-empty summary and whyItMatters', () => {
    for (const [id, info] of Object.entries(MEASURE_CLINICAL_INFO)) {
      expect(info.summary.length).toBeGreaterThan(20);
      expect(info.whyItMatters.length).toBeGreaterThan(20);
      expect(info.sections.length).toBeGreaterThan(0);
      expect(info.sections[0].heading).toBeTruthy();
      // At least one bullet in the first section
      expect((info.sections[0].bullets?.length ?? 0)).toBeGreaterThan(0);
      // Sanity — id should be upper-case HEDIS style
      expect(id).toMatch(/^[A-Z]{2,5}$/);
    }
  });
});
