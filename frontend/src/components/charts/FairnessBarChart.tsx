'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { GroupMetrics } from '@/types';

interface FairnessBarChartProps {
  data: GroupMetrics[];
  type?: 'selection_rate' | 'rates_breakdown';
  title?: string;
  height?: number;
}

export function FairnessBarChart({
  data,
  type = 'selection_rate',
  title,
  height = 280,
}: FairnessBarChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-400">
        No group metrics available to display
      </div>
    );
  }

  // Format data for chart display
  const chartData = data.map((item) => ({
    group: item.group,
    selectionRate: Number((item.selection_rate * 100).toFixed(1)),
    tpr: Number((item.tpr * 100).toFixed(1)),
    fpr: Number((item.fpr * 100).toFixed(1)),
    fnr: Number((item.fnr * 100).toFixed(1)),
    sampleCount: item.sample_count,
  }));

  const barPalette = [
    '#4F46E5', // primary indigo
    '#7C3AED', // secondary violet
    '#2563EB', // accent blue
    '#0D9488', // teal
    '#D97706', // amber
    '#E11D48', // rose
  ];

  return (
    <div className="w-full">
      {title && (
        <h4 className="mb-3 text-sm font-semibold text-slate-700">{title}</h4>
      )}

      <div style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          {type === 'selection_rate' ? (
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 15, left: -10, bottom: 25 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis
                dataKey="group"
                stroke="#64748B"
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: '#E2E8F0' }}
              />
              <YAxis
                stroke="#64748B"
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: '#E2E8F0' }}
                unit="%"
                domain={[0, 100]}
              />
              <Tooltip
                formatter={(value, name) => [
                  `${String(value)}%`,
                  name === 'selectionRate' ? 'Selection Rate' : name,
                ]}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '0.5rem',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="selectionRate" name="Selection Rate" radius={[4, 4, 0, 0]}>
                {chartData.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={barPalette[index % barPalette.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 15, left: -10, bottom: 25 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis
                dataKey="group"
                stroke="#64748B"
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: '#E2E8F0' }}
              />
              <YAxis
                stroke="#64748B"
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: '#E2E8F0' }}
                unit="%"
                domain={[0, 100]}
              />
              <Tooltip
                formatter={(value, name) => [`${String(value)}%`, name]}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '0.5rem',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  fontSize: '12px',
                }}
              />
              <Legend
                verticalAlign="top"
                align="right"
                wrapperStyle={{ paddingBottom: '10px', fontSize: '12px' }}
              />
              <Bar
                dataKey="tpr"
                name="True Positive Rate (TPR)"
                fill="#4F46E5"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="fpr"
                name="False Positive Rate (FPR)"
                fill="#F59E0B"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="fnr"
                name="False Negative Rate (FNR)"
                fill="#EF4444"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
