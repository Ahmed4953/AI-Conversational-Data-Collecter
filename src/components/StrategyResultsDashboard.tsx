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
    label: 'text-emerald-800',
    chip: 'bg-emerald-600 text-white shadow-emerald-600/25',
    ring: 'ring-emerald-500/30',
  },
  THINK: {
    label: 'text-amber-900',
    chip: 'bg-amber-500 text-white shadow-amber-500/25',
    ring: 'ring-amber-500/30',
  },
  WATCH: {
    label: 'text-slate-800',
    chip: 'bg-slate-700 text-white shadow-slate-700/25',
    ring: 'ring-slate-500/30',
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
                : 'bg-gray-100 text-gray-400 ring-1 ring-gray-200/80',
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
      icon: <Sparkles className="h-5 w-5 text-indigo-600" />,
      accent: 'from-indigo-500/10 to-transparent',
    },
    {
      title: 'Relevance',
      body: result.relevance,
      icon: <Target className="h-5 w-5 text-blue-600" />,
      accent: 'from-blue-500/10 to-transparent',
    },
    {
      title: 'Strategic fit',
      body: result.strategic_fit,
      icon: <Cpu className="h-5 w-5 text-violet-600" />,
      accent: 'from-violet-500/10 to-transparent',
    },
    {
      title: 'Readiness & risk fit',
      body: result.readiness_fit,
      icon: <Shield className="h-5 w-5 text-amber-600" />,
      accent: 'from-amber-500/10 to-transparent',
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
      <div className="rounded-[28px] border border-gray-100 bg-white/90 p-6 shadow-[0_10px_40px_rgba(0,0,0,0.04)] backdrop-blur-sm sm:p-10">
        <div className="flex flex-col gap-4 border-b border-gray-100 pb-8">
          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-gray-400">
              Strategy dashboard
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
              <span className="text-gray-500">Technology</span>{' '}
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                {technology}
              </span>
            </h2>
          </div>
        </div>

        <div className="mt-8 space-y-4 sm:space-y-5">
          {cards.map((card) => (
            <article
              key={card.title}
              className={`relative overflow-hidden rounded-2xl border border-gray-100 bg-gradient-to-br ${card.accent} p-5 shadow-sm sm:p-6`}
            >
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-gray-100">
                  {card.icon}
                </div>
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gray-500">
                  {card.title}
                </h3>
              </div>
              <p className="text-sm leading-7 text-gray-900 sm:text-base">
                {card.body}
              </p>
            </article>
          ))}
        </div>

        <div
          className={`mt-5 rounded-2xl border border-gray-100 bg-gray-50/80 p-5 sm:p-8 ring-2 ${recStyle.ring}`}
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-500">
                Recommendation
              </p>
              <RecommendationStrip active={result.recommendation} />
              <p className={`text-sm font-medium sm:text-base ${recStyle.label}`}>
                Primary stance:{' '}
                <span className="font-semibold">{result.recommendation}</span>
              </p>
            </div>
            <div className="rounded-xl border border-dashed border-gray-200 bg-white/80 px-4 py-3 text-xs text-gray-500 sm:max-w-sm">
              ACT prioritizes decisive moves, THINK signals discovery and alignment
              work, and WATCH means monitor before committing resources.
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-gray-100 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onEvaluateAnother}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-600 transition-colors hover:text-gray-900 sm:w-auto sm:border-0 sm:bg-transparent sm:p-0"
          >
            <RefreshCcw className="h-4 w-4" />
            Evaluate another technology
          </button>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-6 py-3 text-sm font-semibold text-gray-900 shadow-sm transition hover:bg-gray-50 sm:w-auto"
            >
              <ClipboardCheck className="h-4 w-4" />
              Print view
            </button>
            <button
              type="button"
              onClick={onResetProfiling}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-black px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-gray-900 sm:w-auto"
            >
              New strategic profiling
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
