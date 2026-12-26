'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/Badge';
import { StatCard } from '@/components/ui/StatCard';
import { FairnessBarChart } from '@/components/charts/FairnessBarChart';
import { ConfusionMatrix } from '@/components/charts/ConfusionMatrix';
import { getAudit, downloadReport } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { AuditRecord } from '@/types';
import {
  Download,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  Calendar,
  Layers,
  BarChart2,
  ShieldAlert,
  ArrowLeft,
  Loader2,
} from 'lucide-react';

interface AuditDetailsPageProps {
  params: Promise<{ id: string }>;
}

export default function AuditDetailsPage({ params }: AuditDetailsPageProps) {
  const resolvedParams = use(params);
  const auditId = resolvedParams.id;

  const [audit, setAudit] = useState<AuditRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    async function fetchAuditData() {
      try {
        setLoading(true);
        setError(null);
        const data = await getAudit(auditId);
        if (mounted) {
          setAudit(data);
        }
      } catch (err: unknown) {
        if (mounted) {
          setError(getApiErrorMessage(err, 'Failed to retrieve audit report from backend.'));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    if (auditId) {
      fetchAuditData();
    }

    return () => {
      mounted = false;
    };
  }, [auditId]);

  const handleDownload = async () => {
    if (!auditId) return;
    try {
      setDownloadingPdf(true);
      await downloadReport(auditId);
    } catch (err: unknown) {
      alert(
        'Failed to download PDF report: ' +
          getApiErrorMessage(err, 'Please check backend.')
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const getTrafficLight = (diff: number) => {
    const absVal = Math.abs(diff);
    if (absVal < 0.05) {
      return {
        badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        label: 'Negligible Disparity (<0.05)',
        status: 'Pass',
      };
    }
    if (absVal < 0.1) {
      return {
        badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
        label: 'Moderate Disparity (0.05 - 0.10)',
        status: 'Warning',
      };
    }
    return {
      badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
      label: 'Severe Disparity (≥0.10)',
      status: 'Action Required',
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          {/* Skeleton Header */}
          <div className="h-10 w-64 rounded-lg bg-slate-200 animate-pulse mb-6" />
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-5 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
          <div className="space-y-6">
            <div className="h-64 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-96 rounded-xl bg-slate-100 animate-pulse" />
          </div>
        </main>
      </div>
    );
  }

  if (error || !audit) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">
            Unable to Load Audit Record
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {error || `Audit ID "${auditId}" could not be located on the server.`}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Dashboard</span>
            </Link>
            <Link
              href="/upload"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <span>Run New Audit</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const performance = audit.performance_metrics || {
    accuracy: 0,
    precision: 0,
    recall: 0,
    f1_score: 0,
    roc_auc: null,
    confusion_matrix: [[0, 0], [0, 0]],
  };

  // Backend returns fairness_metrics as flat scalars per attr:
  // { gender: { demographic_parity_difference: 0.285, ... }, ... }
  // and group_metrics as a separate field:
  // { gender: { Male: { count, selection_rate, tpr, fpr, fnr }, Female: {...} } }
  const rawFairnessMetrics = audit.fairness_metrics || {};
  const rawGroupMetrics = audit.group_metrics || {};

  const sensitiveKeys = Object.keys(rawFairnessMetrics);
  const biasFindings = audit.bias_findings || [];
  const totalFindings = biasFindings.length;
  const highSeverityCount =
    biasFindings.filter((finding) => finding.severity === 'high').length;

  const recordsAnalyzed = audit.num_records?.toLocaleString() ?? 'N/A';

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Navigation Breadcrumb */}
        <div className="mb-4 flex items-center gap-2 text-xs font-medium text-slate-500">
          <Link href="/dashboard" className="hover:text-indigo-600 transition-colors">
            Dashboard
          </Link>
          <span>/</span>
          <Link href="/history" className="hover:text-indigo-600 transition-colors">
            Audits
          </Link>
          <span>/</span>
          <span className="text-slate-800 font-semibold font-mono">
            {auditId.slice(0, 10)}...
          </span>
        </div>

        {/* SECTION 1: Audit Header */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Fairness Audit Report
              </h1>
              <Badge variant={audit.status || 'completed'} dot>
                {(audit.status || 'completed').toUpperCase()}
              </Badge>
              <span className="font-mono text-xs rounded-md bg-slate-100 text-slate-600 px-2 py-1">
                ID: {auditId.slice(0, 12)}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 font-medium">
                <Cpu className="h-4 w-4 text-indigo-500" />
                <span>Model: <strong>{audit.model_name || 'Model'}</strong></span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <Database className="h-4 w-4 text-indigo-500" />
                <span>Dataset: <strong>{audit.dataset_name || 'Dataset'}</strong></span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500">
                <Calendar className="h-4 w-4 text-slate-400" />
                <span>
                  {audit.created_at
                    ? new Date(audit.created_at).toLocaleString()
                    : 'Recent'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleDownload}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 transition-all active:scale-[0.98]"
            >
              {downloadingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>{downloadingPdf ? 'Exporting PDF...' : 'Download PDF Report'}</span>
            </button>
          </div>
        </div>

        {/* SECTION 2: Overview Cards */}
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Records Analyzed"
            value={recordsAnalyzed?.toLocaleString() || 'N/A'}
            subtitle="Samples evaluated in cohort"
            icon={Database}
            iconBg="bg-indigo-50"
            iconColor="text-indigo-600"
          />
          <StatCard
            title="Sensitive Attributes"
            value={sensitiveKeys.length}
            subtitle={sensitiveKeys.join(', ') || 'Protected groups'}
            icon={Layers}
            iconBg="bg-violet-50"
            iconColor="text-violet-600"
          />
          <StatCard
            title="Accuracy Score"
            value={`${((performance.accuracy ?? 0) * 100).toFixed(1)}%`}
            subtitle={`F1 Score: ${((performance.f1_score ?? 0) * 100).toFixed(1)}%`}
            icon={BarChart2}
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
          />
          <StatCard
            title="Bias Issues Found"
            value={totalFindings}
            subtitle={
              highSeverityCount > 0
                ? `${highSeverityCount} high severity violations`
                : 'No high severity flags'
            }
            icon={ShieldAlert}
            iconBg={highSeverityCount > 0 ? 'bg-rose-50' : 'bg-slate-100'}
            iconColor={highSeverityCount > 0 ? 'text-rose-600' : 'text-slate-600'}
          />
        </div>

        {/* SECTION 3: Model Performance Metrics & Confusion Matrix */}
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              Model Predictive Performance
            </h3>
            <p className="text-xs text-slate-500">
              Baseline classification metrics and 2x2 prediction confusion matrix.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* 4 Performance Metric Cards */}
            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <span className="text-xs font-semibold uppercase text-slate-500">
                  Accuracy
                </span>
                <p className="mt-1 text-2xl font-black text-slate-900">
                  {((performance.accuracy ?? 0) * 100).toFixed(1)}%
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Overall correct predictions
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <span className="text-xs font-semibold uppercase text-slate-500">
                  Precision
                </span>
                <p className="mt-1 text-2xl font-black text-slate-900">
                  {((performance.precision ?? 0) * 100).toFixed(1)}%
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Positive predictive value
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <span className="text-xs font-semibold uppercase text-slate-500">
                  Recall (TPR)
                </span>
                <p className="mt-1 text-2xl font-black text-slate-900">
                  {((performance.recall ?? 0) * 100).toFixed(1)}%
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  True positive detection rate
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <span className="text-xs font-semibold uppercase text-slate-500">
                  F1 Score
                </span>
                <p className="mt-1 text-2xl font-black text-slate-900">
                  {((performance.f1_score ?? 0) * 100).toFixed(1)}%
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Harmonic mean of precision & recall
                </p>
              </div>
            </div>

            {/* Confusion Matrix Visualization */}
            <div className="lg:col-span-6">
              <ConfusionMatrix data={performance.confusion_matrix} />
            </div>
          </div>
        </div>

        {/* SECTION 4 & 5: Fairness Metrics & Group Comparison Charts per Sensitive Attribute */}
        <div className="mt-8 space-y-8">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Fairness Analysis by Sensitive Attribute
            </h2>
            <p className="text-xs text-slate-500">
              Standard demographic parity metrics and subgroup comparison distributions.
            </p>
          </div>

          {sensitiveKeys.map((attribute) => {
            // Backend fairness_metrics[attr] = flat scalars object
            const scalars = rawFairnessMetrics[attribute] || {
              demographic_parity_difference: 0,
              demographic_parity_ratio: 0,
              equal_opportunity_difference: 0,
              equalized_odds_difference: 0,
            };
            // Backend group_metrics[attr] = { groupName: { count, selection_rate, tpr, fpr, fnr } }
            const rawGroups = rawGroupMetrics[attribute] || {};
            // Convert to array format for FairnessBarChart
            const groupMetrics = Object.entries(rawGroups).map(([grpName, gm]) => ({
              group: grpName,
              sample_count: gm.count,
              selection_rate: gm.selection_rate ?? 0,
              tpr: gm.tpr ?? 0,
              fpr: gm.fpr ?? 0,
              fnr: gm.fnr ?? 0,
            }));
            const trafficLight = getTrafficLight(
              scalars.demographic_parity_difference ?? 0
            );

            return (
              <div
                key={attribute}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                {/* Attribute Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 font-bold">
                      {attribute.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 capitalize">
                        Sensitive Attribute: {attribute}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {groupMetrics.length} distinct demographic cohorts evaluated
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold ${trafficLight.badgeBg}`}
                  >
                    {trafficLight.label}
                  </span>
                </div>

                {/* Section 4: 4 Fairness Scalar Cards with Traffic Light */}
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Demographic Parity Difference */}
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Demographic Parity Diff
                    </span>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-2xl font-black text-slate-900">
                        {scalars.demographic_parity_difference?.toFixed(3) ?? '0.000'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Target &lt; 0.05. Max gap between acceptance rates.
                    </p>
                  </div>

                  {/* Demographic Parity Ratio */}
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Demographic Parity Ratio
                    </span>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-2xl font-black text-slate-900">
                        {scalars.demographic_parity_ratio?.toFixed(3) ?? '0.000'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Target &ge; 0.80 (EEOC 80% four-fifths rule).
                    </p>
                  </div>

                  {/* Equal Opportunity Difference */}
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Equal Opportunity Diff
                    </span>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-2xl font-black text-slate-900">
                        {scalars.equal_opportunity_difference?.toFixed(3) ?? '0.000'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      True positive rate divergence across groups.
                    </p>
                  </div>

                  {/* Equalized Odds Difference */}
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Equalized Odds Diff
                    </span>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-2xl font-black text-slate-900">
                        {scalars.equalized_odds_difference?.toFixed(3) ?? '0.000'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Combined TPR and FPR divergence maximum.
                    </p>
                  </div>
                </div>

                {/* Section 5: Group Comparison Charts */}
                <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <FairnessBarChart
                      data={groupMetrics}
                      type="selection_rate"
                      title="Selection Rate per Group (Acceptance %)"
                      height={260}
                    />
                  </div>
                  <div className="rounded-xl border border-slate-200 p-4">
                    <FairnessBarChart
                      data={groupMetrics}
                      type="rates_breakdown"
                      title="Error Rates Comparison: TPR vs FPR vs FNR"
                      height={260}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* SECTION 6: Bias Findings */}
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              Bias & Disparity Findings
            </h3>
            <p className="text-xs text-slate-500">
              Automated algorithmic flags ranked by compliance and ethical severity.
            </p>
          </div>

          <div className="mt-6">
            {biasFindings.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 p-8 text-center">
                <CheckCircle2 className="h-10 w-10 text-emerald-600 mb-2" />
                <h4 className="text-sm font-bold text-emerald-950">
                  Zero Significant Bias Issues Flagged
                </h4>
                <p className="mt-1 text-xs text-emerald-800 max-w-sm">
                  The model satisfies standard threshold tests across all audited demographic attributes.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {biasFindings.map((finding, fIdx) => {
                  const severityVariant =
                    finding.severity === 'high'
                      ? 'high'
                      : finding.severity === 'medium'
                      ? 'medium'
                      : 'low';

                  return (
                    <div
                      key={finding.id || fIdx}
                      className="rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <Badge variant={severityVariant} dot>
                            {finding.severity?.toUpperCase() || 'INFO'}
                          </Badge>
                          <span className="text-xs font-bold text-slate-800">
                            {finding.attribute} &bull; {finding.metric}
                          </span>
                        </div>
                        {typeof finding.value === 'number' && (
                          <span className="font-mono text-xs text-slate-500">
                            Δ = {finding.value.toFixed(3)}
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                        {finding.description}
                      </p>

                      {finding.recommendation && (
                        <div className="mt-2.5 rounded-lg bg-indigo-50/70 p-2.5 text-xs text-indigo-900">
                          <span className="font-bold">Mitigation Recommendation: </span>
                          {finding.recommendation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* SECTION 7: Bottom Download Report & Actions */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5">
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              Need a Formal Documentation Artifact?
            </h4>
            <p className="text-xs text-slate-500">
              Generate and download the official PDF fairness certificate and metric breakdown.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/history"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-all"
            >
              Back to History
            </Link>
            <button
              onClick={handleDownload}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60 transition-all"
            >
              {downloadingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>{downloadingPdf ? 'Exporting...' : 'Download PDF Report'}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
