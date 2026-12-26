import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Square,
  X,
} from "lucide-react";

import { getAccessoryManageList } from "../api/accessoryInspectionApi";
import { showErrorToast } from "../../../shared/components/ui/CustomToast";
import { formatDateTime } from "../../../shared/utils/formatDateTime";

function toIsoDate(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getPresetDates(days) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - days);
  return {
    tuNgay: toIsoDate(start),
    denNgay: toIsoDate(end),
  };
}

function getSlipStatusBadge(trangThai) {
  switch (String(trangThai || "").trim().toUpperCase()) {
    case "DAXACNHAN":
      return {
        label: "Đã xác nhận",
        cls: "border-emerald-200 bg-emerald-50 text-emerald-700",
      };
    case "CHOKIEM":
      return {
        label: "Chờ kiểm",
        cls: "border-amber-200 bg-amber-50 text-amber-700",
      };
    case "MOITAO":
      return {
        label: "Mới tạo",
        cls: "border-blue-200 bg-blue-50 text-blue-700",
      };
    default:
      return {
        label: trangThai || "—",
        cls: "border-slate-200 bg-slate-100 text-slate-600",
      };
  }
}

export default function AccessoryInspectionManagementPanel({ onOpenReport }) {
  const navigate = useNavigate();

  const [filters, setFilters] = useState({
    tuNgay: "",
    denNgay: "",
    maPhieu: "",
    maHang: "",
    khachHang: "",
    inspectionStatus: "ALL",
  });
  const [quickKeyword, setQuickKeyword] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const loadList = useCallback(async (override) => {
    const active = override ?? filters;
    setLoading(true);
    try {
      const res = await getAccessoryManageList(active);
      if (!res?.success) {
        throw new Error(
          res?.message || "Không tải được danh sách phiếu kiểm phụ liệu.",
        );
      }
      const list = Array.isArray(res.data) ? res.data : [];
      setItems(list);
      if (
        res.meta?.tuNgay &&
        res.meta?.denNgay &&
        (!active.tuNgay || !active.denNgay)
      ) {
        setFilters((prev) => ({
          ...prev,
          tuNgay: prev.tuNgay || res.meta.tuNgay,
          denNgay: prev.denNgay || res.meta.denNgay,
        }));
      }
      setSelectedIds((prev) =>
        prev.filter((id) => list.some((r) => Number(r.PGDId) === id)),
      );
    } catch (err) {
      console.error("Lỗi tải danh sách kiểm phụ liệu:", err);
      showErrorToast(
        err?.message || "Không thể tải danh sách phiếu kiểm phụ liệu.",
      );
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadList({
      tuNgay: "",
      denNgay: "",
      maPhieu: "",
      maHang: "",
      khachHang: "",
      inspectionStatus: "ALL",
    });
  }, [loadList]);

  const filteredItems = useMemo(() => {
    const q = quickKeyword.trim().toLowerCase();
    if (!q) return items;
    return items.filter((r) =>
      [
        r.MaPhieu,
        r.MaHang,
        r.TenKhachHang,
        r.TenNganKH,
        r.DanhSachPO,
        r.TenNguoiGiamDinh,
        r.TenNguoiTao,
      ].some((v) => String(v ?? "").toLowerCase().includes(q)),
    );
  }, [items, quickKeyword]);

  const stats = useMemo(() => {
    let totalItems = 0;
    let withDefects = 0;
    let withWaiting = 0;
    for (const r of filteredItems) {
      totalItems += Number(r.SoVatTu || 0);
      if (Number(r.SoDongLoi) > 0) withDefects += 1;
      if (Number(r.SoVatTuChoXuLy) > 0) withWaiting += 1;
    }
    return {
      totalSlips: filteredItems.length,
      totalItems,
      withDefects,
      withWaiting,
    };
  }, [filteredItems]);

  const allSelected =
    filteredItems.length > 0 &&
    filteredItems.every((r) => selectedIds.includes(Number(r.PGDId)));

  const toggleSelectAll = () => {
    if (allSelected) {
      const visible = new Set(filteredItems.map((r) => Number(r.PGDId)));
      setSelectedIds((prev) => prev.filter((id) => !visible.has(id)));
    } else {
      const merged = new Set([
        ...selectedIds,
        ...filteredItems.map((r) => Number(r.PGDId)),
      ]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleSelectOne = (pgdId) => {
    const id = Number(pgdId);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleApplyPreset = (days) => {
    const range = getPresetDates(days);
    const next = { ...filters, ...range };
    setFilters(next);
    void loadList(next);
  };

  return (
    <div className="space-y-4">
      {/* BỘ LỌC */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadList(filters);
        }}
        className="rounded-2xl border border-egmf-border bg-white p-3.5 shadow-egmf-card sm:p-4"
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[155px_155px_minmax(0,1fr)_auto]">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
              Từ ngày
            </label>
            <input
              type="date"
              value={filters.tuNgay}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, tuNgay: e.target.value }))
              }
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-bold text-slate-800 outline-none focus:border-egmf-primary focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
              Đến ngày
            </label>
            <input
              type="date"
              value={filters.denNgay}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, denNgay: e.target.value }))
              }
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-bold text-slate-800 outline-none focus:border-egmf-primary focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
              Tìm nhanh phiếu giám định phụ liệu
            </label>
            <div className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 focus-within:border-egmf-primary focus-within:bg-white">
              <Search size={17} className="shrink-0 text-egmf-primary" />
              <input
                type="search"
                value={quickKeyword}
                onChange={(e) => setQuickKeyword(e.target.value)}
                placeholder="Số phiếu GĐ, mã hàng, khách hàng, PO, người giám định..."
                className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium text-slate-900 outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {quickKeyword && (
                <button
                  type="button"
                  onClick={() => setQuickKeyword("")}
                  className="text-slate-400 hover:text-slate-600"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 w-full touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-egmf-primary px-5 text-sm font-extrabold text-white shadow-egmf-primary-compact hover:bg-egmf-primary-strong active:scale-95 disabled:opacity-60 lg:w-auto"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <RefreshCw size={16} />
              )}
              <span>Tra cứu</span>
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
              <Calendar size={13} />
              Nhanh:
            </span>
            {[
              { label: "Hôm nay", days: 0 },
              { label: "7 ngày", days: 7 },
              { label: "30 ngày", days: 30 },
              { label: "90 ngày", days: 90 },
            ].map((p) => (
              <button
                key={p.days}
                type="button"
                onClick={() => handleApplyPreset(p.days)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:border-egmf-primary hover:bg-egmf-primary-tint hover:text-egmf-primary"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {[
              { key: "ALL", label: "Tất cả" },
              { key: "HAS_DEFECT", label: "Có lỗi" },
              { key: "WAITING", label: "Chờ xử lý" },
              { key: "PASS", label: "Đạt (Pass)" },
              { key: "UNINSPECTED", label: "Chưa kiểm" },
            ].map((st) => {
              const active = filters.inspectionStatus === st.key;
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => {
                    const next = { ...filters, inspectionStatus: st.key };
                    setFilters(next);
                    void loadList(next);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                    active
                      ? "bg-slate-800 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>
      </form>

      {/* THỐNG KÊ NHANH */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-2xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">
            Tổng phiếu GĐ PL
          </span>
          <p className="m-0 mt-0.5 text-lg font-black text-slate-900">
            {stats.totalSlips} phiếu
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-2xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">
            Tổng dòng vật tư
          </span>
          <p className="m-0 mt-0.5 text-lg font-black text-blue-700">
            {stats.totalItems} dòng
          </p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 px-3.5 py-2.5 shadow-2xs">
          <span className="text-[11px] font-bold uppercase text-rose-700">
            Phiếu phát sinh lỗi
          </span>
          <p className="m-0 mt-0.5 text-lg font-black text-rose-700">
            {stats.withDefects} phiếu
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 px-3.5 py-2.5 shadow-2xs">
          <span className="text-[11px] font-bold uppercase text-amber-700">
            Phiếu có dòng Chờ XL
          </span>
          <p className="m-0 mt-0.5 text-lg font-black text-amber-800">
            {stats.withWaiting} phiếu
          </p>
        </div>
      </div>

      {/* THANH CHỌN HÀNG LOẠT */}
      {selectedIds.length > 0 && (
        <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-egmf-primary bg-white p-3 shadow-lg">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-egmf-primary px-2.5 py-1 text-xs font-black text-white">
              Đã chọn {selectedIds.length} phiếu
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs font-bold text-slate-500 hover:text-rose-600"
            >
              Bỏ chọn
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenReport?.(selectedIds)}
            className="inline-flex min-h-9 touch-manipulation items-center gap-1.5 rounded-xl bg-egmf-primary px-4 text-xs font-extrabold text-white shadow-2xs hover:bg-egmf-primary-strong active:scale-95 sm:text-sm"
          >
            <FileText size={16} />
            <span>Xem / In Biên bản ({selectedIds.length})</span>
          </button>
        </div>
      )}

      {/* DANH SÁCH PHIẾU */}
      <section className="overflow-hidden rounded-2xl border border-egmf-border bg-white shadow-egmf-card">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-4 py-3">
          <button
            type="button"
            onClick={toggleSelectAll}
            className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-700 hover:text-egmf-primary"
          >
            {allSelected ? (
              <CheckSquare size={17} className="text-egmf-primary" />
            ) : (
              <Square size={17} className="text-slate-400" />
            )}
            <span>
              {allSelected
                ? "Bỏ chọn tất cả"
                : `Chọn tất cả (${filteredItems.length})`}
            </span>
          </button>
          <span className="text-xs font-semibold text-slate-500">
            Chọn 1 hoặc nhiều phiếu để xem &amp; in Báo cáo giám định CL phụ
            liệu
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-2.5 text-slate-500">
            <Loader2 size={28} className="animate-spin text-egmf-primary" />
            <p className="m-0 text-sm font-bold">
              Đang tải danh sách phiếu kiểm phụ liệu...
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-14 text-center">
            <p className="m-0 text-sm font-extrabold text-slate-700">
              Không tìm thấy phiếu giám định phụ liệu phù hợp
            </p>
            <p className="m-0 mt-1 text-xs text-slate-500">
              Thử mở rộng khoảng ngày hoặc chọn bộ lọc <strong>Tất cả</strong>.
            </p>
          </div>
        ) : (
          <>
            {/* BẢNG DESKTOP */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="w-10 px-3 py-2.5 text-center">#</th>
                    <th className="px-3 py-2.5">Số phiếu GĐ / Ngày</th>
                    <th className="px-3 py-2.5">Khách hàng / Mã hàng</th>
                    <th className="px-3 py-2.5 text-center">Số kiện / VT</th>
                    <th className="px-3 py-2.5 text-center">
                      Tiến độ kiểm &amp; Lỗi
                    </th>
                    <th className="px-3 py-2.5 text-center">Trạng thái</th>
                    <th className="px-3 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((row) => {
                    const id = Number(row.PGDId);
                    const checked = selectedIds.includes(id);
                    const badge = getSlipStatusBadge(row.TrangThai);

                    return (
                      <tr
                        key={id}
                        className={`transition ${
                          checked
                            ? "bg-blue-50/70"
                            : row.SoDongLoi > 0
                              ? "bg-rose-50/35 hover:bg-rose-50/60"
                              : "hover:bg-slate-50/80"
                        }`}
                      >
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelectOne(id)}
                            className="size-4 cursor-pointer accent-blue-600"
                          />
                        </td>
                        <td className="px-3 py-3">
                          <span className="font-mono text-sm font-black text-egmf-primary">
                            {row.MaPhieu || `#${id}`}
                          </span>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {formatDateTime(row.NgayGiamDinh)}
                          </div>
                          {row.TenNguoiGiamDinh && (
                            <div className="text-[11px] font-semibold text-slate-600">
                              GĐ: {row.TenNguoiGiamDinh}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-extrabold text-slate-900">
                            {row.MaHang || "—"}
                          </div>
                          <div className="mt-0.5 text-[11px] font-semibold text-slate-500">
                            KH: {row.TenNganKH || row.TenKhachHang || "—"}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <div className="font-extrabold text-slate-900">
                            {row.SoKien} kiện
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {row.SoVatTu} vật tư
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <div className="flex flex-wrap items-center justify-center gap-1">
                            {row.SoVatTuPass > 0 && (
                              <span className="inline-flex items-center gap-0.5 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-extrabold text-emerald-700">
                                <CheckCircle2 size={11} />
                                {row.SoVatTuPass} Pass
                              </span>
                            )}
                            {row.SoVatTuChoXuLy > 0 && (
                              <span className="inline-flex items-center gap-0.5 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-extrabold text-amber-700">
                                <Clock size={11} />
                                {row.SoVatTuChoXuLy} Chờ XL
                              </span>
                            )}
                            {row.SoDongLoi > 0 && (
                              <span className="inline-flex items-center gap-0.5 rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-extrabold text-rose-700">
                                <AlertCircle size={11} />
                                {row.SoDongLoi} lỗi (SL: {row.TongSoLuongLoi})
                              </span>
                            )}
                            {row.SoVatTuPass === 0 &&
                              row.SoVatTuChoXuLy === 0 &&
                              row.SoDongLoi === 0 && (
                                <span className="text-[11px] text-slate-400">
                                  Chưa kiểm
                                </span>
                              )}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenReport?.([id])}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-egmf-primary px-2.5 text-xs font-extrabold text-white hover:bg-egmf-primary-strong"
                            >
                              <FileText size={13} />
                              <span>Biên bản</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/mapping-qr-detail/${id}`, {
                                  state: {
                                    sourcePage: "accessory-inspection",
                                    maPhieu: row.MaPhieu,
                                    loai: "pl",
                                    data: {
                                      maPhieu: row.MaPhieu,
                                      ngayGiamDinh: row.NgayGiamDinh,
                                      loaiGiamDinh: "PL",
                                      maHang: row.MaHang,
                                      trangThai: row.TrangThai,
                                    },
                                  },
                                })
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:border-egmf-primary hover:text-egmf-primary"
                            >
                              <Eye size={13} />
                              <span>Chi tiết</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* THẺ MOBILE / TABLET */}
            <div className="divide-y divide-slate-200 lg:hidden">
              {filteredItems.map((row) => {
                const id = Number(row.PGDId);
                const checked = selectedIds.includes(id);
                const badge = getSlipStatusBadge(row.TrangThai);

                return (
                  <article
                    key={id}
                    className={`p-3.5 ${checked ? "bg-blue-50/70" : "bg-white"}`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelectOne(id)}
                          className="mt-1 size-4.5 shrink-0 accent-blue-600"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-base font-black text-egmf-primary">
                              {row.MaPhieu || `#${id}`}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="m-0 mt-1 text-xs font-extrabold text-slate-900">
                            {row.MaHang || "—"} • KH:{" "}
                            {row.TenNganKH || row.TenKhachHang || "—"}
                          </p>
                          <p className="m-0 mt-0.5 text-[11px] text-slate-500">
                            {row.SoKien} kiện • {row.SoVatTu} VT •{" "}
                            {formatDateTime(row.NgayGiamDinh)}
                          </p>
                        </div>
                      </label>

                      {row.SoDongLoi > 0 && (
                        <span className="shrink-0 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-extrabold text-rose-700">
                          {row.SoDongLoi} lỗi
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenReport?.([id])}
                        className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-egmf-primary px-3 text-xs font-extrabold text-white"
                      >
                        <FileText size={14} />
                        <span>Xem / In Biên bản</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/mapping-qr-detail/${id}`, {
                            state: {
                              sourcePage: "accessory-inspection",
                              maPhieu: row.MaPhieu,
                              loai: "pl",
                              data: {
                                maPhieu: row.MaPhieu,
                                ngayGiamDinh: row.NgayGiamDinh,
                                loaiGiamDinh: "PL",
                                maHang: row.MaHang,
                                trangThai: row.TrangThai,
                              },
                            },
                          })
                        }
                        className="inline-flex min-h-9 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-700"
                      >
                        <Eye size={14} />
                        <span>Chi tiết</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
