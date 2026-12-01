import {
  Barcode,
  CalendarDays,
  ClipboardCheck,
  Hash,
  LoaderCircle,
  Package,
  Palette,
  Ruler,
  Shirt,
  Tags,
  UserRound,
  Users,
} from "lucide-react";

import { formatDateTime } from "../../../../shared/utils/formatDateTime";

export default function SampleInfoCard({
  sample,
  loading = false,
  inspectionType,
  fallbackBarcode,
}) {
  const sampleData = sample ?? {};
  const barcode = valueOf(sampleData.BarcodeMau) || fallbackBarcode;
  const normalizedInspectionType = String(inspectionType ?? "")
    .trim()
    .toUpperCase();
  const activeStatus =
    normalizedInspectionType === "QA"
      ? valueOf(sampleData.TrangThai)
      : valueOf(sampleData.TrangThaiAutonomy);
  const sewingStaff = ["NV1", "NV2", "NV3", "NV4", "NV5"]
    .map((key) => ({ key, name: valueOf(sampleData[key]) }))
    .filter((staff) => staff.name);

  if (!barcode && !loading) return null;

  return (
    <section className="mb-3 overflow-hidden rounded-2xl border border-egmf-border bg-white shadow-egmf-card sm:mb-4">
      <header className="flex items-center justify-between gap-3 border-b border-egmf-border-subtle bg-gradient-to-r from-egmf-primary-soft via-white to-white px-3.5 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-egmf-primary shadow-sm ring-1 ring-egmf-primary/10">
            <Package size={18} strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="m-0 text-[10px] font-bold uppercase tracking-[0.08em] text-egmf-primary">
              Thông tin mẫu
            </p>
            <h2 className="m-0 text-sm font-extrabold text-egmf-ink">
              Mẫu đang kiểm
            </h2>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {normalizedInspectionType && (
            <span className="hidden rounded-md border border-egmf-primary-border-soft bg-white px-2 py-1 text-[10px] font-extrabold text-egmf-primary sm:inline">
              {normalizedInspectionType}
            </span>
          )}
          {activeStatus && <StatusBadge status={activeStatus} />}
        </div>
      </header>

      {loading ? (
        <div className="flex min-h-24 items-center justify-center gap-2 px-4 py-5 text-sm font-semibold text-egmf-muted">
          <LoaderCircle size={18} className="animate-spin text-egmf-primary" />
          Đang tải thông tin mẫu...
        </div>
      ) : (
        <div className="space-y-2.5 p-3 sm:p-3.5">
          <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-egmf-primary-border-soft bg-egmf-primary-soft/60 px-3 py-2">
            <Barcode size={18} className="shrink-0 text-egmf-primary" />
            <div className="min-w-0 flex-1">
              <p className="m-0 text-[10px] font-bold uppercase tracking-wide text-egmf-muted">
                Barcode mẫu
              </p>
              <p className="m-0 truncate text-sm font-extrabold text-egmf-ink">
                {barcode || "—"}
              </p>
            </div>
            {valueOf(sampleData.IdMaster) && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-egmf-border bg-white px-2 py-1 text-xs font-extrabold text-egmf-ink-secondary">
                <Hash size={13} />
                {valueOf(sampleData.IdMaster)}
              </span>
            )}
          </div>

          <section className="rounded-xl border border-egmf-border-subtle bg-egmf-surface-subtle/60 p-2.5 sm:p-3">
            <SectionTitle icon={Shirt} title="Sản phẩm" />
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-4 sm:gap-x-4">
              <InfoItem label="Mã hàng" value={sampleData.MaHang} />
              <InfoItem icon={Tags} label="Khách hàng" value={sampleData.MaKhachHang} />
              <InfoItem label="Mùa" value={sampleData.Mua} />
              <InfoItem icon={Palette} label="Màu" value={sampleData.Color ?? sampleData.Mau} />
              <InfoItem icon={Ruler} label="Size" value={sampleData.Size} />
              <InfoItem label="Loại mẫu" value={sampleData.LoaiMau} />
              <InfoItem label="SL mẫu" value={sampleData.SLMau} />
            </dl>
          </section>

          <div className="grid gap-2.5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
            <section className="rounded-xl border border-egmf-border-subtle bg-white p-2.5 sm:p-3">
              <SectionTitle icon={ClipboardCheck} title="Kiểm mẫu" />
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-3 sm:gap-x-4">
                <InfoItem label="Loại kiểm" value={sampleData.LoaiKiem} />
                <InfoItem
                  icon={UserRound}
                  label="Người kiểm"
                  value={sampleData.NguoiKiemMau}
                />
                <InfoItem
                  icon={CalendarDays}
                  label="Ngày kiểm"
                  value={formatDate(sampleData.NgayKiemMau)}
                  className="col-span-2 sm:col-span-1"
                />
              </dl>
            </section>

            <section className="rounded-xl border border-egmf-border-subtle bg-white p-2.5 sm:p-3">
              <SectionTitle icon={ClipboardCheck} title="Trạng thái" />
              <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-1 xl:grid-cols-2">
                <StatusTile label="QA" status={sampleData.TrangThai} />
                <StatusTile label="Autonomy" status={sampleData.TrangThaiAutonomy} />
              </div>
            </section>
          </div>

          <section className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-egmf-border-subtle bg-white px-2.5 py-2 sm:px-3">
            <div className="flex items-center gap-1.5">
              <span className="grid size-6 place-items-center rounded-lg bg-egmf-primary-soft text-egmf-primary">
                <Users size={14} strokeWidth={2.25} />
              </span>
              <span className="text-xs font-extrabold text-egmf-ink">Người may</span>
            </div>
            {sewingStaff.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {sewingStaff.map((staff) => (
                  <span
                    key={staff.key}
                    className="inline-flex items-center gap-1 rounded-md bg-egmf-primary-soft px-2 py-1 text-[11px] font-bold text-egmf-primary"
                  >
                    <span className="text-[9px] font-extrabold text-egmf-muted">
                      {staff.key}
                    </span>
                    {staff.name}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-xs font-medium text-egmf-muted">
                Chưa có dữ liệu
              </span>
            )}
          </section>
        </div>
      )}
    </section>
  );
}

function SectionTitle({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon size={14} strokeWidth={2.3} className="text-egmf-primary" />
      <h3 className="m-0 text-xs font-extrabold text-egmf-ink">{title}</h3>
    </div>
  );
}

function InfoItem({ icon: Icon, label, value, className = "" }) {
  const displayValue = valueOf(value);
  if (!displayValue) return null;

  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-egmf-muted">
        {Icon && <Icon size={11} className="shrink-0" />}
        {label}
      </dt>
      <dd className="m-0 truncate text-xs font-bold leading-5 text-egmf-ink-secondary" title={displayValue}>
        {displayValue}
      </dd>
    </div>
  );
}

