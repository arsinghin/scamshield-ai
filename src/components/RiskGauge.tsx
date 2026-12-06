import { AlertOctagon, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { UiStrings } from '@/config/content.ts';
import type { ConfidenceLevel, Verdict } from '@/types/index.ts';

interface RiskGaugeProps {
  score: number;
  verdict: Verdict;
  confidence: ConfidenceLevel;
  heuristicScore: number;
  aiScore: number | null;
  t: UiStrings;
}

function getVerdictPresentation(verdict: Verdict) {
  switch (verdict) {
    case 'Dangerous':
      return {
        colorVar: 'var(--signal-danger)',
        Icon: AlertOctagon,
      };
    case 'Likely Scam':
      return {
        colorVar: 'var(--signal-warn)',
        Icon: ShieldAlert,
      };
    case 'Suspicious':
      return {
        colorVar: 'var(--signal-caution)',
        Icon: AlertTriangle,
      };
    default:
      return {
        colorVar: 'var(--signal-safe)',
        Icon: CheckCircle2,
      };
  }
}

/**
 * Bespoke investigator's calibrated risk meter with four numbered evidence bands
 * (Safe 0–24, Suspicious 25–49, Likely Scam 50–74, Dangerous 75–100).
 * Respects `prefers-reduced-motion` and provides a full text alternative.
 */
export function RiskGauge({
  score,
  verdict,
  confidence,
  heuristicScore,
  aiScore,
  t,
}: RiskGaugeProps) {
  const reducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const presentation = getVerdictPresentation(verdict);
  const VerdictIcon = presentation.Icon;

  const localizedVerdict =
    verdict === 'Dangerous'
      ? t.verdictDangerous
      : verdict === 'Likely Scam'
        ? t.verdictLikelyScam
        : verdict === 'Suspicious'
          ? t.verdictSuspicious
          : t.verdictSafe;

  // Map 0–100 across -90deg to +90deg on the calibrated dial
  const needleAngle = -90 + (clamped / 100) * 180;

  return (
    <div className="flex flex-col items-center">
      <div
        role="img"
        aria-label={`Risk meter showing ${clamped} out of 100, classified as ${localizedVerdict}. Local rules score ${heuristicScore}, AI score ${aiScore === null ? 'unavailable' : aiScore}.`}
        className="w-60"
      >
        <svg viewBox="0 0 240 132" className="w-full h-auto overflow-visible" aria-hidden="true">
          {/* Four calibrated risk-band arcs */}
          <path
            d="M 24 114 A 96 96 0 0 1 52 46"
            fill="none"
            stroke="var(--signal-safe)"
            strokeWidth="10"
            strokeOpacity="0.35"
            strokeLinecap="round"
          />
          <path
            d="M 59 40 A 96 96 0 0 1 116 18"
            fill="none"
            stroke="var(--signal-caution)"
            strokeWidth="10"
            strokeOpacity="0.35"
            strokeLinecap="round"
          />
          <path
            d="M 124 18 A 96 96 0 0 1 181 40"
            fill="none"
            stroke="var(--signal-warn)"
            strokeWidth="10"
            strokeOpacity="0.35"
            strokeLinecap="round"
          />
          <path
            d="M 188 46 A 96 96 0 0 1 216 114"
            fill="none"
            stroke="var(--signal-danger)"
            strokeWidth="10"
            strokeOpacity="0.35"
            strokeLinecap="round"
          />

          {/* Calibrated scale ticks */}
          {[0, 25, 50, 75, 100].map((tick) => {
            const rad = ((-180 + (tick / 100) * 180) * Math.PI) / 180;
            const x1 = 120 + Math.cos(rad) * 78;
            const y1 = 114 + Math.sin(rad) * 78;
            const x2 = 120 + Math.cos(rad) * 86;
            const y2 = 114 + Math.sin(rad) * 86;
            return (
              <line
                key={tick}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="var(--border-strong)"
                strokeWidth="1.5"
              />
            );
          })}

          {/* Calibrated indicator needle */}
          <motion.g
            style={{ originX: '120px', originY: '114px' }}
            initial={reducedMotion ? { rotate: needleAngle } : { rotate: -90 }}
            animate={{ rotate: needleAngle }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 120, damping: 18 }
            }
          >
            <line
              x1="120"
              y1="114"
              x2="120"
              y2="34"
              stroke={presentation.colorVar}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="120" cy="114" r="6" fill={presentation.colorVar} />
            <circle cx="120" cy="114" r="2.5" fill="var(--surface-paper)" />
          </motion.g>
        </svg>
      </div>

      {/* Explicit text + icon verdict (never color or gauge alone) */}
      <div className="mt-1 text-center">
        <div className="flex items-baseline justify-center gap-1">
          <span
            className="font-mono text-4xl font-bold tabular-nums"
            style={{ color: presentation.colorVar }}
          >
            {clamped}
          </span>
          <span className="font-mono text-sm text-[var(--ink-muted)] tabular-nums">/100</span>
        </div>

        <p
          className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold"
          style={{ color: presentation.colorVar }}
        >
          <VerdictIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{localizedVerdict}</span>
        </p>

        <p className="mt-2 text-xs text-[var(--ink-muted)] tabular-nums">
          Rules {heuristicScore} · AI {aiScore === null ? 'N/A' : aiScore} ·{' '}
          <span className="capitalize">{confidence} confidence</span>
        </p>
      </div>
    </div>
  );
}
