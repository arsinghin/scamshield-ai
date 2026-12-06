# ScamShield AI

**Detect, explain, and prevent digital scams across SMS, WhatsApp, URLs, screenshots, and email headers.**

ScamShield AI combines instant deterministic security heuristics with structured, explainable Gemini AI analysis to tell everyday users and families whether a message, website, or screenshot is safe—in 5 seconds—and exactly what to do next.

---

## Problem

Digital scams (UPI collect traps, fake bank KYC SMS, "digital arrest" impersonation, fake part-time job tasks, spoofed parcel links, and crypto investment groups) are surging worldwide—especially on mobile messaging apps where technical indicators are hidden and elderly family members are frequently targeted. Most users either ignore cryptic security warnings or realize too late after clicking, paying, or sharing an OTP.

## Solution

ScamShield AI uses a **3-step hybrid detection pipeline** paired with privacy-first, family-ready guidance:

1. **Deterministic Local Heuristics (Instant)**: Inspects URLs (lookalike/typosquatted domains, punycode/Unicode homoglyphs, raw IP hosts, URL shorteners, `@` credential tricks, suspicious TLDs, deep subdomains, missing HTTPS, misplaced brand names), text signals (urgency, OTP/UPI PIN traps, gift cards, guaranteed crypto ROI, authority threats, advance fees, ALL CAPS), and raw email headers (`From` vs `Reply-To`/`Return-Path` mismatch, display-name spoofing, SPF/DKIM/DMARC failures).
2. **Gemini Multimodal & Structured JSON Analysis**: Server-side `@google/genai` serverless functions analyze text, URLs, email headers, and uploaded screenshots together with the heuristic findings (plus optional Google Search grounding for domain/brand verification) using strict `responseSchema` validation.
3. **Hybrid Score Fusion & Explainable Verdict**: Merges deterministic and AI scores into a calibrated `0–100` risk score (`Safe`, `Suspicious`, `Likely Scam`, `Dangerous`) with verbatim evidence highlighting, manipulation tactics, an interactive "Act Now" checklist, and country-aware reporting guidance.

---

## Architecture

```mermaid
flowchart LR
  U[User Browser\nReact + Vite + Tailwind] -->|1. Privacy Shield PII Redaction\n+ Client Screenshot Resize <=1600px| API[/Vercel Serverless Functions\n/api/analyze, /api/recovery, /api/quiz, /api/health/]
  API -->|Step 1: Shared Rules| H[shared/heuristics.ts\nURL, Text & Email Header Engine]
  API -->|Step 2: Structured JSON\n+ Multimodal + Search Grounding| G[Google Gemini API\n@google/genai]
  H --> M[Step 3: shared/scoring.ts\nHybrid Fusion + Fallback]
  G --> M
  M -->|Validated JSON Verdict| U
  U -->|Zero Server Storage| LS[(Browser localStorage\nHistory, Trends & Scam IQ)]
```

---

## Key Features

- **4-Mode Scanner**: Paste text (SMS/WhatsApp/DM/transcript), check URLs, upload screenshots (multimodal Gemini inspection with automatic client-side resize/compression), or inspect full email headers.
- **5-Second Explainable Verdict**: Animated semicircular Risk Gauge (0–100), one-line headline, verbatim **Evidence Highlighter** (hover/focus/tap risky phrases), Red-Flag Cards, Manipulation Tactics breakdown, and interactive **"Act Now" Checklist**.
- **Privacy Shield**: Automatically masks phone numbers, email usernames (keeping domains intact for phishing checks), card numbers, Aadhaar-like IDs, SSN-like IDs, PAN numbers, and OTPs *before* sending content to AI, with a toggleable redacted preview and zero server storage.
- **Emergency Recovery Wizard**: Guided post-incident flow ("I already clicked / paid / shared my OTP / installed an app") generating a time-prioritized containment plan with prominent **India 1930** & **cybercrime.gov.in** actions plus US, UK (`159` / Action Fraud), and Global reporting selectors.
- **Multilingual (English, Hindi हिन्दी, Telugu తెలుగు)**: Full UI translation and localized AI explanations while auto-detecting input language.
- **Family Mode / Simple Mode**: Large-text, ultra-simple single-instruction view for elderly relatives + one-click **Share WhatsApp Warning**.
- **Scam IQ Training Simulator**: Live Gemini-generated scam and legitimate messages with streak tracking, Scam IQ scoring, and instant tells feedback.
- **Local History, Recharts Scam Trends & Exportable Reports**: Private `localStorage`-only scan history, Recharts analytics charts, print-friendly PDF styling (`window.print()`), and downloadable **PNG Safety Report Cards**.
- **Searchable Scam Playbook**: 12 common scam archetypes with real-style examples and one-click "Scan this example" handoff.
- **One-Click Demo Examples**: 6 realistic scam scenarios built right into the scanner for instant testing.

---

## Tech Stack

- **Frontend**: React 19, TypeScript (strict), Vite 8, Tailwind CSS v4, Motion, Lucide React, Recharts
- **Backend**: Vercel Serverless Functions (`/api/*.ts`, Node >= 20, `@vercel/node`), Google GenAI SDK (`@google/genai`)
- **Testing**: Vitest (`shared/heuristics.test.ts`)

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variable**:
   Create `.env.local` in the project root:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. **Run frontend and `/api` serverless functions together**:
   - **Recommended (Vercel CLI)**:
     ```bash
     npx vercel dev
     ```
   - **Or directly with Vite dev server** (includes a dev-only `/api/*` adapter on port 3000):
     ```bash
     npm run dev
     ```

4. **Run unit tests & type-check**:
   ```bash
   npm test
   npm run lint
   npm run build
   ```

---

## Deploying to Vercel (Zero Manual Config)

1. Push this repository to GitHub.
2. In the [Vercel Dashboard](https://vercel.com/new), import the GitHub repository.
3. Add **one** Environment Variable:
   - Key: `GEMINI_API_KEY`
   - Value: your Gemini API key
4. Click **Deploy**. `vercel.json` automatically configures Vite static output (`/dist`), SPA fallback rewrites, and 30-second Node serverless functions for `/api/*`.
5. Verify deployment via `GET /api/health` (also displayed live in the app footer as **Backend connected**).

---

## Environment Variables

| Variable | Required | Scope | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Server-side only (`/api/*`) | Google Gemini API key read strictly via `process.env.GEMINI_API_KEY`. Never exposed to browser bundles. |

---

## Limitations & Future Scope

- **Limitations**:
  - In-memory per-IP rate limiting resets across cold serverless starts; production deployments at scale should back rate limiting with Vercel KV or Upstash Redis.
  - ScamShield AI does not perform active headless-browser crawling of suspicious URLs (by design, to prevent SSRF and malicious payload execution).
  - AI verdicts are advisory and should be paired with direct verification through official apps or bank helplines.
- **Future Scope**:
  - Browser extension & WhatsApp/Telegram bot bridge for instant forwarding checks.
  - Real-time voice call scam detection via streaming audio analysis.
  - Opt-in community anonymized threat-domain feed and regional language expansion (Tamil, Bengali, Marathi, Kannada).

---

## License

MIT License — see [LICENSE](./LICENSE).