function StatusTile({ label, status }) {
  const displayStatus = valueOf(status);

  return (
    <div className={`rounded-lg border px-2 py-1.5 ${statusClass(displayStatus)}`}>
      <p className="m-0 text-[9px] font-bold uppercase tracking-wide opacity-75">
        {label}
      </p>
      <p className="m-0 truncate text-[11px] font-extrabold" title={displayStatus}>
        {displayStatus || "Chưa có"}
      </p>
    </div>
  );
}

function StatusBadge({ status }) {
  return (
    <span className={`rounded-md border px-2 py-1 text-[10px] font-extrabold ${statusClass(status)}`}>
      {status}
    </span>
  );
}

function valueOf(value) {
  if (value === null || value === undefined || String(value).trim() === "") {
    return "";
  }

  return String(value);
}

function formatDate(value) {
  if (!value) return "";

  try {
    return formatDateTime(value);
  } catch {
    return valueOf(value);
  }
}

function statusClass(status) {
  const value = String(status ?? "").toLocaleUpperCase("vi");

  if (value.includes("LỖI")) return "border-rose-200 bg-rose-50 text-rose-700";
  if (value.includes("SỬA") || value.includes("CHỜ")) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }
  if (value.includes("ĐẠT") || value.includes("HOÀN THÀNH")) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  return "border-slate-200 bg-slate-50 text-slate-600";
}
