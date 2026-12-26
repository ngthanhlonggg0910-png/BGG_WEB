import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal } from "antd";
import {
  AlertCircle,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  History,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  ScanBarcode,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

import {
  getChiTietLoiCay,
  getDanhSachLoi,
  themLoiCay,
} from "../api/fabric-inspections.api";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../../../shared/components/ui/CustomToast";
import { getVietnameseDefectName } from "../utils/fabricDefectLabel";

const POINT_OPTIONS = [
  {
    value: 1,
    label: "1 điểm",
    shortLabel: "1đ",
    hint: "≤ 3 inch",
    activeClass:
      "border-sky-600 bg-sky-600 text-white shadow-[0_6px_16px_rgba(2,132,199,0.28)]",
    idleClass:
      "border-sky-200 bg-sky-50/70 text-sky-800 hover:border-sky-400 hover:bg-sky-100/80",
    chipClass: "border-sky-200 bg-sky-50 text-sky-700",
  },
  {
    value: 2,
    label: "2 điểm",
    shortLabel: "2đ",
    hint: "3 - 6 inch",
    activeClass:
      "border-amber-500 bg-amber-500 text-white shadow-[0_6px_16px_rgba(245,158,11,0.3)]",
    idleClass:
      "border-amber-200 bg-amber-50/70 text-amber-800 hover:border-amber-400 hover:bg-amber-100/80",
    chipClass: "border-amber-200 bg-amber-50 text-amber-800",
  },
  {
    value: 3,
    label: "3 điểm",
    shortLabel: "3đ",
    hint: "6 - 9 inch",
    activeClass:
      "border-orange-600 bg-orange-600 text-white shadow-[0_6px_16px_rgba(234,88,12,0.28)]",
    idleClass:
      "border-orange-200 bg-orange-50/70 text-orange-800 hover:border-orange-400 hover:bg-orange-100/80",
    chipClass: "border-orange-200 bg-orange-50 text-orange-700",
  },
  {
    value: 4,
    label: "4 điểm",
    shortLabel: "4đ",
    hint: "> 9 inch",
    activeClass:
      "border-rose-600 bg-rose-600 text-white shadow-[0_6px_16px_rgba(225,29,72,0.28)]",
    idleClass:
      "border-rose-200 bg-rose-50/70 text-rose-800 hover:border-rose-400 hover:bg-rose-100/80",
    chipClass: "border-rose-200 bg-rose-50 text-rose-700",
  },
];

const RECENT_DEFECTS_KEY = "egmf.fabricInspection.recentDefectCodes";
let cachedDefectCatalog = null;

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .trim();
}

function getPointStyle(point) {
  return POINT_OPTIONS.find((opt) => opt.value === point) || POINT_OPTIONS[0];
}

