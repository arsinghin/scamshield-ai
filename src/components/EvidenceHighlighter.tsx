import { AlertTriangle, Info, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import type { UiStrings } from '@/config/content.ts';
import type { RedFlag } from '@/types/index.ts';

interface EvidenceHighlighterProps {
  originalText: string;
  redFlags: RedFlag[];
  t: UiStrings;
}

interface TextSegment {
  text: string;
  flag?: RedFlag;
  flagIndex?: number;
  markOrder?: number;
}

function markStyle(severity: RedFlag['severity'], selected: boolean): string {
  const activeRing = selected
    ? 'ring-2 ring-offset-1 ring-[var(--focus-ring)]'
    : 'hover:opacity-90';
  switch (severity) {
    case 'critical':
      return `bg-[var(--signal-danger-bg)] text-[var(--ink-primary)] border-b-2 border-[var(--signal-danger)] ${activeRing}`;
    case 'high':
      return `bg-[var(--signal-warn-bg)] text-[var(--ink-primary)] border-b-2 border-[var(--signal-warn)] ${activeRing}`;
    case 'medium':
      return `bg-[var(--signal-caution-bg)] text-[var(--ink-primary)] border-b-2 border-[var(--signal-caution)] ${activeRing}`;
    default:
      return `bg-[var(--surface-subtle)] text-[var(--ink-primary)] border-b-2 border-[var(--accent-ink)] ${activeRing}`;
  }
}

/**
 * Renders the original submitted content with semantic `<mark>` highlights over
 * verbatim red-flag evidence. Each marked phrase opens an accessible, focusable,
 * Escape-dismissible investigator note explaining why the phrase is risky.
 */
export function EvidenceHighlighter({ originalText, redFlags, t }: EvidenceHighlighterProps) {
  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number | null>(redFlags.length > 0 ? 0 : null);

  useEffect(() => {
    if (activeIndex === null) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveIndex(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex]);

  const { segments, matchedCount } = useMemo(() => {
    if (!originalText.trim() || redFlags.length === 0) {
      return { segments: [{ text: originalText }] as TextSegment[], matchedCount: 0 };
    }

    interface MatchRange {
      start: number;
      end: number;
      flag: RedFlag;
      flagIndex: number;
    }

    const lowerOriginal = originalText.toLowerCase();
    const ranges: MatchRange[] = [];

    redFlags.forEach((flag, flagIndex) => {
      const evidence = flag.evidence.trim();
      if (evidence.length < 3) return;
      const candidates = [
        evidence.replace(/^["'`]+|["'`]+$/g, ''),
        ...evidence
          .split(/\s*\|\s*/)
          .map((part) => part.trim())
          .filter((part) => part.length >= 4),
      ];

      for (const candidate of candidates) {
        const idx = lowerOriginal.indexOf(candidate.toLowerCase());
        if (idx !== -1) {
          ranges.push({ start: idx, end: idx + candidate.length, flag, flagIndex });
          break;
        }
      }
    });

    ranges.sort((a, b) => a.start - b.start || b.end - a.end);

    const nonOverlapping: MatchRange[] = [];
    let cursor = 0;
    for (const r of ranges) {
      if (r.start >= cursor) {
        nonOverlapping.push(r);
        cursor = r.end;
      }
    }

    const built: TextSegment[] = [];
    let pos = 0;
    let order = 0;
    for (const r of nonOverlapping) {
      if (r.start > pos) built.push({ text: originalText.slice(pos, r.start) });
      built.push({
        text: originalText.slice(r.start, r.end),
        flag: r.flag,
        flagIndex: r.flagIndex,
        markOrder: order,
      });
      order += 1;
      pos = r.end;
    }
    if (pos < originalText.length) built.push({ text: originalText.slice(pos) });

    return { segments: built, matchedCount: nonOverlapping.length };
  }, [originalText, redFlags]);

  const activeFlag = activeIndex !== null ? (redFlags[activeIndex] ?? null) : null;

  if (!originalText.trim()) return null;

  return (
    <section
      aria-labelledby="evidence-highlighter-heading"
      className="rounded-xl notebook-paper p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-3">
        <h3 id="evidence-highlighter-heading" className="text-lg font-bold text-[var(--ink-primary)]">
          {t.evidenceTitle}
        </h3>
        <p className="text-xs text-[var(--ink-muted)]">
          {matchedCount > 0 ? `${matchedCount} phrase(s) marked · ${t.evidenceHint}` : t.evidenceHint}
        </p>
      </div>

      <div className="rounded-lg notebook-subtle p-4 font-mono text-sm leading-relaxed text-[var(--ink-primary)] whitespace-pre-wrap break-words">
        {segments.map((seg, idx) => {
          if (!seg.flag || seg.flagIndex === undefined) {
            return <span key={idx}>{seg.text}</span>;
          }
          const isSelected = activeIndex === seg.flagIndex;
          const delay = reducedMotion ? 0 : Math.min(0.45, (seg.markOrder ?? 0) * 0.08);

          return (
            <motion.mark
              key={idx}
              initial={reducedMotion ? false : { opacity: 0.4 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25, delay }}
              className="inline"
            >
              <button
                type="button"
                aria-expanded={isSelected}
                aria-controls="evidence-note-panel"
                onClick={() => setActiveIndex(isSelected ? null : (seg.flagIndex ?? null))}
                onFocus={() => setActiveIndex(seg.flagIndex ?? null)}
                className={`inline text-left rounded-xs px-1 py-0.5 transition-colors cursor-pointer ${markStyle(
                  seg.flag.severity,
                  isSelected
                )}`}
              >
                {seg.text}
                <span className="sr-only">
                  {' '}
                  (Flagged: {seg.flag.title}, {seg.flag.severity} severity)
                </span>
              </button>
            </motion.mark>
          );
        })}
      </div>

      {activeFlag && matchedCount > 0 ? (
        <div
          id="evidence-note-panel"
          role="region"
          aria-label="Investigator note for selected phrase"
          aria-live="polite"
          className="mt-3 flex items-start justify-between gap-3 rounded-lg notebook-subtle px-4 py-3 text-sm"
        >
          <div className="flex items-start gap-3 min-w-0">
            <AlertTriangle
              className="w-4 h-4 mt-0.5 shrink-0 text-[var(--signal-warn)]"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-xs text-[var(--ink-muted)] mb-0.5">
                <strong className="text-[var(--ink-primary)]">{activeFlag.title}</strong> ·{' '}
                <span className="capitalize">{activeFlag.severity} severity</span>
              </p>
              <p className="text-[var(--ink-secondary)] leading-relaxed">{activeFlag.explanation}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            aria-label="Dismiss evidence note"
            className="min-w-8 min-h-8 inline-flex items-center justify-center rounded-md text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <p className="mt-3 flex items-center gap-2 text-xs text-[var(--ink-muted)]">
          <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {matchedCount > 0
              ? 'Select any marked phrase above to reopen its note (press Escape to dismiss).'
              : 'No verbatim phrases were flagged inside this text.'}
          </span>
        </p>
      )}
    </section>
  );
}
