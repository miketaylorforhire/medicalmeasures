/**
 * Clinical and educational content for HEDIS measures.
 * Keyed by measureId (e.g. 'CBP', 'BCS'). A generic fallback is used when a
 * measure has no dedicated entry.
 */

export interface ClinicalInfoSection {
  heading: string;
  body?: string;
  bullets?: ClinicalBullet[];
}

export interface ClinicalBullet {
  label: string;
  text: string;
  subBullets?: { label: string; text: string }[];
}

export interface MeasureClinicalInfo {
  summary: string;
  sections: ClinicalInfoSection[];
  whyItMatters: string;
}

export const MEASURE_CLINICAL_INFO: Record<string, MeasureClinicalInfo> = {
  CBP: {
    summary:
      'Controlling High Blood Pressure (CBP) is a HEDIS performance measure (18–85 years old) tracking the percentage of patients with hypertension maintaining a blood pressure < 140/90 mm Hg. Effective management includes taking prescribed medication, reducing sodium intake, increasing physical activity, limiting alcohol, and weight loss.',
    sections: [
      {
        heading: 'Key Aspects of Controlling High Blood Pressure (CBP)',
        bullets: [
          { label: 'Definition of Control', text: 'The numerator for the CBP measure is a documented reading of < 140/90 mm Hg.' },
          { label: 'Measurement Guidelines', text: 'The measure covers patients aged 18 to 85 with a diagnosis of hypertension (HTN) during the year, requiring at least two visits on different dates for a diagnosis.' },
          {
            label: 'Lifestyle Interventions',
            text: '',
            subBullets: [
              { label: 'Dietary Changes',     text: 'Reducing salt intake is crucial to lower blood pressure.' },
              { label: 'Weight Loss',         text: 'Losing 5 to 10 pounds can significantly improve blood pressure levels.' },
              { label: 'Alcohol Reduction',   text: 'New guidelines suggest limiting or eliminating alcohol to avoid needing medication.' },
              { label: 'Physical Activity',   text: 'Regular exercise is essential.' },
            ],
          },
          {
            label: 'Monitoring & Recording',
            text: '',
            subBullets: [
              { label: 'Home Blood Pressure Monitoring (HBPM)', text: 'Using validated, accurate devices for home monitoring, typically capturing 28 readings over 7 days, is highly recommended.' },
              { label: 'Documentation',                         text: 'Providers should document patient-reported readings taken at home to monitor control, even without a formal office visit.' },
            ],
          },
          { label: 'Data Reporting (HEDIS/Medicaid)', text: 'Providers can use specific CPT-CAT-II codes (e.g., 3074F, 3075F) and ICD-10 codes to report blood pressure levels to payers to ensure accurate tracking.' },
        ],
      },
    ],
    whyItMatters: 'High blood pressure is a leading, modifiable risk factor for cardiovascular disease (CVD), stroke, and kidney disease. Effective control is vital for reducing the risk of these, often fatal, conditions.',
  },

  GSD: {
    summary:
      'Glycemic Status Assessment for Patients with Diabetes (GSD) tracks members 18–75 with diabetes (type 1 or type 2) who had their glycemic status assessed during the measurement year. The measure reports two rates: glycemic status < 8% (good control) and > 9% (poor control, a lower-is-better rate).',
    sections: [
      {
        heading: 'Key Aspects of Glycemic Status Assessment (GSD)',
        bullets: [
          { label: 'Eligible Population', text: 'Members ages 18–75 identified as having diabetes via claims, encounters, or pharmacy data during the measurement year and the year prior.' },
          { label: 'Assessment Methods', text: 'HbA1c lab result, continuous glucose monitor (CGM) average glucose, or a fasting glucose result qualifies as glycemic status assessment.' },
          {
            label: 'Reported Rates',
            text: '',
            subBullets: [
              { label: 'Good Control (< 8%)', text: 'Most recent HbA1c under 8.0% — higher rate is better.' },
              { label: 'Poor Control (> 9%)', text: 'Most recent HbA1c over 9.0% OR missing — lower rate is better.' },
            ],
          },
          { label: 'Data Sources', text: 'Hybrid measure — administrative claims combined with medical record review. Lab feeds and EHR flowsheets are common supplemental sources.' },
        ],
      },
    ],
    whyItMatters: 'Tight glycemic control reduces the risk of diabetes-related complications including neuropathy, nephropathy, retinopathy, and cardiovascular events. Poor control is a strong predictor of ER visits and hospital admissions.',
  },

  BCS: {
    summary:
      'Breast Cancer Screening (BCS) tracks women 50–74 who had at least one mammogram in the past two years. It is one of the most widely reported HEDIS measures and is included in the CMS Star Ratings.',
    sections: [
      {
        heading: 'Key Aspects of Breast Cancer Screening (BCS)',
        bullets: [
          { label: 'Eligible Population', text: 'Women aged 50–74 as of the last day of the measurement year with continuous enrollment.' },
          { label: 'Screening Window', text: 'Any mammogram (screening, diagnostic, film, or digital) performed between October 1 two years prior to the measurement year and December 31 of the measurement year.' },
          {
            label: 'Exclusions',
            text: '',
            subBullets: [
              { label: 'Bilateral Mastectomy', text: 'Members with evidence of a bilateral mastectomy or two unilateral mastectomies are excluded.' },
              { label: 'Hospice / Palliative', text: 'Members receiving hospice care during the measurement year are excluded from all HEDIS measures.' },
            ],
          },
          { label: 'Data Reporting', text: 'CPT 77065, 77066, 77067 and HCPCS G0202 are the primary codes; claims data is typically sufficient without chart review.' },
        ],
      },
    ],
    whyItMatters: 'Early detection through regular mammography significantly reduces breast cancer mortality. Screening compliance is a direct indicator of preventive care quality and drives Medicare Star Rating performance.',
  },

  CCS: {
    summary:
      'Cervical Cancer Screening (CCS) tracks women 21–64 who received appropriate screening: cervical cytology every 3 years for women 21–64, OR cytology with high-risk HPV co-testing every 5 years for women 30–64, OR high-risk HPV testing alone every 5 years for women 30–64.',
    sections: [
      {
        heading: 'Key Aspects of Cervical Cancer Screening (CCS)',
        bullets: [
          { label: 'Eligible Population', text: 'Women 21–64 as of the last day of the measurement year.' },
          { label: 'Screening Options', text: 'Cytology alone (Pap) every 3 years (ages 21–64), cytology + HPV co-testing every 5 years (ages 30–64), or primary HPV screening every 5 years (ages 30–64).' },
          { label: 'Exclusions', text: 'Hysterectomy with no residual cervix, hospice, or palliative care.' },
          { label: 'Data Reporting', text: 'Claims-based — CPT for cytology and HPV testing plus ICD-10 Z01.419 for screening encounter.' },
        ],
      },
    ],
    whyItMatters: 'Cervical cancer is nearly always preventable with regular screening and timely follow-up. Declines in incidence and mortality are directly attributable to screening program coverage.',
  },

  IMA: {
    summary:
      'Immunizations for Adolescents (IMA) tracks adolescents who turned 13 during the measurement year and had the recommended vaccinations by their 13th birthday: meningococcal, Tdap, and the HPV series (complete).',
    sections: [
      {
        heading: 'Key Aspects of Immunizations for Adolescents (IMA)',
        bullets: [
          { label: 'Eligible Population', text: 'Adolescents who turn 13 during the measurement year with continuous enrollment from age 9.' },
          {
            label: 'Required Vaccines',
            text: '',
            subBullets: [
              { label: 'Meningococcal', text: 'One dose on or between the member\'s 11th and 13th birthdays.' },
              { label: 'Tdap',          text: 'One dose on or between the member\'s 10th and 13th birthdays.' },
              { label: 'HPV',           text: 'At least two or three doses (depending on age at first dose) by the 13th birthday.' },
            ],
          },
          { label: 'Combination Rates', text: 'Reported as separate rates per vaccine plus combination rates (Combo 1 and Combo 2).' },
          { label: 'Exclusions', text: 'Severe anaphylactic reaction to prior dose, hospice, or palliative care.' },
        ],
      },
    ],
    whyItMatters: 'Adolescent immunization rates directly impact herd immunity and prevent meningitis, pertussis outbreaks, and HPV-related cancers. IMA is a key CMS Star Rating measure for Medicaid plans.',
  },

  FUH: {
    summary:
      'Follow-Up After Hospitalization for Mental Illness (FUH) tracks members 6 and older discharged from an inpatient mental health stay who received a follow-up visit with a mental health provider within 7 days and 30 days of discharge.',
    sections: [
      {
        heading: 'Key Aspects of Follow-Up After Hospitalization (FUH)',
        bullets: [
          { label: 'Eligible Population', text: 'Members 6 years and older discharged from an acute inpatient setting with a primary mental illness diagnosis.' },
          {
            label: 'Reported Rates',
            text: '',
            subBullets: [
              { label: '7-Day Follow-Up',  text: 'Mental health visit within 7 days of discharge (not including the discharge date).' },
              { label: '30-Day Follow-Up', text: 'Mental health visit within 30 days of discharge — the broader window.' },
            ],
          },
          { label: 'Accepted Providers', text: 'Psychiatrists, psychologists, licensed clinical social workers, psychiatric nurses, and mental health PCPs.' },
          { label: 'Exclusions', text: 'Members who die during the stay, are transferred to another inpatient facility, or go to hospice.' },
        ],
      },
    ],
    whyItMatters: 'Timely follow-up after a psychiatric hospitalization dramatically reduces readmission risk and suicide, and is a core quality indicator for behavioral health integration.',
  },

  WCV: {
    summary:
      'Child and Adolescent Well-Care Visits (WCV) tracks members 3–21 who had at least one comprehensive well-care visit with a PCP or OB/GYN during the measurement year.',
    sections: [
      {
        heading: 'Key Aspects of Well-Care Visits (WCV)',
        bullets: [
          { label: 'Eligible Population', text: 'Children and adolescents ages 3 through 21 as of the end of the measurement year.' },
          { label: 'Qualifying Visit', text: 'A comprehensive well-care visit that includes a health history, physical exam, health education/anticipatory guidance, and mental/developmental history.' },
          { label: 'Setting', text: 'Visits must be with a primary care provider or OB/GYN; sports physicals, sick visits, and dental visits do not qualify.' },
          { label: 'Exclusions', text: 'Hospice or palliative care.' },
        ],
      },
    ],
    whyItMatters: 'Routine well-care visits are the entry point for immunizations, developmental screening, and early detection of chronic conditions in pediatric populations. A key Medicaid and CHIP performance measure.',
  },

  AMR: {
    summary:
      'Asthma Medication Ratio (AMR) tracks members 5–64 with persistent asthma whose ratio of controller medications to total asthma medications is 0.50 or greater during the measurement year. A higher ratio indicates better long-term control.',
    sections: [
      {
        heading: 'Key Aspects of Asthma Medication Ratio (AMR)',
        bullets: [
          { label: 'Eligible Population', text: 'Members ages 5–64 identified as having persistent asthma via a combination of claims (ED visits, hospitalizations, outpatient encounters, and dispensing events).' },
          { label: 'Calculation', text: 'Controller medications (inhaled corticosteroids, leukotriene modifiers, etc.) divided by total asthma medications (controllers + relievers like short-acting beta-agonists).' },
          { label: 'Threshold', text: 'Ratio ≥ 0.50 meets the measure. A lower ratio indicates over-reliance on rescue inhalers.' },
          { label: 'Exclusions', text: 'Members with emphysema, COPD, cystic fibrosis, or acute respiratory failure, plus hospice.' },
        ],
      },
    ],
    whyItMatters: 'Over-use of rescue inhalers relative to controllers is strongly associated with preventable asthma exacerbations, ED visits, and hospitalizations. AMR tracks real-world medication adherence and care quality.',
  },

  AMM: {
    summary:
      'Antidepressant Medication Management (AMM) tracks members 18 and older with a new episode of major depression and a new antidepressant prescription who remained on the medication for at least 12 weeks (acute phase) and at least 6 months (continuation phase).',
    sections: [
      {
        heading: 'Key Aspects of Antidepressant Medication Management (AMM)',
        bullets: [
          { label: 'Eligible Population', text: 'Adults 18+ with a new episode of major depression who received a new antidepressant prescription during the intake period.' },
          {
            label: 'Reported Rates',
            text: '',
            subBullets: [
              { label: 'Effective Acute Phase',        text: 'At least 84 days (12 weeks) of continuous antidepressant treatment after the initial prescription.' },
              { label: 'Effective Continuation Phase', text: 'At least 180 days (6 months) of continuous antidepressant treatment.' },
            ],
          },
          { label: 'Continuous Treatment', text: 'Gaps of up to 30 days between fills are permitted; longer gaps break continuity.' },
          { label: 'Exclusions', text: 'Bipolar diagnosis during the index period, hospice, or palliative care.' },
        ],
      },
    ],
    whyItMatters: 'Premature discontinuation of antidepressants is a leading cause of relapse. AMM is a primary behavioral health quality measure and is tied to CMS Star Ratings.',
  },

  PCR: {
    summary:
      'Plan All-Cause Readmissions (PCR) tracks acute inpatient discharges for members 18 and older followed by an acute readmission within 30 days. It is a risk-adjusted, lower-is-better measure.',
    sections: [
      {
        heading: 'Key Aspects of All-Cause Readmissions (PCR)',
        bullets: [
          { label: 'Eligible Population', text: 'Adults 18+ with an acute inpatient discharge during the measurement year. Each qualifying discharge becomes an index admission.' },
          { label: 'Readmission Window', text: 'Any acute inpatient stay with an admission date within 30 days of a prior discharge.' },
          { label: 'Risk Adjustment', text: 'NCQA adjusts expected readmissions using CMS-HCC risk categories. The reported rate is observed divided by expected.' },
          { label: 'Exclusions', text: 'Pregnancy/perinatal, psychiatric inpatient stays, and members who die during the index stay.' },
        ],
      },
    ],
    whyItMatters: 'Readmissions are expensive and often preventable. PCR drives accountable care, transitions-of-care investments, and is a key CMS Star and value-based payment indicator.',
  },

  COL: {
    summary:
      'Colorectal Cancer Screening (COL) tracks members 45–75 who received appropriate colorectal cancer screening via one of several acceptable methods: FOBT annually, sigmoidoscopy every 5 years, colonoscopy every 10 years, CT colonography every 5 years, or FIT-DNA every 3 years.',
    sections: [
      {
        heading: 'Key Aspects of Colorectal Cancer Screening (COL)',
        bullets: [
          { label: 'Eligible Population', text: 'Members ages 45–75 as of the end of the measurement year. The lower bound was reduced from 50 to 45 to match updated USPSTF guidelines.' },
          {
            label: 'Acceptable Screenings',
            text: '',
            subBullets: [
              { label: 'FOBT',              text: 'Fecal occult blood test, annually.' },
              { label: 'Sigmoidoscopy',     text: 'Every 5 years.' },
              { label: 'Colonoscopy',       text: 'Every 10 years.' },
              { label: 'CT Colonography',   text: 'Every 5 years.' },
              { label: 'FIT-DNA',           text: 'Every 3 years (e.g., Cologuard).' },
            ],
          },
          { label: 'Exclusions', text: 'Colorectal cancer, total colectomy, hospice, or palliative care.' },
        ],
      },
    ],
    whyItMatters: 'Colorectal cancer is the second-leading cause of cancer death in the U.S. but is highly preventable through screening. Removing precancerous polyps during colonoscopy dramatically reduces incidence.',
  },
};

export const GENERIC_CLINICAL_INFO: MeasureClinicalInfo = {
  summary: 'This measure is part of the HEDIS quality reporting set developed by NCQA. Detailed clinical and measurement guidance is available in the HEDIS technical specifications.',
  sections: [
    {
      heading: 'General Guidance',
      bullets: [
        { label: 'Measurement Year', text: 'Performance is calculated from clinical events occurring within the HEDIS measurement year (calendar year).' },
        { label: 'Eligible Population', text: 'The denominator is defined by age, enrollment, and measure-specific clinical criteria from the HEDIS technical spec.' },
        { label: 'Numerator', text: 'Members who received the recommended service or met the clinical threshold during the measurement year.' },
        { label: 'Exclusions & Exceptions', text: 'Clinical exclusions (e.g., hospice) and documented exceptions reduce the denominator. Always check the current technical specification.' },
      ],
    },
  ],
  whyItMatters: 'HEDIS measures drive quality improvement in health plan operations, inform CMS Star Ratings, and directly correlate with member outcomes. Closing gaps on this measure contributes to better population health.',
};

export function getClinicalInfo(measureId: string): MeasureClinicalInfo {
  return MEASURE_CLINICAL_INFO[measureId] ?? GENERIC_CLINICAL_INFO;
}
