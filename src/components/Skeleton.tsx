// Placeholder blocks that match the final layout, so nothing jumps on load.
export function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`skeleton block ${className}`} />;
}

/** Wrap a skeleton layout: announces loading once, hides the blocks from AT. */
export function Loading({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div aria-busy="true" className={className}>
      <span role="status" className="sr-only">
        Loading {label}…
      </span>
      {children}
    </div>
  );
}
