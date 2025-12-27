export interface Member {
  id: string;
  memberId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  gender: 'M' | 'F';
  plan: string;
  eligibilityStart: Date;
  eligibilityEnd?: Date;
  providerId?: string;
  providerName?: string;
  careGapCount: number;
  riskScore?: number;
}
