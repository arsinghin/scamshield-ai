# Architecture

ScamShield AI is structured as a layered React SPA paired with thin Vercel serverless functions (`api/*`) sharing a framework-free domain core (`src/lib/*`).

## Layer Boundaries

| Layer | Directory | Responsibility | Constraints |
| --- | --- | --- | --- |
| **Domain Core** | `src/lib/` | URL/text/header heuristics, PII redaction, hybrid score fusion, Zod schemas, typed errors, country resources | Pure TypeScript, zero React imports, >= 80% test coverage |
| **Config & Content** | `src/config/` | Tunable numeric constants (`constants.ts`) and localized UI copy / playbook (`content.ts`) | Single source of truth; no magic numbers or duplicate prose |
| **Types** | `src/types/` | Types inferred directly from `src/lib/schemas.ts` plus client state types | Strict TS (`strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`) |
| **API Client** | `src/services/` | Thin `fetch` wrapper validating every `/api/*` response with Zod | Relative `/api/*` URLs only; zero secrets |
| **Hooks & Context** | `src/hooks/` | `AppContext`, `useTheme`, `useLocalStorage` | Prevents prop drilling beyond 2 levels |
| **Presentational UI** | `src/components/` | Reusable header, footer, logo, gauge, evidence highlighter, error boundary | Accessible by default |
| **Features** | `src/features/` | Code-split views (`scanner`, `recovery`, `training`, `history`, `playbook`, `accessibility`) | Lazy-loaded via `React.lazy`; charts isolated in a separate chunk |
| **Serverless API** | `api/` | Thin Vercel handlers + `_lib/` (Gemini client, timeout, rate limiter, privacy-safe logger) | Server-only `GEMINI_API_KEY`; standardized `{ error: { code, message } }` |

## Hybrid Detection Pipeline

1. **Client Pre-processing**:
   - Text/URL/email inputs optionally pass through `redactSensitiveData()` (`src/lib/privacy.ts`) to mask PII locally.
   - Screenshots are resized client-side under `4 MB` (`src/lib/imageResize.ts`) before base64 encoding.
2. **Server Step 1 — Deterministic Heuristics (`src/lib/heuristics.ts`)**:
   - Parses URLs for punycode (`xn--`), mixed-script homoglyphs, raw IP hosts, `@` credential tricks, URL shorteners, suspicious TLDs, deep subdomains, leetspeak/typosquatted brand clones, and missing HTTPS.
   - Parses raw email headers for `From` / `Reply-To` / `Return-Path` alignment, brand spoofing on free webmail, and `SPF`/`DKIM`/`DMARC` status.
   - Evaluates high-signal text patterns (OTP/PIN harvesting, UPI collect tricks, KYC deadlines, authority threats, gift cards, guaranteed crypto ROI, fake jobs, parcel fees).
3. **Server Step 2 — Structured Gemini Analysis (`api/analyze.ts`)**:
   - Optionally verifies extracted domains or claimed brands via Gemini Web Search grounding.
   - Calls Gemini with `responseSchema` and validates the returned JSON against `aiRawAnalysisSchema` (with one automatic retry on malformed JSON).
4. **Server Step 3 — Score Fusion & Graceful Degradation (`src/lib/scoring.ts`)**:
   - Blends deterministic heuristic score and AI score, enforcing critical heuristic floors so clear phishing URLs cannot be under-scored.
   - If the AI service times out or fails, falls back seamlessly to a heuristics-only verdict with a clear banner rather than failing the scan.

## Data Privacy & Security Controls

- No database or server-side session storage exists.
- `api/_lib/server.ts` writes JSON telemetry to `stdout`/`stderr` containing only timestamp, route, status, mode, and latency — never user text, URLs, or images.
- `vercel.json` enforces strict CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
