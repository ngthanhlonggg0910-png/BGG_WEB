import { useCallback, useEffect, useMemo, useState } from "react";
import { Modal } from "antd";
import {
  AlertTriangle,
  Barcode,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Lock,
  Package,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import { getDanhSachCayDaQuet, xoaCayDaQuet } from "../api/pickingOrderAPI";
import { formatDateTime } from "../../../shared/utils/formatDateTime";
import { formatNumber } from "../../../shared/utils/formatNumber";
import {
  showErrorToast,
  showSuccessToast,
} from "../../../shared/components/ui/CustomToast";

function getCleanMaterialName(raw) {
  const text = String(raw ?? "")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "";
  const firstLan = text.search(/-?\s*Lần\s*\d+\s*:/i);
  const firstLocation = text.search(/Nơi\s*để\s*:/i);
  const endPos = [firstLan, firstLocation]
    .filter((pos) => pos >= 0)
    .reduce((a, b) => Math.min(a, b), text.length);
  return text.slice(0, endPos).replace(/\s*-\s*$/, "").trim();
}

export default function ScannedPickingRollsDrawer({
  open,
  onClose,
  phieuSoanHangId,
  maSoPhieuSoan,
  onChanged,
}) {
  const [loading, setLoading] = useState(false);
  const [rolls, setRolls] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [deletingKey, setDeletingKey] = useState("");

  const fetchScannedRolls = useCallback(async () => {
    if (!phieuSoanHangId) return;
    setLoading(true);
    try {
      const res = await getDanhSachCayDaQuet(phieuSoanHangId);
      if (res?.success) {
        setRolls(Array.isArray(res.data) ? res.data : []);
      } else {
        showErrorToast(res?.message || "Không thể tải danh sách cây đã quét");
        setRolls([]);
      }
    } catch (err) {
      console.error("Lỗi tải danh sách cây đã quét:", err);
      showErrorToast(
        err?.response?.data?.message ||
          err?.message ||
          "Không thể tải danh sách cây đã quét",
      );
      setRolls([]);
    } finally {
      setLoading(false);
    }
  }, [phieuSoanHangId]);

  useEffect(() => {
    if (open && phieuSoanHangId) {
      setKeyword("");
      setConfirmTarget(null);
      void fetchScannedRolls();
    }
  }, [open, phieuSoanHangId, fetchScannedRolls]);

  const filteredRolls = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return rolls;
    return rolls.filter((r) =>
      [
        r.MaCay,
        r.QrTrangMapping,
        r.Item,
        r.DienGiai,
        r.MaRo,
        r.MaMau,
        r.Lot,
        r.TenNguoiQuetXuat,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [rolls, keyword]);

  const deletableCount = useMemo(
    () => rolls.filter((r) => r.coTheXoa).length,
    [rolls],
  );

  const handleConfirmDelete = async () => {
    if (!confirmTarget || deletingKey) return;
    const key = `${confirmTarget.ChiTietPhieuSoanHangId}-${confirmTarget.MaCay}`;
    setDeletingKey(key);
    try {
      const res = await xoaCayDaQuet({
        PhieuSoanHangId: phieuSoanHangId,
        ChiTietPhieuSoanHangId: confirmTarget.ChiTietPhieuSoanHangId,
        MaCay: confirmTarget.MaCay,
      });

      if (!res?.success) {
        showErrorToast(res?.message || "Xóa cây đã quét thất bại");
        return;
      }

      showSuccessToast(
        res.message || `Đã xóa cây [${confirmTarget.MaCay}] thành công`,
      );
      setConfirmTarget(null);
      await fetchScannedRolls();
      await onChanged?.();
    } catch (err) {
      console.error("Lỗi xóa cây đã quét:", err);
      showErrorToast(
        err?.response?.data?.message ||
          err?.message ||
          "Có lỗi xảy ra khi xóa cây đã quét",
      );
    } finally {
      setDeletingKey("");
    }
  };

  return (
    <>
      <Modal
        open={open}
        onCancel={onClose}
        footer={null}
        closeIcon={null}
        centered
        width="min(740px, calc(100vw - 16px))"
        styles={{
          content: {
            overflow: "hidden",
            padding: 0,
            borderRadius: 20,
          },
          body: {
            padding: 0,
          },
        }}
      >
        <div className="flex h-[min(86dvh,740px)] flex-col bg-slate-50">
          {/* HEADER */}
          <header className="shrink-0 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
                  <ClipboardList size={21} strokeWidth={2.2} />
                </span>
                <div className="min-w-0">
                  <h2 className="m-0 truncate text-base font-extrabold text-slate-900 sm:text-lg">
                    Cây / vật tư đã quét soạn
                  </h2>
                  <p className="m-0 mt-0.5 truncate text-xs font-medium text-slate-500">
                    {maSoPhieuSoan ? `Phiếu ${maSoPhieuSoan} · ` : ""}
                    Tổng {rolls.length} cây ({deletableCount} có thể xóa)
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={fetchScannedRolls}
                  aria-label="Làm mới danh sách"
                  className="grid size-10 touch-manipulation place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-300 hover:text-blue-600 active:scale-95 disabled:opacity-50"
                >
                  <RefreshCw
                    size={17}
                    className={loading ? "animate-spin" : ""}
                  />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng"
                  className="grid size-10 touch-manipulation place-items-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-200 active:scale-95"
                >
                  <X size={20} strokeWidth={2.4} />
                </button>
              </div>
            </div>

            {/* SEARCH */}
            <div className="mt-3 flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-100">
              <Search size={17} className="shrink-0 text-slate-400" />
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm mã cây, mã thùng GPA, mã vật tư, mã rổ..."
                className="h-full min-w-0 flex-1 bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => setKeyword("")}
                  aria-label="Xóa từ khóa"
                  className="grid size-7 place-items-center rounded-full bg-slate-200/80 text-slate-600 hover:bg-slate-300"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </header>

          {/* BODY */}
          <div className="min-h-0 flex-1 overflow-y-auto p-3.5 sm:p-5">
            {loading ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 size={28} className="animate-spin text-blue-600" />
                <p className="m-0 text-sm font-semibold">
                  Đang tải danh sách cây đã quét...
                </p>
              </div>
            ) : filteredRolls.length === 0 ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
                <span className="grid size-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                  <Package size={28} />
                </span>
                <p className="m-0 mt-3 text-base font-bold text-slate-800">
                  {keyword
                    ? "Không tìm thấy cây phù hợp"
                    : "Chưa có cây / vật tư nào được quét"}
                </p>
                <p className="m-0 mt-1 max-w-sm text-xs leading-5 text-slate-500">
                  {keyword
                    ? "Thử tìm lại theo mã cây, mã thùng GPA hoặc tên vật tư khác."
                    : "Các cây nguyên liệu hoặc tem phụ liệu bạn vừa quét soạn sẽ hiển thị tại đây để kiểm tra và xóa nếu quét nhầm."}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredRolls.map((roll, idx) => {
                  const rowKey = `${roll.ChiTietPhieuSoanHangId}-${roll.MaCay}-${idx}`;
                  const materialName =
                    getCleanMaterialName(roll.DienGiai) || roll.Item || "—";
                  const isDeletingThis =
                    deletingKey ===
                    `${roll.ChiTietPhieuSoanHangId}-${roll.MaCay}`;

                  return (
                    <article
                      key={rowKey}
                      className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs transition hover:border-blue-200 sm:p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-0.5 font-mono text-xs font-extrabold text-blue-700">
                              <Barcode size={13} />
                              {roll.MaCay}
                            </span>
                            {roll.QrTrangMapping && (
                              <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-700">
                                Thùng: {roll.QrTrangMapping}
                              </span>
                            )}
                            {roll.MaRo && (
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                                Rổ: {roll.MaRo}
                              </span>
                            )}
                          </div>

                          <p className="m-0 mt-1.5 break-words text-sm font-extrabold text-slate-900">
                            {materialName}
                          </p>

                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
                            {roll.Item && (
                              <span>
                                Mã VT: <b className="text-slate-700">{roll.Item}</b>
                              </span>
                            )}
                            {roll.MaMau && (
                              <span>
                                Màu: <b className="text-slate-700">{roll.MaMau}</b>
                              </span>
                            )}
                            {roll.Lot && (
                              <span>
                                LOT: <b className="text-slate-700">{roll.Lot}</b>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* SỐ LƯỢNG ĐÃ QUÉT */}
                        <div className="shrink-0 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-1.5 text-right">
                          <span className="block text-[10px] font-bold uppercase text-blue-600">
                            Đã soạn
                          </span>
                          <span className="block text-base font-black tabular-nums text-blue-900">
                            {formatNumber(roll.SoLuong)}{" "}
                            <span className="text-xs font-bold">
                              {roll.DVT || ""}
                            </span>
                          </span>
                        </div>
                      </div>

                      {/* FOOTER THẺ: NGƯỜI QUÉT, THỜI GIAN & NÚT XÓA */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          {roll.TenNguoiQuetXuat && (
                            <span className="inline-flex items-center gap-1">
                              <UserRound size={13} />
                              <span>{roll.TenNguoiQuetXuat}</span>
                            </span>
                          )}
                          {roll.ThoiGianQuetXuat && (
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays size={13} />
                              <span>{formatDateTime(roll.ThoiGianQuetXuat)}</span>
                            </span>
                          )}
                        </div>

                        {roll.coTheXoa ? (
                          <button
                            type="button"
                            disabled={Boolean(deletingKey)}
                            onClick={() => setConfirmTarget(roll)}
                            className="inline-flex min-h-9 touch-manipulation items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-extrabold text-rose-600 transition hover:border-rose-300 hover:bg-rose-100 active:scale-95 disabled:opacity-50"
                          >
                            {isDeletingThis ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <Trash2 size={14} strokeWidth={2.4} />
                            )}
                            <span>Xóa khỏi phiếu</span>
                          </button>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                              roll.isXacNhan
                                ? "bg-teal-50 text-teal-700"
                                : roll.daChotDot
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {roll.isXacNhan || roll.daChotDot ? (
                              <CheckCircle2 size={13} />
                            ) : (
                              <Lock size={13} />
                            )}
                            <span>{roll.lyDoKhongTheXoa || "Không thể xóa"}</span>
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* FOOTER */}
          <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))] sm:px-5">
            <p className="m-0 text-xs text-slate-500">
              Xóa cây sẽ tự động hoàn trả số lượng về tồn kho và trừ số lượng đã
              soạn trên phiếu.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 shrink-0 rounded-xl bg-slate-200 px-5 text-sm font-bold text-slate-700 transition hover:bg-slate-300 active:scale-95"
            >
              Đóng
            </button>
          </footer>
        </div>
      </Modal>

      {/* POPUP XÁC NHẬN XÓA CÂY */}
      <Modal
        open={Boolean(confirmTarget)}
        onCancel={() => !deletingKey && setConfirmTarget(null)}
        footer={null}
        centered
        width="min(420px, calc(100vw - 32px))"
        styles={{
          content: { borderRadius: 20, padding: 20 },
          body: { padding: 0 },
        }}
      >
        {confirmTarget && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-600">
                <AlertTriangle size={22} />
              </span>
              <div className="min-w-0">
                <h3 className="m-0 text-base font-extrabold text-slate-900">
                  Xác nhận xóa cây đã quét?
                </h3>
                <p className="m-0 mt-1 text-xs leading-5 text-slate-500">
                  Số lượng đã soạn của cây này sẽ được hoàn trả lại tồn kho.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-rose-100 bg-rose-50/70 p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Mã cây / tem
                </span>
                <span className="font-mono text-sm font-extrabold text-rose-700">
                  {confirmTarget.MaCay}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Số lượng hoàn trả
                </span>
                <span className="text-sm font-black text-slate-900">
                  {formatNumber(confirmTarget.SoLuong)}{" "}
                  {confirmTarget.DVT || ""}
                </span>
              </div>
              {confirmTarget.QrTrangMapping && (
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">
                    Mã thùng (QR trắng)
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-700">
                    {confirmTarget.QrTrangMapping}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={Boolean(deletingKey)}
                onClick={() => setConfirmTarget(null)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={Boolean(deletingKey)}
                onClick={handleConfirmDelete}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-rose-700 active:scale-[0.98] disabled:opacity-50"
              >
                {deletingKey ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    <span>Xóa ngay</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
