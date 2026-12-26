'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Badge } from '@/components/ui/Badge';
import { getAuditHistory, downloadReport } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { AuditRecord } from '@/types';
import {
  History,
  PlusCircle,
  Cpu,
  Database,
  Calendar,
  ArrowRight,
  Download,
  Search,
  AlertCircle,
  FileCheck,
  Loader2,
} from 'lucide-react';

export default function AuditHistoryPage() {
  const [audits, setAudits] = useState<AuditRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadHistory() {
      try {
        setLoading(true);
        setError(null);
        const data = await getAuditHistory();
        if (mounted) {
          setAudits(Array.isArray(data) ? data : []);
        }
      } catch (err: unknown) {
        if (mounted) {
          setError(getApiErrorMessage(err, 'Unable to load audit history from backend.'));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadHistory();
    return () => {
      mounted = false;
    };
  }, []);

  const handleDownload = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      setDownloadingId(id);
      await downloadReport(id);
    } catch (err: unknown) {
      alert(
        'Failed to download PDF report: ' +
          getApiErrorMessage(err, 'Check backend.')
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const filteredAudits = audits.filter((audit) => {
    const q = searchQuery.toLowerCase();
    const id = audit.id.toLowerCase();
    const model = (audit.model_name || '').toLowerCase();
    const dataset = (audit.dataset_name || '').toLowerCase();
    return id.includes(q) || model.includes(q) || dataset.includes(q);
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <History className="h-6 w-6 text-indigo-600" />
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Fairness Audit History
              </h1>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Complete chronological audit trail of all model fairness evaluations.
            </p>
          </div>

          <Link
            href="/upload"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 active:scale-[0.98] transition-all w-fit"
          >
            <PlusCircle className="h-4 w-4" />
            <span>New Audit</span>
          </Link>
        </div>

        {/* Error notification if backend is offline */}
        {error && (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
            <div className="flex-1">
              <span className="font-semibold">Backend Connection Notice:</span> {error}
            </div>
          </div>
        )}

        {/* Search Bar */}
        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by model, dataset, or audit ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-indigo-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <span className="text-xs font-medium text-slate-500 whitespace-nowrap hidden sm:block">
            Showing {filteredAudits.length} of {audits.length} record(s)
          </span>
        </div>

        {/* Content Table or Empty State */}
        <div className="mt-6">
          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8">
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-12 w-full rounded-lg bg-slate-100 animate-pulse" />
                ))}
              </div>
            </div>
          ) : audits.length === 0 ? (
            /* Empty State */
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white p-14 text-center shadow-xs">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <FileCheck className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                No Historical Audits Recorded
              </h3>
              <p className="mt-1.5 max-w-sm text-sm text-slate-500">
                You haven&apos;t conducted any model audits yet. All executed audits will automatically appear here.
              </p>
              <div className="mt-6">
                <Link
                  href="/upload"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 active:scale-[0.98] transition-all"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Start First Audit</span>
                </Link>
              </div>
            </div>
          ) : filteredAudits.length === 0 ? (
            /* Filter empty */
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No audits found matching &quot;{searchQuery}&quot;
              </p>
              <button
                onClick={() => setSearchQuery('')}
                className="mt-2 text-xs font-semibold text-indigo-600 hover:underline"
              >
                Clear filter
              </button>
            </div>
          ) : (
            /* Audits Table */
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3.5">Audit ID</th>
                      <th className="px-6 py-3.5">Model</th>
                      <th className="px-6 py-3.5">Dataset</th>
                      <th className="px-6 py-3.5">Records</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5">Date</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAudits.map((audit) => {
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
                          <td className="px-6 py-4 font-mono text-xs font-semibold text-indigo-600">
                            <Link href={`/audit/${auditId}`} className="hover:underline">
                              {auditId.slice(0, 8)}...
                            </Link>
                          </td>
                          <td className="px-6 py-4 font-semibold text-slate-900">
                            <div className="flex items-center gap-2">
                              <Cpu className="h-4 w-4 text-indigo-500 shrink-0" />
                              <span className="truncate max-w-[150px]">
                                {audit.model_name || 'Trained Model'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-slate-600">
                              <Database className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[140px]">
                                {audit.dataset_name || 'Cohort Data'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-xs font-medium text-slate-600">
                            {audit.num_records?.toLocaleString() || 'N/A'}
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant={audit.status || 'completed'} dot>
                              {(audit.status || 'completed').toUpperCase()}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-slate-400" />
                              <span>{formattedDate}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                onClick={(e) => handleDownload(e, auditId)}
                                title={
                                  audit.status === 'completed'
                                    ? 'Download PDF Report'
                                    : 'Report available after the audit completes'
                                }
                                disabled={
                                  audit.status !== 'completed' ||
                                  downloadingId === auditId
                                }
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 transition-colors disabled:opacity-50"
                              >
                                {downloadingId === auditId ? (
                                  <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                                ) : (
                                  <Download className="h-4 w-4" />
                                )}
                              </button>
                              <Link
                                href={`/audit/${auditId}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 transition-colors"
                              >
                                <span>View</span>
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            </div>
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
