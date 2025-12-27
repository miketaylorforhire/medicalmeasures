export interface CareGap {
  id: string;
  memberId: string;
  memberName: string;
  memberDob?: Date;
  plan?: string;
  measureId: string;
  measureName: string;
  gapType: string;
  dueDate?: Date;
  status: CareGapStatus;
  priority: 'high' | 'medium' | 'low';
  assignedTo?: string;
  providerId?: string;
  providerName?: string;
  lastActivity?: Date;
  notes?: string;
}

export type CareGapStatus = 'open' | 'in_progress' | 'closed' | 'excluded';
