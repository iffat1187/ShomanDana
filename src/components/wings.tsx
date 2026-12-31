/** The mark: two equal wings with a petal between them. */
export function WingMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 38 30" className={className} aria-hidden focusable="false">
      <path d="M18 28C7 27 1 19 1 6c8 1 16 8 17 22Z" fill="#6fc0a6" /><path d="M20 28c11-1 17-9 17-22-8 1-16 8-17 22Z" fill="#f6a493" /><path d="M19 27c-5-7-5-17 0-25 5 8 5 18 0 25Z" fill="#f7c95c" />
    </svg>
  );
}
