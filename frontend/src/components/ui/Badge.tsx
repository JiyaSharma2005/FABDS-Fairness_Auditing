import React from 'react';

export type BadgeVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'
  | 'completed'
  | 'failed'
  | 'running'
  | 'pending'
  | 'high'
  | 'medium'
  | 'low';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  size?: 'sm' | 'md';
  dot?: boolean;
  className?: string;
}

export function Badge({
  variant = 'neutral',
  children,
  size = 'md',
  dot = false,
  className = '',
}: BadgeProps) {
  const getVariantStyles = (): { badge: string; dot: string } => {
    switch (variant) {
      case 'success':
      case 'completed':
      case 'low':
        return {
          badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-500/10',
          dot: 'bg-emerald-500',
        };
      case 'warning':
      case 'medium':
      case 'pending':
        return {
          badge: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-500/10',
          dot: 'bg-amber-500',
        };
      case 'danger':
      case 'failed':
      case 'high':
        return {
          badge: 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-500/10',
          dot: 'bg-rose-500 animate-pulse',
        };
      case 'running':
      case 'info':
        return {
          badge: 'bg-indigo-50 text-indigo-700 border-indigo-200 ring-indigo-500/10',
          dot: 'bg-indigo-500 animate-ping',
        };
      case 'neutral':
      default:
        return {
          badge: 'bg-slate-100 text-slate-700 border-slate-200 ring-slate-500/10',
          dot: 'bg-slate-400',
        };
    }
  };

  const { badge, dot: dotStyle } = getVariantStyles();
  const sizeStyles =
    size === 'sm'
      ? 'px-2 py-0.5 text-xs font-medium'
      : 'px-2.5 py-1 text-xs font-semibold';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ring-1 ring-inset ${badge} ${sizeStyles} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />}
      {children}
    </span>
  );
}
