import axios from 'axios';
import {
  AuditRecord,
  DatasetPreview,
  UploadResponse,
  AuditConfigPayload,
} from '@/types';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
});

/**
 * Upload an ONNX, Joblib, or Pickle model file.
 */
export async function uploadModel(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post<UploadResponse>(
    '/api/upload/model',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  return response.data;
}

/**
 * Upload a CSV dataset file.
 */
export async function uploadDataset(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post<UploadResponse>(
    '/api/upload/dataset',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );
  return response.data;
}

/**
 * Fetch preview data (first rows, columns, statistics) for an uploaded dataset.
 */
export async function getDatasetPreview(sessionId: string): Promise<DatasetPreview> {
  const response = await apiClient.get<DatasetPreview>(
    `/api/dataset/preview/${sessionId}`
  );
  return response.data;
}

/**
 * Configure audit settings including sensitive features, target, and favorable outcome.
 * Maps frontend field names to backend schema field names.
 */
export async function configureAudit(
  config: AuditConfigPayload
): Promise<AuditRecord> {
  // Map frontend payload to backend AuditConfigRequest schema
  const backendPayload = {
    model_session_id: config.model_session_id ?? config.session_id,
    dataset_session_id: config.dataset_session_id ?? config.session_id,
    target_column: config.target_column,
    sensitive_attributes: config.sensitive_features, // frontend calls it sensitive_features
    favorable_outcome: String(config.favorable_outcome ?? '1'),
    threshold: config.prediction_threshold ?? 0.5,
  };
  const response = await apiClient.post<AuditRecord>(
    '/api/audit/configure',
    backendPayload
  );
  return response.data;
}

/**
 * Trigger fairness audit execution for a configured audit.
 * Backend route: POST /api/audit/run/{audit_id}
 */
export async function runAudit(auditId: string): Promise<AuditRecord> {
  const normalizedAuditId = typeof auditId === 'string' ? auditId.trim() : '';
  if (
    !normalizedAuditId ||
    normalizedAuditId.toLowerCase() === 'undefined' ||
    normalizedAuditId.toLowerCase() === 'null'
  ) {
    throw new Error('A valid audit ID is required to run an audit.');
  }

  const response = await apiClient.post<AuditRecord>(
    `/api/audit/run/${encodeURIComponent(normalizedAuditId)}`
  );
  return response.data;
}

/**
 * Fetch complete audit results by audit ID.
 */
export async function getAudit(auditId: string): Promise<AuditRecord> {
  const response = await apiClient.get<AuditRecord>(`/api/audit/${auditId}`);
  return response.data;
}

/**
 * Fetch audit history across all performed audits.
 */
export async function getAuditHistory(): Promise<AuditRecord[]> {
  const response = await apiClient.get<AuditRecord[]>('/api/audit/history');
  return response.data;
}

/**
 * Trigger PDF report download for an audit.
 */
export async function downloadReport(auditId: string): Promise<void> {
  const response = await apiClient.get(`/api/audit/${auditId}/report`, {
    responseType: 'blob',
  });

  const blob = new Blob([response.data], { type: 'application/pdf' });
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.setAttribute('download', `FABDS-Audit-Report-${auditId}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(downloadUrl);
}

/**
 * Health check endpoint.
 */
export async function healthCheck(): Promise<{ status: string }> {
  const response = await apiClient.get<{ status: string }>('/api/health');
  return response.data;
}
