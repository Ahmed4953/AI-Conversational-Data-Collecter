import React from 'react';
import { motion } from 'motion/react';
import {
  ClipboardCheck,
  Cpu,
  RefreshCcw,
  Shield,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  StrategyAnalysisResult,
  StrategyRecommendation,
} from '@/src/types/strategyAnalysis';

const RECOMMENDATION_STYLES: Record<
  StrategyRecommendation,
  { label: string; chip: string; ring: string }
> = {
  ACT: {
    label: 'text-emerald-300',
    chip: 'bg-emerald-500 text-white shadow-emerald-600/40',
    ring: 'ring-emerald-400/35',
  },
  THINK: {
    label: 'text-amber-200',
    chip: 'bg-amber-500 text-white shadow-amber-600/35',
    ring: 'ring-amber-400/35',
  },
  WATCH: {
    label: 'text-slate-300',
    chip: 'bg-slate-600 text-white shadow-slate-900/40',
    ring: 'ring-slate-500/35',
  },
};

function RecommendationStrip({ active }: { active: StrategyRecommendation }) {
  const order: StrategyRecommendation[] = ['ACT', 'THINK', 'WATCH'];
  return (
    <div className="flex flex-wrap gap-2 sm:gap-3">
      {order.map((key) => {
        const isActive = key === active;
        const styles = RECOMMENDATION_STYLES[key];
        return (
          <span
            key={key}
            className={[
              'inline-flex items-center rounded-full px-4 py-1.5 text-xs font-bold tracking-[0.2em] uppercase transition-all',
              isActive
                ? `${styles.chip} shadow-lg ring-2 ${styles.ring}`
                : 'bg-white/5 text-slate-500 ring-1 ring-white/10',
            ].join(' ')}
          >
            {key}
          </span>
        );
      })}
    </div>
  );
}

interface StrategyResultsDashboardProps {
  technology: string;
  result: StrategyAnalysisResult;
  onEvaluateAnother: () => void;
  onPrint: () => void;
  onResetProfiling: () => void;
}

export function StrategyResultsDashboard({
  technology,
  result,
  onEvaluateAnother,
  onPrint,
  onResetProfiling,
}: StrategyResultsDashboardProps) {
  const recStyle = RECOMMENDATION_STYLES[result.recommendation];

  const cards: {
    title: string;
    body: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      title: 'Summary',
      body: result.summary,
      icon: <Sparkles className="h-5 w-5 text-indigo-400" />,
      accent: 'from-indigo-500/15 via-transparent to-transparent',
    },
    {
      title: 'Relevance',
      body: result.relevance,
      icon: <Target className="h-5 w-5 text-sky-400" />,
      accent: 'from-sky-500/15 via-transparent to-transparent',
    },
    {
      title: 'Strategic fit',
      body: result.strategic_fit,
      icon: <Cpu className="h-5 w-5 text-violet-400" />,
      accent: 'from-violet-500/15 via-transparent to-transparent',
    },
    {
      title: 'Readiness & risk fit',
      body: result.readiness_fit,
      icon: <Shield className="h-5 w-5 text-amber-400" />,
      accent: 'from-amber-500/15 via-transparent to-transparent',
    },
  ];

  return (
    <motion.div
      key="strategy-dashboard"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
      className="w-full space-y-6 sm:space-y-8"
    >
      <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-slate-900/45 p-6 shadow-[0_0_80px_-24px_rgba(139,92,246,0.45)] backdrop-blur-2xl sm:p-10">
        <div className="absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/35 to-transparent" />
        <div className="relative flex flex-col gap-4 border-b border-white/10 pb-8">
          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">
              Strategy dashboard
            </p>
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
              <span className="text-slate-500">Technology</span>{' '}
              <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                {technology}
              </span>
            </h2>
          </div>
        </div>

        <div className="relative mt-8 space-y-4 sm:space-y-5">
          {cards.map((card) => (
            <article
              key={card.title}
              className={`relative overflow-hidden rounded-2xl border border-white/[0.07] bg-gradient-to-br ${card.accent} bg-slate-950/40 p-5 backdrop-blur-md sm:p-6`}
            >
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 shadow-inner">
                  {card.icon}
                </div>
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                  {card.title}
                </h3>
              </div>
              <p className="text-sm leading-7 text-slate-200 sm:text-base">
                {card.body}
              </p>
            </article>
          ))}
        </div>

        <div
          className={`relative mt-6 rounded-2xl border border-white/10 bg-slate-950/55 p-5 ring-2 backdrop-blur-md sm:p-8 ${recStyle.ring}`}
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                Recommendation
              </p>
              <RecommendationStrip active={result.recommendation} />
              <p className={`text-sm font-medium sm:text-base ${recStyle.label}`}>
                Primary stance:{' '}
                <span className="font-semibold text-white">{result.recommendation}</span>
              </p>
            </div>
            <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.04] px-4 py-3 text-xs text-slate-400 sm:max-w-sm">
              ACT prioritizes decisive moves, THINK signals discovery and alignment work,
              and WATCH means monitor before committing resources.
            </div>
          </div>
        </div>

        <div className="relative mt-8 flex flex-col gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onEvaluateAnother}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white sm:w-auto sm:border-0 sm:bg-transparent sm:px-0"
          >
            <RefreshCcw className="h-4 w-4" />
            Evaluate another technology
          </button>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-6 py-3 text-sm font-semibold text-white shadow-lg backdrop-blur-sm transition hover:bg-white/[0.14] sm:w-auto"
            >
              <ClipboardCheck className="h-4 w-4" />
              Print view
            </button>
            <button
              type="button"
              onClick={onResetProfiling}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/50 transition hover:opacity-[0.95] sm:w-auto"
            >
              New strategic profiling
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
