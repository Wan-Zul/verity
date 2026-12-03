// The Verity V-check mark. The navy stroke follows currentColor (so it turns
// light in dark mode); the gold swoosh stays gold. Paths shared with public/brand/*.svg.
export const LOGO_NAVY_PATH =
  "M3 6.5h6.6l8.3 18.2c-.5 2-1.9 3-3.7 2.8-.7-.1-1.2-.5-1.6-1.2Z";
export const LOGO_GOLD_PATHS = [
  "M15.2 18.6 20.6 10.4c.9-1.3 2-1.9 3.6-1.9h1.5l-8.9 12.8Z",
  "M17.9 25.4c1.2-1 2-2.4 2.8-3.9L27.2 10C28.4 7.8 29.8 6 31.5 4.6c-2.6.7-4.6 2.3-6.3 4.6l-7.6 11.3Z",
];

export function Logo({
  wordmark = true,
  size = 28,
  className = "",
}: {
  wordmark?: boolean;
  size?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 text-foreground ${className}`}>
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
        <path d={LOGO_NAVY_PATH} fill="currentColor" />
        {LOGO_GOLD_PATHS.map((d) => (
          <path key={d} d={d} fill="rgb(var(--accent-rgb))" />
        ))}
      </svg>
      {wordmark && (
        <span className="text-[1.05rem] font-semibold uppercase tracking-[0.28em]">Verity</span>
      )}
    </span>
  );
}
