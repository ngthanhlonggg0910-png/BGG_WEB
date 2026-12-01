export default function SampleMeasurementActionBar({ actions }) {
  return (
    <section className="rounded-xl border border-egmf-primary-border bg-egmf-primary-soft/40 p-2.5 sm:p-3">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {actions.map(({ label, icon: Icon, className, onClick }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-egmf-primary/30 ${className}`}
          >
            <Icon size={17} strokeWidth={2} className="shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
