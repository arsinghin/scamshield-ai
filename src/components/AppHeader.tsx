import { Menu, Moon, Sun, Users, X } from 'lucide-react';
import { useState } from 'react';
import { GITHUB_REPO_URL } from '@/config/constants.ts';
import { useAppContext } from '@/hooks/useAppContext.tsx';
import type { AppRoute, CountryCode, LanguageCode } from '@/types/index.ts';
import { BrandLogo } from './BrandLogo.tsx';

/** Official GitHub Octocat mark rendered inline so it needs zero external asset fetches. */
function GitHubMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="w-5 h-5"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

/**
 * Top navigation header:
 * - Left: custom logo + product name
 * - Center: concise primary nav links
 * - Right: language switcher, accessible light/dark theme toggle, and GitHub source link
 */
export function AppHeader() {
  const {
    route,
    navigate,
    language,
    setLanguage,
    country,
    setCountry,
    familyMode,
    toggleFamilyMode,
    resolvedTheme,
    toggleTheme,
    t,
  } = useAppContext();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: ReadonlyArray<{ id: AppRoute; label: string }> = [
    { id: 'scanner', label: t.navScanner },
    { id: 'recovery', label: t.navRecovery },
    { id: 'quiz', label: t.navQuiz },
    { id: 'trends', label: t.navTrends },
    { id: 'playbook', label: t.navPlaybook },
  ];

  const handleNav = (id: AppRoute) => {
    navigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[var(--border-rule)] bg-[var(--surface-paper)]/95 backdrop-blur-xs">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-6">
        {/* Left: Logo + Product Name */}
        <a
          href="#scanner"
          onClick={(e) => {
            e.preventDefault();
            handleNav('scanner');
          }}
          className="inline-flex items-center gap-2.5 text-lg font-display font-bold text-[var(--ink-primary)] whitespace-nowrap shrink-0 rounded-md py-1"
        >
          <BrandLogo className="w-8 h-8 shrink-0" />
          <span>{t.brand}</span>
        </a>

        {/* Center: Primary Navigation */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
          {navItems.map((item) => {
            const active = route === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.id);
                }}
                aria-current={active ? 'page' : undefined}
                className={`py-1 text-sm whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  active
                    ? 'border-[var(--accent-ink)] text-[var(--ink-primary)] font-semibold'
                    : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)] font-medium'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right: Language switcher, Light/Dark theme toggle, GitHub link */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center">
            <label htmlFor="header-lang-select" className="sr-only">
              Select language
            </label>
            <select
              id="header-lang-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="min-h-10 rounded-lg border border-[var(--border-rule)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
            >
              <option value="en">EN</option>
              <option value="hi">हिन्दी</option>
              <option value="te">తెలుగు</option>
            </select>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={resolvedTheme === 'dark'}
            aria-label={
              resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            className="inline-flex items-center justify-center min-w-10 min-h-10 rounded-lg border border-[var(--border-rule)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View source on GitHub"
            className="inline-flex items-center justify-center min-w-10 min-h-10 rounded-lg border border-[var(--border-rule)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors"
          >
            <GitHubMark />
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center min-w-11 min-h-11 rounded-lg border border-[var(--border-rule)] text-[var(--ink-primary)] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Slim Region & Family Mode Strip */}
      <div className="border-t border-[var(--border-rule)] bg-[var(--surface-subtle)]/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <label htmlFor="region-select" className="text-[var(--ink-muted)] font-medium">
              Reporting region:
            </label>
            <select
              id="region-select"
              value={country}
              onChange={(e) => setCountry(e.target.value as CountryCode)}
              className="bg-transparent font-semibold text-[var(--ink-primary)] py-1 cursor-pointer"
            >
              <option value="IN">India (1930)</option>
              <option value="US">United States</option>
              <option value="UK">United Kingdom (159)</option>
              <option value="GLOBAL">Global / Other</option>
            </select>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={familyMode}
            onClick={toggleFamilyMode}
            className={`inline-flex items-center gap-1.5 min-h-8 px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              familyMode
                ? 'bg-[var(--accent-ink)] text-[var(--accent-ink-contrast)]'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-paper)]'
            }`}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {t.familyModeLabel}: {familyMode ? 'On' : 'Off'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-[var(--border-rule)] bg-[var(--surface-paper)] px-4 py-3 space-y-1"
        >
          {navItems.map((item) => {
            const active = route === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.id);
                }}
                aria-current={active ? 'page' : undefined}
                className={`block min-h-11 px-3 py-2.5 rounded-lg text-sm ${
                  active
                    ? 'bg-[var(--surface-subtle)] text-[var(--ink-primary)] font-semibold'
                    : 'text-[var(--ink-muted)] font-medium'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