function loadRecentDefectCodes() {
  try {
    const raw = window.localStorage.getItem(RECENT_DEFECTS_KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.map(String).slice(0, 8) : [];
  } catch {
    return [];
  }
}

function saveRecentDefectCodes(codes) {
  try {
    window.localStorage.setItem(
      RECENT_DEFECTS_KEY,
      JSON.stringify(codes.slice(0, 8)),
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

function makeEntryKey(maLoi, soDiem) {
  return `${String(maLoi)}__${Number(soDiem)}`;
}

export default function QuickFabricDefectModal({
  open,
  item,
  onClose,
  onSaved,
  onScanNextRoll,
}) {
  const [catalog, setCatalog] = useState(() => cachedDefectCatalog || []);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [activePoint, setActivePoint] = useState(1);

  // Hàng đợi lỗi đang chọn: [{ key, MaLoi, TenLoi, SoDiem, SoLoi }]
  const [pendingEntries, setPendingEntries] = useState([]);
  // Lịch sử thao tác gần nhất để bấm Hoàn tác (Undo) 1 chạm
  const [undoStack, setUndoStack] = useState([]);
  // Mã lỗi vừa chạm để tạo hiệu ứng nhấn tức thì
  const [lastTappedCode, setLastTappedCode] = useState("");
  const lastTappedTimerRef = useRef(null);

  // Tab cột phải (tablet) hoặc drawer (mobile): "pending" | "saved"
  const [rightTab, setRightTab] = useState("pending");
  const [mobileQueueOpen, setMobileQueueOpen] = useState(false);

  // Danh sách lỗi đã lưu trước đó trên cây
  const [savedDefects, setSavedDefects] = useState([]);
  const [savedDefectsLoading, setSavedDefectsLoading] = useState(false);

  const [recentCodes, setRecentCodes] = useState(() => loadRecentDefectCodes());
  const [submittingMode, setSubmittingMode] = useState(null); // null | "save" | "save-and-scan"
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  const isSubmitting = submittingMode !== null;

  const loadCatalog = useCallback(async (force = false) => {
    if (!force && Array.isArray(cachedDefectCatalog) && cachedDefectCatalog.length > 0) {
      setCatalog(cachedDefectCatalog);
      return;
    }

    try {
      setCatalogLoading(true);
      const response = await getDanhSachLoi();
      if (response?.success) {
        const list = Array.isArray(response.data) ? response.data : [];
        cachedDefectCatalog = list;
        setCatalog(list);
      } else {
        setCatalog([]);
        showErrorToast(response?.message || "Lấy danh sách lỗi thất bại!");
      }
    } catch {
      showErrorToast("Có lỗi xảy ra khi lấy danh sách lỗi!");
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const loadSavedDefects = useCallback(async () => {
    if (!item?.CTId) return;
    try {
      setSavedDefectsLoading(true);
      const response = await getChiTietLoiCay(Number(item.CTId));
      if (response?.success) {
        setSavedDefects(Array.isArray(response.data) ? response.data : []);
      }
    } catch {
      // Keep UI usable even if existing defect history fails to load
    } finally {
      setSavedDefectsLoading(false);
    }
  }, [item?.CTId]);

  // Reset state mỗi lần mở modal cho 1 cây vải
  useEffect(() => {
    if (!open) return;

    setPendingEntries([]);
    setUndoStack([]);
    setSearchKeyword("");
    setActivePoint(1);
    setRightTab("pending");
    setMobileQueueOpen(false);
    setConfirmCloseOpen(false);
    setSubmittingMode(null);
    setRecentCodes(loadRecentDefectCodes());

    void loadCatalog();
    void loadSavedDefects();
  }, [open, item?.CTId, loadCatalog, loadSavedDefects]);

  useEffect(() => {
    return () => {
      if (lastTappedTimerRef.current) {
        clearTimeout(lastTappedTimerRef.current);
      }
    };
  }, []);

  // Tổng hợp số lỗi & điểm theo từng mã lỗi để hiển thị trực tiếp trên thẻ lưới
  const pendingSummaryByCode = useMemo(() => {
    const map = new Map();
    for (const entry of pendingEntries) {
      const code = String(entry.MaLoi);
      const prev = map.get(code) || { count: 0, points: 0, byPoint: {} };
      prev.count += entry.SoLoi;
      prev.points += entry.SoLoi * entry.SoDiem;
      prev.byPoint[entry.SoDiem] =
        (prev.byPoint[entry.SoDiem] || 0) + entry.SoLoi;
      map.set(code, prev);
    }
    return map;
  }, [pendingEntries]);

  const totalPendingCount = useMemo(
    () => pendingEntries.reduce((sum, entry) => sum + entry.SoLoi, 0),
    [pendingEntries],
  );

  const totalPendingPoints = useMemo(
    () =>
      pendingEntries.reduce(
        (sum, entry) => sum + entry.SoLoi * entry.SoDiem,
        0,
      ),
    [pendingEntries],
  );

  const existingPoints = Number(item?.TongDiem ?? 0) || 0;
  const projectedTotalPoints = existingPoints + totalPendingPoints;

  // Lỗi hay dùng (lọc từ catalog theo recentCodes)
  const quickRecentDefects = useMemo(() => {
    if (!recentCodes.length || !catalog.length) return [];
    const byCode = new Map(catalog.map((d) => [String(d.MaLoi), d]));
    return recentCodes.map((code) => byCode.get(String(code))).filter(Boolean);
  }, [catalog, recentCodes]);

  const filteredCatalog = useMemo(() => {
    const query = normalizeText(searchKeyword);
    if (!query) return catalog;
    return catalog.filter((defect) => {
      const code = normalizeText(defect.MaLoi);
      const viName = normalizeText(
        getVietnameseDefectName(defect.TenLoi, defect.MaLoi),
      );
      const rawName = normalizeText(defect.TenLoi);
      return (
        code.includes(query) || viName.includes(query) || rawName.includes(query)
      );
    });
  }, [catalog, searchKeyword]);

  const rememberDefectCode = useCallback((maLoi) => {
    const code = String(maLoi);
    setRecentCodes((prev) => {
      const next = [code, ...prev.filter((c) => c !== code)].slice(0, 8);
      saveRecentDefectCodes(next);
      return next;
    });
  }, []);

  // Chạm 1 lần vào lỗi -> cộng +1 ở mức điểm đang chọn
  const handleTapDefect = useCallback(
    (defect, pointOverride) => {
      if (isSubmitting) return;

      const maLoi = String(defect.MaLoi);
      const tenLoi = String(defect.TenLoi || defect.MaLoi).trim();
      const displayName = getVietnameseDefectName(tenLoi, maLoi);
      const soDiem = Number(pointOverride ?? activePoint);
      const key = makeEntryKey(maLoi, soDiem);

      setPendingEntries((prev) => {
        const existingIndex = prev.findIndex((entry) => entry.key === key);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            SoLoi: updated[existingIndex].SoLoi + 1,
          };
          return updated;
        }
        return [
          {
            key,
            MaLoi: maLoi,
            TenLoi: tenLoi,
            DisplayName: displayName,
            SoDiem: soDiem,
            SoLoi: 1,
          },
          ...prev,
        ];
      });

      setUndoStack((prev) => [{ key, MaLoi: maLoi, SoDiem: soDiem }, ...prev].slice(0, 30));
      rememberDefectCode(maLoi);

      setLastTappedCode(maLoi);
      if (lastTappedTimerRef.current) {
        clearTimeout(lastTappedTimerRef.current);
      }
      lastTappedTimerRef.current = setTimeout(() => {
        setLastTappedCode("");
      }, 280);
    },
    [activePoint, isSubmitting, rememberDefectCode],
  );

  // Giảm nhanh 1 lỗi ngay trên thẻ lưới (ưu tiên giảm ở mức điểm đang chọn, nếu không có thì giảm dòng đầu tiên của mã lỗi đó)
  const handleQuickDecrementCode = useCallback(
    (maLoi, event) => {
      event?.stopPropagation();
      if (isSubmitting) return;

      const code = String(maLoi);
      const preferredKey = makeEntryKey(code, activePoint);

      setPendingEntries((prev) => {
        let targetIndex = prev.findIndex((e) => e.key === preferredKey);
        if (targetIndex < 0) {
          targetIndex = prev.findIndex((e) => String(e.MaLoi) === code);
        }
        if (targetIndex < 0) return prev;

        const target = prev[targetIndex];
        if (target.SoLoi <= 1) {
          return prev.filter((_, idx) => idx !== targetIndex);
        }
        const next = [...prev];
        next[targetIndex] = { ...target, SoLoi: target.SoLoi - 1 };
        return next;
      });
    },
    [activePoint, isSubmitting],
  );

  // Hoàn tác thao tác chạm gần nhất
  const handleUndo = useCallback(() => {
    if (isSubmitting || undoStack.length === 0) return;

    const [latest, ...rest] = undoStack;
    setUndoStack(rest);
    setPendingEntries((prev) => {
      const index = prev.findIndex((entry) => entry.key === latest.key);
      if (index < 0) return prev;
      const target = prev[index];
      if (target.SoLoi <= 1) {
        return prev.filter((_, idx) => idx !== index);
      }
      const next = [...prev];
      next[index] = { ...target, SoLoi: target.SoLoi - 1 };
      return next;
    });
  }, [isSubmitting, undoStack]);

  // Chỉnh số lượng của 1 dòng trong danh sách chờ xác nhận
  const handleAdjustEntryQty = useCallback(
    (key, delta) => {
      if (isSubmitting) return;
      setPendingEntries((prev) => {
        const index = prev.findIndex((entry) => entry.key === key);
        if (index < 0) return prev;
        const nextQty = prev[index].SoLoi + delta;
        if (nextQty <= 0) {
          return prev.filter((_, idx) => idx !== index);
        }
        const next = [...prev];
        next[index] = { ...next[index], SoLoi: nextQty };
        return next;
      });
    },
    [isSubmitting],
  );

  // Nhập tay số lượng trực tiếp
  const handleSetEntryQty = useCallback(
    (key, rawValue) => {
      if (isSubmitting) return;
      const parsed = parseInt(String(rawValue).replace(/[^0-9]/g, ""), 10);
      if (!Number.isFinite(parsed) || parsed <= 0) return;
      setPendingEntries((prev) =>
        prev.map((entry) =>
          entry.key === key ? { ...entry, SoLoi: parsed } : entry,
        ),
      );
    },
    [isSubmitting],
  );

  // Đổi điểm 1/2/3/4 của 1 dòng đang chờ xác nhận (tự gộp nếu trùng cặp MaLoi + SoDiem mới)
  const handleChangeEntryPoint = useCallback(
    (oldKey, newPoint) => {
      if (isSubmitting) return;
      setPendingEntries((prev) => {
        const sourceIndex = prev.findIndex((entry) => entry.key === oldKey);
        if (sourceIndex < 0) return prev;
        const source = prev[sourceIndex];
        if (source.SoDiem === newPoint) return prev;

        const targetKey = makeEntryKey(source.MaLoi, newPoint);
        const existingTargetIndex = prev.findIndex(
          (entry) => entry.key === targetKey,
        );

        if (existingTargetIndex >= 0) {
          return prev
            .map((entry, idx) =>
              idx === existingTargetIndex
                ? { ...entry, SoLoi: entry.SoLoi + source.SoLoi }
                : entry,
            )
            .filter((_, idx) => idx !== sourceIndex);
        }

        const next = [...prev];
        next[sourceIndex] = {
          ...source,
          key: targetKey,
          SoDiem: newPoint,
        };
        return next;
      });
    },
    [isSubmitting],
  );

  const handleRemoveEntry = useCallback(
    (key) => {
      if (isSubmitting) return;
      setPendingEntries((prev) => prev.filter((entry) => entry.key !== key));
    },
    [isSubmitting],
  );

  const handleClearPending = useCallback(() => {
    if (isSubmitting) return;
    setPendingEntries([]);
    setUndoStack([]);
  }, [isSubmitting]);

  const handleRequestClose = () => {
    if (isSubmitting) return;
    if (pendingEntries.length > 0) {
      setConfirmCloseOpen(true);
      return;
    }
    onClose?.();
  };

  // Lưu tuần tự toàn bộ lỗi đã chọn; nếu lỗi mạng giữa chừng thì chỉ giữ lại những dòng chưa lưu
  const handleConfirmSave = async ({ scanNext = false } = {}) => {
    if (isSubmitting) return;

    if (pendingEntries.length === 0) {
      if (scanNext && onScanNextRoll) {
        onClose?.();
        onScanNextRoll();
        return;
      }
      showWarningToast("Vui lòng chạm chọn ít nhất 1 lỗi trước khi xác nhận.");
      return;
    }

    const ctId = Number(item?.CTId);
    if (!Number.isSafeInteger(ctId) || ctId <= 0) {
      showErrorToast("Không tìm thấy mã chi tiết cây vải (CTId).");
      return;
    }

    setSubmittingMode(scanNext ? "save-and-scan" : "save");

    const entriesToSave = [...pendingEntries];
    const savedKeys = new Set();
    let runningTongDiem = existingPoints;
    const diemTrungBinh = Number(item?.DiemTrungBinh ?? 0) || 0;
    let savedTotalDefects = 0;
    let savedTotalPoints = 0;

    try {
      for (const entry of entriesToSave) {
        const entryPoints = entry.SoDiem * entry.SoLoi;
        runningTongDiem += entryPoints;

        const response = await themLoiCay(
          ctId,
          entry.MaLoi,
          entry.TenLoi,
          entry.SoDiem,
          entry.SoLoi,
          runningTongDiem,
          diemTrungBinh,
        );

        if (!response?.success) {
          throw new Error(
            response?.message || `Lưu lỗi [${entry.MaLoi}] thất bại.`,
          );
        }

        savedKeys.add(entry.key);
        savedTotalDefects += entry.SoLoi;
        savedTotalPoints += entryPoints;
      }

      setPendingEntries([]);
      setUndoStack([]);
      showSuccessToast(
        `Đã xác nhận ${savedTotalDefects} lỗi (+${savedTotalPoints} điểm) cho cây ${item?.MaCayVai || ""}!`,
      );
      await onSaved?.();
      onClose?.();

      if (scanNext && onScanNextRoll) {
        onScanNextRoll();
      }
    } catch (error) {
      // Bỏ những lỗi đã lưu thành công, chỉ giữ lại những lỗi chưa lưu để bấm thử lại không bị trùng
      if (savedKeys.size > 0) {
        setPendingEntries((prev) =>
          prev.filter((entry) => !savedKeys.has(entry.key)),
        );
        await onSaved?.();
        showErrorToast(
          `${error?.message || "Lưu lỗi bị gián đoạn"}. Đã lưu ${savedKeys.size}/${entriesToSave.length} dòng — bấm Xác nhận để lưu nốt phần còn lại.`,
        );
      } else {
        showErrorToast(error?.message || "Có lỗi xảy ra khi lưu danh sách lỗi.");
      }
    } finally {
      setSubmittingMode(null);
    }
  };

  const renderQueuePanel = () => (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
      {/* Tabs: Chờ xác nhận / Đã lưu trên cây */}
      <div className="grid shrink-0 grid-cols-2 gap-1 rounded-xl border border-egmf-border-subtle bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setRightTab("pending")}
          className={`flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-extrabold transition sm:text-sm ${
            rightTab === "pending"
              ? "bg-egmf-primary text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <CheckCheck size={15} className="shrink-0" />
          <span className="truncate">Chờ lưu ({totalPendingCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setRightTab("saved")}
          className={`flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-extrabold transition sm:text-sm ${
            rightTab === "saved"
              ? "bg-slate-800 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <History size={15} className="shrink-0" />
          <span className="truncate">Đã lưu ({savedDefects.length})</span>
        </button>
      </div>

      {rightTab === "pending" ? (
        <div className="mt-2 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {pendingEntries.length > 0 && (
            <div className="mb-1.5 flex shrink-0 items-center justify-between px-0.5 text-xs">
              <span className="font-bold text-slate-500">
                {pendingEntries.length} dòng · +{totalPendingPoints} điểm
              </span>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleClearPending}
                className="font-bold text-rose-600 hover:underline disabled:opacity-50"
              >
                Xóa tất cả
              </button>
            </div>
          )}

          {pendingEntries.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
              <span className="grid size-11 place-items-center rounded-2xl bg-egmf-primary-soft text-egmf-primary">
                <AlertCircle size={22} />
              </span>
              <p className="m-0 mt-2.5 text-sm font-extrabold text-slate-700">
                Chưa chọn lỗi nào
              </p>
              <p className="m-0 mt-1 text-xs leading-5 text-slate-500">
                Chọn mức điểm <strong>1 - 2 - 3 - 4</strong> rồi chạm trực tiếp
                vào các lỗi bên trái.
              </p>
            </div>
          ) : (
            <div className="min-h-0 min-w-0 flex-1 space-y-2 overflow-y-auto overflow-x-hidden pr-0.5">
              {pendingEntries.map((entry) => {
                const ptStyle = getPointStyle(entry.SoDiem);
                const linePoints = entry.SoLoi * entry.SoDiem;
                const viName =
                  entry.DisplayName ||
                  getVietnameseDefectName(entry.TenLoi, entry.MaLoi);
                return (
                  <div
                    key={entry.key}
                    className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs"
                  >
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-extrabold text-slate-700">
                            {entry.MaLoi}
                          </span>
                          <span
                            className={`rounded-md border px-1.5 py-0.5 text-[11px] font-extrabold ${ptStyle.chipClass}`}
                          >
                            {entry.SoDiem}đ/lỗi
                          </span>
                        </div>
                        <p className="m-0 mt-1 break-words [overflow-wrap:anywhere] text-[13px] font-bold leading-snug text-slate-900">
                          {viName}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <span className="rounded-lg bg-egmf-primary-soft px-2 py-1 text-xs font-black tabular-nums text-egmf-primary-strong">
                          +{linePoints}đ
                        </span>
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleRemoveEntry(entry.key)}
                          aria-label={`Xóa lỗi ${viName}`}
                          className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      {/* Đổi nhanh điểm 1/2/3/4 */}
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4].map((pt) => {
                          const isCurrent = entry.SoDiem === pt;
                          const style = getPointStyle(pt);
                          return (
                            <button
                              key={pt}
                              type="button"
                              disabled={isSubmitting}
                              onClick={() =>
                                handleChangeEntryPoint(entry.key, pt)
                              }
                              className={`grid size-8 touch-manipulation place-items-center rounded-lg border text-xs font-extrabold transition active:scale-95 ${
                                isCurrent
                                  ? style.activeClass
                                  : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
                              }`}
                            >
                              {pt}đ
                            </button>
                          );
                        })}
                      </div>

                      {/* Tăng / giảm số lỗi */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleAdjustEntryQty(entry.key, -1)}
                          aria-label="Giảm 1 lỗi"
                          className="grid size-8 touch-manipulation place-items-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 active:scale-95 disabled:opacity-40"
                        >
                          <Minus size={15} strokeWidth={2.6} />
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          aria-label={`Số lỗi ${viName}`}
                          value={entry.SoLoi}
                          disabled={isSubmitting}
                          onChange={(e) =>
                            handleSetEntryQty(entry.key, e.target.value)
                          }
                          className="h-8 w-10 rounded-lg border border-slate-200 bg-white text-center text-sm font-black tabular-nums text-slate-900 outline-none focus:border-egmf-primary"
                        />
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleAdjustEntryQty(entry.key, 1)}
                          aria-label="Tăng 1 lỗi"
                          className="grid size-8 touch-manipulation place-items-center rounded-lg border border-egmf-primary bg-egmf-primary text-white transition hover:bg-egmf-primary-strong active:scale-95 disabled:opacity-40"
                        >
                          <Plus size={15} strokeWidth={2.6} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-2 min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
          {savedDefectsLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-xs font-semibold text-slate-500">
              <Loader2 size={16} className="animate-spin text-egmf-primary" />
              Đang tải lỗi đã lưu...
            </div>
          ) : savedDefects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-xs font-semibold text-slate-500">
              Cây vải này chưa có lỗi nào được lưu trước đó.
            </div>
          ) : (
            <div className="space-y-1.5">
              {savedDefects.map((defect, idx) => (
                <div
                  key={defect.CTLId ?? `${defect.MaLoi}-${idx}`}
                  className="flex min-w-0 items-center justify-between gap-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-mono font-extrabold text-slate-600">
                      {defect.MaLoi || "—"}
                    </span>
                    <p className="m-0 mt-0.5 break-words [overflow-wrap:anywhere] font-bold text-slate-800">
                      {getVietnameseDefectName(defect.TenLoi, "—")}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-white px-2 py-1 font-extrabold tabular-nums text-egmf-primary-strong shadow-2xs">
                    {defect.TongDIem ?? defect.TongDiem ?? 0}đ
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      <Modal
        open={open}
        onCancel={handleRequestClose}
        footer={null}
        closeIcon={null}
        centered
        maskClosable={!isSubmitting}
        width="min(1040px, calc(100vw - 12px))"
        styles={{
          wrapper: {
            overflow: "hidden",
            padding: 0,
          },
          content: {
            overflow: "hidden",
            padding: 0,
            borderRadius: 16,
            maxHeight: "calc(100dvh - 12px)",
            display: "flex",
            flexDirection: "column",
          },
          body: {
            padding: 0,
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          },
        }}
      >
        <div className="flex h-[calc(100dvh-12px)] max-h-[820px] w-full max-w-full flex-col overflow-hidden bg-slate-50">
          {/* 1. STICKY HEADER GỌN NHẸ */}
          <header className="shrink-0 border-b border-slate-200 bg-white px-3 py-2.5 sm:px-5">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="shrink-0 rounded-md bg-egmf-primary px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                    Kiểm lỗi
                  </span>
                  <h2 className="m-0 min-w-0 truncate text-[15px] font-black text-slate-900 sm:text-lg">
                    {item?.MaCayVai || "Cây vải"}
                  </h2>
                </div>
                <p className="m-0 mt-0.5 truncate text-[11px] font-medium text-slate-500">
                  {item?.MaHang ? `${item.MaHang}` : ""}
                  {item?.Lot ? ` · LOT ${item.Lot}` : ""}
                  {item?.SoRoll ? ` · Roll ${item.SoRoll}` : ""}
                  <span className="font-extrabold text-slate-700 sm:hidden">
                    {" "}
                    · {existingPoints}
                    {totalPendingPoints > 0 ? `+${totalPendingPoints}` : ""}đ
                  </span>
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 sm:flex">
                  <div className="text-right">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      Điểm cây
                    </span>
                    <span className="block text-sm font-black tabular-nums text-slate-800">
                      {existingPoints}
                      {totalPendingPoints > 0 && (
                        <span className="text-egmf-primary">
                          {" "}
                          +{totalPendingPoints} = {projectedTotalPoints}đ
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                {undoStack.length > 0 && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleUndo}
                    title="Hoàn tác thao tác vừa chạm"
                    className="inline-flex h-9 touch-manipulation items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2 text-xs font-extrabold text-amber-800 transition hover:bg-amber-100 active:scale-95 disabled:opacity-40"
                  >
                    <RotateCcw size={14} />
                    <span className="hidden sm:inline">Hoàn tác</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleRequestClose}
                  aria-label="Đóng bảng kiểm lỗi"
                  className="grid size-9 touch-manipulation place-items-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-200 active:scale-95 disabled:opacity-40"
                >
                  <X size={19} strokeWidth={2.5} />
                </button>
              </div>
            </div>

            {/* Thanh chọn mức điểm 1 / 2 / 3 / 4 gọn & to rõ */}
            <div className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-2">
              {POINT_OPTIONS.map((opt) => {
                const active = activePoint === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setActivePoint(opt.value)}
                    aria-pressed={active}
                    className={`flex min-h-[42px] touch-manipulation flex-col items-center justify-center rounded-xl border-2 px-1 py-1 transition active:scale-[0.97] ${
                      active ? opt.activeClass : opt.idleClass
                    }`}
                  >
                    <span className="text-[15px] font-black leading-none sm:text-base">
                      {opt.shortLabel}
                    </span>
                    <span
                      className={`mt-0.5 text-[10px] font-bold leading-none ${
                        active ? "text-white/90" : "opacity-75"
                      }`}
                    >
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </header>

          {/* 2. BODY: CUỘN ĐỘC LẬP — KHÔNG BAO GIỜ ĐẨY FOOTER RA KHỎI MÀN HÌNH */}
          <div className="grid min-h-0 min-w-0 flex-1 overflow-hidden md:grid-cols-[minmax(0,1.4fr)_minmax(290px,1fr)]">
            {/* Trên Mobile, nếu đang mở Xem/Sửa hàng đợi thì hiện panel hàng đợi thay thế lưới lỗi để Footer luôn ghim chặt */}
            {mobileQueueOpen && (
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white p-3 md:hidden">
                {renderQueuePanel()}
              </div>
            )}

            {/* Cột trái: Tìm kiếm + Hay dùng + Lưới chọn lỗi Tiếng Việt */}
            <div
              className={`${
                mobileQueueOpen ? "hidden md:flex" : "flex"
              } min-h-0 min-w-0 flex-col overflow-hidden border-slate-200 p-2.5 sm:p-4 md:border-r`}
            >
              {/* Tìm nhanh lỗi */}
              <div className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-2xs transition focus-within:border-egmf-primary focus-within:ring-4 focus-within:ring-egmf-primary/10">
                <Search size={16} className="shrink-0 text-egmf-primary" />
                <input
                  type="search"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="Tìm nhanh mã hoặc tên lỗi tiếng Việt..."
                  aria-label="Tìm nhanh lỗi vải"
                  autoComplete="off"
                  className="h-full min-w-0 flex-1 bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
                />
                {searchKeyword && (
                  <button
                    type="button"
                    onClick={() => setSearchKeyword("")}
                    aria-label="Xóa từ khóa tìm lỗi"
                    className="grid size-6 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Hàng lỗi hay dùng (chỉ tiếng Việt, không tràn viền) */}
              {!searchKeyword && quickRecentDefects.length > 0 && (
                <div className="mt-2 shrink-0 min-w-0">
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-slate-400">
                    <Sparkles size={11} className="text-amber-500" />
                    <span>Hay dùng</span>
                  </div>
                  <div className="flex min-w-0 gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {quickRecentDefects.map((defect) => {
                      const summary = pendingSummaryByCode.get(
                        String(defect.MaLoi),
                      );
                      const viName = getVietnameseDefectName(
                        defect.TenLoi,
                        defect.MaLoi,
                      );
                      return (
                        <button
                          key={`recent-${defect.MaLoi}`}
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleTapDefect(defect)}
                          className={`inline-flex max-w-[165px] shrink-0 touch-manipulation items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-extrabold transition active:scale-95 ${
                            summary
                              ? "border-egmf-primary bg-egmf-primary text-white shadow-2xs"
                              : "border-slate-200 bg-white text-slate-700 hover:border-egmf-primary hover:text-egmf-primary"
                          }`}
                        >
                          <span className="min-w-0 truncate">{viName}</span>
                          {summary && (
                            <span className="shrink-0 rounded-full bg-white/25 px-1.5 py-0.5 text-[10px] font-black tabular-nums">
                              {summary.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Lưới thẻ lỗi tiếng Việt — min-w-0 + overflow-hidden chống tràn tuyệt đối */}
              <div className="mt-2 min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden pr-0.5">
                {catalogLoading ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm font-semibold text-slate-500">
                    <Loader2 size={24} className="animate-spin text-egmf-primary" />
                    <span>Đang tải danh sách lỗi vải...</span>
                  </div>
                ) : filteredCatalog.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center">
                    <p className="m-0 text-sm font-bold text-slate-700">
                      Không tìm thấy lỗi phù hợp
                    </p>
                    {searchKeyword && (
                      <button
                        type="button"
                        onClick={() => setSearchKeyword("")}
                        className="mt-3 rounded-xl bg-egmf-primary-soft px-4 py-2 text-xs font-extrabold text-egmf-primary"
                      >
                        Hiển thị tất cả lỗi
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
                    {filteredCatalog.map((defect) => {
                      const code = String(defect.MaLoi);
                      const viName = getVietnameseDefectName(defect.TenLoi, code);
                      const summary = pendingSummaryByCode.get(code);
                      const isJustTapped = lastTappedCode === code;
                      const activePtStyle = getPointStyle(activePoint);

                      return (
                        <div
                          key={code}
                          role="button"
                          tabIndex={0}
                          onClick={() => handleTapDefect(defect)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleTapDefect(defect);
                            }
                          }}
                          className={`relative flex min-h-[76px] min-w-0 cursor-pointer select-none flex-col justify-between overflow-hidden rounded-2xl border-2 p-2.5 text-left transition-all duration-100 touch-manipulation active:scale-[0.96] sm:min-h-[84px] sm:p-3 ${
                            isJustTapped
                              ? "scale-[0.97] border-egmf-primary bg-egmf-primary-tint ring-4 ring-egmf-primary/20"
                              : summary
                                ? "border-egmf-primary bg-blue-50/75 shadow-sm"
                                : "border-slate-200 bg-white hover:border-egmf-primary-border hover:bg-slate-50/80"
                          }`}
                        >
                          <div className="flex min-w-0 items-start justify-between gap-1">
                            <span
                              className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-extrabold leading-tight ${
                                summary
                                  ? "bg-egmf-primary text-white"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {code}
                            </span>

                            {summary ? (
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  disabled={isSubmitting}
                                  onClick={(e) =>
                                    handleQuickDecrementCode(code, e)
                                  }
                                  aria-label={`Giảm 1 lỗi ${viName}`}
                                  className="grid size-6 place-items-center rounded-md border border-blue-200 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-600 active:scale-90"
                                >
                                  <Minus size={13} strokeWidth={2.8} />
                                </button>
                                <span className="inline-flex min-w-6 items-center justify-center rounded-md bg-egmf-primary px-1.5 py-0.5 text-xs font-black tabular-nums text-white">
                                  {summary.count}
                                </span>
                              </div>
                            ) : (
                              <span
                                className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold opacity-80 ${activePtStyle.chipClass}`}
                              >
                                +{activePoint}đ
                              </span>
                            )}
                          </div>

                          <p className="m-0 mt-1.5 break-words [overflow-wrap:anywhere] line-clamp-2 text-[13px] font-extrabold leading-snug text-slate-900 sm:text-sm">
                            {viName}
                          </p>

                          {summary && (
                            <div className="mt-1 flex flex-wrap items-center gap-1">
                              {Object.entries(summary.byPoint).map(
                                ([pt, qty]) => (
                                  <span
                                    key={pt}
                                    className={`rounded border px-1 py-0.5 text-[10px] font-extrabold tabular-nums ${getPointStyle(Number(pt)).chipClass}`}
                                  >
                                    {qty}×{pt}đ
                                  </span>
                                ),
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Cột phải (hiển thị luôn trên Tablet / Desktop >= md) */}
            <aside className="hidden min-h-0 min-w-0 flex-col overflow-hidden bg-white p-3.5 md:flex">
              {renderQueuePanel()}
            </aside>
          </div>

          {/* 3. STICKY FOOTER: LUÔN GHIM CHẶT Ở ĐÁY — KHÔNG BAO GIỜ PHẢI SCROLL ĐỂ THẤY NÚT XÁC NHẬN */}
          <footer className="shrink-0 border-t border-slate-200 bg-white px-3 py-2 pb-[calc(8px+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(15,23,42,0.06)] sm:px-5 sm:py-2.5">
            {/* Thanh mở rộng / quay lại trên Mobile */}
            <button
              type="button"
              onClick={() => setMobileQueueOpen((prev) => !prev)}
              className="mb-2 flex w-full min-w-0 touch-manipulation items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left md:hidden"
            >
              <div className="flex min-w-0 items-center gap-2 text-xs font-extrabold text-slate-800">
                <span
                  className={`inline-flex shrink-0 items-center justify-center rounded-lg px-2 py-0.5 text-xs font-black tabular-nums ${
                    totalPendingCount > 0
                      ? "bg-egmf-primary text-white"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {totalPendingCount} lỗi
                </span>
                <span className="truncate">
                  {totalPendingPoints > 0
                    ? `+${totalPendingPoints} điểm mới`
                    : `Đã lưu: ${savedDefects.length} dòng`}
                </span>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-egmf-primary">
                <span>{mobileQueueOpen ? "Chọn thêm lỗi" : "Xem / Sửa"}</span>
                {mobileQueueOpen ? (
                  <ChevronDown size={15} />
                ) : (
                  <ChevronUp size={15} />
                )}
              </span>
            </button>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="hidden items-center gap-2 text-sm md:flex">
                <span className="rounded-lg bg-egmf-primary-soft px-2.5 py-1 font-black tabular-nums text-egmf-primary-strong">
                  {totalPendingCount} lỗi mới
                </span>
                <span className="font-bold text-slate-600">
                  +{totalPendingPoints} điểm
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <button
                  type="button"
                  disabled={isSubmitting || pendingEntries.length === 0}
                  onClick={() => handleConfirmSave({ scanNext: false })}
                  className="inline-flex min-h-[46px] min-w-0 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-egmf-primary px-3 text-sm font-extrabold text-white shadow-egmf-primary-compact transition hover:bg-egmf-primary-strong active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[170px] sm:px-5"
                >
                  {submittingMode === "save" ? (
                    <>
                      <Loader2 size={16} className="shrink-0 animate-spin" />
                      <span className="truncate">Đang lưu...</span>
                    </>
                  ) : (
                    <>
                      <Check size={17} strokeWidth={2.7} className="shrink-0" />
                      <span className="truncate">
                        Xác nhận
                        {totalPendingCount > 0 ? ` (${totalPendingCount})` : ""}
                      </span>
                    </>
                  )}
                </button>

                {onScanNextRoll && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleConfirmSave({ scanNext: true })}
                    className="inline-flex min-h-[46px] min-w-0 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[195px] sm:px-5"
                  >
                    {submittingMode === "save-and-scan" ? (
                      <>
                        <Loader2 size={16} className="shrink-0 animate-spin" />
                        <span className="truncate">Đang lưu...</span>
                      </>
                    ) : (
                      <>
                        <ScanBarcode
                          size={17}
                          strokeWidth={2.3}
                          className="shrink-0"
                        />
                        <span className="truncate">
                          {totalPendingCount > 0
                            ? "Lưu & Quét tiếp"
                            : "Quét cây khác"}
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </footer>
        </div>
      </Modal>

      {/* Xác nhận khi thoát mà còn lỗi chưa lưu */}
      <Modal
        open={confirmCloseOpen}
        onCancel={() => setConfirmCloseOpen(false)}
        footer={null}
        centered
        width="min(400px, calc(100vw - 32px))"
        styles={{
          content: { borderRadius: 18, padding: 20 },
          body: { padding: 0 },
        }}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
              <AlertCircle size={22} />
            </span>
            <div>
              <h3 className="m-0 text-base font-extrabold text-slate-900">
                Chưa xác nhận lưu lỗi
              </h3>
              <p className="m-0 mt-1 text-sm text-slate-600">
                Bạn đang chọn <strong>{totalPendingCount} lỗi</strong> (+
                {totalPendingPoints} điểm) chưa lưu. Nếu thoát ngay các lỗi này
                sẽ bị bỏ qua.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmCloseOpen(false)}
              className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Ở lại
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmCloseOpen(false);
                setPendingEntries([]);
                setUndoStack([]);
                onClose?.();
              }}
              className="min-h-11 rounded-xl bg-rose-600 px-4 text-sm font-extrabold text-white hover:bg-rose-700"
            >
              Bỏ & Thoát
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
