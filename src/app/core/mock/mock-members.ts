import { Member } from '../models/member.model';

const plans = ['Blue Advantage HMO', 'Gold PPO', 'Silver Select', 'Medicaid Managed'];
const providers = [
  { id: 'P001', name: 'Dr. Sarah Chen' },
  { id: 'P002', name: 'Dr. Michael Torres' },
  { id: 'P003', name: 'Dr. Angela Kim' },
  { id: 'P004', name: 'Dr. James Patel' },
  { id: 'P005', name: 'Dr. Linda Robinson' },
];

const maleFirstNames   = ['James','Robert','John','Michael','David','William','Richard','Joseph','Thomas','Charles','Christopher','Daniel','Matthew','Anthony','Mark'];
const femaleFirstNames = ['Mary','Patricia','Jennifer','Linda','Barbara','Elizabeth','Susan','Jessica','Sarah','Karen','Lisa','Nancy','Betty','Margaret','Sandra'];
const lastNames = ['Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Rodriguez','Martinez',
  'Hernandez','Lopez','Gonzalez','Wilson','Anderson','Thomas','Taylor','Moore','Jackson','Martin',
  'Lee','Perez','Thompson','White','Harris','Sanchez','Clark','Maxwell','Lewis','Robinson'];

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

export const MOCK_MEMBERS: Member[] = Array.from({ length: 50 }, (_, i) => {
  const prov = pick(providers, i * 7 + 1);
  const dob = new Date(
    1940 + rnd(0, 60, i * 13 + 2),
    rnd(0, 11, i * 13 + 3),
    rnd(1, 28, i * 13 + 4),
  );
  const genders: Array<'M' | 'F'> = ['M', 'F', 'M', 'F', 'F'];
  const gender = pick(genders, i * 19 + 7);
  const firstName = gender === 'M' ? pick(maleFirstNames, i * 11 + 5)
                  : pick(femaleFirstNames, i * 11 + 5);
  return {
    id: `M${String(i + 1).padStart(3, '0')}`,
    memberId: `MMB${String(100 + i + 1)}`,
    firstName,
    lastName: pick(lastNames, i * 17 + 6),
    dateOfBirth: dob,
    gender,
    plan: pick(plans, i * 23 + 8),
    eligibilityStart: new Date('2026-01-01'),
    eligibilityEnd: i % 10 === 0 ? new Date('2025-12-31') : undefined,
    providerId: prov.id,
    providerName: prov.name,
    careGapCount: rnd(0, 6, i * 29 + 9),
    riskScore: parseFloat((0.5 + (hash(i * 37 + 10) % 300) / 100).toFixed(2)),
  };
});
