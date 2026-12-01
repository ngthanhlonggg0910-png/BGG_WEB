import {
  formatMeasurement,
  getThongSoBySize,
} from "../../utils/sampleMeasurement.utils";

export default function SampleMeasurementCard({
  item,
  index,
  qaValue,
  vuotDungSai,
  thieuGiaTri,
  onQaChange,
  onQaKeyDown,
  onQaInputRef,
}) {
  const itemId = item.Id ?? item.DetailsId;

  return (
    <div
      className={`rounded-xl border p-3.5 shadow-egmf-card transition-colors ${
        vuotDungSai
          ? "border-rose-300 bg-rose-50/50"
          : thieuGiaTri
            ? "border-amber-300 bg-amber-50/60"
            : "border-egmf-border bg-white"
      }`}
    >
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-flex rounded-md bg-egmf-primary-soft px-2 py-0.5 text-[11px] font-bold text-egmf-primary">
            {item.MaViTri || "—"}
          </span>
          <h3 className="m-0 mt-1.5 break-words text-sm font-bold leading-5 text-egmf-ink">
            {item.MoTaViTri || "Chưa có mô tả vị trí"}
          </h3>
        </div>
        <span className="max-w-[45%] shrink-0 truncate rounded-md border border-egmf-border bg-egmf-surface-subtle px-2 py-1 text-[10px] font-medium text-egmf-muted">
          {item.MoTaMucDo || item.MaMucDoQuanTrong || "Bình thường"}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 divide-x divide-egmf-border rounded-lg border border-egmf-border bg-egmf-surface-subtle">
        <div className="min-w-0 px-3 py-2">
          <span className="block text-[10px] font-medium uppercase tracking-wide text-egmf-muted">
            Thông số chuẩn
          </span>
          <span className="mt-0.5 block truncate text-base font-bold tabular-nums text-egmf-ink">
            {formatMeasurement(getThongSoBySize(item))}
          </span>
        </div>
        <div className="min-w-0 px-3 py-2">
          <span className="block text-[10px] font-medium uppercase tracking-wide text-egmf-muted">
            Dung sai
          </span>
          <span className="mt-0.5 block truncate text-sm font-semibold tabular-nums text-egmf-ink">
            -{formatMeasurement(item.DungSizeAm, false)} / +
            {formatMeasurement(item.DungSizeDuong, false)}
          </span>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-egmf-primary-border bg-egmf-primary-soft/40 p-2.5">
        <label
          htmlFor={`qa-${itemId}`}
          className="mb-2 flex items-center justify-between text-xs font-bold text-egmf-primary"
        >
          <span>QA Mẫu</span>
          <span className="font-normal text-egmf-muted">Size {item.Size || "—"}</span>
        </label>
        <input
          id={`qa-${itemId}`}
          type="number"
          inputMode="decimal"
          step="any"
          defaultValue={qaValue?.QaValue ?? ""}
          placeholder="Nhập giá trị đo"
          aria-label={`QA mẫu: ${item.MoTaViTri || item.MaViTri || index + 1}`}
          className={`h-12 w-full rounded-lg border px-3 text-center text-xl font-bold tabular-nums outline-none transition placeholder:text-base placeholder:font-normal placeholder:text-egmf-muted ${
            vuotDungSai
              ? "border-rose-500 bg-rose-50 text-rose-700 focus:border-rose-600 focus:ring-2 focus:ring-rose-100"
              : thieuGiaTri
                ? "border-amber-400 bg-white text-egmf-ink focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                : "border-egmf-primary-border bg-white text-egmf-ink shadow-sm focus:border-egmf-primary focus:ring-2 focus:ring-egmf-primary/15"
          }`}
          onChange={(event) => onQaChange(event, item)}
          onKeyDown={(event) => onQaKeyDown(event, item, index)}
          ref={(element) => {
            onQaInputRef(item.DetailsId, element);
          }}
        />
      </div>
    </div>
  );
}
