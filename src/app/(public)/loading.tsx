export default function PublicLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
    >
      <div className="space-y-8 animate-pulse">
        <div className="space-y-3 border-b border-[var(--hairline)] pb-8">
          <div className="h-10 w-64 max-w-full rounded-xl bg-[var(--ink-2)]" />
          <div className="h-4 w-96 max-w-full rounded-lg bg-[var(--ink-2)]" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="aspect-[4/3] rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
