import { useCallback, useEffect, useMemo, useState } from "react";
import { Modal } from "antd";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Edit3,
  ListChecks,
  Loader2,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import {
  createAccessoryDefectCatalog,
  deleteAccessoryDefectCatalog,
  getAllAccessoryDefectsCatalog,
  updateAccessoryDefectCatalog,
} from "../api/accessoryInspectionApi";
import {
  showErrorToast,
  showSuccessToast,
} from "../../../shared/components/ui/CustomToast";

function suggestNextDefectCode(list) {
  let maxNum = 0;
  let padLen = 3;
  for (const item of list) {
    const match = String(item?.MaLoi || "")
      .trim()
      .toUpperCase()
      .match(/^PL0*(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
        const rawDigits = String(item.MaLoi).trim().slice(2);
        padLen = Math.max(3, rawDigits.length);
      }
    }
  }
  return `PL${String(maxNum + 1).padStart(padLen, "0")}`;
}

function getSeverityBadges(item) {
  const badges = [];
  if (item?.NghiemTrong) {
    badges.push({
      key: "NghiemTrong",
      label: "Nghiêm trọng",
      cls: "border-red-200 bg-red-50 text-red-700",
    });
  }
  if (item?.Nang) {
    badges.push({
      key: "Nang",
      label: "Nặng",
      cls: "border-orange-200 bg-orange-50 text-orange-700",
    });
  }
  if (item?.Nhe) {
    badges.push({
      key: "Nhe",
      label: "Nhẹ",
      cls: "border-amber-200 bg-amber-50 text-amber-700",
    });
  }
  return badges;
}

const EMPTY_FORM = {
  Id: null,
  MaLoi: "",
  TenLoi: "",
  TenLoiEN: "",
  severity: "Nhe", // "Nhe" | "Nang" | "NghiemTrong" | "NONE"
  IsActive: true,
};

function itemToForm(item) {
  let severity = "NONE";
  if (item?.NghiemTrong) severity = "NghiemTrong";
  else if (item?.Nang) severity = "Nang";
  else if (item?.Nhe) severity = "Nhe";

  return {
    Id: Number(item.Id),
    MaLoi: String(item.MaLoi || ""),
    TenLoi: String(item.TenLoi || ""),
    TenLoiEN: String(item.TenLoiEN || ""),
    severity,
    IsActive: item.IsActive !== false,
  };
}

