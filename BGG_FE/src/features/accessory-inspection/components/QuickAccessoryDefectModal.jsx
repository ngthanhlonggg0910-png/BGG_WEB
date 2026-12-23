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
  Search,
  Settings2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

import {
  getAccessoryDefects,
  khaiBaoLoiPhuLieu,
} from "../api/accessoryInspectionApi";
import AccessoryDefectCatalogPanel from "./AccessoryDefectCatalogPanel";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../../../shared/components/ui/CustomToast";
import { formatDateTime } from "../../../shared/utils/formatDateTime";

const STEP_OPTIONS = [
  {
    value: 1,
    shortLabel: "+1",
    hint: "Mỗi chạm +1",
    activeClass:
      "border-egmf-primary bg-egmf-primary text-white shadow-[0_6px_16px_rgba(37,99,235,0.28)]",
    idleClass:
      "border-blue-200 bg-blue-50/70 text-blue-800 hover:border-blue-400 hover:bg-blue-100/80",
  },
  {
    value: 5,
    shortLabel: "+5",
    hint: "Mỗi chạm +5",
    activeClass:
      "border-indigo-600 bg-indigo-600 text-white shadow-[0_6px_16px_rgba(79,70,229,0.28)]",
    idleClass:
      "border-indigo-200 bg-indigo-50/70 text-indigo-800 hover:border-indigo-400 hover:bg-indigo-100/80",
  },
  {
    value: 10,
    shortLabel: "+10",
    hint: "Mỗi chạm +10",
    activeClass:
      "border-amber-500 bg-amber-500 text-white shadow-[0_6px_16px_rgba(245,158,11,0.3)]",
    idleClass:
      "border-amber-200 bg-amber-50/70 text-amber-800 hover:border-amber-400 hover:bg-amber-100/80",
  },
  {
    value: 50,
    shortLabel: "+50",
    hint: "Mỗi chạm +50",
    activeClass:
      "border-orange-600 bg-orange-600 text-white shadow-[0_6px_16px_rgba(234,88,12,0.28)]",
    idleClass:
      "border-orange-200 bg-orange-50/70 text-orange-800 hover:border-orange-400 hover:bg-orange-100/80",
  },
];

const SEVERITY_FILTERS = [
  { key: "ALL", label: "Tất cả" },
  { key: "Nhe", label: "Nhẹ" },
  { key: "Nang", label: "Nặng" },
  { key: "NghiemTrong", label: "Nghiêm trọng" },
];

const RECENT_DEFECTS_KEY = "egmf.accessoryInspection.recentDefectCodes";
let cachedAccessoryDefectCatalog = null;

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .trim();
}

function roundQty(value) {
  return Math.round((Number(value) + Number.EPSILON) * 10000) / 10000;
}

function formatQty(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString("vi-VN", { maximumFractionDigits: 4 });
}

