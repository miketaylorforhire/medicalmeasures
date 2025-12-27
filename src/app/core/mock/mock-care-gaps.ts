import { CareGap } from '../models/care-gap.model';
import { MOCK_MEMBERS } from './mock-members';

const measures = [
  { id: 'CBP',       name: 'Controlling High Blood Pressure' },
  { id: 'CDC-HbA1c', name: 'Comprehensive Diabetes Care' },
  { id: 'BCS',       name: 'Breast Cancer Screening' },
  { id: 'COL',       name: 'Colorectal Cancer Screening' },
  { id: 'WCC',       name: 'Weight Assessment and Counseling' },
  { id: 'FUH',       name: 'Follow-Up After Hospitalization' },
];
const gapTypes = ['Missing Screening', 'BP Not Controlled', 'HbA1c Not Tested', 'Follow-Up Missed', 'Medication Gap'];
const assignees = ['Sarah Chen', 'Marcus Webb', 'Priya Patel', 'Jordan Reyes', undefined];
const statuses: CareGap['status'][] = ['open', 'in_progress', 'open', 'open', 'closed', 'excluded'];
const priorities: CareGap['priority'][] = ['high', 'medium', 'low', 'high', 'medium'];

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

export const MOCK_CARE_GAPS: CareGap[] = Array.from({ length: 30 }, (_, i) => {
  const member = MOCK_MEMBERS[i % MOCK_MEMBERS.length];
  const femaleOnly = new Set(['BCS', 'CCS']);
  const pickedMeasure = pick(measures, i * 11 + 1);
  const measure = femaleOnly.has(pickedMeasure.id) && member.gender === 'M'
    ? pick(measures.filter(m => !femaleOnly.has(m.id)), i * 11 + 1)
    : pickedMeasure;
  const daysOffset = rnd(-30, 90, i * 13 + 2);
  const due = new Date();
  due.setDate(due.getDate() + daysOffset);
  return {
    id: `CG${String(i + 1).padStart(3, '0')}`,
    memberId: member.id,
    memberName: `${member.firstName} ${member.lastName}`,
    memberDob: member.dateOfBirth,
    plan: member.plan,
    measureId: measure.id,
    measureName: measure.name,
    gapType: pick(gapTypes, i * 17 + 3),
    dueDate: due,
    status: pick(statuses, i * 19 + 4),
    priority: pick(priorities, i * 23 + 5),
    assignedTo: pick(assignees, i * 29 + 6) as string | undefined,
    providerId: member.providerId,
    providerName: member.providerName,
    lastActivity: new Date(Date.now() - rnd(0, 30, i * 31 + 7) * 86400000),
    notes: i % 4 === 0 ? 'Member contacted – awaiting callback.' : undefined,
  };
});