export default function AccessoryDefectCatalogPanel({
  onCatalogChanged,
  compact = false,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // "ALL" | "ACTIVE" | "INACTIVE"

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAllAccessoryDefectsCatalog();
      if (res?.success) {
        setItems(Array.isArray(res.data) ? res.data : []);
      } else {
        showErrorToast(res?.message || "Không thể tải danh mục lỗi phụ liệu");
      }
    } catch (err) {
      console.error("Lỗi tải danh mục lỗi phụ liệu:", err);
      showErrorToast(
        err?.response?.data?.message ||
          err?.message ||
          "Không thể tải danh mục lỗi phụ liệu",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog]);

  const activeCount = useMemo(
    () => items.filter((i) => i.IsActive !== false).length,
    [items],
  );
  const inactiveCount = items.length - activeCount;

  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return items.filter((item) => {
      const active = item.IsActive !== false;
      if (statusFilter === "ACTIVE" && !active) return false;
      if (statusFilter === "INACTIVE" && active) return false;
      if (!q) return true;
      return [item.MaLoi, item.TenLoi, item.TenLoiEN]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [items, keyword, statusFilter]);

  const handleOpenCreate = () => {
    setForm({
      ...EMPTY_FORM,
      MaLoi: suggestNextDefectCode(items),
      severity: "Nhe",
      IsActive: true,
    });
    setFormOpen(true);
  };

  const handleOpenEdit = (item) => {
    setForm(itemToForm(item));
    setFormOpen(true);
  };

  const handleSaveForm = async (e) => {
    e?.preventDefault();
    if (saving) return;

    const maLoi = form.MaLoi.trim();
    const tenLoi = form.TenLoi.trim();
    const tenLoiEN = form.TenLoiEN.trim();

    if (!maLoi) {
      showErrorToast("Vui lòng nhập Mã lỗi (VD: PL002)");
      return;
    }
    if (!tenLoi) {
      showErrorToast("Vui lòng nhập Tên lỗi phụ liệu");
      return;
    }

    const payload = {
      Id: form.Id,
      MaLoi: maLoi,
      TenLoi: tenLoi,
      TenLoiEN: tenLoiEN || null,
      Nhe: form.severity === "Nhe",
      Nang: form.severity === "Nang",
      NghiemTrong: form.severity === "NghiemTrong",
      IsActive: Boolean(form.IsActive),
    };

    setSaving(true);
    try {
      const res = form.Id
        ? await updateAccessoryDefectCatalog(payload)
        : await createAccessoryDefectCatalog(payload);

      if (!res?.success) {
        showErrorToast(res?.message || "Lưu danh mục lỗi thất bại");
        return;
      }

      showSuccessToast(
        res.message ||
          (form.Id ? "Cập nhật mã lỗi thành công" : "Thêm mã lỗi thành công"),
      );
      setFormOpen(false);
      await fetchCatalog();
      onCatalogChanged?.();
    } catch (err) {
      console.error("Lỗi lưu danh mục lỗi phụ liệu:", err);
      showErrorToast(
        err?.response?.data?.message ||
          err?.message ||
          "Có lỗi xảy ra khi lưu mã lỗi",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleActive = async (item) => {
    if (togglingId) return;
    setTogglingId(item.Id);
    try {
      const nextActive = item.IsActive === false;
      const res = await updateAccessoryDefectCatalog({
        Id: item.Id,
        MaLoi: item.MaLoi,
        TenLoi: item.TenLoi,
        TenLoiEN: item.TenLoiEN || null,
        Nhe: Boolean(item.Nhe),
        Nang: Boolean(item.Nang),
        NghiemTrong: Boolean(item.NghiemTrong),
        IsActive: nextActive,
      });

      if (res?.success) {
        showSuccessToast(
          nextActive
            ? `Đã bật sử dụng mã lỗi [${item.MaLoi}]`
            : `Đã ngừng sử dụng mã lỗi [${item.MaLoi}]`,
        );
        await fetchCatalog();
        onCatalogChanged?.();
      } else {
        showErrorToast(res?.message || "Đổi trạng thái thất bại");
      }
    } catch (err) {
      showErrorToast(
        err?.response?.data?.message ||
          err?.message ||
          "Không thể đổi trạng thái mã lỗi",
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await deleteAccessoryDefectCatalog(deleteTarget.Id);
      if (!res?.success) {
        showErrorToast(res?.message || "Xóa mã lỗi thất bại");
        return;
      }
      showSuccessToast(res.message || "Đã xóa mã lỗi thành công");
      setDeleteTarget(null);
      await fetchCatalog();
      onCatalogChanged?.();
    } catch (err) {
      showErrorToast(
        err?.response?.data?.message ||
          err?.message ||
          "Không thể xóa mã lỗi này",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* THỐNG KÊ & NÚT THÊM MỚI */}
      <section className="rounded-2xl border border-egmf-border bg-white p-4 shadow-egmf-card sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-egmf-primary-soft text-egmf-primary">
              <ListChecks size={22} strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="m-0 text-base font-extrabold text-egmf-ink sm:text-lg">
                Danh mục lỗi phụ liệu
              </h2>
              <p className="m-0 mt-0.5 text-xs text-egmf-muted">
                Tổng {items.length} mã ·{" "}
                <strong className="text-emerald-700">
                  {activeCount} đang dùng
                </strong>
                {inactiveCount > 0 && ` · ${inactiveCount} ngừng dùng`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={fetchCatalog}
              aria-label="Làm mới danh mục"
              className="grid size-11 shrink-0 touch-manipulation place-items-center rounded-xl border border-egmf-border bg-white text-egmf-ink-secondary transition hover:border-egmf-primary hover:text-egmf-primary active:scale-95 disabled:opacity-50"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex min-h-11 flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-egmf-primary px-4 text-sm font-extrabold text-white shadow-egmf-primary-compact transition hover:bg-egmf-primary-strong active:scale-[0.98] sm:flex-initial"
            >
              <Plus size={18} strokeWidth={2.6} />
              <span>Thêm mã lỗi</span>
            </button>
          </div>
        </div>

        {/* TÌM KIẾM & LỌC TRẠNG THÁI */}
        <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-egmf-border bg-slate-50/70 px-3 transition focus-within:border-egmf-primary focus-within:bg-white focus-within:ring-4 focus-within:ring-egmf-primary/10">
            <Search size={17} className="shrink-0 text-egmf-primary" />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm mã lỗi, tên lỗi tiếng Việt / tiếng Anh..."
              className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium text-egmf-ink outline-none placeholder:text-egmf-placeholder [&::-webkit-search-cancel-button]:hidden"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword("")}
                aria-label="Xóa tìm kiếm"
                className="grid size-7 place-items-center rounded-full bg-slate-200/80 text-slate-600 hover:bg-slate-300"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
            {[
              { key: "ALL", label: `Tất cả (${items.length})` },
              { key: "ACTIVE", label: `Đang dùng (${activeCount})` },
              { key: "INACTIVE", label: `Ngừng (${inactiveCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`min-h-9 rounded-lg px-2.5 text-xs font-extrabold transition ${
                  statusFilter === tab.key
                    ? "bg-white text-egmf-primary shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* DANH SÁCH MÃ LỖI */}
      <section className="overflow-hidden rounded-2xl border border-egmf-border bg-white shadow-egmf-card">
        {loading ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-egmf-muted">
            <Loader2 size={28} className="animate-spin text-egmf-primary" />
            <p className="m-0 text-sm font-semibold">
              Đang tải danh mục lỗi phụ liệu...
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 px-4 py-10 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-egmf-primary-soft text-egmf-primary">
              <AlertCircle size={27} />
            </span>
            <div>
              <p className="m-0 text-base font-bold text-egmf-ink">
                {keyword || statusFilter !== "ALL"
                  ? "Không tìm thấy mã lỗi phù hợp"
                  : "Chưa có mã lỗi phụ liệu nào"}
              </p>
              <p className="m-0 mt-1 text-xs text-egmf-muted">
                Nhấn <strong>Thêm mã lỗi</strong> để bổ sung lỗi mới cho bộ phận
                kiểm phụ liệu.
              </p>
            </div>
          </div>
        ) : (
          <div
            className={
              compact
                ? "divide-y divide-egmf-border-subtle"
                : "divide-y divide-egmf-border-subtle"
            }
          >
            {filteredItems.map((item) => {
              const isActive = item.IsActive !== false;
              const badges = getSeverityBadges(item);
              const usageCount = Number(item.SoLanSuDung || 0);

              return (
                <article
                  key={item.Id ?? item.MaLoi}
                  className={`flex flex-col gap-3 px-4 py-3.5 transition sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                    isActive ? "bg-white hover:bg-slate-50/70" : "bg-slate-50/80"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-lg px-2 py-0.5 font-mono text-xs font-extrabold ${
                          isActive
                            ? "bg-egmf-primary-soft text-egmf-primary-strong"
                            : "bg-slate-200 text-slate-600 line-through"
                        }`}
                      >
                        {item.MaLoi}
                      </span>

                      {badges.map((b) => (
                        <span
                          key={b.key}
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-extrabold ${b.cls}`}
                        >
                          {b.label}
                        </span>
                      ))}

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {isActive ? "Đang dùng" : "Ngừng dùng"}
                      </span>

                      {usageCount > 0 && (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                          Đã khai báo: {usageCount} lần
                        </span>
                      )}
                    </div>

                    <p
                      className={`m-0 mt-1.5 break-words text-sm font-extrabold sm:text-[15px] ${
                        isActive ? "text-egmf-ink" : "text-slate-500"
                      }`}
                    >
                      {item.TenLoi}
                    </p>

                    {item.TenLoiEN && (
                      <p className="m-0 mt-0.5 text-xs font-medium text-egmf-muted">
                        EN: {item.TenLoiEN}
                      </p>
                    )}
                  </div>

                  {/* NÚT THAO TÁC */}
                  <div className="flex shrink-0 items-center justify-end gap-1.5">
                    <button
                      type="button"
                      disabled={togglingId === item.Id}
                      onClick={() => handleQuickToggleActive(item)}
                      title={isActive ? "Ngừng sử dụng" : "Kích hoạt lại"}
                      className={`inline-flex min-h-9 touch-manipulation items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition active:scale-95 disabled:opacity-50 ${
                        isActive
                          ? "border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      {togglingId === item.Id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Power size={14} />
                      )}
                      <span>{isActive ? "Tắt" : "Bật"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEdit(item)}
                      className="inline-flex min-h-9 touch-manipulation items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-extrabold text-blue-700 transition hover:bg-blue-100 active:scale-95"
                    >
                      <Edit3 size={14} />
                      <span>Sửa</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="inline-flex min-h-9 touch-manipulation items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-extrabold text-rose-600 transition hover:bg-rose-100 active:scale-95"
                    >
                      <Trash2 size={14} />
                      <span>Xóa</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* MODAL THÊM / SỬA MÃ LỖI */}
      <Modal
        open={formOpen}
        onCancel={() => !saving && setFormOpen(false)}
        footer={null}
        closeIcon={null}
        centered
        width="min(500px, calc(100vw - 24px))"
        styles={{
          content: { overflow: "hidden", padding: 0, borderRadius: 20 },
          body: { padding: 0 },
        }}
      >
        <form onSubmit={handleSaveForm}>
          <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="grid size-10 place-items-center rounded-xl bg-egmf-primary-soft text-egmf-primary">
                {form.Id ? <Edit3 size={19} /> : <Plus size={20} />}
              </span>
              <div>
                <h3 className="m-0 text-base font-extrabold text-slate-900">
                  {form.Id
                    ? "Cập nhật mã lỗi phụ liệu"
                    : "Thêm mã lỗi phụ liệu mới"}
                </h3>
                <p className="m-0 mt-0.5 text-xs text-slate-500">
                  Lưu trực tiếp vào danh mục chuẩn Lib_DSLoi_PhuLieu
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => setFormOpen(false)}
              aria-label="Đóng"
              className="grid size-9 place-items-center rounded-xl bg-white text-slate-500 hover:bg-slate-200"
            >
              <X size={18} />
            </button>
          </header>

          <div className="space-y-4 p-5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[150px_minmax(0,1fr)]">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                  Mã lỗi <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={form.MaLoi}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      MaLoi: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="VD: PL002"
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm font-extrabold text-slate-900 outline-none transition focus:border-egmf-primary focus:ring-4 focus:ring-egmf-primary/15"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                  Tên lỗi (Tiếng Việt) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={form.TenLoi}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, TenLoi: e.target.value }))
                  }
                  placeholder="VD: Gãy cúc / Tróc xi / Sai kích thước..."
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none transition focus:border-egmf-primary focus:ring-4 focus:ring-egmf-primary/15"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                Tên lỗi (Tiếng Anh - tùy chọn)
              </label>
              <input
                type="text"
                maxLength={500}
                value={form.TenLoiEN}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, TenLoiEN: e.target.value }))
                }
                placeholder="VD: Broken button / Peeling plating / Wrong size..."
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 outline-none transition focus:border-egmf-primary focus:ring-4 focus:ring-egmf-primary/15"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                Mức độ lỗi mặc định
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {[
                  {
                    key: "Nhe",
                    label: "Nhẹ",
                    activeCls: "border-amber-500 bg-amber-500 text-white",
                    idleCls: "border-amber-200 bg-amber-50/70 text-amber-800",
                  },
                  {
                    key: "Nang",
                    label: "Nặng",
                    activeCls: "border-orange-600 bg-orange-600 text-white",
                    idleCls:
                      "border-orange-200 bg-orange-50/70 text-orange-800",
                  },
                  {
                    key: "NghiemTrong",
                    label: "Nghiêm trọng",
                    activeCls: "border-red-600 bg-red-600 text-white",
                    idleCls: "border-red-200 bg-red-50/70 text-red-800",
                  },
                ].map((opt) => {
                  const selected = form.severity === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          severity: prev.severity === opt.key ? "NONE" : opt.key,
                        }))
                      }
                      className={`min-h-11 touch-manipulation rounded-xl border-2 px-2 text-xs font-extrabold transition active:scale-95 sm:text-sm ${
                        selected ? opt.activeCls : opt.idleCls
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
              <div>
                <span className="block text-sm font-bold text-slate-800">
                  Hiển thị khi kiểm phụ liệu
                </span>
                <span className="block text-xs text-slate-500">
                  Tắt nếu muốn tạm ẩn mã lỗi này khỏi danh sách chọn lỗi
                </span>
              </div>
              <input
                type="checkbox"
                checked={form.IsActive}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, IsActive: e.target.checked }))
                }
                className="size-5 accent-blue-600"
              />
            </label>
          </div>

          <footer className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => setFormOpen(false)}
              className="min-h-11 rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-egmf-primary px-5 text-sm font-extrabold text-white shadow-egmf-primary-compact hover:bg-egmf-primary-strong active:scale-[0.98] disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Check size={17} strokeWidth={2.6} />
                  <span>{form.Id ? "Lưu thay đổi" : "Thêm mã lỗi"}</span>
                </>
              )}
            </button>
          </footer>
        </form>
      </Modal>

      {/* MODAL XÁC NHẬN XÓA */}
      <Modal
        open={Boolean(deleteTarget)}
        onCancel={() => !deleting && setDeleteTarget(null)}
        footer={null}
        centered
        width="min(420px, calc(100vw - 24px))"
        styles={{
          content: { borderRadius: 20, padding: 20 },
          body: { padding: 0 },
        }}
      >
        {deleteTarget && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-600">
                <AlertTriangle size={22} />
              </span>
              <div>
                <h3 className="m-0 text-base font-extrabold text-slate-900">
                  Xóa mã lỗi [{deleteTarget.MaLoi}]?
                </h3>
                <p className="m-0 mt-1 text-xs leading-5 text-slate-600">
                  {Number(deleteTarget.SoLanSuDung || 0) > 0
                    ? `Mã lỗi này đã được sử dụng ${deleteTarget.SoLanSuDung} lần trên phiếu kiểm nên hệ thống sẽ chuyển sang trạng thái "Ngừng sử dụng" để bảo toàn lịch sử.`
                    : "Mã lỗi này chưa phát sinh dữ liệu kiểm và sẽ được xóa vĩnh viễn khỏi danh mục."}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm">
              <span className="font-mono text-xs font-extrabold text-egmf-primary">
                {deleteTarget.MaLoi}
              </span>
              <p className="m-0 mt-0.5 font-bold text-slate-900">
                {deleteTarget.TenLoi}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-sm font-extrabold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deleting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : Number(deleteTarget.SoLanSuDung || 0) > 0 ? (
                  <CheckCircle2 size={16} />
                ) : (
                  <Trash2 size={16} />
                )}
                <span>
                  {Number(deleteTarget.SoLanSuDung || 0) > 0
                    ? "Ngừng sử dụng"
                    : "Xóa mã lỗi"}
                </span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
