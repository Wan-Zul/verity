export function SourceChip({ label }: { label: string }) {
  return (
    <span
      className="chip chip-teal"
      title={`From your profile: ${label}`}
      aria-label={`Source: ${label}`}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M9 12l2 2 4-4"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
      </svg>
      {label}
    </span>
  );
}
