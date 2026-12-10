export type Language = 'en' | 'hi';

export type AgeUnit = 'months' | 'years';

export type RiskLevel = 'low' | 'higher';

export type ReferralStatus = 'Pending' | 'Referred' | 'Tested';

export type QualityIssueCode =
  | 'blurry'
  | 'too_dark'
  | 'too_bright'
  | 'insufficient_tissue';

export interface QualityMetrics {
  laplacianVariance: number;
  meanBrightness: number;
  brightGlareRatio: number;
  pinkRedRatio: number;
}

export interface QualityCheckResult {
  passed: boolean;
  issues: QualityIssueCode[];
  metrics: QualityMetrics;
}

export interface PersonDetails {
  nameOrId: string;
  ageValue: number;
  ageUnit: AgeUnit;
  ageMonths: number;
  village: string;
  consentGiven: boolean;
}

export interface ReferenceMatch {
  id: string;
  source: 'reference_db' | 'local_db';
  cohort: string;
  similarity: number;
  erythemaIndex: number;
  referenceLabel?: 'normal_ref' | 'pale_ref' | 'unlabeled';
  risk?: RiskLevel;
}

export type InferenceMode = 'supervised_onnx' | 'reference_similarity' | 'mock';

export interface ScreeningPrediction {
  score: number;
  risk: RiskLevel;
  threshold: number;
  isMock: boolean;
  mode?: InferenceMode;
  erythemaIndex?: number;
  referenceCount?: number;
  topMatches?: ReferenceMatch[];
  embeddingB64?: string;
  heatmapDataUrl?: string;
}

export interface ReferralRecord {
  id?: number;
  nameOrId: string;
  ageValue: number;
  ageUnit: AgeUnit;
  ageMonths: number;
  village: string;
  createdAt: string;
  score: number;
  risk: RiskLevel;
  status: ReferralStatus;
  thumbnailDataUrl: string;
  isMock: boolean;
  isDemoData?: boolean;
  embeddingB64?: string;
  erythemaIndex?: number;
  matchedReferenceId?: string;
}

export interface ModelMetrics {
  datasetName: string;
  splitInfo: string;
  testSize: number;
  sensitivity: number;
  specificity: number;
  auc: number;
  accuracy: number;
  confusionMatrix: {
    tn: number;
    fp: number;
    fn: number;
    tp: number;
  };
}

export interface ModelConfig {
  inputWidth: number;
  inputHeight: number;
  channelOrder: 'RGB' | 'BGR';
  threshold: number;
  classOrder: [string, string];
  positiveClassIndex: number;
  modelVersion: string;
  metrics?: ModelMetrics;
}
