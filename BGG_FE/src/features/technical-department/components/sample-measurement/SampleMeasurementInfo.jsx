import { ClipboardList } from "lucide-react";

export default function SampleMeasurementInfo({ details }) {
  return (
    <section className="rounded-lg border border-egmf-border bg-egmf-surface-raised">
      <div className="flex flex-col gap-3 px-3 py-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <ClipboardList
            size={18}
            className="shrink-0 text-egmf-primary"
          />
          <h2 className="m-0 text-sm font-bold text-egmf-ink">
            Đo thông số QA
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-x-5 gap-y-2 rounded-xl border border-egmf-border px-3.5 py-3 sm:max-w-xl">
          {details.map(({ label, value }, index) => (
            <InfoItem
              key={label}
              label={label}
              value={value}
              alignRight={index % 2 === 1}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function InfoItem({ label, value, alignRight }) {
  return (
    <div className={`min-w-0 ${alignRight ? "text-right" : "text-left"}`}>
      <p className="m-0 text-xs font-semibold text-egmf-muted">{label}</p>
      <p
        className="m-0 mt-0.5 truncate text-sm font-bold text-egmf-ink"
        title={value ?? "—"}
      >
        {value ?? "—"}
      </p>
    </div>
  );
}
