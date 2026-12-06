import { AlertTriangle, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { RedFlag } from '../../shared/types.ts';
import type { UiStrings } from '../data/translations.ts';

interface EvidenceHighlighterProps {
  originalText: string;
  redFlags: RedFlag[];
  t: UiStrings;
}

interface TextSegment {
  text: string;
  flag?: RedFlag;
  flagIndex?: number;
}

function severityHighlightClass(severity: RedFlag['severity'], isSelected: boolean): string {
  const ring = isSelected ? 'ring-2 ring-offset-1 ring-slate-900 dark:ring-white' : '';
  switch (severity) {
    case 'critical':
      return `bg-red-100 text-red-950 border-b-2 border-red-500 dark:bg-red-950/80 dark:text-red-100 dark:border-red-400 ${ring}`;
    case 'high':
      return `bg-orange-100 text-orange-950 border-b-2 border-orange-500 dark:bg-orange-950/70 dark:text-orange-100 dark:border-orange-400 ${ring}`;
    case 'medium':
      return `bg-amber-100 text-amber-950 border-b-2 border-amber-500 dark:bg-amber-950/70 dark:text-amber-100 dark:border-amber-400 ${ring}`;
    default:
      return `bg-sky-100 text-sky-950 border-b-2 border-sky-500 dark:bg-sky-950/70 dark:text-sky-100 dark:border-sky-400 ${ring}`;
  }
}

export function EvidenceHighlighter({ originalText, redFlags, t }: EvidenceHighlighterProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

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
      const evidence = flag.evidence?.trim();
      if (!evidence || evidence.length < 3) return;

      // Try exact case-insensitive substring first, then clean quoted fragments
      const candidates = [
        evidence.replace(/^["'`]+|["'`]+$/g, ''),
        ...evidence
          .split(/\s*\|\s*/)
          .map((part) => part.trim())
          .filter((p) => p.length >= 4),
      ];

      for (const candidate of candidates) {
        const idx = lowerOriginal.indexOf(candidate.toLowerCase());
        if (idx !== -1) {
          ranges.push({
            start: idx,
            end: idx + candidate.length,
            flag,
            flagIndex,
          });
          break;
        }
      }
    });

    ranges.sort((a, b) => a.start - b.start || b.end - a.end);

    // Filter overlapping ranges (keep earliest / longest)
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
    for (const r of nonOverlapping) {
      if (r.start > pos) {
        built.push({ text: originalText.slice(pos, r.start) });
      }
      built.push({
        text: originalText.slice(r.start, r.end),
        flag: r.flag,
        flagIndex: r.flagIndex,
      });
      pos = r.end;
    }
    if (pos < originalText.length) {
      built.push({ text: originalText.slice(pos) });
    }

    return { segments: built, matchedCount: nonOverlapping.length };
  }, [originalText, redFlags]);

  const activeFlag = activeIndex !== null ? redFlags[activeIndex] : redFlags[0] ?? null;

  if (!originalText.trim()) return null;

  return (
    <section
      aria-labelledby="evidence-highlighter-heading"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-3">
        <h3
          id="evidence-highlighter-heading"
          className="text-base font-semibold text-slate-900 dark:text-slate-100"
        >
          {t.evidenceTitle}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {matchedCount > 0 ? `${matchedCount} phrase(s) flagged · ${t.evidenceHint}` : t.evidenceHint}
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 font-mono text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
        {segments.map((seg, idx) => {
          if (!seg.flag || seg.flagIndex === undefined) {
            return <span key={idx}>{seg.text}</span>;
          }
          const isSelected = activeIndex === seg.flagIndex;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(seg.flagIndex ?? null)}
              onMouseEnter={() => setActiveIndex(seg.flagIndex ?? null)}
              onFocus={() => setActiveIndex(seg.flagIndex ?? null)}
              className={`inline text-left rounded px-1 py-0.5 transition-colors cursor-pointer ${severityHighlightClass(
                seg.flag.severity,
                isSelected
              )}`}
              aria-label={`Risky phrase: ${seg.text}. ${seg.flag.title}`}
            >
              {seg.text}
            </button>
          );
        })}
      </div>

      {activeFlag && matchedCount > 0 ? (
        <div
          className="mt-3 flex items-start gap-3 rounded-lg bg-slate-100/80 dark:bg-slate-800/70 px-4 py-3 text-sm"
          role="status"
          aria-live="polite"
        >
          <AlertTriangle
            className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 mb-0.5">
              <span className="font-semibold text-slate-900 dark:text-slate-100">{activeFlag.title}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{activeFlag.severity} severity</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{activeFlag.explanation}</p>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>No specific high-risk phrases were matched verbatim in this text.</span>
        </div>
      )}
    </section>
  );
}
