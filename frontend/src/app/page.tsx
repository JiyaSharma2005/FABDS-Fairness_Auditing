'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ShieldCheck,
  ArrowRight,
  Upload,
  FileSpreadsheet,
  Sliders,
  CheckCircle2,
  Layers,
  Cpu,
  AlertTriangle,
  FileText,
  BarChart3,
  History,
  Scale,
  Sparkles,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';

export default function LandingPage() {
  const fadeInUp = {
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.5 },
  };

  const steps = [
    {
      step: '01',
      title: 'Upload Model',
      description:
        'Upload your trained ONNX, Scikit-learn Joblib, or Pickle model in seconds with automatic format detection.',
      icon: Cpu,
    },
    {
      step: '02',
      title: 'Upload Dataset',
      description:
        'Provide your CSV evaluation dataset. Preview sample records, missing values, and column distributions instantly.',
      icon: FileSpreadsheet,
    },
    {
      step: '03',
      title: 'Configure Audit',
      description:
        'Select target labels, choose sensitive attributes (gender, race, age, etc.), and calibrate classification thresholds.',
      icon: Sliders,
    },
    {
      step: '04',
      title: 'Get Results & Report',
      description:
        'Examine demographic parity, equalized odds, interactive disparity charts, and export PDF audit certificates.',
      icon: CheckCircle2,
    },
  ];

  const features = [
    {
      title: 'Multi-Group Fairness Analysis',
      description:
        'Evaluate demographic disparity across intersecting protected classes to identify subtle systemic skew.',
      icon: Layers,
      color: 'text-indigo-600 bg-indigo-50',
    },
    {
      title: 'ONNX Model Support',
      description:
        'Native high-performance evaluation for ONNX runtimes alongside Python Joblib & Pickle estimator pipelines.',
      icon: Cpu,
      color: 'text-violet-600 bg-violet-50',
    },
    {
      title: 'Real-Time Bias Detection',
      description:
        'Rule-based algorithms evaluate disparate impact and flag violations with prioritized severity rankings.',
      icon: AlertTriangle,
      color: 'text-amber-600 bg-amber-50',
    },
    {
      title: 'PDF Audit Reports',
      description:
        'Generate publication-ready, executive and compliance-oriented PDF summaries with full mathematical breakdowns.',
      icon: FileText,
      color: 'text-blue-600 bg-blue-50',
    },
    {
      title: 'Group Comparison Charts',
      description:
        'Interactive bar visualizations comparing selection rates, TPR, FPR, and FNR distributions per group.',
      icon: BarChart3,
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      title: 'Audit History',
      description:
        'Maintain a persistent audit trail of historical model versions, compliance progress, and performance drift.',
      icon: History,
      color: 'text-rose-600 bg-rose-50',
    },
  ];

  const metrics = [
    {
      name: 'Demographic Parity Difference',
      formula: 'max(P(Ŷ=1|A=a)) - min(P(Ŷ=1|A=b))',
      description:
        'Measures the maximum difference in acceptance/selection rate between any two sensitive groups. Target: < 0.10 for compliance.',
      badge: 'Statistical Parity',
    },
    {
      name: 'Demographic Parity Ratio',
      formula: 'min(P(Ŷ=1|A=b)) / max(P(Ŷ=1|A=a))',
      description:
        'The ratio of selection rates, closely aligning with the EEOC 80% four-fifths rule for adverse impact evaluation.',
      badge: 'Four-Fifths Rule',
    },
    {
      name: 'Equal Opportunity Difference',
      formula: 'TPR_group_a - TPR_group_b',
      description:
        'Focuses on qualified candidates: checks whether the True Positive Rate is equal across protected subgroups.',
      badge: 'Qualified Fairness',
    },
    {
      name: 'Equalized Odds Difference',
      formula: 'max(|ΔTPR|, |ΔFPR|)',
      description:
        'Ensures both True Positive Rates and False Positive Rates are balanced across all demographic segments.',
      badge: 'Comprehensive Odds',
    },
    {
      name: 'Disparate Impact',
      formula: 'SelectionRate_unprivileged / SelectionRate_privileged',
      description:
        'Tests whether decision outcomes disproportionately disfavor candidates belonging to legally protected demographic groups.',
      badge: 'Regulatory Metric',
    },
  ];

  const stats = [
    { value: '80%', label: 'EEOC 4/5ths Rule Standard' },
    { value: '< 0.05', label: 'Gold Standard Parity Gap' },
    { value: '100%', label: 'Audit Trail Traceability' },
    { value: 'PDF', label: 'Executive Compliance Ready' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/20">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 bg-clip-text text-transparent">
              FABDS
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-indigo-600 transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-indigo-600 transition-colors">
              Features
            </a>
            <a href="#metrics" className="hover:text-indigo-600 transition-colors">
              Metrics
            </a>
            <a href="#why-fairness" className="hover:text-indigo-600 transition-colors">
              Why Fairness Matters
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="hidden sm:inline-flex rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/upload"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs shadow-indigo-600/20 transition-all hover:bg-indigo-700 hover:shadow-md hover:shadow-indigo-600/25 active:scale-[0.98]"
            >
              <span>Start Auditing</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-24 lg:pt-24 lg:pb-32">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.indigo.100),theme(colors.slate.50))]" />
        
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Content */}
            <motion.div
              className="lg:col-span-7"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-indigo-700 mb-6">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI-Powered Fairness Auditing Platform</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Make Machine Learning Fairer.{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-600 bg-clip-text text-transparent">
                  One Audit at a Time.
                </span>
              </h1>

              <p className="mt-6 text-lg text-slate-600 leading-relaxed max-w-2xl">
                FABDS empowers machine learning teams, data scientists, and compliance
                officers to mathematically evaluate bias across protected attributes, inspect
                subgroup disparity metrics, and generate compliant PDF audit reports.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/upload"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-600/30 transition-all active:scale-[0.98]"
                >
                  <Upload className="h-5 w-5" />
                  <span>Start Auditing Now</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-slate-700 shadow-xs hover:bg-slate-50 hover:border-slate-400 transition-all active:scale-[0.98]"
                >
                  <BarChart3 className="h-5 w-5 text-slate-500" />
                  <span>View Dashboard</span>
                </Link>
              </div>

              <div className="mt-10 flex items-center gap-6 border-t border-slate-200/60 pt-6">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Supports ONNX & Scikit-learn</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Zero Data Retention</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Instant PDF Export</span>
                </div>
              </div>
            </motion.div>

            {/* Right Animated Cards Preview */}
            <motion.div
              className="lg:col-span-5 relative"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.2 }}
            >
              <div className="relative mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xl shadow-indigo-500/5 backdrop-blur-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                      <Scale className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Audit: Credit_Risk_v2.onnx
                      </h3>
                      <p className="text-xs text-slate-500">Dataset: German Credit (1,000 samples)</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
                    Compliant
                  </span>
                </div>

                <div className="mt-5 space-y-3.5">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-600">
                        Demographic Parity Difference
                      </span>
                      <span className="text-xs font-bold text-emerald-600">0.038 (Passed)</span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-200">
                      <div className="h-2 rounded-full bg-emerald-500" style={{ width: '38%' }} />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-600">
                        Equal Opportunity Difference
                      </span>
                      <span className="text-xs font-bold text-emerald-600">0.025 (Low Skew)</span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-200">
                      <div className="h-2 rounded-full bg-emerald-500" style={{ width: '25%' }} />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-600">
                        Four-Fifths Ratio (80% Rule)
                      </span>
                      <span className="text-xs font-bold text-indigo-600">0.912</span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-200">
                      <div className="h-2 rounded-full bg-indigo-600" style={{ width: '91%' }} />
                    </div>
                  </div>
                </div>

                {/* Floating secondary badge */}
                <motion.div
                  className="mt-5 flex items-center justify-between rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 p-4 text-white shadow-lg"
                  animate={{ y: [0, -4, 0] }}
                  transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
                >
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-6 w-6 text-indigo-200" />
                    <div>
                      <p className="text-xs font-medium text-indigo-100">Evaluation Complete</p>
                      <p className="text-sm font-bold">91.8% Accuracy · 7 Findings</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold bg-white/20 px-2.5 py-1 rounded-lg">
                    View Full Report →
                  </span>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 bg-white border-y border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div className="text-center max-w-2xl mx-auto" {...fadeInUp}>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Workflow
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
              How FABDS Works
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Four streamlined steps to audit your machine learning pipeline from raw weights
              to certified governance reports.
            </p>
          </motion.div>

          <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  className="relative rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 transition-all hover:shadow-md hover:border-indigo-200"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: idx * 0.1 }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-2xl font-black text-slate-300">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Key Features Section */}
      <section id="features" className="py-24 bg-[#F8FAFC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div className="text-center max-w-2xl mx-auto" {...fadeInUp}>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Core Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
              Engineered for Responsible AI
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Comprehensive fairness evaluation tools engineered specifically for production ML systems.
            </p>
          </motion.div>

          <div className="mt-14 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xs hover:shadow-md hover:border-slate-300 transition-all"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: idx * 0.08 }}
                >
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${feature.color}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Fairness Metrics Section */}
      <section id="metrics" className="py-24 bg-white border-y border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div className="text-center max-w-2xl mx-auto" {...fadeInUp}>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Mathematical Rigor
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
              Standardized Fairness Metrics
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every audit computes industry-standard fairness benchmarks grounded in ethical AI literature.
            </p>
          </motion.div>

          <div className="mt-14 space-y-4">
            {metrics.map((metric, idx) => (
              <motion.div
                key={metric.name}
                className="flex flex-col md:flex-row md:items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 transition-all hover:bg-white hover:shadow-xs"
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
              >
                <div className="max-w-2xl">
                  <div className="flex items-center gap-3">
                    <h3 className="text-base font-bold text-slate-900">
                      {metric.name}
                    </h3>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-200">
                      {metric.badge}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {metric.description}
                  </p>
                </div>
                <div className="mt-3 md:mt-0 font-mono text-xs bg-slate-100 text-slate-700 px-3 py-2 rounded-lg border border-slate-200 whitespace-nowrap">
                  {metric.formula}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Fairness Matters Section */}
      <section id="why-fairness" className="py-24 bg-[#F8FAFC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <motion.div className="lg:col-span-6" {...fadeInUp}>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Ethical & Legal Imperative
              </span>
              <h2 className="mt-2 text-3xl font-extrabold text-slate-900 tracking-tight sm:text-4xl">
                High Accuracy Does Not Equal Fair Outcomes
              </h2>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                Traditional ML metrics like ROC-AUC or F1-Score mask disparate treatment across
                underrepresented demographic groups. An algorithm with 95% overall accuracy can
                still systematically deny credit, employment, or healthcare to protected minorities.
              </p>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Frameworks like the <strong>EU Artificial Intelligence Act</strong>, the{' '}
                <strong>U.S. Equal Employment Opportunity Commission (EEOC)</strong> guidelines,
                and FTC enforcement mandates now demand verifiable fairness audits.
              </p>

              <div className="mt-8">
                <Link
                  href="/upload"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-all"
                >
                  <span>Audit Your Pipeline</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>

            <motion.div
              className="lg:col-span-6 grid grid-cols-2 gap-5"
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs hover:shadow-md transition-shadow"
                >
                  <p className="text-3xl font-extrabold text-indigo-600">{stat.value}</p>
                  <p className="mt-2 text-xs font-medium text-slate-500 uppercase tracking-wider">
                    {stat.label}
                  </p>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA Footer Banner */}
      <section className="bg-indigo-900 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">
            Ready to Verify Your Model&apos;s Fairness?
          </h2>
          <p className="mt-4 text-base text-indigo-200 max-w-xl mx-auto">
            Upload your model and dataset to run automated bias audits in minutes.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Link
              href="/upload"
              className="rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-900 shadow-md hover:bg-indigo-50 transition-all"
            >
              Get Started Now
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl border border-indigo-700 bg-indigo-800/50 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-800 transition-all"
            >
              Open Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-12 text-sm text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-indigo-600" />
            <span className="font-bold text-slate-900">FABDS</span>
            <span className="text-xs text-slate-400">
              — Fairness Audit & Bias Detection System
            </span>
          </div>
          <p className="text-xs text-slate-400">
            &copy; {new Date().getFullYear()} FABDS. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
