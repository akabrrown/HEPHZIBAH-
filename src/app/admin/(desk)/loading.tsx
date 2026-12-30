export default function AdminLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading admin workspace"
      className="space-y-6 animate-pulse"
    >
      <div className="h-9 w-56 rounded-xl bg-[var(--ink-2)]" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)]"
          />
        ))}
      </div>
      <div className="h-64 rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)]" />
    </div>
  );
}
