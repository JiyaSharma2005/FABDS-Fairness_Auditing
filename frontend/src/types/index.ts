export type AuditStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface UploadResponse {
  session_id: string;
  filename: string;
  size: number;
  format?: string;
  message?: string;
  path?: string;
}

export interface DatasetPreview {
  session_id: string;
  filename: string;
  row_count: number;
  column_count: number;
  columns: string[];
  column_types: Record<string, string>;
  missing_values_count: number | Record<string, number>;
  preview_rows: Record<string, unknown>[];
  target_candidates?: string[];
  sensitive_candidates?: string[];
}

export interface FairnessScalars {
  demographic_parity_difference: number | null;
  demographic_parity_ratio: number | null;
  equal_opportunity_difference: number | null;
  equalized_odds_difference: number | null;
  fpr_difference?: number | null;
  fnr_difference?: number | null;
}

export interface GroupMetrics {
  group: string;
  sample_count: number;
  selection_rate: number;
  tpr: number; // True Positive Rate
  fpr: number; // False Positive Rate
  fnr: number; // False Negative Rate
  tnr?: number; // True Negative Rate
  accuracy?: number;
  precision?: number;
  f1?: number;
}

export interface AuditGroupMetric {
  count: number;
  positive_count: number;
  selection_rate: number | null;
  tpr: number | null;
  fpr: number | null;
  fnr: number | null;
}

export interface ConfusionMatrixData {
  tn: number;
  fp: number;
  fn: number;
  tp: number;
}

export interface PerformanceMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  confusion_matrix: ConfusionMatrixData | number[][];
  roc_auc: number | null;
}

export interface BiasFinding {
  id?: string;
  attribute: string;
  metric: string;
  severity: 'high' | 'medium' | 'low';
  description: string;
  recommendation?: string;
  value?: number;
}

export interface AuditConfigPayload {
  session_id?: string;
  model_session_id?: string;
  dataset_session_id?: string;
  target_column: string;
  sensitive_features: string[];
  favorable_outcome: string | number;
  prediction_threshold?: number;
}

export interface AttributeFairnessDetail {
  scalars: FairnessScalars;
  group_metrics: GroupMetrics[];
}

export interface AuditRecord {
  id: string;
  model_name: string;
  model_filename: string;
  model_format: string;
  dataset_name: string;
  dataset_filename: string;
  target_column: string;
  sensitive_attributes: string[];
  favorable_outcome: string;
  threshold: number;
  created_at: string;
  status: AuditStatus;
  num_records: number | null;
  num_features: number | null;
  performance_metrics: PerformanceMetrics | null;
  fairness_metrics: Record<string, FairnessScalars> | null;
  group_metrics: Record<string, Record<string, AuditGroupMetric>> | null;
  bias_findings: BiasFinding[] | null;
  error_message: string | null;
  completed_at: string | null;
}
