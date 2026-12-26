'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/Badge';
import {
  uploadModel,
  uploadDataset,
  getDatasetPreview,
  configureAudit,
  runAudit,
} from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { DatasetPreview, UploadResponse } from '@/types';
import {
  FileCheck2,
  FileSpreadsheet,
  Cpu,
  Play,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';

export default function UploadWizardPage() {
  const router = useRouter();

  // Wizard state: 1: Model, 2: Dataset, 3: Configure, 4: Review & Run
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Step 1: Model state
  const [modelUploading, setModelUploading] = useState<boolean>(false);
  const [modelUploadedInfo, setModelUploadedInfo] = useState<UploadResponse | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);
  const modelInputRef = useRef<HTMLInputElement | null>(null);

  // Step 2: Dataset state
  const [datasetUploading, setDatasetUploading] = useState<boolean>(false);
  const [datasetUploadedInfo, setDatasetUploadedInfo] = useState<UploadResponse | null>(null);
  const [preview, setPreview] = useState<DatasetPreview | null>(null);
  const [datasetError, setDatasetError] = useState<string | null>(null);
  const datasetInputRef = useRef<HTMLInputElement | null>(null);

  // Step 3: Audit configuration state
  const [targetColumn, setTargetColumn] = useState<string>('');
  const [sensitiveFeatures, setSensitiveFeatures] = useState<string[]>([]);
  const [favorableOutcome, setFavorableOutcome] = useState<string>('1');
  const [threshold, setThreshold] = useState<number>(0.5);
  const [configError, setConfigError] = useState<string | null>(null);

  // Step 4: Run audit state
  const [isRunningAudit, setIsRunningAudit] = useState<boolean>(false);
  const [runningStage, setRunningStage] = useState<number>(0);
  const [auditError, setAuditError] = useState<string | null>(null);

  const stages = [
    'Validating files...',
    'Loading model & architecture...',
    'Processing dataset & encodings...',
    'Generating predictions & scoring...',
    'Calculating fairness metrics...',
    'Preparing audit report...',
  ];

  // Helper format file size
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // --- Step 1 Handlers ---
  const handleModelSelect = async (file: File) => {
    const validExtensions = ['.onnx', '.joblib', '.pkl'];
    const hasValidExt = validExtensions.some((ext) =>
      file.name.toLowerCase().endsWith(ext)
    );

    if (!hasValidExt) {
      setModelError('Unsupported format. Please upload an .onnx, .joblib, or .pkl file.');
      return;
    }

    setModelError(null);
    setModelUploading(true);

    try {
      const res = await uploadModel(file);
      setModelUploadedInfo({
        ...res,
        filename: res.filename || file.name,
        size: res.size || file.size,
        format:
          res.format ||
          file.name.split('.').pop()?.toUpperCase() ||
          'MODEL',
      });
    } catch (err: unknown) {
      setModelError(getApiErrorMessage(err, 'Failed to upload model. Ensure backend is running.'));
    } finally {
      setModelUploading(false);
    }
  };

  // --- Step 2 Handlers ---
  const handleDatasetSelect = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setDatasetError('Unsupported format. Please upload a .csv file.');
      return;
    }

    setDatasetError(null);
    setDatasetUploading(true);

    try {
      const uploadRes = await uploadDataset(file);
      setDatasetUploadedInfo({
        ...uploadRes,
        filename: uploadRes.filename || file.name,
        size: uploadRes.size || file.size,
      });

      // Fetch dataset preview
      const previewRes = await getDatasetPreview(uploadRes.session_id);
      setPreview(previewRes);

      // Pre-select reasonable defaults if available
      if (previewRes.columns && previewRes.columns.length > 0) {
        // Look for common target column names
        const commonTargets = ['target', 'label', 'class', 'approved', 'y', 'churn', 'credit_risk'];
        const matchedTarget = previewRes.columns.find((col) =>
          commonTargets.includes(col.toLowerCase())
        );
        if (matchedTarget) {
          setTargetColumn(matchedTarget);
        } else {
          setTargetColumn(previewRes.columns[previewRes.columns.length - 1]);
        }

        // Look for common sensitive attributes
        const commonSensitive = ['gender', 'sex', 'race', 'age', 'ethnicity', 'marital_status'];
        const matchedSensitive = previewRes.columns.filter((col) =>
          commonSensitive.includes(col.toLowerCase())
        );
        if (matchedSensitive.length > 0) {
          setSensitiveFeatures(matchedSensitive);
        }
      }
    } catch (err: unknown) {
      setDatasetError(getApiErrorMessage(err, 'Failed to process dataset. Ensure backend is running.'));
    } finally {
      setDatasetUploading(false);
    }
  };

  // --- Step 3 Config validation ---
  const handleValidateStep3 = () => {
    if (!targetColumn) {
      setConfigError('Please select a target variable column.');
      return false;
    }
    if (sensitiveFeatures.length === 0) {
      setConfigError('Please select at least one sensitive attribute.');
      return false;
    }
    if (sensitiveFeatures.includes(targetColumn)) {
      setConfigError('Target variable cannot also be a sensitive attribute.');
      return false;
    }
    if (!favorableOutcome.trim()) {
      setConfigError('Please specify the favorable outcome value (e.g. 1).');
      return false;
    }
    setConfigError(null);
    return true;
  };

  const toggleSensitiveFeature = (featureName: string) => {
    if (featureName === targetColumn) return;
    setSensitiveFeatures((prev) =>
      prev.includes(featureName)
        ? prev.filter((f) => f !== featureName)
        : [...prev, featureName]
    );
  };

  // --- Step 4 Run Audit ---
  const handleRunAudit = async () => {
    setIsRunningAudit(true);
    setAuditError(null);
    setRunningStage(0);

    // Stagger simulated visual progress while calling backend API
    const interval = setInterval(() => {
      setRunningStage((prev) => (prev < stages.length - 1 ? prev + 1 : prev));
    }, 1200);

    try {
      // 1. Configure audit
      const configRes = await configureAudit({
        session_id: datasetUploadedInfo?.session_id,
        model_session_id: modelUploadedInfo?.session_id,
        dataset_session_id: datasetUploadedInfo?.session_id,
        target_column: targetColumn,
        sensitive_features: sensitiveFeatures,
        favorable_outcome: favorableOutcome,
        prediction_threshold: threshold,
      });

      const auditId =
        typeof configRes?.id === 'string' ? configRes.id.trim() : '';
      if (
        !auditId ||
        auditId.toLowerCase() === 'undefined' ||
        auditId.toLowerCase() === 'null'
      ) {
        throw new Error(
          'Audit configuration did not return a valid audit ID. The audit could not be started.'
        );
      }

      // 2. Run audit
      await runAudit(auditId);
      clearInterval(interval);

      router.push(`/audit/${encodeURIComponent(auditId)}`);
    } catch (err: unknown) {
      clearInterval(interval);
      setIsRunningAudit(false);
      setAuditError(getApiErrorMessage(err, 'Fairness audit execution failed. Check model inputs and format.'));
    }
  };

  const stepsList = [
    { num: 1, title: 'Upload Model' },
    { num: 2, title: 'Upload Dataset' },
    { num: 3, title: 'Configure' },
    { num: 4, title: 'Review & Run' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Wizard Header */}
        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Fairness Audit Wizard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Upload your machine learning model and dataset to audit algorithmic fairness.
          </p>
        </div>

        {/* 4-Step Progress Indicator */}
        <div className="mt-8 mb-10">
          <div className="relative flex items-center justify-between">
            {/* Progress line background */}
            <div className="absolute left-0 top-1/2 -z-0 h-0.5 w-full -translate-y-1/2 bg-slate-200" />
            {/* Active progress line */}
            <div
              className="absolute left-0 top-1/2 -z-0 h-0.5 -translate-y-1/2 bg-indigo-600 transition-all duration-300"
              style={{
                width: `${((currentStep - 1) / (stepsList.length - 1)) * 100}%`,
              }}
            />

            {stepsList.map((step) => {
              const isPassed = currentStep > step.num;
              const isCurrent = currentStep === step.num;

              return (
                <div
                  key={step.num}
                  className="relative z-10 flex flex-col items-center"
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold transition-all ${
                      isPassed
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : isCurrent
                        ? 'border-indigo-600 bg-white text-indigo-600 shadow-sm shadow-indigo-600/20'
                        : 'border-slate-300 bg-white text-slate-400'
                    }`}
                  >
                    {isPassed ? <CheckCircle2 className="h-5 w-5" /> : step.num}
                  </div>
                  <span
                    className={`mt-2 text-xs font-semibold whitespace-nowrap ${
                      isCurrent
                        ? 'text-indigo-600'
                        : isPassed
                        ? 'text-slate-700'
                        : 'text-slate-400'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Wizard Body Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          {/* STEP 1: UPLOAD MODEL */}
          {currentStep === 1 && (
            <div>
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Step 1: Upload Model File
                </h2>
                <p className="text-xs text-slate-500">
                  Upload your trained binary classification or regression model artifact.
                </p>
              </div>

              {modelError && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  <span>{modelError}</span>
                </div>
              )}

              {/* Drag & Drop Area */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleModelSelect(e.dataTransfer.files[0]);
                  }
                }}
                onClick={() => modelInputRef.current?.click()}
                className={`mt-6 flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
                  modelUploadedInfo
                    ? 'border-emerald-300 bg-emerald-50/20'
                    : 'border-slate-300 hover:border-indigo-500 hover:bg-indigo-50/20'
                }`}
              >
                <input
                  ref={modelInputRef}
                  type="file"
                  accept=".onnx,.joblib,.pkl"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleModelSelect(e.target.files[0]);
                    }
                  }}
                />

                {modelUploading ? (
                  <div className="flex flex-col items-center py-4">
                    <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      Uploading and verifying model format...
                    </p>
                  </div>
                ) : modelUploadedInfo ? (
                  <div className="flex flex-col items-center py-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-900">
                      {modelUploadedInfo.filename}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <span>{formatFileSize(modelUploadedInfo.size)}</span>
                      <span>&bull;</span>
                      <Badge variant="success" size="sm">
                        {modelUploadedInfo.format || 'ONNX'}
                      </Badge>
                    </div>
                    <p className="mt-3 text-xs text-slate-400">
                      Click to replace model
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center py-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                      <Cpu className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-800">
                      Drag & drop your model file here, or{' '}
                      <span className="text-indigo-600 hover:underline">browse</span>
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Supports <span className="font-semibold">.onnx</span>,{' '}
                      <span className="font-semibold">.joblib</span>, and{' '}
                      <span className="font-semibold">.pkl</span> files up to 250MB
                    </p>
                  </div>
                )}
              </div>

              {/* Step 1 Actions */}
              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  disabled={!modelUploadedInfo || modelUploading}
                  onClick={() => setCurrentStep(2)}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <span>Next: Upload Dataset</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: UPLOAD DATASET */}
          {currentStep === 2 && (
            <div>
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Step 2: Upload Evaluation Dataset
                </h2>
                <p className="text-xs text-slate-500">
                  Provide the CSV test dataset containing protected demographic features and ground truth labels.
                </p>
              </div>

              {datasetError && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  <span>{datasetError}</span>
                </div>
              )}

              {/* Drag & Drop Area */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleDatasetSelect(e.dataTransfer.files[0]);
                  }
                }}
                onClick={() => datasetInputRef.current?.click()}
                className={`mt-6 flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
                  datasetUploadedInfo
                    ? 'border-emerald-300 bg-emerald-50/20'
                    : 'border-slate-300 hover:border-indigo-500 hover:bg-indigo-50/20'
                }`}
              >
                <input
                  ref={datasetInputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleDatasetSelect(e.target.files[0]);
                    }
                  }}
                />

                {datasetUploading ? (
                  <div className="flex flex-col items-center py-4">
                    <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      Parsing CSV columns, data types, and preview records...
                    </p>
                  </div>
                ) : datasetUploadedInfo ? (
                  <div className="flex flex-col items-center py-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                      <FileCheck2 className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-900">
                      {datasetUploadedInfo.filename}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <span>{formatFileSize(datasetUploadedInfo.size)}</span>
                      <span>&bull;</span>
                      <Badge variant="success" size="sm">
                        CSV Dataset
                      </Badge>
                    </div>
                    <p className="mt-3 text-xs text-slate-400">
                      Click to choose another CSV file
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center py-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                      <FileSpreadsheet className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-800">
                      Drag & drop your CSV dataset here, or{' '}
                      <span className="text-indigo-600 hover:underline">browse</span>
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Only <span className="font-semibold">.csv</span> formatted datasets are supported
                    </p>
                  </div>
                )}
              </div>

              {/* Dataset Preview Summary & Table */}
              {preview && (
                <div className="mt-8 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                    <div>
                      <span className="font-semibold text-slate-700">Rows:</span>{' '}
                      <span className="text-slate-900 font-bold">
                        {preview.row_count?.toLocaleString() || 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">Columns:</span>{' '}
                      <span className="text-slate-900 font-bold">
                        {preview.column_count || preview.columns?.length || 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">Missing Values:</span>{' '}
                      <span className="text-slate-900 font-bold">
                        {typeof preview.missing_values_count === 'number'
                          ? preview.missing_values_count
                          : Object.values(preview.missing_values_count || {}).reduce(
                              (a, b) => a + b,
                              0
                            )}
                      </span>
                    </div>
                  </div>

                  {/* Column Types Badges */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      Detected Columns & Types
                    </h4>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1">
                      {preview.columns?.map((col) => {
                        const colType = preview.column_types?.[col] || 'numerical';
                        return (
                          <span
                            key={col}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 shadow-xs"
                          >
                            <span className="font-medium">{col}</span>
                            <span
                              className={`rounded px-1 text-[10px] uppercase font-semibold ${
                                colType === 'categorical'
                                  ? 'bg-purple-100 text-purple-700'
                                  : 'bg-blue-100 text-blue-700'
                              }`}
                            >
                              {colType}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Preview Table: First 10 Rows */}
                  {preview.preview_rows && preview.preview_rows.length > 0 && (
                    <div className="overflow-hidden rounded-xl border border-slate-200">
                      <div className="bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600 border-b border-slate-200">
                        Dataset Preview (First 10 Rows)
                      </div>
                      <div className="overflow-x-auto max-h-64">
                        <table className="w-full text-left text-xs">
                          <thead className="sticky top-0 bg-slate-100 font-semibold text-slate-700">
                            <tr>
                              {preview.columns?.map((col) => (
                                <th key={col} className="px-3 py-2 whitespace-nowrap">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
                            {preview.preview_rows.slice(0, 10).map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-slate-50">
                                {preview.columns?.map((col) => (
                                  <td
                                    key={col}
                                    className="px-3 py-1.5 whitespace-nowrap truncate max-w-[150px]"
                                  >
                                    {String(row[col] ?? '')}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Step 2 Actions */}
              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  disabled={!preview || datasetUploading}
                  onClick={() => setCurrentStep(3)}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <span>Next: Configure Audit</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: CONFIGURE AUDIT */}
          {currentStep === 3 && (
            <div>
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Step 3: Configure Fairness Audit
                </h2>
                <p className="text-xs text-slate-500">
                  Select your ground truth prediction target and the sensitive protected attributes to audit.
                </p>
              </div>

              {configError && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                  <span>{configError}</span>
                </div>
              )}

              <div className="mt-6 space-y-6">
                {/* 1. Target Column Dropdown */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Target Variable Column <span className="text-rose-500">*</span>
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    The ground truth column containing classification outcomes (e.g. loan approval, recidivism).
                  </p>
                  <select
                    value={targetColumn}
                    onChange={(e) => {
                      const newTarget = e.target.value;
                      setTargetColumn(newTarget);
                      // If target was in sensitive, remove it
                      setSensitiveFeatures((prev) =>
                        prev.filter((f) => f !== newTarget)
                      );
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="" disabled>
                      -- Select Target Column --
                    </option>
                    {preview?.columns?.map((col) => (
                      <option key={col} value={col}>
                        {col} ({preview.column_types?.[col] || 'numerical'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Sensitive Attributes Multi-Select */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Sensitive Attributes <span className="text-rose-500">*</span> (Choose 1 or more)
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    Protected demographic features to audit for disparity (e.g., gender, race, age category).
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1 border border-slate-200 rounded-xl bg-slate-50/50">
                    {preview?.columns
                      ?.filter((col) => col !== targetColumn)
                      .map((col) => {
                        const isSelected = sensitiveFeatures.includes(col);
                        return (
                          <button
                            key={col}
                            type="button"
                            onClick={() => toggleSensitiveFeature(col)}
                            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium text-left transition-all ${
                              isSelected
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold shadow-xs'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span className="truncate mr-1">{col}</span>
                            {isSelected && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
                            )}
                          </button>
                        );
                      })}
                  </div>
                  {sensitiveFeatures.length > 0 && (
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs text-slate-500">Selected ({sensitiveFeatures.length}):</span>
                      <div className="flex flex-wrap gap-1">
                        {sensitiveFeatures.map((f) => (
                          <Badge key={f} variant="info" size="sm">
                            {f}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Favorable Outcome Input */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Favorable / Positive Outcome <span className="text-rose-500">*</span>
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    The value in the target column representing positive acceptance (e.g. 1, &apos;approved&apos;, &apos;good&apos;).
                  </p>
                  <input
                    type="text"
                    value={favorableOutcome}
                    onChange={(e) => setFavorableOutcome(e.target.value)}
                    placeholder="e.g. 1"
                    className="w-full sm:max-w-xs rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                {/* 4. Prediction Threshold Slider */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                      Classification Threshold
                    </label>
                    <span className="font-mono text-sm font-bold text-indigo-600">
                      {threshold.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mb-2">
                    Decision threshold for probabilistic models (0.10 to 0.90). Default is 0.50.
                  </p>
                  <input
                    type="range"
                    min="0.1"
                    max="0.9"
                    step="0.05"
                    value={threshold}
                    onChange={(e) => setThreshold(parseFloat(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>0.10 (Lenient)</span>
                    <span>0.50 (Standard)</span>
                    <span>0.90 (Strict)</span>
                  </div>
                </div>
              </div>

              {/* Step 3 Actions */}
              <div className="mt-8 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (handleValidateStep3()) {
                      setCurrentStep(4);
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-all"
                >
                  <span>Review & Run</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: REVIEW & RUN */}
          {currentStep === 4 && (
            <div>
              {isRunningAudit ? (
                /* Animated Loading Execution Screen */
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="relative mb-6">
                    <div className="h-20 w-20 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center text-indigo-600">
                      <Sparkles className="h-8 w-8 animate-pulse" />
                    </div>
                  </div>

                  <h3 className="text-xl font-bold text-slate-900">
                    Executing Fairness Audit
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Please keep this window open while computations run.
                  </p>

                  {/* Stage Stepper */}
                  <div className="mt-8 w-full max-w-md rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-left">
                    <div className="space-y-3">
                      {stages.map((stg, sIdx) => {
                        const isDone = runningStage > sIdx;
                        const isCurrent = runningStage === sIdx;

                        return (
                          <div
                            key={stg}
                            className={`flex items-center gap-3 text-xs transition-opacity ${
                              isDone
                                ? 'text-emerald-700 font-medium'
                                : isCurrent
                                ? 'text-indigo-600 font-bold'
                                : 'text-slate-400 opacity-60'
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            ) : isCurrent ? (
                              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-600" />
                            ) : (
                              <div className="h-4 w-4 rounded-full border border-slate-300" />
                            )}
                            <span>{stg}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                /* Review Config & Trigger Button */
                <div>
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="text-lg font-bold text-slate-900">
                      Step 4: Review Configuration & Launch Audit
                    </h2>
                    <p className="text-xs text-slate-500">
                      Confirm all audit parameters before initiating mathematical fairness calculations.
                    </p>
                  </div>

                  {auditError && (
                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                      <span>{auditError}</span>
                    </div>
                  )}

                  {/* Summary Card */}
                  <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/60 p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-xs font-semibold uppercase text-slate-400">
                          Model File
                        </span>
                        <p className="mt-0.5 font-bold text-slate-900">
                          {modelUploadedInfo?.filename}
                        </p>
                        <span className="text-xs text-slate-500">
                          {formatFileSize(modelUploadedInfo?.size || 0)}
                        </span>
                      </div>

                      <div>
                        <span className="text-xs font-semibold uppercase text-slate-400">
                          Evaluation Dataset
                        </span>
                        <p className="mt-0.5 font-bold text-slate-900">
                          {datasetUploadedInfo?.filename}
                        </p>
                        <span className="text-xs text-slate-500">
                          {preview?.row_count?.toLocaleString()} samples &bull;{' '}
                          {preview?.columns?.length} features
                        </span>
                      </div>

                      <div>
                        <span className="text-xs font-semibold uppercase text-slate-400">
                          Target Variable
                        </span>
                        <p className="mt-0.5 font-bold text-slate-900">
                          {targetColumn}
                        </p>
                        <span className="text-xs text-slate-500">
                          Favorable outcome: &apos;{favorableOutcome}&apos;
                        </span>
                      </div>

                      <div>
                        <span className="text-xs font-semibold uppercase text-slate-400">
                          Classification Threshold
                        </span>
                        <p className="mt-0.5 font-bold text-slate-900">
                          {threshold.toFixed(2)}
                        </p>
                        <span className="text-xs text-slate-500">
                          Decision probability cutoff
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-3">
                      <span className="text-xs font-semibold uppercase text-slate-400">
                        Sensitive Attributes Audited ({sensitiveFeatures.length})
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {sensitiveFeatures.map((f) => (
                          <Badge key={f} variant="info" size="sm">
                            {f}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-8 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-all"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back to Config</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRunAudit}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 hover:shadow-lg active:scale-[0.98] transition-all"
                    >
                      <Play className="h-4 w-4 fill-white" />
                      <span>Run Fairness Audit</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
