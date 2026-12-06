# Contributing to ScamShield AI

Thank you for helping improve ScamShield AI. Please review our [Code of Conduct](./CODE_OF_CONDUCT.md) before participating.

## Development Workflow

1. Fork the repository and create a branch from `main`.
2. Ensure you are running Node.js `22.x` (`nvm use` reads `.nvmrc`).
3. Install dependencies and copy `.env.example` to `.env.local` with your own `GEMINI_API_KEY`.
4. Run checks locally before pushing:

```bash
npm run lint
npm run typecheck
npm run test:coverage
npm run build
```

## Architecture & Coding Standards

- Keep domain logic pure and framework-free inside `src/lib/` so both client and serverless API handlers share identical rules and Zod schemas.
- Never import `@google/genai` or reference `process.env` inside `src/`. All Gemini calls belong in `api/`.
- Never add `any`, `console.log`, or magic numbers — place tunable thresholds in `src/config/constants.ts`.
- Follow [WCAG 2.2 AA](./docs/ACCESSIBILITY.md): every new view or modal must pass `vitest-axe` in both light and dark themes.
- Avoid duplicating strings or disclaimers; centralize UI copy in `src/config/content.ts`.

## Commit Convention

We enforce [Conventional Commits](https://www.conventionalcommits.org/) via `commitlint` and Husky hooks:

- `feat(scanner): add QR domain preview`
- `fix(heuristics): catch leetspeak brand domains`
- `docs(readme): clarify Vercel deployment env vars`
- `test(api): add rate limit boundary assertion`
- `a11y(tabs): preserve roving focus on arrow navigation`

## Pull Requests

- Keep pull requests focused on one change at a time.
- Include unit or accessibility tests for any bug fix or new behavior.
- Confirm CI (lint, typecheck, tests with coverage, dependency review, CodeQL, Lighthouse) passes cleanly.