function getSeverityMeta(defect) {
  if (defect?.NghiemTrong) {
    return {
      key: "NghiemTrong",
      label: "Nghiêm trọng",
      chipClass: "border-red-200 bg-red-50 text-red-700",
    };
  }
  if (defect?.Nang) {
    return {
      key: "Nang",
      label: "Nặng",
      chipClass: "border-orange-200 bg-orange-50 text-orange-700",
    };
  }
  if (defect?.Nhe) {
    return {
      key: "Nhe",
      label: "Nhẹ",
      chipClass: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }
  return null;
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

export default function QuickAccessoryDefectModal({
  open,
  ctpgdId,
  item,
  tenNguoiTao,
  declaredDefects = [],
  onClose,
  onSaved,
  onDeleteDeclaredDefect,
}) {
  const [catalog, setCatalog] = useState(
    () => cachedAccessoryDefectCatalog || [],
  );
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [activeStep, setActiveStep] = useState(1);

  // Hàng đợi lỗi đang chọn: [{ MaLoi, TenLoi, TenLoiEN, Nhe, Nang, NghiemTrong, SoLuongLoi, rawInput }]
  const [pendingEntries, setPendingEntries] = useState([]);
  // Lịch sử chạm để Hoàn tác (Undo) 1 chạm: [{ MaLoi, delta }]
  const [undoStack, setUndoStack] = useState([]);
  const [lastTappedCode, setLastTappedCode] = useState("");
  const lastTappedTimerRef = useRef(null);

  const [rightTab, setRightTab] = useState("pending");
  const [mobileQueueOpen, setMobileQueueOpen] = useState(false);
  const [recentCodes, setRecentCodes] = useState(() => loadRecentDefectCodes());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);

  const loadCatalog = useCallback(async (force = false) => {
    const hasCache =
      Array.isArray(cachedAccessoryDefectCatalog) &&
      cachedAccessoryDefectCatalog.length > 0;

    if (hasCache) {
      setCatalog(cachedAccessoryDefectCatalog);
    }

    try {
      if (!hasCache || force) {
        setCatalogLoading(true);
      }
      const response = await getAccessoryDefects();
      if (response?.success) {
        const list = Array.isArray(response.data) ? response.data : [];
        cachedAccessoryDefectCatalog = list;
        setCatalog(list);
      } else if (!hasCache) {
        setCatalog([]);
        showErrorToast(
          response?.message || "Không thể lấy danh sách lỗi phụ liệu.",
        );
      }
    } catch (err) {
      if (!hasCache) {
        showErrorToast(
          err?.message || "Có lỗi xảy ra khi lấy danh sách lỗi phụ liệu.",
        );
      }
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;

    setPendingEntries([]);
    setUndoStack([]);
    setSearchKeyword("");
    setSeverityFilter("ALL");
    setActiveStep(1);
    setRightTab("pending");
    setMobileQueueOpen(false);
    setConfirmCloseOpen(false);
    setIsSubmitting(false);
    setRecentCodes(loadRecentDefectCodes());

    void loadCatalog();
  }, [open, ctpgdId, loadCatalog]);

  useEffect(() => {
    return () => {
      if (lastTappedTimerRef.current) {
        clearTimeout(lastTappedTimerRef.current);
      }
    };
  }, []);

  const pendingByCode = useMemo(() => {
    const map = new Map();
    for (const entry of pendingEntries) {
      map.set(String(entry.MaLoi), entry);
    }
    return map;
  }, [pendingEntries]);

  const totalPendingQty = useMemo(
    () =>
      roundQty(
        pendingEntries.reduce(
          (sum, entry) => sum + (Number(entry.SoLuongLoi) || 0),
          0,
        ),
      ),
    [pendingEntries],
  );

  const existingSavedQty = useMemo(
    () =>
      roundQty(
        declaredDefects.reduce(
          (sum, d) => sum + (Number(d?.SoLuongLoi) || 0),
          0,
        ),
      ),
    [declaredDefects],
  );

  const projectedTotalQty = roundQty(existingSavedQty + totalPendingQty);

  const quickRecentDefects = useMemo(() => {
    if (!recentCodes.length || !catalog.length) return [];
    const byCode = new Map(catalog.map((d) => [String(d.MaLoi), d]));
    return recentCodes.map((code) => byCode.get(String(code))).filter(Boolean);
  }, [catalog, recentCodes]);

  const filteredCatalog = useMemo(() => {
    const query = normalizeText(searchKeyword);
    return catalog.filter((defect) => {
      if (severityFilter === "Nhe" && !defect?.Nhe) return false;
      if (severityFilter === "Nang" && !defect?.Nang) return false;
      if (severityFilter === "NghiemTrong" && !defect?.NghiemTrong) {
        return false;
      }
      if (!query) return true;
      return [defect.MaLoi, defect.TenLoi, defect.TenLoiEN]
        .filter(Boolean)
        .some((val) => normalizeText(val).includes(query));
    });
  }, [catalog, searchKeyword, severityFilter]);

  const rememberDefectCode = useCallback((maLoi) => {
    const code = String(maLoi);
    setRecentCodes((prev) => {
      const next = [code, ...prev.filter((c) => c !== code)].slice(0, 8);
      saveRecentDefectCodes(next);
      return next;
    });
  }, []);

  const handleTapDefect = useCallback(
    (defect, stepOverride) => {
      if (isSubmitting) return;

      const maLoi = String(defect.MaLoi);
      const delta = roundQty(Number(stepOverride ?? activeStep) || 1);

      setPendingEntries((prev) => {
        const existingIndex = prev.findIndex(
          (entry) => String(entry.MaLoi) === maLoi,
        );
        if (existingIndex >= 0) {
          const updated = [...prev];
          const nextQty = roundQty(
            (Number(updated[existingIndex].SoLuongLoi) || 0) + delta,
          );
          updated[existingIndex] = {
            ...updated[existingIndex],
            SoLuongLoi: nextQty,
            rawInput: String(nextQty),
          };
          return updated;
        }
        return [
          {
            MaLoi: maLoi,
            TenLoi: String(defect.TenLoi || maLoi),
            TenLoiEN: defect.TenLoiEN || null,
            Nhe: Boolean(defect.Nhe),
            Nang: Boolean(defect.Nang),
            NghiemTrong: Boolean(defect.NghiemTrong),
            SoLuongLoi: delta,
            rawInput: String(delta),
          },
          ...prev,
        ];
      });

      setUndoStack((prev) => [{ MaLoi: maLoi, delta }, ...prev].slice(0, 40));
      rememberDefectCode(maLoi);

      setLastTappedCode(maLoi);
      if (lastTappedTimerRef.current) {
        clearTimeout(lastTappedTimerRef.current);
      }
      lastTappedTimerRef.current = setTimeout(() => {
        setLastTappedCode("");
      }, 260);
    },
    [activeStep, isSubmitting, rememberDefectCode],
  );

  const handleQuickDecrementCode = useCallback(
    (maLoi, event) => {
      event?.stopPropagation();
      if (isSubmitting) return;

      const code = String(maLoi);
      setPendingEntries((prev) => {
        const targetIndex = prev.findIndex((e) => String(e.MaLoi) === code);
        if (targetIndex < 0) return prev;

        const target = prev[targetIndex];
        const nextQty = roundQty((Number(target.SoLuongLoi) || 0) - activeStep);
        if (nextQty <= 0) {
          return prev.filter((_, idx) => idx !== targetIndex);
        }
        const next = [...prev];
        next[targetIndex] = {
          ...target,
          SoLuongLoi: nextQty,
          rawInput: String(nextQty),
        };
        return next;
      });
    },
    [activeStep, isSubmitting],
  );

  const handleUndo = useCallback(() => {
    if (isSubmitting || undoStack.length === 0) return;

    const [latest, ...rest] = undoStack;
    setUndoStack(rest);
    setPendingEntries((prev) => {
      const index = prev.findIndex(
        (entry) => String(entry.MaLoi) === String(latest.MaLoi),
      );
      if (index < 0) return prev;
      const target = prev[index];
      const nextQty = roundQty(
        (Number(target.SoLuongLoi) || 0) - (Number(latest.delta) || 1),
      );
      if (nextQty <= 0) {
        return prev.filter((_, idx) => idx !== index);
      }
      const next = [...prev];
      next[index] = {
        ...target,
        SoLuongLoi: nextQty,
        rawInput: String(nextQty),
      };
      return next;
    });
  }, [isSubmitting, undoStack]);

  const handleAdjustEntryQty = useCallback(
    (maLoi, delta) => {
      if (isSubmitting) return;
      const code = String(maLoi);
      setPendingEntries((prev) => {
        const index = prev.findIndex((entry) => String(entry.MaLoi) === code);
        if (index < 0) return prev;
        const nextQty = roundQty(
          (Number(prev[index].SoLuongLoi) || 0) + Number(delta),
        );
        if (nextQty <= 0) {
          return prev.filter((_, idx) => idx !== index);
        }
        const next = [...prev];
        next[index] = {
          ...next[index],
          SoLuongLoi: nextQty,
          rawInput: String(nextQty),
        };
        return next;
      });
    },
    [isSubmitting],
  );

  const handleSetEntryQty = useCallback(
    (maLoi, rawValue) => {
      if (isSubmitting) return;
      const code = String(maLoi);
      const cleaned = String(rawValue).replace(",", ".");
      if (cleaned !== "" && !/^\d*\.?\d*$/.test(cleaned)) return;

      const parsed = Number(cleaned);
      setPendingEntries((prev) =>
        prev.map((entry) => {
          if (String(entry.MaLoi) !== code) return entry;
          return {
            ...entry,
            rawInput: cleaned,
            SoLuongLoi:
              cleaned !== "" && Number.isFinite(parsed) && parsed > 0
                ? roundQty(parsed)
                : 0,
          };
        }),
      );
    },
    [isSubmitting],
  );

  const handleBlurEntryQty = useCallback((maLoi) => {
    const code = String(maLoi);
    setPendingEntries((prev) => {
      const target = prev.find((e) => String(e.MaLoi) === code);
      if (!target) return prev;
      if (!target.SoLuongLoi || target.SoLuongLoi <= 0) {
        return prev.filter((e) => String(e.MaLoi) !== code);
      }
      return prev.map((e) =>
        String(e.MaLoi) === code
          ? { ...e, rawInput: String(e.SoLuongLoi) }
          : e,
      );
    });
  }, []);

  const handleRemoveEntry = useCallback(
    (maLoi) => {
      if (isSubmitting) return;
      const code = String(maLoi);
      setPendingEntries((prev) =>
        prev.filter((entry) => String(entry.MaLoi) !== code),
      );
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

  const handleConfirmSave = async () => {
    if (isSubmitting) return;

    const validEntries = pendingEntries.filter(
      (entry) => Number(entry.SoLuongLoi) > 0,
    );

    if (validEntries.length === 0) {
      showWarningToast("Vui lòng chạm chọn ít nhất 1 lỗi có số lượng > 0.");
      return;
    }

    const parsedCtpgdId = Number(ctpgdId);
    if (!Number.isSafeInteger(parsedCtpgdId) || parsedCtpgdId <= 0) {
      showErrorToast("Không tìm thấy mã chi tiết phiếu giám định (CTPGDId).");
      return;
    }

    setIsSubmitting(true);
    const savedCodes = new Set();
    let savedTotalQty = 0;

    try {
      for (const entry of validEntries) {
        const response = await khaiBaoLoiPhuLieu({
          CTPGDId: parsedCtpgdId,
          MaLoi: entry.MaLoi,
          SoLuongLoi: entry.SoLuongLoi,
          TenNguoiTao: tenNguoiTao || "",
        });

        if (!response?.success || response?.data?.KetQua !== 1) {
          throw new Error(
            response?.message || `Lưu lỗi [${entry.MaLoi}] thất bại.`,
          );
        }

        savedCodes.add(String(entry.MaLoi));
        savedTotalQty = roundQty(savedTotalQty + entry.SoLuongLoi);
      }

      setPendingEntries([]);
      setUndoStack([]);
      showSuccessToast(
        `Đã lưu ${validEntries.length} loại lỗi (tổng SL: ${formatQty(savedTotalQty)})!`,
      );
      await onSaved?.();
      onClose?.();
    } catch (error) {
      if (savedCodes.size > 0) {
        setPendingEntries((prev) =>
          prev.filter((entry) => !savedCodes.has(String(entry.MaLoi))),
        );
        await onSaved?.();
        showErrorToast(
          `${error?.message || "Lưu lỗi bị gián đoạn"}. Đã lưu ${savedCodes.size}/${validEntries.length} dòng — nhấn Xác nhận để lưu nốt phần còn lại.`,
        );
      } else {
        showErrorToast(
          error?.message || "Có lỗi xảy ra khi khai báo lỗi phụ liệu.",
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const materialTitle =
    item?.TenChungLoai || item?.DienGiai || item?.MatVatTuGhep || "Phụ liệu";
  const unitLabel = item?.DVT ? ` ${item.DVT}` : "";

  const renderQueuePanel = () => (
    <div className="flex h-full min-h-0 flex-col">
      <div className="grid shrink-0 grid-cols-2 gap-1 rounded-xl border border-egmf-border-subtle bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setRightTab("pending")}
          className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-extrabold transition sm:text-sm ${
            rightTab === "pending"
              ? "bg-egmf-primary text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <CheckCheck size={15} />
          <span>Chờ lưu ({pendingEntries.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setRightTab("saved")}
          className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-extrabold transition sm:text-sm ${
            rightTab === "saved"
              ? "bg-slate-800 text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <History size={15} />
          <span>Đã lưu ({declaredDefects.length})</span>
        </button>
      </div>

      {rightTab === "pending" ? (
        <div className="mt-2.5 flex min-h-0 flex-1 flex-col">
          {pendingEntries.length > 0 && (
            <div className="mb-2 flex items-center justify-between px-0.5 text-xs">
              <span className="font-bold text-slate-600">
                {pendingEntries.length} mã lỗi · Tổng SL:{" "}
                <strong className="text-egmf-primary">
                  {formatQty(totalPendingQty)}
                  {unitLabel}
                </strong>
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
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-egmf-primary-soft text-egmf-primary">
                <AlertCircle size={24} />
              </span>
              <p className="m-0 mt-3 text-sm font-extrabold text-slate-700">
                Chưa chọn lỗi nào
              </p>
              <p className="m-0 mt-1 text-xs leading-5 text-slate-500">
                Chọn bước cộng nhanh <strong>+1 / +5 / +10 / +50</strong> rồi
                chạm trực tiếp vào các thẻ lỗi bên trái.
              </p>
            </div>
          ) : (
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5">
              {pendingEntries.map((entry) => {
                const sev = getSeverityMeta(entry);
                return (
                  <div
                    key={entry.MaLoi}
                    className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-extrabold text-slate-700">
                            {entry.MaLoi}
                          </span>
                          {sev && (
                            <span
                              className={`rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold ${sev.chipClass}`}
                            >
                              {sev.label}
                            </span>
                          )}
                        </div>
                        <p className="m-0 mt-1 break-words text-[13px] font-bold leading-snug text-slate-900">
                          {entry.TenLoi}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleRemoveEntry(entry.MaLoi)}
                        aria-label={`Xóa lỗi ${entry.TenLoi}`}
                        className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      <span className="text-[11px] font-bold text-slate-500">
                        Số lượng lỗi{unitLabel ? ` (${item.DVT})` : ""}:
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleAdjustEntryQty(entry.MaLoi, -1)}
                          aria-label="Giảm 1"
                          className="grid size-9 touch-manipulation place-items-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 active:scale-95 disabled:opacity-40"
                        >
                          <Minus size={16} strokeWidth={2.6} />
                        </button>
                        <input
                          type="text"
                          inputMode="decimal"
                          aria-label={`Số lượng lỗi ${entry.TenLoi}`}
                          value={entry.rawInput ?? String(entry.SoLuongLoi)}
                          disabled={isSubmitting}
                          onChange={(e) =>
                            handleSetEntryQty(entry.MaLoi, e.target.value)
                          }
                          onBlur={() => handleBlurEntryQty(entry.MaLoi)}
                          className="h-9 w-16 rounded-lg border border-slate-200 bg-white px-1.5 text-center text-sm font-black tabular-nums text-slate-900 outline-none focus:border-egmf-primary"
                        />
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleAdjustEntryQty(entry.MaLoi, 1)}
                          aria-label="Tăng 1"
                          className="grid size-9 touch-manipulation place-items-center rounded-lg border border-egmf-primary bg-egmf-primary text-white transition hover:bg-egmf-primary-strong active:scale-95 disabled:opacity-40"
                        >
                          <Plus size={16} strokeWidth={2.6} />
                        </button>
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleAdjustEntryQty(entry.MaLoi, 5)}
                          className="h-9 touch-manipulation rounded-lg border border-blue-200 bg-blue-50 px-2 text-xs font-extrabold text-blue-700 transition hover:bg-blue-100 active:scale-95 disabled:opacity-40"
                        >
                          +5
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
        <div className="mt-2.5 min-h-0 flex-1 overflow-y-auto">
          {declaredDefects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-xs font-semibold text-slate-500">
              Vật tư này chưa có lỗi nào được lưu trước đó.
            </div>
          ) : (
            <div className="space-y-1.5">
              {declaredDefects.map((defect, idx) => {
                const sev = getSeverityMeta(defect);
                return (
                  <div
                    key={defect.Id ?? `${defect.MaLoi}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-extrabold text-slate-600">
                          {defect.MaLoi || "—"}
                        </span>
                        {sev && (
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-extrabold ${sev.chipClass}`}
                          >
                            {sev.label}
                          </span>
                        )}
                      </div>
                      <p className="m-0 mt-0.5 truncate font-bold text-slate-800">
                        {defect.TenLoi || "—"}
                      </p>
                      {defect.ThoiGian && (
                        <p className="m-0 mt-0.5 text-[11px] text-slate-400">
                          {formatDateTime(defect.ThoiGian)}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="rounded-lg bg-white px-2 py-1 font-extrabold tabular-nums text-rose-700 shadow-2xs">
                        SL: {formatQty(defect.SoLuongLoi)}
                      </span>
                      {onDeleteDeclaredDefect && defect.Id && (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => onDeleteDeclaredDefect(defect.Id)}
                          title="Xóa lỗi đã lưu này"
                          className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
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
        <div className="flex h-[min(92dvh,860px)] flex-col bg-slate-50">
          {/* 1. STICKY HEADER */}
          <header className="shrink-0 border-b border-slate-200 bg-white px-3.5 py-3 sm:px-5">
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-egmf-primary px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white">
                    Ghi nhận lỗi nhanh
                  </span>
                  {item?.Item && (
                    <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-extrabold text-slate-800">
                      {item.Item}
                    </span>
                  )}
                  {item?.Size && (
                    <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
                      Size: {item.Size}
                    </span>
                  )}
                </div>
                <h2 className="m-0 mt-1 truncate text-sm font-black text-slate-900 sm:text-base">
                  {materialTitle}
                </h2>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex">
                  <div className="text-right">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      Tổng SL lỗi
                    </span>
                    <span className="block text-sm font-black tabular-nums text-slate-800">
                      {formatQty(existingSavedQty)}
                      {totalPendingQty > 0 && (
                        <span className="text-rose-600">
                          {" "}
                          +{formatQty(totalPendingQty)} ={" "}
                          {formatQty(projectedTotalQty)}
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsCatalogModalOpen(true)}
                  title="Quản lý danh mục mã lỗi phụ liệu"
                  className="inline-flex h-10 touch-manipulation items-center gap-1 rounded-xl border border-egmf-primary-border bg-white px-2.5 text-xs font-extrabold text-egmf-primary transition hover:bg-egmf-primary-tint active:scale-95 disabled:opacity-40"
                >
                  <Settings2 size={15} />
                  <span className="hidden sm:inline">Danh mục lỗi</span>
                </button>

                {undoStack.length > 0 && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleUndo}
                    title="Hoàn tác lần chạm vừa rồi"
                    className="inline-flex h-10 touch-manipulation items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 text-xs font-extrabold text-amber-800 transition hover:bg-amber-100 active:scale-95 disabled:opacity-40"
                  >
                    <RotateCcw size={15} />
                    <span className="hidden sm:inline">Hoàn tác</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleRequestClose}
                  aria-label="Đóng bảng ghi nhận lỗi"
                  className="grid size-10 touch-manipulation place-items-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-200 active:scale-95 disabled:opacity-40"
                >
                  <X size={20} strokeWidth={2.5} />
                </button>
              </div>
            </div>

            {/* Thanh chọn bước cộng nhanh +1 / +5 / +10 / +50 */}
            <div className="mt-2.5">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>
                  1. Chọn mức cộng nhanh rồi chạm vào thẻ lỗi bên dưới
                </span>
                <span className="font-extrabold tabular-nums text-slate-700 sm:hidden">
                  SL lỗi: {formatQty(existingSavedQty)}
                  {totalPendingQty > 0 && (
                    <span className="text-rose-600">
                      {" "}
                      +{formatQty(totalPendingQty)}
                    </span>
                  )}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {STEP_OPTIONS.map((opt) => {
                  const active = activeStep === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setActiveStep(opt.value)}
                      aria-pressed={active}
                      className={`flex min-h-[44px] touch-manipulation flex-col items-center justify-center rounded-xl border-2 px-1 py-1 transition active:scale-[0.97] ${
                        active ? opt.activeClass : opt.idleClass
                      }`}
                    >
                      <span className="text-base font-black leading-none sm:text-lg">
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
            </div>
          </header>

          {/* 2. BODY: TRÁI = LƯỚI CHỌN LỖI 1 CHẠM | PHẢI (TABLET) = HÀNG ĐỢI LỖI */}
          <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(0,1.45fr)_minmax(310px,1fr)]">
            <div className="flex min-h-0 flex-col border-slate-200 p-3 sm:p-4 md:border-r">
              {/* Tìm nhanh + lọc mức độ */}
              <div className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-2xs transition focus-within:border-egmf-primary focus-within:ring-4 focus-within:ring-egmf-primary/10">
                <Search size={16} className="shrink-0 text-egmf-primary" />
                <input
                  type="search"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="Tìm nhanh mã lỗi (PL...) hoặc tên lỗi..."
                  aria-label="Tìm nhanh lỗi phụ liệu"
                  autoComplete="off"
                  className="h-full min-w-0 flex-1 bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
                />
                {searchKeyword && (
                  <button
                    type="button"
                    onClick={() => setSearchKeyword("")}
                    aria-label="Xóa từ khóa tìm lỗi"
                    className="grid size-6 place-items-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Bộ lọc mức độ lỗi */}
              <div className="mt-2 flex shrink-0 gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {SEVERITY_FILTERS.map((f) => {
                  const active = severityFilter === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setSeverityFilter(f.key)}
                      className={`shrink-0 touch-manipulation rounded-lg border px-2.5 py-1 text-xs font-extrabold transition ${
                        active
                          ? "border-slate-800 bg-slate-800 text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              {/* Hàng lỗi hay dùng */}
              {!searchKeyword &&
                severityFilter === "ALL" &&
                quickRecentDefects.length > 0 && (
                  <div className="mt-2.5 shrink-0">
                    <div className="mb-1 flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-400">
                      <Sparkles size={12} className="text-amber-500" />
                      <span>Hay dùng (chạm để +{activeStep})</span>
                    </div>
                    <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {quickRecentDefects.map((defect) => {
                        const pending = pendingByCode.get(String(defect.MaLoi));
                        return (
                          <button
                            key={`recent-${defect.MaLoi}`}
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => handleTapDefect(defect)}
                            className={`inline-flex shrink-0 touch-manipulation items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold transition active:scale-95 ${
                              pending
                                ? "border-egmf-primary bg-egmf-primary text-white shadow-2xs"
                                : "border-slate-200 bg-white text-slate-700 hover:border-egmf-primary hover:text-egmf-primary"
                            }`}
                          >
                            <span className="max-w-[140px] truncate">
                              {defect.TenLoi}
                            </span>
                            {pending && (
                              <span className="rounded-full bg-white/25 px-1.5 py-0.5 text-[10px] font-black tabular-nums">
                                {formatQty(pending.SoLuongLoi)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

              {/* Lưới thẻ lỗi phụ liệu */}
              <div className="mt-2.5 min-h-0 flex-1 overflow-y-auto pr-0.5">
                {catalogLoading ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm font-semibold text-slate-500">
                    <Loader2
                      size={26}
                      className="animate-spin text-egmf-primary"
                    />
                    <span>Đang tải danh sách lỗi phụ liệu...</span>
                  </div>
                ) : filteredCatalog.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center">
                    <p className="m-0 text-sm font-bold text-slate-700">
                      Không tìm thấy mã lỗi phù hợp
                    </p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      {(searchKeyword || severityFilter !== "ALL") && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchKeyword("");
                            setSeverityFilter("ALL");
                          }}
                          className="rounded-xl bg-egmf-primary-soft px-3.5 py-2 text-xs font-extrabold text-egmf-primary"
                        >
                          Hiển thị tất cả lỗi
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsCatalogModalOpen(true)}
                        className="rounded-xl border border-egmf-primary-border bg-white px-3.5 py-2 text-xs font-extrabold text-egmf-primary"
                      >
                        + Thêm mã lỗi mới
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
                    {filteredCatalog.map((defect) => {
                      const code = String(defect.MaLoi);
                      const pending = pendingByCode.get(code);
                      const isJustTapped = lastTappedCode === code;
                      const sev = getSeverityMeta(defect);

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
                          className={`relative flex min-h-[84px] cursor-pointer select-none flex-col justify-between rounded-2xl border-2 p-2.5 text-left transition-all duration-100 touch-manipulation active:scale-[0.96] sm:min-h-[92px] sm:p-3 ${
                            isJustTapped
                              ? "scale-[0.97] border-egmf-primary bg-egmf-primary-tint ring-4 ring-egmf-primary/20"
                              : pending
                                ? "border-egmf-primary bg-blue-50/75 shadow-sm"
                                : "border-slate-200 bg-white hover:border-egmf-primary-border hover:bg-slate-50/80"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <span
                              className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-extrabold leading-tight ${
                                pending
                                  ? "bg-egmf-primary text-white"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {code}
                            </span>

                            {pending ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={isSubmitting}
                                  onClick={(e) =>
                                    handleQuickDecrementCode(code, e)
                                  }
                                  aria-label={`Giảm số lượng lỗi ${defect.TenLoi}`}
                                  className="grid size-6 place-items-center rounded-md border border-blue-200 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-600 active:scale-90"
                                >
                                  <Minus size={13} strokeWidth={2.8} />
                                </button>
                                <span className="inline-flex min-w-6 items-center justify-center rounded-md bg-egmf-primary px-1.5 py-0.5 text-xs font-black tabular-nums text-white">
                                  {formatQty(pending.SoLuongLoi)}
                                </span>
                              </div>
                            ) : (
                              <span className="rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-extrabold text-blue-700 opacity-80">
                                +{activeStep}
                              </span>
                            )}
                          </div>

                          <div className="mt-1.5">
                            <p className="m-0 line-clamp-2 text-[13px] font-extrabold leading-snug text-slate-900 sm:text-sm">
                              {defect.TenLoi}
                            </p>
                            {sev && (
                              <span
                                className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${sev.chipClass}`}
                              >
                                {sev.label}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Cột phải trên Tablet / Desktop */}
            <aside className="hidden min-h-0 flex-col bg-white p-3.5 md:flex">
              {renderQueuePanel()}
            </aside>
          </div>

          {/* 3. MOBILE QUEUE DRAWER */}
          {mobileQueueOpen && (
            <div className="border-t border-slate-200 bg-white p-3 md:hidden">
              <div className="h-[min(42dvh,320px)]">{renderQueuePanel()}</div>
            </div>
          )}

          {/* 4. STICKY FOOTER */}
          <footer className="shrink-0 border-t border-slate-200 bg-white px-3 py-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(15,23,42,0.06)] sm:px-5 sm:py-3">
            <button
              type="button"
              onClick={() => setMobileQueueOpen((prev) => !prev)}
              className="mb-2 flex w-full touch-manipulation items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left md:hidden"
            >
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                <span
                  className={`inline-flex items-center justify-center rounded-lg px-2 py-0.5 text-xs font-black tabular-nums ${
                    pendingEntries.length > 0
                      ? "bg-egmf-primary text-white"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {pendingEntries.length} mã lỗi
                </span>
                <span>
                  {totalPendingQty > 0
                    ? `Tổng SL lỗi mới: ${formatQty(totalPendingQty)}${unitLabel}`
                    : `Đã lưu: ${declaredDefects.length} dòng`}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-egmf-primary">
                <span>{mobileQueueOpen ? "Ẩn chi tiết" : "Xem / Sửa SL"}</span>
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
                  {pendingEntries.length} loại lỗi mới
                </span>
                <span className="font-bold text-slate-600">
                  Tổng SL: {formatQty(totalPendingQty)}
                  {unitLabel}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleRequestClose}
                  className="inline-flex min-h-[46px] touch-manipulation items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50"
                >
                  Đóng
                </button>

                <button
                  type="button"
                  disabled={isSubmitting || totalPendingQty <= 0}
                  onClick={handleConfirmSave}
                  className="inline-flex min-h-[46px] touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-egmf-primary px-4 text-sm font-extrabold text-white shadow-egmf-primary-compact transition hover:bg-egmf-primary-strong active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[210px] sm:px-6"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <>
                      <Check size={18} strokeWidth={2.7} />
                      <span>
                        Xác nhận lưu
                        {totalPendingQty > 0
                          ? ` (${formatQty(totalPendingQty)})`
                          : ""}
                      </span>
                    </>
                  )}
                </button>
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
                Bạn đang chọn <strong>{pendingEntries.length} loại lỗi</strong>{" "}
                (tổng SL: <strong>{formatQty(totalPendingQty)}</strong>) chưa
                lưu. Nếu thoát ngay các lỗi này sẽ bị bỏ qua.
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
              Bỏ &amp; Thoát
            </button>
          </div>
        </div>
      </Modal>

      {/* Quản lý danh mục lỗi ngay trong modal */}
      <Modal
        open={isCatalogModalOpen}
        onCancel={() => setIsCatalogModalOpen(false)}
        footer={null}
        closeIcon={null}
        centered
        width="min(860px, calc(100vw - 16px))"
        styles={{
          content: { overflow: "hidden", padding: 0, borderRadius: 20 },
          body: { padding: 0 },
        }}
      >
        <div className="flex max-h-[88dvh] flex-col bg-egmf-surface">
          <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-5">
            <span className="text-sm font-extrabold text-slate-900 sm:text-base">
              Quản lý danh mục lỗi phụ liệu
            </span>
            <button
              type="button"
              onClick={() => setIsCatalogModalOpen(false)}
              aria-label="Đóng quản lý danh mục lỗi"
              className="grid size-9 place-items-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
            >
              <X size={18} />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-3.5 sm:p-5">
            <AccessoryDefectCatalogPanel
              compact
              onCatalogChanged={() => loadCatalog(true)}
            />
          </div>
        </div>
      </Modal>
    </>
  );
}
