/** The mark: a shapla whose petals are two equal wings. */
export function WingMark({ className }: { className?: string }) {
  const wing = "M31 52C17 50 6 40 4 22c8 7 14 9 20 9-6-5-9-11-10-19 10 9 17 22 17 40z";
  return (
    <svg viewBox="0 0 64 60" className={className} aria-hidden focusable="false">
      <path d={wing} fill="var(--color-teal)" /><path d={wing} fill="#EDAA42" transform="matrix(-1 0 0 1 64 0)" />
    </svg>
  );
}
