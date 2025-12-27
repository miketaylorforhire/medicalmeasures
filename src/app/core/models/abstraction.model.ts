export interface AbstractionRecord {
  id: string;
  memberId: string;
  memberName: string;
  measureId: string;
  measureName: string;
  providerId: string;
  providerName: string;
  recordDate: Date;
  status: AbstractionStatus;
  assignedAbstractor?: string;
  dataElements: AbstractionDataElement[];
  auditTrail: AuditEntry[];
}

export interface AbstractionDataElement {
  elementId: string;
  label: string;
  type?: 'text' | 'date';
  value?: string;
  compliant: boolean | null;
  notes?: string;
}

export interface AuditEntry {
  timestamp: Date;
  user: string;
  action: string;
  details?: string;
}

export type AbstractionStatus = 'pending' | 'in_progress' | 'complete' | 'needs_review' | 'rejected';
