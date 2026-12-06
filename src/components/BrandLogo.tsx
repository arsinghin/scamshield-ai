/** Custom-drawn geometric investigator's shield & inspection lens mark. */
export function BrandLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M18 3L31 8.2V17.4C31 25.1 25.6 31.1 18 33.4C10.4 31.1 5 25.1 5 17.4V8.2L18 3Z"
        fill="var(--accent-ink)"
        fillOpacity="0.12"
        stroke="var(--accent-ink)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="17" cy="17" r="5.2" stroke="var(--accent-ink)" strokeWidth="2.2" />
      <path
        d="M21 21L25 25"
        stroke="var(--signal-safe)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
