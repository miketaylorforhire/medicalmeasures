export type ProductLine = 'commercial' | 'medicaid' | 'medicare';

export interface HedisMeasure {
  id: string;
  measureId: string;
  name: string;
  description: string;
  domain: HedisDomain;
  measurementYear: number;
  numerator: number;
  denominator: number;
  rate: number;
  benchmark?: number;
  status: MeasureStatus;
  dataSource: 'administrative' | 'hybrid' | 'medical_record';
  lastUpdated: Date;
  trend?: number[];
  productLines?: ProductLine[];
  /** NCQA national percentile benchmarks (0-1 rates) */
  percentiles?: {
    p25?: number;
    p50?: number;
    p75?: number;
    p90?: number;
  };
}

export type HedisDomain =
  | 'effectiveness_of_care'
  | 'access_availability'
  | 'experience_of_care'
  | 'utilization_risk'
  | 'health_plan_descriptive'
  | 'ecds';

export type MeasureStatus = 'on_track' | 'at_risk' | 'below_threshold' | 'not_started' | 'submitted';

export const HEDIS_DOMAIN_LABELS: Record<HedisDomain, string> = {
  effectiveness_of_care:   'Effectiveness of Care',
  access_availability:     'Access & Availability of Care',
  experience_of_care:      'Experience of Care',
  utilization_risk:        'Utilization & Risk Adjusted Utilization',
  health_plan_descriptive: 'Health Plan Descriptive Information',
  ecds:                    'Measures Reported Using ECDS',
};

export const PRODUCT_LINE_LABELS: Record<ProductLine, string> = {
  commercial: 'Commercial',
  medicaid:   'Medicaid',
  medicare:   'Medicare',
};
