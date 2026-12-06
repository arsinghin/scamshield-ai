import { Accessibility, ExternalLink } from 'lucide-react';
import { GITHUB_ISSUES_URL } from '@/config/constants.ts';
import { useAppContext } from '@/hooks/useAppContext.tsx';

/** Dedicated Accessibility Statement view detailing WCAG 2.2 AA/AAA conformance and feedback path. */
export function AccessibilityStatementView() {
  const { t } = useAppContext();

  return (
    <article className="space-y-8 max-w-3xl">
      <header className="space-y-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[var(--accent-ink)]">
          <Accessibility className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Inclusive design</span>
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-primary)] leading-tight">
          {t.accessibilityTitle}
        </h1>
        <p className="text-base text-[var(--ink-secondary)]">{t.accessibilitySubtitle}</p>
      </header>

      <section className="notebook-paper rounded-xl p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
          Conformance target
        </h2>
        <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
          ScamShield AI is built to conform to the{' '}
          <strong className="text-[var(--ink-primary)]">
            Web Content Accessibility Guidelines (WCAG) 2.2 Level AA
          </strong>
          , with selected Level AAA enhancements for readability, focus visibility, and touch-target
          sizing. Every primary view is tested automatically with{' '}
          <code className="font-mono text-xs">axe-core</code> in both light and dark themes during
          continuous integration.
        </p>
      </section>

      <section className="notebook-paper rounded-xl p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
          Measures built into the interface
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-[var(--ink-secondary)]">
          <li>
            <strong className="text-[var(--ink-primary)]">Keyboard navigation:</strong> A skip link
            jumps directly to <code className="font-mono text-xs">&lt;main&gt;</code>, input mode
            tabs follow the WAI-ARIA Tabs pattern (Left/Right/Home/End keys with roving tabindex),
            and focus moves to the result heading once a scan finishes.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Screen readers:</strong> Semantic
            landmarks, strict heading hierarchy, accessible names on all controls, polite and
            assertive live regions, and keyboard-focusable{' '}
            <code className="font-mono text-xs">&lt;mark&gt;</code> evidence highlights with
            Escape-dismissible notes.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Color and contrast:</strong> Both light
            ivory-paper and dark carbon-ink themes meet WCAG AA contrast ratios; verdicts combine
            color with explicit text labels and distinct icons so color is never the sole cue.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Motion, contrast, and zoom:</strong>{' '}
            Respects <code className="font-mono text-xs">prefers-reduced-motion</code>,{' '}
            <code className="font-mono text-xs">prefers-contrast: more</code>,{' '}
            <code className="font-mono text-xs">forced-colors</code>, and reflows cleanly up to 400%
            zoom without horizontal scrolling.
          </li>
          <li>
            <strong className="text-[var(--ink-primary)]">Language and Family Mode:</strong>{' '}
            Switching between English, Hindi, and Telugu updates{' '}
            <code className="font-mono text-xs">&lt;html lang&gt;</code> for assistive speech
            engines. Family Mode enlarges verdict typography and simplifies next steps.
          </li>
        </ul>
      </section>

      <section className="notebook-paper rounded-xl p-6 space-y-3">
        <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
          Known limitations
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--ink-secondary)]">
          <li>
            Exported PNG summary cards are bitmap images; use the Print / PDF report or WhatsApp
            plain-text share option when sharing with screen-reader users.
          </li>
          <li>
            Interactive trend charts in the History view include visible legend values alongside
            each chart for non-visual inspection.
          </li>
        </ul>
      </section>

      <section className="notebook-paper rounded-xl p-6 space-y-3">
        <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
          Report an accessibility barrier
        </h2>
        <p className="text-sm text-[var(--ink-secondary)]">
          If you encounter any keyboard trap, contrast problem, or screen-reader issue, please open
          an issue on GitHub with the browser, assistive technology, and view where it occurred.
        </p>
        <a
          href={GITHUB_ISSUES_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-11 inline-flex items-center gap-2 rounded-lg bg-[var(--accent-ink)] hover:bg-[var(--accent-ink-hover)] text-[var(--accent-ink-contrast)] px-4 py-2 text-sm font-semibold"
        >
          <span>Report an issue on GitHub</span>
          <ExternalLink className="w-4 h-4" aria-hidden="true" />
        </a>
      </section>
    </article>
  );
}
