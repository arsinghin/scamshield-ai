# Changelog

All notable changes to ScamShield AI are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-06

### Added
- 4-mode hybrid scam scanner (text, URL, multimodal screenshot, raw email headers) combining deterministic local heuristics with structured server-side Gemini analysis.
- Interactive Evidence Highlighter with semantic `<mark>` highlights and keyboard/Escape-accessible investigator notes.
- Local Privacy Shield masking phone numbers, emails, card numbers, Aadhaar/PAN/SSN, and OTPs in the browser before transmission.
- Multilingual interface (English, Hindi, Telugu) synced with `<html lang>`, Family Mode large-print summary, WhatsApp share text, PNG summary card export, and printable PDF layout.
- Emergency Recovery Wizard with country-specific official helplines (India `1930`, US FTC/IC3, UK `159`/Action Fraud, Global) and interactive containment checklist.
- Scam IQ Simulator, 12-pattern searchable Field Playbook, Local History & Trends with lazy-loaded charts and non-destructive Undo, and a dedicated Accessibility Statement view.
- Strict TypeScript, shared Zod client/server schemas, hardened Vercel API routes with rate limiting and security headers, Vitest + React Testing Library + `vitest-axe` test suite, and GitHub Actions CI/CodeQL/Lighthouse/Dependabot workflows.
