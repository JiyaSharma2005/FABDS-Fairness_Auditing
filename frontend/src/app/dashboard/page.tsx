'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { StatCard } from '@/components/ui/StatCard';
import { Badge } from '@/components/ui/Badge';
import { getAuditHistory } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { AuditRecord } from '@/types';
import {
  ShieldAlert,
  Cpu,
  Layers,
  Database,
  ArrowRight,
  PlusCircle,
  History,
  FileCheck,
  AlertCircle,
  Clock,
  Sparkles,
} from 'lucide-react';

export default function DashboardPage() {
  const [audits, setAudits] = useState<AuditRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        setLoading(true);
        setError(null);
        const data = await getAuditHistory();
        if (mounted) {
          setAudits(Array.isArray(data) ? data : []);
        }
      } catch (err: unknown) {
        if (mounted) {
          setError(getApiErrorMessage(err, 'Failed to load audit history from backend.'));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadData();
    return () => {
      mounted = false;
    };
  }, []);

  // Compute summary stats
  const totalAudits = audits.length;
  const uniqueModels = new Set(audits.map((a) => a.model_name).filter(Boolean)).size;
  const uniqueDatasets = new Set(audits.map((a) => a.dataset_name).filter(Boolean)).size;
  const totalBiasIssues = audits.reduce(
    (acc, curr) => acc + (curr.bias_findings?.length || 0),
    0
  );

  const recentAudits = audits.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Welcome to FABDS
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Overview of your machine learning fairness audits, disparities, and compliance status.
            </p>
          </div>

          <Link
            href="/upload"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 active:scale-[0.98] transition-all w-fit"
          >
            <PlusCircle className="h-4 w-4" />
            <span>New Fairness Audit</span>
          </Link>
        </div>

        {/* Backend Connection Warning if error */}
        {error && (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
            <div className="flex-1">
              <span className="font-semibold">Backend Notice:</span> {error}
              <span className="ml-1 text-amber-700">
                (Ensure FastAPI server is running on http://localhost:8000)
              </span>
            </div>
          </div>
        )}

        {/* Stat Cards */}
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Audits"
            value={loading ? '...' : totalAudits}
            subtitle="Lifetime evaluations executed"
            icon={Layers}
            iconBg="bg-indigo-50"
            iconColor="text-indigo-600"
          />
          <StatCard
            title="Models Analyzed"
            value={loading ? '...' : uniqueModels}
            subtitle="Unique model architectures"
            icon={Cpu}
            iconBg="bg-violet-50"
            iconColor="text-violet-600"
          />
          <StatCard
            title="Bias Issues Detected"
            value={loading ? '...' : totalBiasIssues}
            subtitle="Subgroup disparity warnings"
            icon={ShieldAlert}
            iconBg="bg-rose-50"
            iconColor="text-rose-600"
          />
          <StatCard
            title="Datasets Uploaded"
            value={loading ? '...' : uniqueDatasets}
            subtitle="Distinct evaluation cohorts"
            icon={Database}
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
          />
        </div>

        {/* Quick Action Cards */}
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Link
            href="/upload"
            className="group flex flex-col justify-between rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/60 to-white p-5 shadow-xs transition-all hover:border-indigo-300 hover:shadow-md"
          >
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
                <PlusCircle className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                New Fairness Audit
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Upload your ONNX or Joblib model and CSV dataset through our 4-step wizard.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
              <span>Start audit wizard</span>
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          <Link
            href="/history"
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-md"
          >
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <History className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                Audit History
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Review historical audit results, compare model versions, and download PDF reports.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <span>View all records</span>
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                Fairness Guidelines
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Demographic parity difference &lt; 0.05 is recommended for high-stakes decision pipelines.
              </p>
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <span>Standard 80% Rule (EEOC)</span>
            </div>
          </div>
        </div>

        {/* Recent Audits Table or Empty State */}
        <div className="mt-10">
          <div className="flex items-center justify-between pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Recent Audits</h2>
              <p className="text-xs text-slate-500">
                The latest 5 fairness audits performed in your workspace
              </p>
            </div>
            {audits.length > 5 && (
              <Link
                href="/history"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                View all ({audits.length}) &rarr;
              </Link>
            )}
          </div>

          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8">
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 w-full rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            </div>
          ) : audits.length === 0 ? (
            /* Empty State */
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white p-12 text-center shadow-xs">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <FileCheck className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                No Audits Performed Yet
              </h3>
              <p className="mt-1.5 max-w-sm text-sm text-slate-500">
                You haven&apos;t run any fairness audits yet. Upload a model and evaluation dataset to start detecting bias.
              </p>
              <div className="mt-6">
                <Link
                  href="/upload"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 active:scale-[0.98] transition-all"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Run Your First Audit</span>
                </Link>
              </div>
            </div>
          ) : (
            /* Audits Table */
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3.5">Model Name</th>
                      <th className="px-6 py-3.5">Dataset</th>
                      <th className="px-6 py-3.5">Date</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentAudits.map((audit) => {
                      const auditId = audit.id;
                      const dateStr = audit.created_at || 'Recent';
                      const formattedDate = dateStr.includes('T')
                        ? new Date(dateStr).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : dateStr;

                      return (
                        <tr
                          key={auditId}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="px-6 py-4 font-semibold text-slate-900">
                            <div className="flex items-center gap-2">
                              <Cpu className="h-4 w-4 text-indigo-500" />
                              <span className="truncate max-w-[180px] sm:max-w-xs">
                                {audit.model_name || 'Trained Model'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="truncate max-w-[160px] block">
                              {audit.dataset_name || 'Evaluation Dataset'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs text-slate-500">
                            <div className="flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 text-slate-400" />
                              <span>{formattedDate}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant={audit.status || 'completed'} dot>
                              {(audit.status || 'completed').toUpperCase()}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Link
                              href={`/audit/${auditId}`}
                              className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 transition-colors"
                            >
                              <span>View Results</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
