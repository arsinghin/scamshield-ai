import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  GraduationCap,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { QUIZ_SCORING, STORAGE_KEYS } from '@/config/constants.ts';
import { useAppContext } from '@/hooks/useAppContext.tsx';
import { useLocalStorage } from '@/hooks/useLocalStorage.ts';
import { ApiRequestError } from '@/lib/errors.ts';
import { fetchQuizQuestion } from '@/services/api.ts';
import type { QuizDifficulty, QuizQuestion, QuizStats } from '@/types/index.ts';

const INITIAL_STATS: QuizStats = {
  scamIq: QUIZ_SCORING.INITIAL_IQ,
  streak: 0,
  bestStreak: 0,
  answered: 0,
  correct: 0,
};

const DIFFICULTIES: readonly { id: QuizDifficulty; label: string }[] = [
  { id: 'easy', label: 'Foundations' },
  { id: 'medium', label: 'Standard' },
  { id: 'hard', label: 'Deceptive' },
];

/** Interactive Scam IQ training simulator that generates synthetic scam and legitimate challenges. */
export function QuizSimulatorView() {
  const { language, t } = useAppContext();
  const [stats, setStats] = useLocalStorage<QuizStats>(STORAGE_KEYS.QUIZ_STATS, INITIAL_STATS);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('medium');
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userChoice, setUserChoice] = useState<'scam' | 'legit' | null>(null);

  const accuracy = stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 0;

  const loadQuestion = async (level: QuizDifficulty = difficulty) => {
    setError(null);
    setLoading(true);
    setUserChoice(null);
    try {
      const next = await fetchQuizQuestion({
        difficulty: level,
        language,
        previousIds: seenIds.slice(-15),
      });
      setQuestion(next);
      setSeenIds((prev) => [...prev, next.id].slice(-20));
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
      } else {
        setError('Could not load a practice scenario. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (choice: 'scam' | 'legit') => {
    if (!question || userChoice !== null) return;
    setUserChoice(choice);
    const isCorrect = (choice === 'scam') === question.isScam;
    const gain =
      difficulty === 'hard'
        ? QUIZ_SCORING.DELTA_HARD
        : difficulty === 'medium'
          ? QUIZ_SCORING.DELTA_MEDIUM
          : QUIZ_SCORING.DELTA_EASY;

    setStats((prev) => {
      const nextStreak = isCorrect ? prev.streak + 1 : 0;
      const nextIq = Math.max(
        QUIZ_SCORING.MIN_IQ,
        Math.min(QUIZ_SCORING.MAX_IQ, prev.scamIq + (isCorrect ? gain : QUIZ_SCORING.DELTA_WRONG))
      );
      return {
        scamIq: nextIq,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        answered: prev.answered + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
      };
    });
  };

  const isCorrectChoice =
    question !== null && userChoice !== null && (userChoice === 'scam') === question.isScam;

  return (
    <div className="space-y-8">
      <header className="space-y-2 max-w-3xl">
        <p className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[var(--accent-ink)]">
          <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Interactive drill</span>
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-primary)] leading-tight">
          {t.quizTitle}
        </h1>
        <p className="text-base text-[var(--ink-secondary)]">{t.quizSubtitle}</p>
      </header>

      <section aria-label="Your training score" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="notebook-paper rounded-xl p-4">
          <p className="text-xs font-mono uppercase text-[var(--ink-muted)] flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-[var(--accent-ink)]" aria-hidden="true" />
            <span>Scam IQ</span>
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
            {stats.scamIq}
          </p>
        </div>

        <div className="notebook-paper rounded-xl p-4">
          <p className="text-xs font-mono uppercase text-[var(--ink-muted)] flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[var(--signal-warn)]" aria-hidden="true" />
            <span>Streak</span>
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
            {stats.streak}
            <span className="text-xs font-normal text-[var(--ink-muted)] ml-1.5">
              best {stats.bestStreak}
            </span>
          </p>
        </div>

        <div className="notebook-paper rounded-xl p-4">
          <p className="text-xs font-mono uppercase text-[var(--ink-muted)]">Accuracy</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
            {accuracy}%
          </p>
        </div>

        <div className="notebook-paper rounded-xl p-4">
          <p className="text-xs font-mono uppercase text-[var(--ink-muted)]">Cases reviewed</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
            {stats.answered}
          </p>
        </div>
      </section>

      <section aria-label="Practice scenario" className="notebook-paper rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] pb-4">
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="sr-only">Challenge difficulty</legend>
            {DIFFICULTIES.map((item) => {
              const active = difficulty === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDifficulty(item.id)}
                  className={`min-h-10 rounded-lg border px-3 py-1.5 text-sm transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--accent-ink)] bg-[var(--accent-ink)] text-[var(--accent-ink-contrast)] font-medium'
                      : 'border-[var(--border-rule)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </fieldset>

          <button
            type="button"
            onClick={() => void loadQuestion(difficulty)}
            disabled={loading}
            className="min-h-11 inline-flex items-center gap-2 rounded-lg bg-[var(--accent-ink)] hover:bg-[var(--accent-ink-hover)] text-[var(--accent-ink-contrast)] px-4 py-2 text-sm font-semibold disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Preparing case…</span>
              </>
            ) : (
              <>
                <span>{question ? 'Next scenario' : 'Start practice round'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-[var(--signal-danger-border)] bg-[var(--signal-danger-bg)] px-4 py-3 text-sm text-[var(--signal-danger)] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {!question && !loading ? (
          <div className="py-10 text-center space-y-2">
            <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
              Ready to test your instincts?
            </h2>
            <p className="text-sm text-[var(--ink-secondary)] max-w-md mx-auto">
              Each round generates a realistic SMS, WhatsApp, email, or payment prompt. Decide
              whether it is a scam or genuine, then inspect the breakdown.
            </p>
          </div>
        ) : null}

        {question ? (
          <div className="space-y-5">
            <div className="notebook-subtle rounded-lg p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--ink-muted)] border-b border-[var(--border-rule)] pb-2.5">
                <span>
                  Channel: <strong className="text-[var(--ink-primary)]">{question.channel}</strong>
                </span>
                <span>
                  From: <strong className="text-[var(--ink-primary)]">{question.sender}</strong>
                </span>
              </div>
              {question.subject ? (
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Subject: {question.subject}
                </p>
              ) : null}
              <p className="text-base text-[var(--ink-primary)] whitespace-pre-wrap leading-relaxed font-mono">
                {question.message}
              </p>
            </div>

            {userChoice === null ? (
              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleAnswer('scam')}
                  className="min-h-12 inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[var(--signal-danger)] bg-[var(--signal-danger-bg)] text-[var(--signal-danger)] hover:opacity-90 px-4 py-3 text-sm font-semibold cursor-pointer"
                >
                  <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                  <span>This is a scam</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAnswer('legit')}
                  className="min-h-12 inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[var(--signal-safe)] bg-[var(--signal-safe-bg)] text-[var(--signal-safe)] hover:opacity-90 px-4 py-3 text-sm font-semibold cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>This looks legitimate</span>
                </button>
              </div>
            ) : (
              <div
                role="status"
                aria-live="polite"
                className={`rounded-xl border p-4 sm:p-5 space-y-3 ${
                  isCorrectChoice
                    ? 'border-[var(--signal-safe-border)] bg-[var(--signal-safe-bg)]'
                    : 'border-[var(--signal-danger-border)] bg-[var(--signal-danger-bg)]'
                }`}
              >
                <div className="flex items-center gap-2">
                  {isCorrectChoice ? (
                    <CheckCircle2
                      className="w-5 h-5 text-[var(--signal-safe)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="w-5 h-5 text-[var(--signal-danger)] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                    {isCorrectChoice ? 'Good catch.' : 'Not quite.'} This case was{' '}
                    {question.isScam ? `a scam (${question.scamType})` : 'legitimate'}.
                  </h2>
                </div>

                <p className="text-sm text-[var(--ink-secondary)]">{question.explanation}</p>

                <div className="space-y-1.5 pt-1">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                    Key tells to notice
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[var(--ink-primary)]">
                    {question.tells.map((tell, idx) => (
                      <li key={idx}>{tell}</li>
                    ))}
                  </ul>
                </div>

                <p className="text-sm font-medium text-[var(--ink-primary)] pt-1 border-t border-[var(--border-rule)]">
                  Takeaway: {question.tip}
                </p>
              </div>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
