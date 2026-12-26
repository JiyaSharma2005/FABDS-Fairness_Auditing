'use client';

import React from 'react';
import { ConfusionMatrixData } from '@/types';

interface ConfusionMatrixProps {
  data: ConfusionMatrixData | number[][] | null | undefined;
  className?: string;
}

export function ConfusionMatrix({ data, className = '' }: ConfusionMatrixProps) {
  let tn = 0;
  let fp = 0;
  let fn = 0;
  let tp = 0;

  if (data) {
    if (Array.isArray(data)) {
      if (data.length >= 2) {
        tn = data[0]?.[0] ?? 0;
        fp = data[0]?.[1] ?? 0;
        fn = data[1]?.[0] ?? 0;
        tp = data[1]?.[1] ?? 0;
      }
    } else {
      tn = data.tn ?? 0;
      fp = data.fp ?? 0;
      fn = data.fn ?? 0;
      tp = data.tp ?? 0;
    }
  }

  const total = tn + fp + fn + tp;
  const tnPct = total > 0 ? ((tn / total) * 100).toFixed(1) : '0';
  const fpPct = total > 0 ? ((fp / total) * 100).toFixed(1) : '0';
  const fnPct = total > 0 ? ((fn / total) * 100).toFixed(1) : '0';
  const tpPct = total > 0 ? ((tp / total) * 100).toFixed(1) : '0';

  return (
    <div className={`w-full overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-xs ${className}`}>
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h4 className="text-sm font-semibold text-slate-800">Confusion Matrix</h4>
        <span className="text-xs font-medium text-slate-500">
          Total Sample: {total.toLocaleString()}
        </span>
      </div>

      <div className="mt-4 flex flex-col items-center">
        {/* Top Header: Predicted */}
        <div className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
          Predicted Class
        </div>

        <div className="grid grid-cols-[auto_1fr_1fr] items-stretch gap-2.5 w-full max-w-md">
          {/* Left Vertical Label: Actual */}
          <div className="flex items-center justify-center">
            <span className="-rotate-90 whitespace-nowrap text-xs font-semibold uppercase tracking-wider text-slate-500">
              Actual Class
            </span>
          </div>

          {/* Top labels */}
          <div className="text-center text-xs font-medium text-slate-600">
            Negative (0)
          </div>
          <div className="text-center text-xs font-medium text-slate-600">
            Positive (1)
          </div>

          {/* Spacer */}
          <div className="flex items-center justify-end text-xs font-medium text-slate-600 pr-1">
            Negative (0)
          </div>

          {/* TN Box */}
          <div className="group relative flex flex-col items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-center transition-all hover:bg-emerald-100/70">
            <span className="text-[11px] font-semibold uppercase text-emerald-800">
              True Negative (TN)
            </span>
            <span className="mt-1 text-xl font-bold text-emerald-950">
              {tn.toLocaleString()}
            </span>
            <span className="text-[11px] text-emerald-700 font-medium">{tnPct}%</span>
          </div>

          {/* FP Box */}
          <div className="group relative flex flex-col items-center justify-center rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-center transition-all hover:bg-amber-100/70">
            <span className="text-[11px] font-semibold uppercase text-amber-800">
              False Positive (FP)
            </span>
            <span className="mt-1 text-xl font-bold text-amber-950">
              {fp.toLocaleString()}
            </span>
            <span className="text-[11px] text-amber-700 font-medium">{fpPct}%</span>
          </div>

          {/* Spacer for row 2 */}
          <div className="flex items-center justify-end text-xs font-medium text-slate-600 pr-1">
            Positive (1)
          </div>

          {/* FN Box */}
          <div className="group relative flex flex-col items-center justify-center rounded-lg border border-rose-200 bg-rose-50/70 p-3.5 text-center transition-all hover:bg-rose-100/70">
            <span className="text-[11px] font-semibold uppercase text-rose-800">
              False Negative (FN)
            </span>
            <span className="mt-1 text-xl font-bold text-rose-950">
              {fn.toLocaleString()}
            </span>
            <span className="text-[11px] text-rose-700 font-medium">{fnPct}%</span>
          </div>

          {/* TP Box */}
          <div className="group relative flex flex-col items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50/70 p-3.5 text-center transition-all hover:bg-indigo-100/70">
            <span className="text-[11px] font-semibold uppercase text-indigo-800">
              True Positive (TP)
            </span>
            <span className="mt-1 text-xl font-bold text-indigo-950">
              {tp.toLocaleString()}
            </span>
            <span className="text-[11px] text-indigo-700 font-medium">{tpPct}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
