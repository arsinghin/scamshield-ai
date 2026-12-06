# Security Policy

## Supported Versions

Security fixes are applied to the latest release on the `main` branch.

| Version | Supported |
| --- | --- |
| `1.x` (`main`) | Yes |

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for suspected security vulnerabilities.

Instead, report vulnerabilities privately using [GitHub Security Advisories](https://github.com/arsinghin/scamshield-ai/security/advisories/new) on this repository. Include:

- Affected endpoint, component, or file path
- Minimal steps to reproduce or proof of concept
- Potential security or privacy impact

We aim to acknowledge reports within 72 hours and coordinate a fix before public disclosure.

## Security & Privacy Architecture

- **Server-only secrets**: `GEMINI_API_KEY` is accessed exclusively inside Vercel serverless functions (`api/*`) and never bundled into client assets.
- **Zero persistent user storage**: No submitted text, URLs, emails, or screenshots are saved on any server or database. Structured server logs emit route, status, and duration metadata only.
- **Client-side Privacy Shield**: Phone numbers, email local parts, card digits, Aadhaar/PAN/SSN numbers, and OTP codes are redacted in the browser before transmission when enabled.
- **Runtime input/output validation**: Every API request body and model JSON response is validated against shared Zod schemas with strict size caps (`25 KB` text, `4 MB` screenshot).
- **Hardened HTTP headers**: `vercel.json` enforces `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `X-Frame-Options: DENY`.
- **Abuse & timeout controls**: Per-IP in-memory rate limiting and explicit upstream timeouts prevent runaway requests.
