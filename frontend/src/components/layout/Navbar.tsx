'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Plus, LayoutDashboard, History, UploadCloud, Activity } from 'lucide-react';
import { healthCheck } from '@/lib/api';

export function Navbar() {
  const pathname = usePathname();
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    healthCheck()
      .then(() => {
        if (mounted) setIsHealthy(true);
      })
      .catch(() => {
        if (mounted) setIsHealthy(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/upload', label: 'New Audit', icon: UploadCloud },
    { href: '/history', label: 'Audit History', icon: History },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 transition-opacity hover:opacity-90">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/20">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 bg-clip-text text-transparent">
              FABDS
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 -mt-1 hidden sm:block">
              Fairness Audit & Bias Detection
            </span>
          </div>
        </Link>

        {/* Navigation links */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {/* Health indicator */}
          <div
            title={
              isHealthy === null
                ? 'Connecting to backend...'
                : isHealthy
                ? 'Backend connected (http://localhost:8000)'
                : 'Backend offline or unreachable'
            }
            className="hidden sm:flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-xs font-medium text-slate-600"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isHealthy === null
                  ? 'bg-amber-400 animate-pulse'
                  : isHealthy
                  ? 'bg-emerald-500'
                  : 'bg-rose-500'
              }`}
            />
            <Activity className="h-3 w-3 text-slate-400" />
            <span className="text-[11px] text-slate-500">
              {isHealthy === null ? 'API...' : isHealthy ? 'API Online' : 'API Offline'}
            </span>
          </div>

          <Link
            href="/upload"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs shadow-indigo-600/20 transition-all hover:bg-indigo-700 hover:shadow-md hover:shadow-indigo-600/25 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>Start Audit</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
