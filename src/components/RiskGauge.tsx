import { AlertOctagon, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { ConfidenceLevel, Verdict } from '../../shared/types.ts';
import type { UiStrings } from '../data/translations.ts';

interface RiskGaugeProps {
  score: number;
  verdict: Verdict;
  confidence: ConfidenceLevel;
  heuristicScore: number;
  aiScore: number | null;
  t: UiStrings;
}

function getVerdictTheme(verdict: Verdict) {
  switch (verdict) {
    case 'Dangerous':
      return {
        stroke: '#DC2626',
        track: 'stroke-red-100 dark:stroke-red-950/60',
        text: 'text-red-700 dark:text-red-400',
        Icon: AlertOctagon,
      };
    case 'Likely Scam':
      return {
        stroke: '#EA580C',
        track: 'stroke-orange-100 dark:stroke-orange-950/60',
        text: 'text-orange-700 dark:text-orange-400',
        Icon: ShieldAlert,
      };
    case 'Suspicious':
      return {
        stroke: '#D97706',
        track: 'stroke-amber-100 dark:stroke-amber-950/60',
        text: 'text-amber-700 dark:text-amber-400',
        Icon: AlertTriangle,
      };
    default:
      return {
        stroke: '#16A34A',
        track: 'stroke-emerald-100 dark:stroke-emerald-950/60',
        text: 'text-emerald-700 dark:text-emerald-400',
        Icon: CheckCircle2,
      };
  }
}

export function RiskGauge({
  score,
  verdict,
  confidence,
  heuristicScore,
  aiScore,
  t,
}: RiskGaugeProps) {
  const [displayScore, setDisplayScore] = useState(0);
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const theme = getVerdictTheme(verdict);
  const VerdictIcon = theme.Icon;

  const localizedVerdict =
    verdict === 'Dangerous'
      ? t.verdictDangerous
      : verdict === 'Likely Scam'
        ? t.verdictLikelyScam
        : verdict === 'Suspicious'
          ? t.verdictSuspicious
          : t.verdictSafe;

  useEffect(() => {
    let frame = 0;
    const totalFrames = 24;
    const startVal = 0;
    const timer = window.setInterval(() => {
      frame += 1;
      const progress = 1 - Math.pow(1 - frame / totalFrames, 3);
      setDisplayScore(Math.round(startVal + (clamped - startVal) * progress));
      if (frame >= totalFrames) {
        window.clearInterval(timer);
        setDisplayScore(clamped);
      }
    }, 20);
    return () => window.clearInterval(timer);
  }, [clamped]);

  // Semicircle path math
  const radius = 84;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div
      className="flex flex-col items-center justify-center"
      role="region"
      aria-label={`Risk score ${clamped} out of 100. Verdict: ${localizedVerdict}.`}
    >
      <div className="relative w-56 h-32 flex items-end justify-center">
        <svg viewBox="0 0 200 116" className="w-full h-full overflow-visible" aria-hidden="true">
          {/* Background semicircular arc */}
          <path
            d="M 16 100 A 84 84 0 0 1 184 100"
            fill="none"
            strokeWidth="14"
            strokeLinecap="round"
            className={theme.track}
          />
          {/* Animated foreground arc */}
          <motion.path
            d="M 16 100 A 84 84 0 0 1 184 100"
            fill="none"
            stroke={theme.stroke}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>

        <div className="absolute bottom-1 flex flex-col items-center">
          <div className="flex items-baseline gap-1">
            <span className={`font-mono text-4xl font-bold tracking-tight tabular-nums ${theme.text}`}>
              {displayScore}
            </span>
            <span className="font-mono text-sm text-slate-500 dark:text-slate-400 tabular-nums">/100</span>
          </div>
          <div className={`mt-1 flex items-center gap-1.5 text-sm font-semibold ${theme.text}`}>
            <VerdictIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{localizedVerdict}</span>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
        <span>Local rules: {heuristicScore}</span>
        <span aria-hidden="true">·</span>
        <span>AI score: {aiScore === null ? 'N/A' : aiScore}</span>
        <span aria-hidden="true">·</span>
        <span className="capitalize">Confidence: {confidence}</span>
      </div>
    </div>
  );
}
