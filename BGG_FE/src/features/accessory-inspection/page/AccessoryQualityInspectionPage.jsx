import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  ListChecks,
  Loader2,
  PackageSearch,
  Plus,
  ScanBarcode,
  Settings2,
  X,
} from "lucide-react";
import { Modal } from "antd";
import { useLocation, useNavigate } from "react-router-dom";
import MainLayout from "../../../layouts/MainLayout/MainLayout";
import DeclaredAccessoryDefectCard from "../components/DeclaredAccessoryDefectCard";
import AccessoryDefectCatalogPanel from "../components/AccessoryDefectCatalogPanel";
import AccessoryInspectionReportModal from "../components/AccessoryInspectionReportModal";
import QuickAccessoryDefectModal from "../components/QuickAccessoryDefectModal";
import ScannedRollsManagerSection from "../../mapping-qr/components/ScannedRollsManagerSection";
import InspectionConfirmActions from "../../mapping-qr/components/InspectionConfirmActions";
import { getMaterialsByQrTrang } from "../../mapping-qr/api/mappingQrApi";
import {
  getAccessoryInspectionStatus,
  layDanhSachLoiKhaiBao,
  saveAccessoryInspectionRate,
  updateHuongXuLy,
  xoaLoiKhaiBao,
} from "../api/accessoryInspectionApi";
import {
  showErrorToast,
  showSuccessToast,
} from "../../../shared/components/ui/CustomToast";
import { getCurrentUser } from "../../../shared/auth/session";

const AQL_OPTIONS = [
  { code: "AQL4", label: "AQL 4.0", hint: "Mức 4.0" },
  { code: "AQL25", label: "AQL 2.5", hint: "Mức 2.5" },
  { code: "AQL1", label: "AQL 1.0", hint: "Mức 1.0" },
  { code: "AQL0", label: "AQL %", hint: "Tùy chỉnh %" },
];

const CUSTOM_PERCENT_PRESETS = [5, 10, 20, 50, 100];

function normalizeChoXuLy(val) {
  if (val === null || val === undefined || val === "") return null;
  if (val === true || val === 1 || val === "1") return true;
  if (val === false || val === 0 || val === "0") return false;
  return null;
}

function getAqlDisplayLabel(loaiTiLe, tiLe) {
  const code = String(loaiTiLe || "")
    .trim()
    .toUpperCase();
  if (!code) return null;
  if (code === "AQL4") return "AQL 4.0";
  if (code === "AQL25") return "AQL 2.5";
  if (code === "AQL1") return "AQL 1.0";
  if (code === "AQL0") {
    return Number(tiLe) > 0 ? `AQL ${Number(tiLe)}%` : "AQL %";
  }
  return code;
}

function formatNumber(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString("vi-VN", { maximumFractionDigits: 4 });
}

export default function AccessoryQualityInspectionPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = getCurrentUser();
  const tenNguoiTao = [user?.data?.HoVaTenLot, user?.data?.Ten]
    .filter(Boolean)
    .join(" ");

  // Danh sách vật tư trong thùng / phiếu để chuyển tiếp không cần thoát ra
  const [materialsList, setMaterialsList] = useState(() => {
    if (
      Array.isArray(location.state?.cartonMaterials) &&
      location.state.cartonMaterials.length > 0
    ) {
      return location.state.cartonMaterials;
    }
    return location.state?.item ? [location.state.item] : [];
  });

  const [activeIndex, setActiveIndex] = useState(() => {
    const targetId = Number(location.state?.item?.CTPGDId);
    const list = Array.isArray(location.state?.cartonMaterials)
      ? location.state.cartonMaterials
      : [];
    if (targetId > 0 && list.length > 0) {
      const idx = list.findIndex((m) => Number(m?.CTPGDId) === targetId);
      if (idx >= 0) return idx;
    }
    return 0;
  });

  const activeItem = materialsList[activeIndex] || location.state?.item || null;
  const ctpgdId = Number(activeItem?.CTPGDId || 0);
  const pgdId = activeItem?.PGDId || location.state?.pgdId || "";
  const maPhieu = activeItem?.MaPhieu || location.state?.maPhieu || "";
  const qrTrangMapping =
    activeItem?.QrTrangMapping || location.state?.qrTrangMapping || "";

  const materialTitle =
    activeItem?.TenChungLoai ||
    activeItem?.DienGiai ||
    activeItem?.MatVatTuGhep ||
    "Kiểm phụ liệu";

  // Trạng thái tỷ lệ kiểm AQL & kết quả kiểm (Pass / Chờ xử lý) từ DB
  const [statusInfo, setStatusInfo] = useState(() => ({
    CTPGDId: ctpgdId,
    LoaiTiLe: activeItem?.LoaiTiLe ? String(activeItem.LoaiTiLe).trim() : null,
    TiLe: activeItem?.TiLe != null ? Number(activeItem.TiLe) : null,
    SLKiem: activeItem?.SLKiem != null ? Number(activeItem.SLKiem) : null,
    ChoXuLy: normalizeChoXuLy(activeItem?.ChoXuLy),
  }));

  const [savingRateCode, setSavingRateCode] = useState("");
  const [showCustomPercentPanel, setShowCustomPercentPanel] = useState(
    () => String(activeItem?.LoaiTiLe || "").trim().toUpperCase() === "AQL0",
  );
  const [customPercentInput, setCustomPercentInput] = useState(() =>
    String(activeItem?.LoaiTiLe || "").trim().toUpperCase() === "AQL0" &&
    Number(activeItem?.TiLe) > 0
      ? String(activeItem.TiLe)
      : "",
  );

  // Trạng thái cập nhật Pass / Chờ xử lý / Chuyển tiếp
  const [updatingAction, setUpdatingAction] = useState(""); // "" | "Pass" | "ChoXuLy" | "PassNext" | "PassScan"

  // Danh sách lỗi đã khai báo + modal ghi nhận lỗi nhanh + modal danh mục lỗi
  const [dsKhaiBaoLoi, setDsKhaiBaoLoi] = useState([]);
  const [isQuickDefectOpen, setIsQuickDefectOpen] = useState(false);
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const prevRollTotalRef = useRef(null);
  const statusInfoRef = useRef(statusInfo);
  useEffect(() => {
    statusInfoRef.current = statusInfo;
  }, [statusInfo]);

  // Nếu vào trang chỉ có 1 item nhưng có mã thùng QR, tải ngầm danh sách vật tư cùng thùng để hỗ trợ chuyển nhanh
  useEffect(() => {
    if (!qrTrangMapping || materialsList.length > 1) return undefined;
    let cancelled = false;
    getMaterialsByQrTrang(qrTrangMapping)
      .then((res) => {
        if (cancelled || !res?.success || !Array.isArray(res.data)) return;
        if (res.data.length > 1) {
          setMaterialsList(res.data);
          const idx = res.data.findIndex((m) => Number(m?.CTPGDId) === ctpgdId);
          if (idx >= 0) setActiveIndex(idx);
        }
      })
      .catch(() => {
        // Ignore background prefetch errors
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrTrangMapping]);

  const syncItemInList = useCallback((targetCtpgdId, patch) => {
    setMaterialsList((prev) =>
      prev.map((m) =>
        Number(m?.CTPGDId) === Number(targetCtpgdId) ? { ...m, ...patch } : m,
      ),
    );
  }, []);

  const fetchInspectionStatus = useCallback(
    async (targetId = ctpgdId) => {
      const id = Number(targetId);
      if (!Number.isSafeInteger(id) || id <= 0) return null;
      try {
        const res = await getAccessoryInspectionStatus(id);
        if (!res?.success || !res?.data) return null;
        const normalized = {
          CTPGDId: id,
          LoaiTiLe: res.data.LoaiTiLe
            ? String(res.data.LoaiTiLe).trim().toUpperCase()
            : null,
          TiLe: res.data.TiLe != null ? Number(res.data.TiLe) : null,
          SLKiem: res.data.SLKiem != null ? Number(res.data.SLKiem) : null,
          ChoXuLy: normalizeChoXuLy(res.data.ChoXuLy),
        };
        setStatusInfo(normalized);
        syncItemInList(id, {
          LoaiTiLe: normalized.LoaiTiLe,
          TiLe: normalized.TiLe,
          SLKiem: normalized.SLKiem,
          ChoXuLy: normalized.ChoXuLy,
        });
        return normalized;
      } catch (err) {
        console.error("Không lấy được trạng thái kiểm phụ liệu:", err);
        return null;
      }
    },
    [ctpgdId, syncItemInList],
  );

  const fetchDsLoiKhaiBao = useCallback(
    async (targetId = ctpgdId) => {
      const id = Number(targetId);
      try {
        const response = await layDanhSachLoiKhaiBao(id > 0 ? id : undefined);
        if (!response?.success) return;
        const allDefects = Array.isArray(response.data) ? response.data : [];
        setDsKhaiBaoLoi(
          id > 0
            ? allDefects.filter((d) => Number(d.CTPGDId) === id)
            : allDefects,
        );
      } catch (error) {
        console.error("Có lỗi lấy ds lỗi khai báo FE:", error);
      }
    },
    [ctpgdId],
  );

  // Khi chuyển sang vật tư khác trong thùng -> cập nhật ngay UI và tải dữ liệu mới
  useEffect(() => {
    prevRollTotalRef.current = null;
    const initialLoai = activeItem?.LoaiTiLe
      ? String(activeItem.LoaiTiLe).trim().toUpperCase()
      : null;

    setStatusInfo({
      CTPGDId: ctpgdId,
      LoaiTiLe: initialLoai,
      TiLe: activeItem?.TiLe != null ? Number(activeItem.TiLe) : null,
      SLKiem: activeItem?.SLKiem != null ? Number(activeItem.SLKiem) : null,
      ChoXuLy: normalizeChoXuLy(activeItem?.ChoXuLy),
    });
    setShowCustomPercentPanel(initialLoai === "AQL0");
    setCustomPercentInput(
      initialLoai === "AQL0" && Number(activeItem?.TiLe) > 0
        ? String(activeItem.TiLe)
        : "",
    );
    setDsKhaiBaoLoi([]);

    if (ctpgdId > 0) {
      void fetchInspectionStatus(ctpgdId);
      void fetchDsLoiKhaiBao(ctpgdId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctpgdId]);

  const totalDeclaredDefectQty = useMemo(
    () =>
      dsKhaiBaoLoi.reduce(
        (sum, item) => sum + (Number(item?.SoLuongLoi) || 0),
        0,
      ),
    [dsKhaiBaoLoi],
  );

  const inspectedCountInList = useMemo(
    () =>
      materialsList.filter((m) => normalizeChoXuLy(m?.ChoXuLy) !== null).length,
    [materialsList],
  );

  // Khi sửa/tách tem làm thay đổi tổng SL, tự làm mới SLKiem theo AQL đang chọn
  const handleRollsChanged = useCallback(
    (rolls) => {
      if (!Array.isArray(rolls)) return;
      const newTotal = Number(
        rolls
          .reduce((sum, r) => sum + (Number(r?.SL) || 0), 0)
          .toFixed(4),
      );
      if (
        prevRollTotalRef.current !== null &&
        prevRollTotalRef.current !== newTotal &&
        statusInfoRef.current?.LoaiTiLe
      ) {
        void fetchInspectionStatus(ctpgdId);
      }
      prevRollTotalRef.current = newTotal;
    },
    [ctpgdId, fetchInspectionStatus],
  );

  // 1 chạm chọn AQL
  const handleApplyAqlRate = async (loaiTiLe, tiLeValue = 0) => {
    if (savingRateCode || !ctpgdId) return;

    const code = String(loaiTiLe).trim().toUpperCase();
    let parsedTiLe = 0;

    if (code === "AQL0") {
      parsedTiLe = Number(String(tiLeValue).replace(",", "."));
      if (!Number.isFinite(parsedTiLe) || parsedTiLe <= 0 || parsedTiLe > 100) {
        showErrorToast("Vui lòng nhập tỷ lệ % hợp lệ (từ 0.1 đến 100%).");
        return;
      }
      setCustomPercentInput(String(parsedTiLe));
    }

    setSavingRateCode(code);
    try {
      const response = await saveAccessoryInspectionRate({
        CTPGDId: ctpgdId,
        LoaiTiLe: code,
        TiLe: parsedTiLe,
      });

      if (!response?.success) {
        throw new Error(response?.message || "Cập nhật tỷ lệ kiểm thất bại.");
      }

      if (response.data) {
        const updated = {
          CTPGDId: ctpgdId,
          LoaiTiLe: response.data.LoaiTiLe
            ? String(response.data.LoaiTiLe).trim().toUpperCase()
            : code,
          TiLe:
            response.data.TiLe != null ? Number(response.data.TiLe) : parsedTiLe,
          SLKiem:
            response.data.SLKiem != null ? Number(response.data.SLKiem) : null,
          ChoXuLy:
            response.data.ChoXuLy !== undefined
              ? normalizeChoXuLy(response.data.ChoXuLy)
              : statusInfo.ChoXuLy,
        };
        setStatusInfo(updated);
        syncItemInList(ctpgdId, {
          LoaiTiLe: updated.LoaiTiLe,
          TiLe: updated.TiLe,
          SLKiem: updated.SLKiem,
        });
      } else {
        await fetchInspectionStatus(ctpgdId);
      }

      if (code !== "AQL0") {
        setShowCustomPercentPanel(false);
      }
      showSuccessToast(
        `Đã áp dụng ${getAqlDisplayLabel(code, parsedTiLe) || code}`,
      );
    } catch (error) {
      console.error("Không thể cập nhật tỷ lệ kiểm:", error);
      showErrorToast(error.message || "Không thể cập nhật tỷ lệ kiểm.");
    } finally {
      setSavingRateCode("");
    }
  };

  // 1 chạm cập nhật Pass / Chờ xử lý
  const applyProcessingStatus = async (optionValue, actionTag = optionValue) => {
    if (updatingAction) return false;
    if (!Number.isSafeInteger(ctpgdId) || ctpgdId <= 0) {
      showErrorToast("Không tìm thấy chi tiết phiếu giám định.");
      return false;
    }

    setUpdatingAction(actionTag);
    try {
      const response = await updateHuongXuLy(optionValue, ctpgdId);
      if (!response?.success) {
        throw new Error(response?.message || "Cập nhật kết quả kiểm thất bại.");
      }

      const nextChoXuLy = optionValue === "ChoXuLy";
      setStatusInfo((prev) => ({ ...prev, ChoXuLy: nextChoXuLy }));
      syncItemInList(ctpgdId, { ChoXuLy: nextChoXuLy });
      showSuccessToast(
        optionValue === "Pass"
          ? "Đã chốt ĐẠT (Pass)!"
          : "Đã chuyển sang CHỜ XỬ LÝ!",
      );
      return true;
    } catch (error) {
      console.error("Không thể cập nhật hướng xử lý:", error);
      showErrorToast(error.message || "Không thể cập nhật kết quả kiểm.");
      return false;
    } finally {
      setUpdatingAction("");
    }
  };

  const handleSwitchMaterial = (nextIdx) => {
    if (nextIdx < 0 || nextIdx >= materialsList.length) return;
    setActiveIndex(nextIdx);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleGoScanNewCarton = () => {
    navigate("/accessory-inspection", {
      state: qrTrangMapping ? { scanNewCarton: true } : undefined,
    });
  };

  const handlePassAndNextMaterial = async () => {
    const ok = await applyProcessingStatus("Pass", "PassNext");
    if (ok && activeIndex < materialsList.length - 1) {
      handleSwitchMaterial(activeIndex + 1);
    }
  };

  const handlePassAndScanNextCarton = async () => {
    const ok = await applyProcessingStatus("Pass", "PassScan");
    if (ok) {
      handleGoScanNewCarton();
    }
  };

  const handleDeleteLoiKhaiBao = async (Id) => {
    if (!Number.isSafeInteger(Number(Id)) || Number(Id) <= 0) {
      showErrorToast("ID lỗi phụ liệu không hợp lệ");
      return;
    }
    try {
      const response = await xoaLoiKhaiBao(Id);
      if (!response?.success || response?.rowsAffected < 1) {
        showErrorToast(response?.message || "Xóa lỗi phụ liệu thất bại");
        return;
      }
      showSuccessToast(response.message || "Đã xóa lỗi phụ liệu");
      await fetchDsLoiKhaiBao(ctpgdId);
    } catch (error) {
      console.error("Lỗi xóa phụ liệu FE:", error);
      showErrorToast(
        error instanceof Error
          ? error.message
          : "Có lỗi xảy ra khi xóa lỗi phụ liệu.",
      );
    }
  };

  const activeLoaiTiLe = String(statusInfo?.LoaiTiLe || "")
    .trim()
    .toUpperCase();
  const aqlLabel = getAqlDisplayLabel(activeLoaiTiLe, statusInfo?.TiLe);
  const isPassActive = statusInfo?.ChoXuLy === false;
  const isWaitingActive = statusInfo?.ChoXuLy === true;
  const hasMultipleMaterials = materialsList.length > 1;
  const hasNextMaterial = activeIndex < materialsList.length - 1;
  const unitText = activeItem?.DVT ? ` ${activeItem.DVT}` : "";

  return (
    <MainLayout
      screenTitle={materialTitle}
      headerBackTo="/accessory-inspection"
    >
      <div className="min-h-full bg-egmf-surface pb-28 text-egmf-ink sm:pb-24">
        <main className="mx-auto w-full max-w-4xl space-y-3.5 px-3.5 py-3.5 sm:space-y-4 sm:px-6 sm:py-5 lg:px-8">
          {/* 1. THÔNG TIN THÙNG / VẬT TƯ + THANH CHUYỂN NHANH VẬT TƯ TRONG THÙNG */}
          <section className="overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-100 bg-gradient-to-r from-blue-50/90 to-white px-3.5 py-2.5 sm:px-5">
              <div className="flex flex-wrap items-center gap-1.5">
                {qrTrangMapping && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 font-mono text-xs font-extrabold text-white shadow-2xs">
                    Thùng: {qrTrangMapping}
                  </span>
                )}
                {maPhieu && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700">
                    Phiếu: <strong className="text-blue-700">{maPhieu}</strong>
                  </span>
                )}
                {activeItem?.Item && (
                  <span className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1 font-mono text-xs font-extrabold text-slate-900">
                    Mã VT: {activeItem.Item}
                  </span>
                )}
                {activeItem?.Size && (
                  <span className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
                    Size: {activeItem.Size}
                  </span>
                )}
              </div>

              {/* Nút Biên bản + Trạng thái kiểm hiện tại */}
              <div className="flex items-center gap-1.5">
                {pgdId && (
                  <button
                    type="button"
                    onClick={() => setIsReportModalOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-egmf-primary px-2.5 py-1 text-xs font-extrabold text-white shadow-2xs transition hover:bg-egmf-primary-strong active:scale-95"
                  >
                    <FileText size={13} />
                    <span>Biên bản</span>
                  </button>
                )}
                {isPassActive ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-700">
                    <CheckCircle2 size={14} />
                    Đạt (Pass)
                  </span>
                ) : isWaitingActive ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-700">
                    <Clock size={14} />
                    Chờ xử lý
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                    Chưa chốt KQ
                  </span>
                )}
              </div>
            </div>

            <div className="px-3.5 py-2.5 sm:px-5 sm:py-3">
              <p className="m-0 text-sm font-extrabold leading-snug text-slate-900 sm:text-[15px]">
                {materialTitle}
              </p>

              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                {activeItem?.ColorCode && (
                  <span>
                    Màu:{" "}
                    <strong className="text-slate-800">
                      {activeItem.ColorCode}
                    </strong>
                  </span>
                )}
                {activeItem?.Lot && (
                  <span>
                    Lot:{" "}
                    <strong className="text-slate-800">{activeItem.Lot}</strong>
                  </span>
                )}
                {activeItem?.SoLuongTrongThung !== undefined && (
                  <span>
                    SL thùng:{" "}
                    <strong className="text-blue-700">
                      {formatNumber(activeItem.SoLuongTrongThung)}
                      {unitText}
                    </strong>
                  </span>
                )}
                {(activeItem?.TongGiamDinhPL !== undefined ||
                  activeItem?.SoLuongChungTuThucTe !== undefined) && (
                  <span>
                    Tổng GĐ / CT:{" "}
                    <strong className="text-slate-800">
                      {formatNumber(activeItem?.TongGiamDinhPL ?? 0)} /{" "}
                      {formatNumber(activeItem?.SoLuongChungTuThucTe ?? 0)}
                      {unitText}
                    </strong>
                  </span>
                )}
              </div>
            </div>

            {/* Thanh chuyển nhanh vật tư trong cùng thùng / phiếu */}
            {hasMultipleMaterials && (
              <div className="border-t border-slate-100 bg-slate-50/90 px-3.5 py-2.5 sm:px-5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={activeIndex === 0 || Boolean(updatingAction)}
                    onClick={() => handleSwitchMaterial(activeIndex - 1)}
                    className="inline-flex min-h-9 touch-manipulation items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-700 transition hover:border-egmf-primary hover:text-egmf-primary active:scale-95 disabled:opacity-40"
                  >
                    <ArrowLeft size={14} />
                    <span>Trước</span>
                  </button>

                  <div className="text-center">
                    <span className="text-xs font-extrabold text-slate-800">
                      {qrTrangMapping ? "Vật tư trong thùng" : "Vật tư"}:{" "}
                      <span className="text-egmf-primary">
                        {activeIndex + 1}/{materialsList.length}
                      </span>
                    </span>
                    <span className="ml-1.5 hidden text-[11px] font-semibold text-slate-500 sm:inline">
                      (Đã chốt {inspectedCountInList}/{materialsList.length})
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!hasNextMaterial || Boolean(updatingAction)}
                    onClick={() => handleSwitchMaterial(activeIndex + 1)}
                    className="inline-flex min-h-9 touch-manipulation items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-extrabold text-slate-700 transition hover:border-egmf-primary hover:text-egmf-primary active:scale-95 disabled:opacity-40"
                  >
                    <span>Tiếp</span>
                    <ArrowRight size={14} />
                  </button>
                </div>

                {/* Dải pill nhảy nhanh đến từng vật tư */}
                <div className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {materialsList.map((mat, idx) => {
                    const isCurrent = idx === activeIndex;
                    const matChoXuLy = normalizeChoXuLy(mat?.ChoXuLy);
                    const pillLabel =
                      mat?.Size && mat?.Item
                        ? `${mat.Item} (${mat.Size})`
                        : mat?.Size
                          ? `Size ${mat.Size}`
                          : mat?.Item || `VT #${idx + 1}`;

                    return (
                      <button
                        key={mat?.CTPGDId ?? idx}
                        type="button"
                        onClick={() => handleSwitchMaterial(idx)}
                        className={`inline-flex shrink-0 touch-manipulation items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                          isCurrent
                            ? "border-egmf-primary bg-egmf-primary text-white shadow-2xs"
                            : matChoXuLy === false
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : matChoXuLy === true
                                ? "border-amber-200 bg-amber-50 text-amber-800"
                                : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
                        }`}
                      >
                        <span>
                          {idx + 1}. {pillLabel}
                        </span>
                        {matChoXuLy === false && <Check size={12} />}
                        {matChoXuLy === true && <Clock size={12} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* 2. THAO TÁC KIỂM CHẤT LƯỢNG 1 CHẠM (ƯU TIÊN ĐẦU MÀN HÌNH MOBILE) */}
          <section className="rounded-2xl border border-egmf-border bg-white p-3.5 shadow-egmf-card sm:p-5">
            {/* BƯỚC 1: CHỌN TỶ LỆ KIỂM AQL 1 CHẠM */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-full bg-egmf-primary-soft text-xs font-black text-egmf-primary">
                    1
                  </span>
                  <h2 className="m-0 text-sm font-extrabold text-egmf-ink">
                    Tỷ lệ kiểm mẫu (AQL)
                  </h2>
                </div>

                {aqlLabel ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-800">
                    <span>{aqlLabel}</span>
                    {statusInfo?.SLKiem !== null &&
                      statusInfo?.SLKiem !== undefined && (
                        <>
                          <span>•</span>
                          <span className="text-indigo-700">
                            Cần kiểm:{" "}
                            <strong>
                              {formatNumber(statusInfo.SLKiem)}
                              {unitText}
                            </strong>
                            {Number(statusInfo?.TiLe) > 0
                              ? ` (${formatNumber(statusInfo.TiLe)}%)`
                              : ""}
                          </span>
                        </>
                      )}
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-slate-400">
                    Chạm để chọn AQL
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2">
                {AQL_OPTIONS.map((opt) => {
                  const isSelected =
                    opt.code === "AQL0"
                      ? showCustomPercentPanel || activeLoaiTiLe === "AQL0"
                      : activeLoaiTiLe === opt.code && !showCustomPercentPanel;
                  const isSavingThis = savingRateCode === opt.code;

                  return (
                    <button
                      key={opt.code}
                      type="button"
                      disabled={Boolean(savingRateCode)}
                      onClick={() => {
                        if (opt.code === "AQL0") {
                          setShowCustomPercentPanel((prev) => !prev);
                        } else {
                          void handleApplyAqlRate(opt.code, 0);
                        }
                      }}
                      className={`flex min-h-[50px] touch-manipulation flex-col items-center justify-center rounded-xl border-2 px-1.5 py-1.5 text-center transition active:scale-[0.97] disabled:opacity-60 ${
                        isSelected
                          ? "border-egmf-primary bg-egmf-primary text-white shadow-[0_6px_14px_rgba(37,99,235,0.24)]"
                          : "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-egmf-primary-border hover:bg-egmf-primary-tint"
                      }`}
                    >
                      <span className="flex items-center gap-1 text-xs font-black leading-tight sm:text-sm">
                        {isSavingThis && (
                          <Loader2 size={13} className="animate-spin" />
                        )}
                        <span>
                          {opt.code === "AQL0" &&
                          activeLoaiTiLe === "AQL0" &&
                          Number(statusInfo?.TiLe) > 0
                            ? `${formatNumber(statusInfo.TiLe)}%`
                            : opt.label}
                        </span>
                      </span>
                      <span
                        className={`mt-0.5 text-[10px] font-bold leading-none ${
                          isSelected ? "text-white/85" : "text-slate-500"
                        }`}
                      >
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Khung nhập nhanh % khi chọn AQL % */}
              {showCustomPercentPanel && (
                <div className="mt-2.5 rounded-xl border border-blue-200 bg-blue-50/60 p-2.5 sm:p-3">
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-600">
                      Chọn nhanh %:
                    </span>
                    {CUSTOM_PERCENT_PRESETS.map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        disabled={Boolean(savingRateCode)}
                        onClick={() => void handleApplyAqlRate("AQL0", pct)}
                        className={`touch-manipulation rounded-lg border px-2.5 py-1 text-xs font-extrabold transition active:scale-95 ${
                          activeLoaiTiLe === "AQL0" &&
                          Number(statusInfo?.TiLe) === pct
                            ? "border-egmf-primary bg-egmf-primary text-white"
                            : "border-blue-200 bg-white text-blue-700 hover:bg-blue-100"
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        type="number"
                        min="0.1"
                        max="100"
                        step="0.1"
                        inputMode="decimal"
                        value={customPercentInput}
                        onChange={(e) => setCustomPercentInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleApplyAqlRate("AQL0", customPercentInput);
                          }
                        }}
                        placeholder="Nhập tỷ lệ % khác (VD: 15)..."
                        className="h-10 w-full rounded-xl border border-blue-200 bg-white px-3 pr-8 text-sm font-bold text-slate-900 outline-none focus:border-egmf-primary"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-xs font-extrabold text-slate-400">
                        %
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={
                        Boolean(savingRateCode) || !customPercentInput.trim()
                      }
                      onClick={() =>
                        void handleApplyAqlRate("AQL0", customPercentInput)
                      }
                      className="inline-flex h-10 shrink-0 touch-manipulation items-center justify-center gap-1 rounded-xl bg-egmf-primary px-4 text-xs font-extrabold text-white shadow-2xs transition hover:bg-egmf-primary-strong active:scale-95 disabled:opacity-50 sm:text-sm"
                    >
                      {savingRateCode === "AQL0" ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Check size={15} />
                      )}
                      <span>Áp dụng</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* BƯỚC 2: GHI NHẬN LỖI PHỤ LIỆU NHANH HÀNG LOẠT */}
            <div className="mt-4 border-t border-slate-100 pt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-full bg-egmf-primary-soft text-xs font-black text-egmf-primary">
                    2
                  </span>
                  <h2 className="m-0 text-sm font-extrabold text-egmf-ink">
                    Lỗi phụ liệu phát hiện
                  </h2>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-egmf-primary-soft px-2.5 py-0.5 text-xs font-bold text-egmf-primary">
                    {dsKhaiBaoLoi.length} dòng
                  </span>
                  {totalDeclaredDefectQty > 0 && (
                    <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-extrabold text-rose-700">
                      SL lỗi: {formatNumber(totalDeclaredDefectQty)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsQuickDefectOpen(true)}
                  className="flex min-h-[48px] flex-1 touch-manipulation items-center justify-center gap-2 rounded-xl border-2 border-dashed border-egmf-primary bg-egmf-primary-tint/70 px-4 text-sm font-extrabold text-egmf-primary transition hover:bg-egmf-primary hover:text-white active:scale-[0.98]"
                >
                  <Plus size={19} strokeWidth={2.7} />
                  <span>Ghi nhận lỗi phụ liệu nhanh</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsCatalogModalOpen(true)}
                  title="Quản lý danh mục lỗi phụ liệu"
                  className="inline-flex min-h-[48px] shrink-0 touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-extrabold text-slate-700 transition hover:border-egmf-primary hover:bg-white hover:text-egmf-primary active:scale-95"
                >
                  <Settings2 size={16} />
                  <span className="hidden sm:inline">Danh mục lỗi</span>
                </button>
              </div>

              {/* Danh sách lỗi đã lưu hiển thị ngay bên dưới */}
              {dsKhaiBaoLoi.length > 0 ? (
                <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/40">
                  {dsKhaiBaoLoi.map((item, index) => (
                    <DeclaredAccessoryDefectCard
                      key={
                        item.Id ??
                        item.KhaiBaoLoiId ??
                        `${item.CTPGDId}-${item.MaLoi}-${index}`
                      }
                      defect={item}
                      onDelete={() => handleDeleteLoiKhaiBao(item.Id)}
                    />
                  ))}
                </div>
              ) : (
                <p className="m-0 mt-2 flex items-center gap-1.5 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-500">
                  <PackageSearch size={15} className="shrink-0 text-slate-400" />
                  <span>
                    Chưa có lỗi nào được ghi nhận cho vật tư này.
                  </span>
                </p>
              )}
            </div>

            {/* BƯỚC 3: CHỐT KẾT QUẢ KIỂM VẬT TƯ 1 CHẠM (PASS / CHỜ XỬ LÝ) */}
            <div className="mt-4 border-t border-slate-100 pt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-full bg-egmf-primary-soft text-xs font-black text-egmf-primary">
                    3
                  </span>
                  <h2 className="m-0 text-sm font-extrabold text-egmf-ink">
                    Kết quả kiểm vật tư (1 chạm)
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">
                  Lưu ngay vào Phiếu giám định
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  disabled={Boolean(updatingAction)}
                  onClick={() => void applyProcessingStatus("Pass", "Pass")}
                  className={`flex min-h-[54px] touch-manipulation items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-extrabold transition active:scale-[0.98] disabled:opacity-60 ${
                    isPassActive
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-[0_6px_16px_rgba(5,150,105,0.28)]"
                      : "border-emerald-200 bg-emerald-50/60 text-emerald-800 hover:border-emerald-400 hover:bg-emerald-100/70"
                  }`}
                >
                  {updatingAction === "Pass" ? (
                    <Loader2 size={19} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={20} strokeWidth={2.4} />
                  )}
                  <span>{isPassActive ? "Đã Đạt (Pass)" : "Đạt (Pass)"}</span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(updatingAction)}
                  onClick={() =>
                    void applyProcessingStatus("ChoXuLy", "ChoXuLy")
                  }
                  className={`flex min-h-[54px] touch-manipulation items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-extrabold transition active:scale-[0.98] disabled:opacity-60 ${
                    isWaitingActive
                      ? "border-amber-500 bg-amber-500 text-white shadow-[0_6px_16px_rgba(245,158,11,0.3)]"
                      : "border-amber-200 bg-amber-50/60 text-amber-800 hover:border-amber-400 hover:bg-amber-100/70"
                  }`}
                >
                  {updatingAction === "ChoXuLy" ? (
                    <Loader2 size={19} className="animate-spin" />
                  ) : (
                    <AlertCircle size={20} strokeWidth={2.4} />
                  )}
                  <span>
                    {isWaitingActive ? "Đang Chờ xử lý" : "Chờ xử lý"}
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* 3. DANH SÁCH TEM / GÓI TRONG THÙNG (THU GỌN MẶC ĐỊNH, MỞ 1 CHẠM ĐỂ SỬA SL / TÁCH TEM) */}
          <ScannedRollsManagerSection
            ctpgdId={ctpgdId}
            item={activeItem}
            qrTrangMapping={qrTrangMapping}
            showMaterialHeader={false}
            collapsible
            defaultCollapsed
            sectionTitle="Danh sách tem / gói trong thùng"
            onRollsChanged={handleRollsChanged}
          />

          {/* 4. XÁC NHẬN / HỦY XÁC NHẬN PHIẾU GIÁM ĐỊNH (DÀNH CHO USER CÓ QUYỀN) */}
          {pgdId && (
            <div className="pt-0.5">
              <InspectionConfirmActions pgdId={pgdId} maPhieu={maPhieu} />
            </div>
          )}
        </main>

        {/* THANH THAO TÁC CỐ ĐỊNH DƯỚI ĐÁY: PASS & CHUYỂN TIẾP / QUÉT THÙNG KHÁC */}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3.5 py-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(15,23,42,0.08)] backdrop-blur-md sm:px-6">
          <div className="mx-auto flex w-full max-w-4xl items-center gap-2 sm:gap-3">
            {hasNextMaterial ? (
              <>
                <button
                  type="button"
                  disabled={Boolean(updatingAction)}
                  onClick={() => void handlePassAndNextMaterial()}
                  className="flex min-h-[48px] flex-1 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
                >
                  {updatingAction === "PassNext" ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={18} strokeWidth={2.5} />
                  )}
                  <span className="truncate">
                    Pass &amp; Vật tư tiếp ({activeIndex + 2}/
                    {materialsList.length})
                  </span>
                  <ArrowRight size={16} className="shrink-0" />
                </button>

                <button
                  type="button"
                  disabled={Boolean(updatingAction)}
                  onClick={handleGoScanNewCarton}
                  className="inline-flex min-h-[48px] shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-extrabold text-slate-700 transition hover:border-egmf-primary hover:text-egmf-primary active:scale-95 disabled:opacity-50 sm:px-4 sm:text-sm"
                >
                  <ScanBarcode size={17} />
                  <span>{qrTrangMapping ? "Thùng khác" : "Danh sách"}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={Boolean(updatingAction)}
                  onClick={() => void handlePassAndScanNextCarton()}
                  className="flex min-h-[48px] flex-1 touch-manipulation items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60"
                >
                  {updatingAction === "PassScan" ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={18} strokeWidth={2.5} />
                  )}
                  <span className="truncate">
                    {qrTrangMapping
                      ? "Pass & Quét thùng khác"
                      : "Pass & Quay lại danh sách"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(updatingAction)}
                  onClick={handleGoScanNewCarton}
                  className="inline-flex min-h-[48px] shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-extrabold text-slate-700 transition hover:border-egmf-primary hover:text-egmf-primary active:scale-95 disabled:opacity-50 sm:px-4 sm:text-sm"
                >
                  <ScanBarcode size={17} />
                  <span>
                    {qrTrangMapping ? "Quét thùng khác" : "Danh sách"}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* MODAL GHI NHẬN LỖI PHỤ LIỆU NHANH HÀNG LOẠT */}
        <QuickAccessoryDefectModal
          open={isQuickDefectOpen}
          ctpgdId={ctpgdId}
          item={activeItem}
          tenNguoiTao={tenNguoiTao}
          declaredDefects={dsKhaiBaoLoi}
          onClose={() => setIsQuickDefectOpen(false)}
          onSaved={() => fetchDsLoiKhaiBao(ctpgdId)}
          onDeleteDeclaredDefect={handleDeleteLoiKhaiBao}
        />

        {/* MODAL QUẢN LÝ DANH MỤC LỖI PHỤ LIỆU */}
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
              <div className="flex items-center gap-2">
                <ListChecks size={18} className="text-egmf-primary" />
                <span className="text-sm font-extrabold text-slate-900 sm:text-base">
                  Quản lý danh mục lỗi phụ liệu
                </span>
              </div>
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
              <AccessoryDefectCatalogPanel compact />
            </div>
          </div>
        </Modal>
        {/* MODAL XEM & IN BIÊN BẢN KIỂM PHỤ LIỆU */}
        <AccessoryInspectionReportModal
          open={isReportModalOpen}
          pgdIds={pgdId ? [Number(pgdId)] : []}
          onClose={() => setIsReportModalOpen(false)}
        />
      </div>
    </MainLayout>
  );
}
