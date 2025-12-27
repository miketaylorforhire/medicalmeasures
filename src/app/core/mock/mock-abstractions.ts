import { AbstractionRecord } from '../models/abstraction.model';
import { MOCK_MEMBERS } from './mock-members';

const measures = [
  { id: 'BCS', name: 'Breast Cancer Screening' },
  { id: 'CCS', name: 'Cervical Cancer Screening' },
  { id: 'CDC-HbA1c', name: 'Comprehensive Diabetes Care' },
  { id: 'COL', name: 'Colorectal Cancer Screening' },
];
const providers = [
  { id: 'P001', name: 'Dr. Sarah Chen' },
  { id: 'P002', name: 'Dr. Michael Torres' },
  { id: 'P003', name: 'Dr. Angela Kim' },
];
const abstractors = ['Sarah Chen', 'Marcus Webb', 'Priya Patel', 'Jordan Reyes'];
const statuses: AbstractionRecord['status'][] = [
  'pending', 'in_progress', 'complete', 'needs_review', 'rejected',
];

/** Deterministic hash — same seed always returns the same value. */
function hash(n: number): number {
  n = Math.imul((n >> 16) ^ n, 0x45d9f3b);
  n = Math.imul((n >> 16) ^ n, 0x45d9f3b);
  return Math.abs((n >> 16) ^ n);
}
function pick<T>(arr: T[], seed: number): T {
  return arr[hash(seed) % arr.length];
}
function rnd(min: number, max: number, seed: number): number {
  return min + (hash(seed) % (max - min + 1));
}

export const MOCK_ABSTRACTIONS: AbstractionRecord[] = Array.from({ length: 20 }, (_, i) => {
  const member = MOCK_MEMBERS[i % MOCK_MEMBERS.length];
  const femaleOnly = new Set(['BCS', 'CCS']);
  const pickedMeasure = pick(measures, i * 11 + 1);
  const measure = femaleOnly.has(pickedMeasure.id) && member.gender === 'M'
    ? pick(measures.filter(m => !femaleOnly.has(m.id)), i * 11 + 1)
    : pickedMeasure;
  const prov = pick(providers, i * 13 + 2);
  const recordDate = new Date(Date.now() - rnd(1, 180, i * 17 + 3) * 86400000);
  return {
    id: `AB${String(i + 1).padStart(3, '0')}`,
    memberId: member.id,
    memberName: `${member.firstName} ${member.lastName}`,
    measureId: measure.id,
    measureName: measure.name,
    providerId: prov.id,
    providerName: prov.name,
    recordDate,
    status: pick(statuses, i * 19 + 4),
    assignedAbstractor: i % 5 === 0 ? undefined : pick(abstractors, i * 23 + 5),
    dataElements: [
      { elementId: 'de1', label: 'Service Date', type: 'date', value: recordDate.toISOString().slice(0, 10), compliant: i % 3 !== 0, notes: undefined },
      { elementId: 'de2', label: 'Result/Finding', value: i % 4 === 0 ? 'Abnormal' : 'Normal', compliant: true, notes: undefined },
      { elementId: 'de3', label: 'Provider Signature', value: prov.name, compliant: i % 6 !== 0, notes: i % 6 === 0 ? 'Missing signature' : undefined },
    ],
    auditTrail: [
      { timestamp: new Date(recordDate.getTime() + 3600000), user: 'System', action: 'Record Created', details: 'Auto-generated from admin data' },
      ...(i % 2 === 0 ? [{ timestamp: new Date(), user: pick(abstractors, i * 29 + 6), action: 'Updated', details: 'Data elements reviewed' }] : []),
    ],
  };
});
