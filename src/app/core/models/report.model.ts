import { ProductLine } from './hedis-measure.model';

export interface HedisReport {
  id: string;
  reportName: string;
  measurementYear: number;
  reportType: 'interim' | 'final' | 'audit';
  productLine: ProductLine;
  status: 'draft' | 'in_review' | 'approved' | 'submitted';
  measures: HedisMeasureSummary[];
  createdBy: string;
  createdAt: Date;
  submittedAt?: Date;
}

export interface HedisMeasureSummary {
  measureId: string;
  measureName: string;
  rate: number;
  numerator: number;
  denominator: number;
  dataSource: string;
}
