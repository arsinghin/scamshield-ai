# ScamShield AI

**Detect, explain, and act on digital scams in seconds — combining deterministic local security rules with structured server-side Gemini analysis.**

[![CI](https://github.com/YOUR_GITHUB_REPO_URL/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR_GITHUB_REPO_URL/actions/workflows/ci.yml)
[![CodeQL](https://github.com/YOUR_GITHUB_REPO_URL/actions/workflows/codeql.yml/badge.svg)](https://github.com/YOUR_GITHUB_REPO_URL/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-1e3a5f.svg)](./LICENSE)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FYOUR_GITHUB_REPO_URL&env=GEMINI_API_KEY)

<!-- Replace with a real screenshot or animated demo GIF of the Scanner and Evidence Highlighter -->
> *Screenshot / demo GIF placeholder: add `docs/assets/demo.gif` showing a one-click sample scan, animated 0–100 risk meter, and interactive Evidence Highlighter.*

## Table of Contents

- [Why This Exists](#why-this-exists)
- [Features](#features)
- [How It Works](#how-it-works)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)
- [Project Structure](#project-structure)
- [Testing](#testing)
- [Deploying to Vercel](#deploying-to-vercel)
- [Accessibility](#accessibility)
- [Privacy & Security](#privacy--security)
- [Limitations](#limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## Why This Exists

Phishing texts, cloned banking KYC links, UPI collect tricks, fake job offers, and impersonation calls rely on panic and urgency. Most checkers return an opaque "unsafe" score without showing *which phrase or domain detail* is deceptive or *what to do next*. ScamShield AI pairs transparent, deterministic URL/header/text heuristics with structured multimodal AI explanations and country-specific recovery guidance — while keeping every API key strictly on the server and storing zero user submissions remotely.

## Features

- **4-Mode Hybrid Scanner**: Inspect pasted SMS/WhatsApp/DM transcripts, web URLs, screenshots (multimodal), and raw email headers (`From`, `Reply-To`, `Return-Path`, `SPF`/`DKIM`/`DMARC`).
- **Evidence Highlighter**: Marks verbatim risky phrases with semantic `<mark>` elements and keyboard-accessible investigator notes.
- **Privacy Shield**: Masks phone numbers, emails, card numbers, Aadhaar/PAN/SSN, and OTPs locally in the browser before transmission.
- **Family Mode & Multilingual UI**: English, Hindi (`हिन्दी`), and Telugu (`తెలుగు`) with synced `<html lang>` and a large-print simplified verdict mode plus one-tap WhatsApp warning copy.
- **Emergency Recovery Wizard**: Time-ordered containment checklist with official helplines (`1930` / `cybercrime.gov.in` in India, FTC/IC3 in US, `159` / Action Fraud in UK, and global resources).
- **Scam IQ Simulator & 12-Pattern Field Playbook**: Interactive training scenarios with local streak tracking and a searchable scam reference index.
- **Local History & Trends**: Stored exclusively in `localStorage` with lazily loaded charts and non-destructive Undo when clearing records.

## How It Works

```mermaid
flowchart LR
  User["User Input (Text / URL / Email / Screenshot)"] --> Privacy["Local Privacy Shield PII Redaction"]
  Privacy --> Api["Vercel Serverless /api/analyze (Zod Validation + Rate Limit)"]
  Api --> Heuristics["Step 1: Deterministic Heuristics (Typosquats, Homoglyphs, Headers, Text Rules)"]
  Api --> Grounding["Optional Web Search Brand Verification"]
  Heuristics --> Gemini["Step 2: Structured Gemini JSON Analysis"]
  Grounding --> Gemini
  Gemini --> Fusion["Step 3: Hybrid Score Fusion + Critical Floors"]
  Heuristics -.->|Fallback if AI unavailable| Fusion
  Fusion --> Ui["Annotated Verdict, Risk Gauge & Action Checklist"]
```

For full module boundaries and data-flow decisions, read [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

## Tech Stack

- **Frontend**: React 19, TypeScript (strict), Vite 8, Tailwind CSS 4, `motion`, `lucide-react`, Recharts (lazy-loaded)
- **Validation & Safety**: Zod (shared client/server schemas)
- **Serverless API**: Vercel Functions (`api/*.ts`) using `@google/genai` (server-side only)
- **Testing & Quality**: Vitest, React Testing Library, `vitest-axe` (`axe-core`), ESLint 10 (flat config + `jsx-a11y`), Prettier, Husky, Commitlint

## Getting Started

### Prerequisites

- Node.js `20.x` (see `.nvmrc`)
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

### Local Setup

```bash
git clone https://github.com/YOUR_GITHUB_REPO_URL.git
cd scamshield-ai
npm install
cp .env.example .env.local
```

Add your server-side key to `.env.local`:

```env
GEMINI_API_KEY="your-gemini-api-key"
```

Run the full-stack app locally (either Vercel CLI or Vite dev server with built-in `/api/*` middleware):

```bash
npx vercel dev
# or
npm run dev
```

Open `http://localhost:3000`. Never prefix `GEMINI_API_KEY` with `VITE_` — it is read strictly on the server.

## Available Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server on port 3000 with local `/api/*` handlers |
| `npm run build` | Build production static bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run strict TypeScript checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across `src/` and `api/` |
| `npm run format` | Format codebase with Prettier |
| `npm test` | Run Vitest unit, API, UI, and `axe-core` tests |
| `npm run test:coverage` | Run tests and enforce >= 80% coverage on `src/lib` and `api` |

## Project Structure

```text
├── api/                     # Vercel serverless handlers (/api/analyze, recovery, quiz, health)
│   └── _lib/                # Server-only Gemini wrapper, rate limiter, privacy-safe logger
├── docs/                    # Architecture and WCAG 2.2 accessibility documentation
├── src/
│   ├── components/          # Shared presentational UI (Header, Footer, RiskGauge, EvidenceHighlighter)
│   ├── config/              # Named constants and localized UI copy / playbook data
│   ├── features/            # Route-level code-split feature modules (scanner, recovery, training, history, playbook, accessibility)
│   ├── hooks/               # Theme, localStorage, and shared AppContext hooks
│   ├── lib/                 # Pure framework-free heuristics, scoring, redaction, Zod schemas, errors
│   ├── services/            # Zod-validated relative /api/* client
│   └── types/               # TypeScript types inferred from shared Zod schemas
├── vercel.json              # Security headers, function timeouts, and SPA rewrites
└── vitest.config.ts         # Vitest + jsdom + v8 coverage thresholds
```

## Testing

All tests run offline with zero live network calls (the Gemini SDK is mocked in API handler tests):

```bash
npm run test:coverage
```

- Pure domain logic (`src/lib/heuristics.test.ts`): URL lookalikes, punycode/homoglyphs, email headers, Privacy Shield redaction, hybrid scoring, and Zod schemas.
- API endpoints (`api/handlers.test.ts`): validation (`400`), method guards (`405`), missing config (`503`), rate limits (`429`), hybrid responses, and deterministic fallbacks.
- UI & WCAG checks (`src/App.test.tsx`): user flows and automated `axe-core` audits across every main view in both light and dark themes.

## Deploying to Vercel

1. Import this repository in the [Vercel Dashboard](https://vercel.com/new) (or click **Deploy with Vercel** above).
2. Add `GEMINI_API_KEY` under **Project Settings → Environment Variables**.
3. Deploy — `vercel.json` automatically configures security headers, 30-second API timeouts, and SPA fallback routing.

## Accessibility

ScamShield AI targets **WCAG 2.2 Level AA** conformance with selected AAA enhancements and automated `axe-core` + Lighthouse CI checks. See [docs/ACCESSIBILITY.md](./docs/ACCESSIBILITY.md) or open the in-app **Accessibility** statement from the footer.

## Privacy & Security

- Zero server-side database: scan history and Scam IQ scores remain only in your browser's `localStorage`.
- Structured server logs record route, status, and duration — never submitted user text or screenshots.
- For threat model details and responsible vulnerability disclosure, read [SECURITY.md](./SECURITY.md).

## Limitations

ScamShield AI is an advisory decision-support tool, not a guarantee of authenticity or legal/financial advice. Always verify banking, payment, or government requests directly inside official apps or via the phone number printed on your card.

## Roadmap

- Optional Web Share Target PWA manifest for sharing suspicious SMS screenshots straight from mobile OS share sheets
- Expanded regional reporting directories (EU, Canada, Australia, Singapore)
- Exportable anonymized STIX/JSON indicator bundles for community cyber-awareness educators

## Contributing

Contributions, bug reports, and accessibility fixes are welcome. Please read [CONTRIBUTING.md](./CONTRIBUTING.md) and our [Code of Conduct](./CODE_OF_CONDUCT.md) before opening a pull request.

## License

Released under the [MIT License](./LICENSE).

---

Created by AR Singh.
