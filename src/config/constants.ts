/**
 * Central application constants to avoid magic numbers across client and serverless modules.
 */

export const GITHUB_REPO_URL = 'https://github.com/arsinghin/scamshield-ai';
export const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;
export const GITHUB_LICENSE_URL = `${GITHUB_REPO_URL}/blob/main/LICENSE`;

export const LIMITS = {
  MAX_TEXT_CHARS: 25_000,
  MAX_CONTEXT_CHARS: 500,
  MAX_IMAGE_BYTES: 4 * 1024 * 1024,
  MAX_IMAGE_CLIENT_BYTES: 3.8 * 1024 * 1024,
  MAX_IMAGE_DIMENSION_PX: 1600,
  MAX_EXTRACTED_URLS: 10,
  MAX_RED_FLAGS: 10,
  MAX_GROUNDING_SOURCES: 4,
  MAX_HISTORY_ITEMS: 40,
  SNIPPET_LENGTH: 140,
  MAX_RECOVERY_INCIDENTS: 6,
  MAX_HEADER_LINE_CHARS: 1_000,
  MAX_DOMAIN_CHARS: 253,
  MAX_LEVENSHTEIN_LEN: 64,
} as const;

export const SCORE_THRESHOLDS = {
  SAFE_MAX: 24,
  SUSPICIOUS_MAX: 49,
  LIKELY_SCAM_MAX: 74,
  CRITICAL_HEURISTIC_FLOOR: 62,
  CRITICAL_HYBRID_FLOOR: 68,
  MIN_SCORE: 0,
  MAX_SCORE: 100,
} as const;

export const HYBRID_WEIGHTS = {
  AI_WEIGHT: 0.65,
  HEURISTIC_WEIGHT: 0.35,
  BLENDED_WEIGHT: 0.7,
  MAX_SIGNAL_WEIGHT: 0.3,
  AI_ONLY_SCALE: 0.9,
} as const;

export const SERVER_CONFIG = {
  GEMINI_MODEL: 'gemini-4-hydrogen',
  RATE_LIMIT_WINDOW_MS: 60_000,
  RATE_LIMIT_MAX_REQUESTS: 30,
  RATE_LIMIT_PRUNE_THRESHOLD: 500,
  RATE_LIMIT_MAX_KEYS: 1_000,
  ANALYZE_TIMEOUT_MS: 18_000,
  GROUNDING_TIMEOUT_MS: 6_500,
  RECOVERY_TIMEOUT_MS: 16_000,
  QUIZ_TIMEOUT_MS: 15_000,
} as const;

export const QUIZ_SCORING = {
  INITIAL_IQ: 100,
  MIN_IQ: 50,
  MAX_IQ: 200,
  DELTA_EASY: 4,
  DELTA_MEDIUM: 6,
  DELTA_HARD: 8,
  DELTA_WRONG: -5,
} as const;

export const STORAGE_KEYS = {
  LANGUAGE: 'scamshield_lang_v1',
  COUNTRY: 'scamshield_country_v1',
  FAMILY_MODE: 'scamshield_family_mode_v1',
  THEME: 'scamshield_theme_v1',
  HISTORY: 'scamshield_history_v1',
  QUIZ_STATS: 'scamshield_quiz_stats_v1',
} as const;

export const UNDO_TIMEOUT_MS = 6_000;
export const LOADING_STAGE_INTERVAL_MS = 1_400;
