/** The app's mark: two bars, the shorter one today and the taller one projected. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect width="24" height="24" rx="6" fill="var(--primary)" />
      <rect x="6.5" y="11" width="4" height="7" rx="1" fill="#ffffff" fillOpacity="0.55" />
      <rect x="13.5" y="6" width="4" height="12" rx="1" fill="#ffffff" />
    </svg>
  );
}
