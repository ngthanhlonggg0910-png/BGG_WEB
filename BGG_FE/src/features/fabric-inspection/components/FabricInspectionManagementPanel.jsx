import { useCallback, useEffect, useMemo, useState } from "react";
import { Modal } from "antd";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Square,
  Trash2,
  X,
  XCircle,
} from "lucide-react";

import {
  getFabricInspectionMasterList,
  getFabricInspectionReportData,
  qaEvaluateFabricInspections,
  updateFabricInspectionHandlingStatus,
  xoaPhieuKiem,
} from "../api/fabric-inspections.api";
import { exportFabricInspectionToExcel } from "../utils/fabricInspectionReportExport";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../../../shared/components/ui/CustomToast";
import { formatDateTime } from "../../../shared/utils/formatDateTime";
import { getCurrentUser } from "../../../shared/auth/session";

function toIsoDateString(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getPresetDates(days) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - days);
  return {
    tuNgay: toIsoDateString(start),
    denNgay: toIsoDateString(end),
  };
}

function QaBadge({ qaDanhGia }) {
  if (qaDanhGia === true) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
        <CheckCircle2 size={12} />
        QA: ĐẠT
      </span>
    );
  }
  if (qaDanhGia === false) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-extrabold text-rose-700">
        <XCircle size={12} />
        QA: K.ĐẠT
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
      Chưa ĐG
    </span>
  );
}

