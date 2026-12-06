# Accessibility

ScamShield AI is designed to meet **WCAG 2.2 Level AA** conformance with selected **Level AAA** enhancements for typography, focus indicators, and touch-target sizing.

## Verification Strategy

1. **Static Lint (`eslint-plugin-jsx-a11y`)**: Enforces accessible labels, interactive element semantics, and ARIA validity on every commit.
2. **Automated Runtime Audits (`vitest-axe` / `axe-core`)**: `src/App.test.tsx` renders every primary view (`Scanner`, `Recovery`, `Scam IQ`, `History`, `Playbook`, `Accessibility`) in **both light and dark themes** and asserts zero `axe-core` violations.
3. **Lighthouse CI (`.github/workflows/lighthouse.yml`)**: Enforces a minimum Accessibility score of **0.95** on every push and pull request.

## Implemented Patterns

- **Landmarks & Skip Navigation**: Single `<header>`, `<nav aria-label="Primary">`, `<main id="main" tabIndex={-1}>`, and `<footer>`, paired with a keyboard-focusable skip link.
- **WAI-ARIA APG Tabs**: The 4-mode Scanner tablist supports `ArrowLeft`, `ArrowRight`, `Home`, `End`, and roving `tabIndex`.
- **Focus Management**: Completing a scan moves focus programmatically to the result heading so keyboard and screen-reader users immediately hear the verdict.
- **Annotated Evidence (`<mark>`)**: Every highlighted phrase wraps an accessible `<button>` that reveals its investigator note on click or keyboard focus and dismisses cleanly on `Escape`.
- **Theme & Contrast**: Warm ivory-paper (`#FAF9F6`) and carbon-ink (`#0D1117`) CSS token palettes maintain AA/AAA contrast ratios. Verdicts combine color, icon, and explicit text labels. A synchronous script in `index.html` prevents dark-mode flash and tracks OS preference until overridden.
- **Reduced Motion & High Contrast**: Wraps animations in `<MotionConfig reducedMotion="user">` and includes CSS rules for `prefers-reduced-motion`, `prefers-contrast: more`, and `forced-colors: active`.
- **Multilingual Semantics**: Switching between English (`en`), Hindi (`hi`), and Telugu (`te`) updates `document.documentElement.lang` dynamically.

## Manual Testing Checklist for Contributors

Before shipping UI changes:

- Navigate the entire view using only `Tab`, `Shift+Tab`, `Enter`, `Space`, arrow keys, and `Escape`.
- Verify zero clipped text or horizontal overflow at 200% and 400% browser zoom (`320px` CSS viewport width).
- Toggle between light and dark themes and confirm every border, badge, focus ring, and link stays legible.
