import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Loader2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { LanguageCode, QuizQuestion } from '../../shared/types.ts';
import type { UiStrings } from '../data/translations.ts';
import { useLocalStorage } from '../hooks/useLocalStorage.ts';
import { ApiError, fetchQuizQuestion } from '../services/api.ts';

interface QuizSimulatorViewProps {
  language: LanguageCode;
  t: UiStrings;
}

interface QuizStats {
  scamIq: number;
  streak: number;
  bestStreak: number;
  answered: number;
  correct: number;
}

const DEFAULT_STATS: QuizStats = {
  scamIq: 100,
  streak: 0,
  bestStreak: 0,
  answered: 0,
  correct: 0,
};

export function QuizSimulatorView({ language, t }: QuizSimulatorViewProps) {
  const [stats, setStats] = useLocalStorage<QuizStats>('scamshield_quiz_stats_v1', DEFAULT_STATS);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [userChoice, setUserChoice] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<{ message: string; isMissingKey?: boolean } | null>(null);

  const loadNextQuestion = useCallback(
    async (targetDifficulty: 'easy' | 'medium' | 'hard' = difficulty) => {
      setIsLoading(true);
      setErrorState(null);
      setUserChoice(null);
      try {
        const next = await fetchQuizQuestion({
          language,
          difficulty: targetDifficulty,
        });
        setQuestion(next);
      } catch (err) {
        if (err instanceof ApiError && err.code === 'MISSING_API_KEY') {
          setErrorState({ message: t.serverNotConfiguredTitle, isMissingKey: true });
        } else {
          setErrorState({
            message: err instanceof Error ? err.message : 'Could not load a training scenario.',
          });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [difficulty, language, t.serverNotConfiguredTitle]
  );

  useEffect(() => {
    if (!question && !isLoading && !errorState) {
      void loadNextQuestion();
    }
  }, [question, isLoading, errorState, loadNextQuestion]);

  const handleAnswer = (guessedScam: boolean) => {
    if (!question || userChoice !== null) return;
    setUserChoice(guessedScam);

    const isCorrect = guessedScam === question.isScam;
    const iqDelta = isCorrect
      ? difficulty === 'hard'
        ? 8
        : difficulty === 'medium'
          ? 6
          : 4
      : -5;

    setStats((prev) => {
      const nextStreak = isCorrect ? prev.streak + 1 : 0;
      return {
        scamIq: Math.max(50, Math.min(200, prev.scamIq + iqDelta)),
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        answered: prev.answered + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
      };
    });
  };

  const accuracy =
    stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 0;

  const answeredCorrectly =
    question !== null && userChoice !== null && userChoice === question.isScam;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
            {t.quizTitle}
          </h1>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.quizSubtitle}
          </p>
        </div>

        {/* Difficulty Selector */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
          {(['easy', 'medium', 'hard'] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => {
                setDifficulty(level);
                void loadNextQuestion(level);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer ${
                difficulty === level
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Strip (Tabular Numerals) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Scam IQ</span>
            <Award className="w-4 h-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {stats.scamIq}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Current streak</span>
            <Flame className="w-4 h-4 text-orange-500" aria-hidden="true" />
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {stats.streak}
            <span className="ml-1.5 text-xs font-sans font-normal text-slate-400">
              best {stats.bestStreak}
            </span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Accuracy</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {accuracy}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">Scenarios completed</p>
            {stats.answered > 0 && (
              <button
                type="button"
                onClick={() => setStats(DEFAULT_STATS)}
                title="Reset Scam IQ progress"
                className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {stats.answered}
          </p>
        </div>
      </section>

      {/* Active Challenge Card */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex flex-col items-center justify-center text-center gap-3">
            <Loader2 className="w-6 h-6 text-teal-600 dark:text-teal-400 animate-spin" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Generating a realistic message scenario…
            </p>
          </div>
        ) : errorState ? (
          <div className="p-8 space-y-4">
            <div className="flex items-start gap-3 text-red-700 dark:text-red-300">
              <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-bold">{errorState.message}</p>
                {errorState.isMissingKey && (
                  <p className="text-xs mt-1 opacity-90">{t.serverNotConfiguredDesc}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadNextQuestion()}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
            >
              Try again
            </button>
          </div>
        ) : question ? (
          <div>
            {/* Simulated Device Message Header */}
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-2">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {question.channel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">From: {question.sender}</span>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                Difficulty: {question.difficulty}
              </span>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {question.subject && (
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Subject: {question.subject}
                </p>
              )}

              <blockquote className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 text-base text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
                {question.message}
              </blockquote>

              {userChoice === null ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleAnswer(true)}
                    className="flex items-center justify-center gap-2.5 px-5 py-4 rounded-xl border-2 border-red-200 dark:border-red-900 bg-red-50/60 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/60 text-red-800 dark:text-red-200 text-sm font-bold transition-colors cursor-pointer"
                  >
                    <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                    <span>This is a Scam</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAnswer(false)}
                    className="flex items-center justify-center gap-2.5 px-5 py-4 rounded-xl border-2 border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-sm font-bold transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                    <span>Looks Legitimate</span>
                  </button>
                </div>
              ) : (
                <div
                  aria-live="polite"
                  className="space-y-5 pt-4 border-t border-slate-200 dark:border-slate-800"
                >
                  <div className="flex items-start gap-3">
                    {answeredCorrectly ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                        {answeredCorrectly ? 'Spot on!' : 'Missed that one — here is why'}
                        <span className="ml-2 text-sm font-normal text-slate-500 dark:text-slate-400">
                          Actual: {question.isScam ? `Scam (${question.scamType})` : 'Legitimate message'}
                        </span>
                      </h3>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {question.explanation}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      Key tells &amp; clues
                    </h4>
                    <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {question.tells.map((tell, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-mono text-teal-600 dark:text-teal-400">0{i + 1}.</span>
                          <span>{tell}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-4 py-3 text-sm text-slate-800 dark:text-slate-200">
                    <span className="font-semibold">Rule to remember: </span>
                    {question.tip}
                  </div>

                  <button
                    type="button"
                    onClick={() => void loadNextQuestion()}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>Next challenge</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