export default function FabricInspectionManagementPanel({ onOpenReport }) {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const tkId = user?.data?.TKId;
  const nguoiThucHien = [user?.data?.HoVaTenLot, user?.data?.Ten]
    .filter(Boolean)
    .join(" ");

  const [filters, setFilters] = useState({
    tuNgay: "",
    denNgay: "",
    soPhieuKiem: "",
    maHang: "",
    art: "",
    lot: "",
    qaDanhGia: "ALL",
  });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [quickKeyword, setQuickKeyword] = useState("");

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  // Bulk action states
  const [qaConfirmTarget, setQaConfirmTarget] = useState(null); // null | { ketQuaKiem: boolean }
  const [qaSubmitting, setQaSubmitting] = useState(false);
  const [handlingModalOpen, setHandlingModalOpen] = useState(false);
  const [pendingHandlingStatus, setPendingHandlingStatus] = useState("");
  const [handlingSubmitting, setHandlingSubmitting] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadList = useCallback(async (overrideFilters) => {
    const active = overrideFilters ?? filters;
    setLoading(true);
    try {
      const res = await getFabricInspectionMasterList(active);
      if (!res?.success) {
        throw new Error(res?.message || "Không tải được danh sách phiếu kiểm.");
      }
      const list = Array.isArray(res.data) ? res.data : [];
      setItems(list);
      if (res.meta?.tuNgay && res.meta?.denNgay && (!active.tuNgay || !active.denNgay)) {
        setFilters((prev) => ({
          ...prev,
          tuNgay: prev.tuNgay || res.meta.tuNgay,
          denNgay: prev.denNgay || res.meta.denNgay,
        }));
      }
      setSelectedIds((prev) =>
        prev.filter((id) => list.some((row) => Number(row.PKVId) === id)),
      );
    } catch (err) {
      console.error("Lỗi tải danh sách quản lý phiếu kiểm vải:", err);
      showErrorToast(
        err?.message || "Không thể tải danh sách quản lý phiếu kiểm vải.",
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
      soPhieuKiem: "",
      maHang: "",
      art: "",
      lot: "",
      qaDanhGia: "ALL",
    });
  }, [loadList]);

  const filteredItems = useMemo(() => {
    const q = quickKeyword.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [
        item.SoPhieuKiem,
        item.MaHang,
        item.TenNganKH,
        item.TenNganNCC,
        item.TenNCCNew,
        item.Item,
        item.ChungLoai,
        item.CumPO,
        item.Lot,
        item.MaMau,
        item.ChungTu,
        item.NhanVienKiem,
        item.TenNguoiTao,
      ].some((v) => String(v ?? "").toLowerCase().includes(q)),
    );
  }, [items, quickKeyword]);

  const stats = useMemo(() => {
    let totalRolls = 0;
    let qaPass = 0;
    let qaFail = 0;
    let attention = 0;
    for (const row of filteredItems) {
      totalRolls += Number(row.SoCayDaKiem || 0);
      if (row.QADanhGia === true) qaPass += 1;
      else if (row.QADanhGia === false) qaFail += 1;
      if (Number(row.isRed) > 0 || Number(row.isGold) > 0) attention += 1;
    }
    return {
      totalSlips: filteredItems.length,
      totalRolls,
      qaPass,
      qaFail,
      attention,
    };
  }, [filteredItems]);

  const allFilteredSelected =
    filteredItems.length > 0 &&
    filteredItems.every((r) => selectedIds.includes(Number(r.PKVId)));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const visibleSet = new Set(filteredItems.map((r) => Number(r.PKVId)));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([
        ...selectedIds,
        ...filteredItems.map((r) => Number(r.PKVId)),
      ]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleSelectOne = (pkvId) => {
    const id = Number(pkvId);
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

  const handleQuickExcelExport = async (
    targetIds = selectedIds,
    splitSheets = false,
  ) => {
    if (!targetIds.length || exportingExcel) return;
    setExportingExcel(true);
    try {
      const res = await getFabricInspectionReportData(targetIds);
      if (!res?.success || !res?.data) {
        throw new Error(res?.message || "Không lấy được dữ liệu xuất Excel.");
      }
      exportFabricInspectionToExcel(res.data, "four_point", {
        splitSheetsBySlip: splitSheets,
      });
      showSuccessToast("Đã xuất file Excel biên bản kiểm vải!");
    } catch (err) {
      showErrorToast(err?.message || "Xuất Excel thất bại.");
    } finally {
      setExportingExcel(false);
    }
  };

  const handleConfirmQaEvaluate = async () => {
    if (!qaConfirmTarget || qaSubmitting || selectedIds.length === 0) return;
    setQaSubmitting(true);
    try {
      const res = await qaEvaluateFabricInspections({
        pkvIds: selectedIds,
        ketQuaKiem: qaConfirmTarget.ketQuaKiem,
        tkId,
        nguoiThucHien,
      });
      if (!res?.success) {
        throw new Error(res?.message || "Cập nhật đánh giá QA thất bại.");
      }
      showSuccessToast(res.message || "Đã cập nhật đánh giá QA!");
      setQaConfirmTarget(null);
      await loadList(filters);
    } catch (err) {
      showErrorToast(
        err?.response?.data?.message ||
          err?.message ||
          "Không thể cập nhật đánh giá QA.",
      );
    } finally {
      setQaSubmitting(false);
    }
  };

  const handleConfirmHandlingStatus = async () => {
    if (handlingSubmitting || selectedIds.length === 0) return;
    setHandlingSubmitting(true);
    try {
      const res = await updateFabricInspectionHandlingStatus({
        pkvIds: selectedIds,
        tinhTrang: pendingHandlingStatus,
      });
      if (!res?.success) {
        throw new Error(res?.message || "Cập nhật tình trạng xử lý thất bại.");
      }
      showSuccessToast(res.message || "Đã cập nhật tình trạng xử lý!");
      setHandlingModalOpen(false);
      await loadList(filters);
    } catch (err) {
      showErrorToast(err?.message || "Không thể cập nhật tình trạng xử lý.");
    } finally {
      setHandlingSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    if (Number(deleteTarget.SoCayDaKiem) > 0) {
      showWarningToast("Phiếu có chứa cây vải không xóa được.");
      setDeleteTarget(null);
      return;
    }

    setDeleting(true);
    try {
      const res = await xoaPhieuKiem(deleteTarget.PKVId);
      if (!res?.success || Number(res?.data?.KetQua) !== 1) {
        showErrorToast(res?.message || "Xóa phiếu kiểm vải thất bại.");
        return;
      }
      showSuccessToast(res.message || "Đã xóa phiếu kiểm vải!");
      setDeleteTarget(null);
      await loadList(filters);
    } catch (err) {
      showErrorToast(err?.message || "Không thể xóa phiếu kiểm vải.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. BỘ LỌC TỪ NGÀY - ĐẾN NGÀY, SỐ PHIẾU, ART, LOT, QA */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadList(filters);
        }}
        className="rounded-2xl border border-egmf-border bg-white p-3.5 shadow-egmf-card sm:p-4"
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[155px_155px_minmax(0,1fr)_auto_auto]">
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
              Lọc nhanh kết quả hiển thị
            </label>
            <div className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 focus-within:border-egmf-primary focus-within:bg-white">
              <Search size={17} className="shrink-0 text-egmf-primary" />
              <input
                type="search"
                value={quickKeyword}
                onChange={(e) => setQuickKeyword(e.target.value)}
                placeholder="Số phiếu, mã hàng, KH, NCC, Item, màu, LOT..."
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

          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdvancedFilters((prev) => !prev)}
              className="inline-flex h-11 flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-700 hover:border-egmf-primary hover:text-egmf-primary sm:flex-initial"
            >
              <Filter size={15} />
              <span>Bộ lọc chi tiết</span>
              {showAdvancedFilters ? (
                <ChevronUp size={14} />
              ) : (
                <ChevronDown size={14} />
              )}
            </button>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-egmf-primary px-4 text-sm font-extrabold text-white shadow-egmf-primary-compact hover:bg-egmf-primary-strong active:scale-95 disabled:opacity-60 sm:flex-initial"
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

        {/* Mốc chọn nhanh thời gian */}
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

          {/* Lọc nhanh QA */}
          <div className="flex flex-wrap items-center gap-1">
            {[
              { key: "ALL", label: "Tất cả QA" },
              { key: "PENDING", label: "Chưa ĐG" },
              { key: "PASS", label: "QA Đạt" },
              { key: "FAIL", label: "QA K.Đạt" },
            ].map((opt) => {
              const active = filters.qaDanhGia === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    const next = { ...filters, qaDanhGia: opt.key };
                    setFilters(next);
                    void loadList(next);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                    active
                      ? "bg-slate-800 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lọc nâng cao giống Desktop: Số phiếu, Mã hàng, Art (Cụm PO), LOT */}
        {showAdvancedFilters && (
          <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                Số phiếu kiểm
              </label>
              <input
                type="text"
                value={filters.soPhieuKiem}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    soPhieuKiem: e.target.value,
                  }))
                }
                placeholder="VD: KV1226..."
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold outline-none focus:border-egmf-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                Mã hàng
              </label>
              <input
                type="text"
                value={filters.maHang}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, maHang: e.target.value }))
                }
                placeholder="Nhập mã hàng..."
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold outline-none focus:border-egmf-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                Art / Cụm PO
              </label>
              <input
                type="text"
                value={filters.art}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, art: e.target.value }))
                }
                placeholder="Nhập Art..."
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold outline-none focus:border-egmf-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                LOT
              </label>
              <input
                type="text"
                value={filters.lot}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, lot: e.target.value }))
                }
                placeholder="Nhập LOT..."
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-xs font-semibold outline-none focus:border-egmf-primary"
              />
            </div>
          </div>
        )}
      </form>

      {/* 2. THỐNG KÊ NHANH */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-2xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">
            Tổng số phiếu
          </span>
          <p className="m-0 mt-0.5 text-lg font-black text-slate-900">
            {stats.totalSlips} phiếu
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-2xs">
          <span className="text-[11px] font-bold uppercase text-slate-400">
            Tổng cây đã kiểm
          </span>
          <p className="m-0 mt-0.5 text-lg font-black text-blue-700">
            {stats.totalRolls} cây
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 shadow-2xs">
          <span className="text-[11px] font-bold uppercase text-emerald-700">
            QA đánh giá ĐẠT
          </span>
          <p className="m-0 mt-0.5 text-lg font-black text-emerald-700">
            {stats.qaPass} phiếu
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 px-3.5 py-2.5 shadow-2xs">
          <span className="text-[11px] font-bold uppercase text-amber-700">
            K.Đạt / Có cây lỗi
          </span>
          <p className="m-0 mt-0.5 text-lg font-black text-amber-800">
            {stats.qaFail} K.Đạt • {stats.attention} cảnh báo
          </p>
        </div>
      </div>

      {/* 3. THANH THAO TÁC HÀNG LOẠT GIỐNG DESKTOP (HIỆN KHI CHỌN >= 1 PHIẾU) */}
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

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onOpenReport?.(selectedIds)}
              className="inline-flex min-h-9 touch-manipulation items-center gap-1.5 rounded-xl bg-egmf-primary px-3 text-xs font-extrabold text-white shadow-2xs hover:bg-egmf-primary-strong active:scale-95"
            >
              <FileText size={15} />
              <span>Xem / In Biên bản ({selectedIds.length})</span>
            </button>

            <button
              type="button"
              disabled={exportingExcel}
              onClick={() => void handleQuickExcelExport(selectedIds, false)}
              className="inline-flex min-h-9 touch-manipulation items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-extrabold text-white shadow-2xs hover:bg-emerald-700 active:scale-95 disabled:opacity-50"
            >
              {exportingExcel ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <FileSpreadsheet size={15} />
              )}
              <span>Xuất Excel</span>
            </button>

            {selectedIds.length > 1 && (
              <button
                type="button"
                disabled={exportingExcel}
                onClick={() => void handleQuickExcelExport(selectedIds, true)}
                className="inline-flex min-h-9 touch-manipulation items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100 active:scale-95 disabled:opacity-50"
              >
                <FileSpreadsheet size={14} />
                <span>Excel tách sheet</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setQaConfirmTarget({ ketQuaKiem: true })}
              className="inline-flex min-h-9 touch-manipulation items-center gap-1 rounded-xl border border-emerald-300 bg-white px-2.5 text-xs font-extrabold text-emerald-700 hover:bg-emerald-50 active:scale-95"
            >
              <CheckCircle2 size={14} />
              <span>QA Đánh giá ĐẠT</span>
            </button>

            <button
              type="button"
              onClick={() => setQaConfirmTarget({ ketQuaKiem: false })}
              className="inline-flex min-h-9 touch-manipulation items-center gap-1 rounded-xl border border-rose-300 bg-white px-2.5 text-xs font-extrabold text-rose-700 hover:bg-rose-50 active:scale-95"
            >
              <XCircle size={14} />
              <span>QA K.ĐẠT</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPendingHandlingStatus("Đang xử lý");
                setHandlingModalOpen(true);
              }}
              className="inline-flex min-h-9 touch-manipulation items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-100 active:scale-95"
            >
              <SlidersHorizontal size={14} />
              <span>Tình trạng xử lý</span>
            </button>
          </div>
        </div>
      )}

      {/* 4. BẢNG QUẢN LÝ (DESKTOP) & THẺ QUẢN LÝ (MOBILE/TABLET) */}
      <section className="overflow-hidden rounded-2xl border border-egmf-border bg-white shadow-egmf-card">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-4 py-3">
          <button
            type="button"
            onClick={toggleSelectAll}
            className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-700 hover:text-egmf-primary"
          >
            {allFilteredSelected ? (
              <CheckSquare size={17} className="text-egmf-primary" />
            ) : (
              <Square size={17} className="text-slate-400" />
            )}
            <span>
              {allFilteredSelected
                ? "Bỏ chọn tất cả"
                : `Chọn tất cả (${filteredItems.length})`}
            </span>
          </button>

          <span className="text-xs font-semibold text-slate-500">
            Tích chọn nhiều phiếu để in/xuất biên bản gộp hoặc duyệt QA hàng
            loạt
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-[240px] flex-col items-center justify-center gap-2.5 text-slate-500">
            <Loader2 size={28} className="animate-spin text-egmf-primary" />
            <p className="m-0 text-sm font-bold">
              Đang tải danh sách quản lý phiếu kiểm vải...
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-14 text-center">
            <p className="m-0 text-sm font-extrabold text-slate-700">
              Không tìm thấy phiếu kiểm vải phù hợp trong khoảng thời gian này
            </p>
            <p className="m-0 mt-1 text-xs text-slate-500">
              Thử mở rộng khoảng ngày (VD: nhấn nút <strong>30 ngày</strong>{" "}
              hoặc <strong>90 ngày</strong>).
            </p>
          </div>
        ) : (
          <>
            {/* BẢNG DESKTOP >= lg */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="w-10 px-3 py-2.5 text-center">#</th>
                    <th className="px-3 py-2.5">Số phiếu / Ngày kiểm</th>
                    <th className="px-3 py-2.5">Khách hàng / Mã hàng</th>
                    <th className="px-3 py-2.5">Item / Chủng loại / Màu</th>
                    <th className="px-3 py-2.5">NCC / Art / LOT</th>
                    <th className="px-3 py-2.5 text-center">
                      Cây kiểm / Tổng điểm
                    </th>
                    <th className="px-3 py-2.5 text-center">
                      Đánh giá QA / Xử lý
                    </th>
                    <th className="px-3 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((row) => {
                    const id = Number(row.PKVId);
                    const checked = selectedIds.includes(id);
                    const hasRed = Number(row.isRed) > 0;
                    const hasGold = Number(row.isGold) > 0;

                    return (
                      <tr
                        key={id}
                        className={`transition ${
                          checked
                            ? "bg-blue-50/70"
                            : hasRed
                              ? "bg-rose-50/45 hover:bg-rose-50/75"
                              : hasGold
                                ? "bg-amber-50/45 hover:bg-amber-50/75"
                                : "hover:bg-slate-50/80"
                        }`}
                      >
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelectOne(id)}
                            aria-label={`Chọn phiếu ${row.SoPhieuKiem}`}
                            className="size-4 cursor-pointer accent-blue-600"
                          />
                        </td>

                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/fabric-inspection/${id}/rolls`, {
                                state: { SoPhieuKiem: row.SoPhieuKiem },
                              })
                            }
                            className="font-mono text-sm font-black text-egmf-primary hover:underline"
                          >
                            {row.SoPhieuKiem || `#${id}`}
                          </button>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {formatDateTime(row.NgayKiemVai || row.NgayTao)}
                          </div>
                          {row.NhanVienKiem && (
                            <div className="text-[11px] font-semibold text-slate-600">
                              NV: {row.NhanVienKiem}
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-3">
                          <div className="font-extrabold text-slate-900">
                            {row.MaHang || "—"}
                          </div>
                          <div className="mt-0.5 text-[11px] font-semibold text-slate-500">
                            KH: {row.TenNganKH || row.MaKhachHang || "—"}
                          </div>
                          {row.ChungTu && (
                            <div className="text-[11px] text-slate-500">
                              CT: {row.ChungTu}
                            </div>
                          )}
                        </td>

                        <td className="max-w-[230px] px-3 py-3">
                          <div
                            className="truncate font-bold text-slate-900"
                            title={row.Item}
                          >
                            {row.Item || "—"}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-slate-600">
                            {row.ChungLoai || "—"}
                            {row.MaMau ? ` • Màu: ${row.MaMau}` : ""}
                          </div>
                        </td>

                        <td className="px-3 py-3">
                          <div className="font-semibold text-slate-800">
                            {row.TenNCCNew || row.TenNganNCC || "—"}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            Art: {row.CumPO || "—"} • LOT: {row.Lot || "—"}
                          </div>
                        </td>

                        <td className="px-3 py-3 text-center">
                          <div className="font-extrabold text-slate-900">
                            {row.SoCayDaKiem} cây
                            {row.DVT ? ` (${row.DVT})` : ""}
                          </div>
                          <div className="mt-0.5 text-[11px] font-semibold text-slate-600">
                            SL: {row.TongSoLuongThucTe || row.TongSoLuongChungTu || 0} •{" "}
                            <span
                              className={
                                row.TongDiemPhieu > 0
                                  ? "font-extrabold text-rose-600"
                                  : "text-slate-500"
                              }
                            >
                              {row.TongDiemPhieu}đ
                            </span>
                          </div>
                        </td>

                        <td className="px-3 py-3 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <QaBadge qaDanhGia={row.QADanhGia} />
                            {row.TinhTrangXuLyCayVaiLoi && (
                              <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-extrabold text-blue-700">
                                {row.TinhTrangXuLyCayVaiLoi}
                              </span>
                            )}
                            {hasRed && (
                              <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                                {row.isRed} cây chưa cấp
                              </span>
                            )}
                            {!hasRed && hasGold && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                                {row.isGold} cây lỗi
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-3 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenReport?.([id])}
                              title="Xem / In / Xuất Excel biên bản"
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-egmf-primary px-2.5 text-xs font-extrabold text-white hover:bg-egmf-primary-strong"
                            >
                              <FileText size={13} />
                              <span>Biên bản</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/fabric-inspection/${id}/rolls`, {
                                  state: { SoPhieuKiem: row.SoPhieuKiem },
                                })
                              }
                              title="Vào danh sách cây vải"
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:border-egmf-primary hover:text-egmf-primary"
                            >
                              <Eye size={13} />
                              <span>Cây</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(row)}
                              title="Xóa phiếu kiểm"
                              className="grid size-8 place-items-center rounded-lg border border-rose-200 bg-white text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* THẺ MOBILE / TABLET < lg */}
            <div className="divide-y divide-slate-200 lg:hidden">
              {filteredItems.map((row) => {
                const id = Number(row.PKVId);
                const checked = selectedIds.includes(id);
                const hasRed = Number(row.isRed) > 0;
                const hasGold = Number(row.isGold) > 0;

                return (
                  <article
                    key={id}
                    className={`p-3.5 transition ${
                      checked
                        ? "bg-blue-50/70"
                        : hasRed
                          ? "bg-rose-50/40"
                          : hasGold
                            ? "bg-amber-50/40"
                            : "bg-white"
                    }`}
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
                              {row.SoPhieuKiem || `#${id}`}
                            </span>
                            <QaBadge qaDanhGia={row.QADanhGia} />
                            {row.TinhTrangXuLyCayVaiLoi && (
                              <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-extrabold text-blue-700">
                                {row.TinhTrangXuLyCayVaiLoi}
                              </span>
                            )}
                          </div>
                          <p className="m-0 mt-1 text-xs font-extrabold text-slate-900">
                            {row.MaHang || "—"} • KH:{" "}
                            {row.TenNganKH || row.MaKhachHang || "—"}
                          </p>
                          <p className="m-0 mt-0.5 text-xs text-slate-600">
                            {row.Item || "—"} ({row.ChungLoai || "—"}) • Màu:{" "}
                            {row.MaMau || "—"}
                          </p>
                          <p className="m-0 mt-0.5 text-[11px] text-slate-500">
                            NCC: {row.TenNCCNew || row.TenNganNCC || "—"} •
                            LOT: {row.Lot || "—"} •{" "}
                            {formatDateTime(row.NgayKiemVai || row.NgayTao)}
                          </p>
                        </div>
                      </label>

                      <div className="shrink-0 text-right text-xs">
                        <span className="block font-black text-slate-900">
                          {row.SoCayDaKiem} cây
                        </span>
                        <span className="block font-bold text-rose-600">
                          {row.TongDiemPhieu} điểm
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenReport?.([id])}
                        className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-egmf-primary px-3 text-xs font-extrabold text-white"
                      >
                        <FileText size={14} />
                        <span>Xem / Xuất Biên bản</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/fabric-inspection/${id}/rolls`, {
                            state: { SoPhieuKiem: row.SoPhieuKiem },
                          })
                        }
                        className="inline-flex min-h-9 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-700"
                      >
                        <Eye size={14} />
                        <span>Chi tiết cây</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(row)}
                        aria-label="Xóa phiếu"
                        className="grid size-9 place-items-center rounded-xl border border-rose-200 bg-white text-rose-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* MODAL XÁC NHẬN QA ĐÁNH GIÁ */}
      <Modal
        open={Boolean(qaConfirmTarget)}
        onCancel={() => !qaSubmitting && setQaConfirmTarget(null)}
        footer={null}
        centered
        width="min(440px, calc(100vw - 24px))"
        styles={{
          content: { borderRadius: 20, padding: 20 },
          body: { padding: 0 },
        }}
      >
        {qaConfirmTarget && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span
                className={`grid size-11 shrink-0 place-items-center rounded-xl ${
                  qaConfirmTarget.ketQuaKiem
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-rose-100 text-rose-600"
                }`}
              >
                {qaConfirmTarget.ketQuaKiem ? (
                  <CheckCircle2 size={22} />
                ) : (
                  <XCircle size={22} />
                )}
              </span>
              <div>
                <h3 className="m-0 text-base font-extrabold text-slate-900">
                  QA đánh giá{" "}
                  {qaConfirmTarget.ketQuaKiem ? "ĐẠT" : "KHÔNG ĐẠT"}?
                </h3>
                <p className="m-0 mt-1 text-xs leading-5 text-slate-600">
                  Áp dụng cho <strong>{selectedIds.length} phiếu kiểm</strong>{" "}
                  đang chọn và đồng bộ kết quả kiểm sang cây vải trên Phiếu giám
                  định (giống chức năng QA trên Desktop).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={qaSubmitting}
                onClick={() => setQaConfirmTarget(null)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={qaSubmitting}
                onClick={handleConfirmQaEvaluate}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-extrabold text-white disabled:opacity-50 ${
                  qaConfirmTarget.ketQuaKiem
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {qaSubmitting ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Check size={16} />
                )}
                <span>Xác nhận</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL CẬP NHẬT TÌNH TRẠNG XỬ LÝ CÂY VẢI LỖI */}
      <Modal
        open={handlingModalOpen}
        onCancel={() => !handlingSubmitting && setHandlingModalOpen(false)}
        footer={null}
        centered
        width="min(420px, calc(100vw - 24px))"
        styles={{
          content: { borderRadius: 20, padding: 20 },
          body: { padding: 0 },
        }}
      >
        <div className="space-y-4">
          <div>
            <h3 className="m-0 text-base font-extrabold text-slate-900">
              Cập nhật tình trạng xử lý ({selectedIds.length} phiếu)
            </h3>
            <p className="m-0 mt-1 text-xs text-slate-500">
              Chọn tình trạng xử lý cây vải lỗi cho các phiếu đã chọn:
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { value: "", label: "Rỗng" },
              { value: "Đang xử lý", label: "Đang xử lý" },
              { value: "Đã xử lý", label: "Đã xử lý" },
            ].map((opt) => {
              const active = pendingHandlingStatus === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setPendingHandlingStatus(opt.value)}
                  className={`min-h-11 rounded-xl border-2 px-2 text-xs font-extrabold transition ${
                    active
                      ? "border-egmf-primary bg-egmf-primary text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={handlingSubmitting}
              onClick={() => setHandlingModalOpen(false)}
              className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={handlingSubmitting}
              onClick={handleConfirmHandlingStatus}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-egmf-primary px-4 text-sm font-extrabold text-white"
            >
              {handlingSubmitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Check size={16} />
              )}
              <span>Đồng ý</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL XÓA PHIẾU */}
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
                  Xóa phiếu kiểm [{deleteTarget.SoPhieuKiem}]?
                </h3>
                <p className="m-0 mt-1 text-xs leading-5 text-slate-600">
                  {Number(deleteTarget.SoCayDaKiem) > 0
                    ? `Phiếu này hiện đang chứa ${deleteTarget.SoCayDaKiem} cây vải nên không thể xóa. Vui lòng xóa các cây vải trong phiếu trước.`
                    : "Thao tác này sẽ xóa phiếu kiểm vải trống và không thể hoàn tác."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700"
              >
                Đóng
              </button>
              {Number(deleteTarget.SoCayDaKiem) === 0 && (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-sm font-extrabold text-white"
                >
                  {deleting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Trash2 size={16} />
                  )}
                  <span>Xóa phiếu</span>
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
