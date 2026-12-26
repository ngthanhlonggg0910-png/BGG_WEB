import { useEffect, useState } from "react";
// ICON
import {
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Construction,
  FilePenLine,
  Layers3,
  ListChecks,
  Package,
  Plus,
  Ruler,
  Trash2,
  X,
  XCircle,
} from "lucide-react";

// DATA
import { ROLL_ACTIONS, ACTION_STYLES } from "../data/rollActions";
import { getVietnameseDefectName } from "../utils/fabricDefectLabel";

// API
import {
  doKho,
  loadKetQuaDoKho,
  capNhatGhiChuHuongXuLyCayVai,
  getChiTietLoiCay,
  xoaCayVai,
  xongCayVai,
} from "../api/fabric-inspections.api";

// COMPONENT
import { Modal, QRCode } from "antd";
import {
  showSuccessToast,
  showErrorToast,
  showWarningToast,
} from "../../../shared/components/ui/CustomToast";

// FORM THÊM LỖI NHANH (1 CHẠM - NHIỀU LỖI - XÁC NHẬN & QUÉT CÂY KHÁC)
import QuickFabricDefectModal from "./QuickFabricDefectModal";
// FORM ĐO KHỔ
import FabricWidthForm from "./FabricWidthForm";
// CẬP NHẬT
import FabricNoteForm from "./FabricNoteForm";
// XONG CÂY
import CompleteFabricRollForm from "./CompleteFabricRollForm";
import { getCurrentUser } from "../../../shared/auth/session";

function formatShortNumber(value) {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value);
  return (Math.round((num + Number.EPSILON) * 100) / 100).toLocaleString(
    "vi-VN",
    { maximumFractionDigits: 2 },
  );
}

export function FabricRollCard({
  item,
  index,
  onReload,
  onScanNextRoll,
  defaultExpanded = false,
  isRecentlyScanned = false,
}) {
  const user = getCurrentUser();

  const buildInitialFormData = () => ({
    "add-defect": {
      CTId: Number(item?.CTId) ?? null,
      MaLoi: "",
      TenLoi: "",
      SoDiem: 1,
      SoLoi: null,
      TongDiem: item?.TongDiem ?? 0,
      SoDiemTrungBinh: item?.DiemTrungBinh ?? 0,
    },
    measure: {
      "ĐẦU CÂY": {
        CTId: Number(item?.CTId) ?? null,
        ViTri: "ĐẦU CÂY",
        KhoCM: 0,
        KhoIN: 0,
      },
      "GIỮA CÂY": {
        CTId: Number(item?.CTId) ?? null,
        ViTri: "GIỮA CÂY",
        KhoCM: 0,
        KhoIN: 0,
      },
      "CUỐI CÂY": {
        CTId: Number(item?.CTId) ?? null,
        ViTri: "CUỐI CÂY",
        KhoCM: 0,
        KhoIN: 0,
      },
    },
    update: {
      CTId: Number(item?.CTId) ?? null,
      GhiChu: item?.GhiChu ?? "",
      HuongXuLy: item?.HuongXuLy ?? "",
    },
    complete: {
      CTId: item?.CTId != null ? Number(item.CTId) : null,
      GhiChu: item?.GhiChu ?? "",
      KetQuaKiem: item?.KetQuaKiem ?? null,
      KetQuaDoAm: Boolean(item?.KetQuaDoAm),
      DoAm: item?.DoAm != null ? String(item.DoAm) : "",
      DiemTrungBinh: item?.DiemTrungBinh ?? null,
      SoLuongThucTe:
        item?.SoLuongThucTe != null && Number(item.SoLuongThucTe) > 0
          ? String(item.SoLuongThucTe)
          : "",
      NguoiXongCay: `${user?.data?.HoVaTenLot ?? ""} ${user?.data?.Ten ?? ""}`.trim(),
      TrongLuongVai: item?.TrongLuongVai ?? "",
      BuLoi:
        item?.BuLoi !== null && item?.BuLoi !== undefined
          ? String(item.BuLoi)
          : "",
    },
  });

  const [open, setOpen] = useState(false);
  const [quickDefectOpen, setQuickDefectOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState(null);
  const [formData, setFormData] = useState(buildInitialFormData);
  const [submitting, setSubmitting] = useState(false);
  const [isDefectListOpen, setIsDefectListOpen] = useState(false);
  const [defects, setDefects] = useState([]);
  const [defectsLoading, setDefectsLoading] = useState(false);
  const [defectsError, setDefectsError] = useState("");
  const [isExpanded, setIsExpanded] = useState(Boolean(defaultExpanded));

  useEffect(() => {
    if (defaultExpanded) {
      setIsExpanded(true);
    }
  }, [defaultExpanded]);

  if (!item) return null;

  const isCompleted =
    item.KetQuaKiem !== null && item.KetQuaKiem !== undefined;
  const isPass = item.KetQuaKiem === true || item.KetQuaKiem === 1;
  const hasWidthMeasured = Boolean(
    item.KhoVaiThucTe && String(item.KhoVaiThucTe).trim() !== "",
  );
  const hasBuLoi =
    item.BuLoi !== null &&
    item.BuLoi !== undefined &&
    String(item.BuLoi).trim() !== "" &&
    Number(item.BuLoi) > 0;

  const fetchKQDoKho = async () => {
    try {
      if (!item?.CTId) throw new Error("Không tồn tại CTId");

      const response = await loadKetQuaDoKho(Number(item.CTId));

      if (!response?.success) return;

      const update = structuredClone(buildInitialFormData().measure);

      (response.data || []).forEach((row) => {
        const viTri = String(row.ViTri ?? "").trim();

        if (update[viTri]) {
          update[viTri] = {
            ...update[viTri],
            ViTri: viTri,
            KhoCM: row.KhoCM,
            KhoIN: row.KhoIN,
          };
        }
      });

      setFormData(update);
    } catch (error) {
      console.error(error);
      showErrorToast(error.message || "Có lỗi xảy ra");
    }
  };

  const loadDefects = async () => {
    try {
      if (!item?.CTId) throw new Error("Không tồn tại CTId");

      setDefectsLoading(true);
      setDefectsError("");

      const response = await getChiTietLoiCay(Number(item.CTId));

      if (!response?.success) {
        throw new Error(response?.message || "Không thể tải danh sách lỗi");
      }

      setDefects(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setDefects([]);
      setDefectsError(
        error.response?.data?.message ||
          error.message ||
          "Không thể tải danh sách lỗi",
      );
    } finally {
      setDefectsLoading(false);
    }
  };

  const handleDefectListToggle = () => {
    const willOpen = !isDefectListOpen;
    setIsDefectListOpen(willOpen);

    if (willOpen) void loadDefects();
  };

  const handleActionClick = async (action) => {
    if (action.key === "add-defect") {
      setQuickDefectOpen(true);
      return;
    }

    setSelectedAction(action);

    const initial = buildInitialFormData();
    const data = initial[action.key];

    setFormData(data ? { ...data } : {});
    setOpen(true);

    if (action.key === "measure") {
      await fetchKQDoKho();
    }
  };

  const handleQuickActionByKey = (key) => {
    const action = ROLL_ACTIONS.find((a) => a.key === key);
    if (action) {
      void handleActionClick(action);
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    try {
      setSubmitting(true);
      let response;
      let successFallback = "Cập nhật thành công";

      switch (selectedAction?.key) {
        case "measure":
          for (const entry of Object.values(formData)) {
            if (!entry.ViTri) continue;
            response = await doKho(
              entry.CTId,
              entry.ViTri,
              entry.KhoCM,
              entry.KhoIN,
            );
          }
          successFallback = "Lưu khổ vải thành công";
          break;
        case "update": {
          const { CTId, GhiChu, HuongXuLy } = formData;
          response = await capNhatGhiChuHuongXuLyCayVai(
            CTId,
            GhiChu,
            HuongXuLy,
          );
          successFallback = "Cập nhật ghi chú thành công";
          break;
        }
        case "complete": {
          const actualQty =
            formData.SoLuongThucTe === "" || formData.SoLuongThucTe == null
              ? null
              : Number(formData.SoLuongThucTe);
          if (actualQty === null || !Number.isFinite(actualQty) || actualQty <= 0) {
            showWarningToast("Vui lòng nhập số lượng thực tế > 0 trước khi hoàn tất.");
            return;
          }

          const rawBuLoi =
            formData.BuLoi === "" || formData.BuLoi == null
              ? null
              : Number(String(formData.BuLoi).replace(",", "."));
          if (rawBuLoi !== null && (!Number.isFinite(rawBuLoi) || rawBuLoi < 0)) {
            showWarningToast("Giá trị bù lỗi không hợp lệ.");
            return;
          }

          const payload = {
            ...formData,
            CTId: Number(formData.CTId),
            DoAm:
              formData.DoAm === "" || formData.DoAm == null
                ? null
                : Number(String(formData.DoAm).replace(",", ".")),
            SoLuongThucTe: actualQty,
            DiemTrungBinh:
              formData.DiemTrungBinh == null
                ? 0
                : Number(formData.DiemTrungBinh),
            KetQuaKiem: Boolean(formData.KetQuaKiem),
            KetQuaDoAm: Boolean(formData.KetQuaDoAm),
            BuLoi: rawBuLoi,
          };
          response = await xongCayVai(payload);
          successFallback = "Hoàn tất kiểm cây thành công";
          break;
        }
        case "delete": {
          response = await xoaCayVai(item.CTId, item.CayId, item.MaCayVai);
          successFallback = "Xóa cây vải thành công";
          break;
        }
        default:
          return;
      }

      if (response?.success) {
        showSuccessToast(response.message || successFallback);
        setOpen(false);
        onReload?.();
      } else {
        showErrorToast(response?.message || "Thao tác thất bại");
      }
    } catch (error) {
      showErrorToast(error.message || "Có lỗi xảy ra");
    } finally {
      setSubmitting(false);
    }
  };

  const secondaryActions = ROLL_ACTIONS.filter(
    (a) => !["add-defect", "measure", "complete"].includes(a.key),
  );

  return (
    <>
      <article
        className={`w-full overflow-hidden rounded-2xl border bg-white shadow-egmf-card transition-shadow duration-200 hover:shadow-[0_10px_24px_rgba(37,99,235,0.09)] ${
          isRecentlyScanned
            ? "border-egmf-primary ring-2 ring-egmf-primary/25"
            : isCompleted
              ? isPass
                ? "border-emerald-200"
                : "border-rose-200"
              : "border-egmf-border"
        }`}
      >
        {/* PHẦN ĐẦU THẺ GỌN NHẸ — MỌI THÔNG SỐ QUAN TRỌNG + 3 NÚT CHÍNH HIỂN THỊ NGAY KHÔNG CẦN MỞ RỘNG */}
        <div className="p-3 sm:p-4">
          {/* Dòng 1: Mã cây + Trạng thái Đạt / K.Đạt + Nút mở chi tiết */}
          <div className="flex items-start gap-2.5">
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-xl ${
                isCompleted
                  ? isPass
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-rose-50 text-rose-600"
                  : "bg-egmf-primary-soft text-egmf-primary"
              }`}
            >
              <Layers3 size={20} strokeWidth={2.2} />
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  #{index + 1}
                </span>
                {isRecentlyScanned && (
                  <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                    Vừa quét
                  </span>
                )}
                {isCompleted ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                      isPass
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {isPass ? (
                      <CheckCircle2 size={12} />
                    ) : (
                      <XCircle size={12} />
                    )}
                    {isPass ? "ĐẠT" : "KHÔNG ĐẠT"}
                  </span>
                ) : (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                    Chưa xong
                  </span>
                )}
                {hasBuLoi && (
                  <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                    Bù lỗi: {formatShortNumber(item.BuLoi)}
                  </span>
                )}
              </div>

              <h3 className="m-0 mt-0.5 truncate text-[17px] font-black leading-tight text-egmf-ink sm:text-[19px]">
                {item.MaCayVai || "—"}
              </h3>

              <p className="m-0 mt-0.5 truncate text-[12px] font-medium text-egmf-muted">
                {item.MaHang || "Chưa có mã hàng"}
                {item.SoRoll ? ` · Roll ${item.SoRoll}` : ""}
                {item.Lot ? ` · LOT ${item.Lot}` : ""}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded((current) => !current)}
              aria-expanded={isExpanded}
              aria-controls={`fabric-roll-details-${item.CTId ?? index}`}
              className="inline-flex h-10 shrink-0 touch-manipulation items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-600 transition hover:border-egmf-primary hover:text-egmf-primary active:scale-95"
            >
              <span>{isExpanded ? "Thu gọn" : "Chi tiết"}</span>
              <ChevronDown
                size={16}
                strokeWidth={2.4}
                className={`transition-transform duration-200 ${
                  isExpanded ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          {/* Dòng 2: 4 chỉ số tóm tắt gọn gàng (Điểm, Điểm TB, Khổ TT, SL TT) */}
          <div className="mt-2.5 grid grid-cols-4 gap-1.5 rounded-xl bg-slate-50 p-2 text-center">
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase text-slate-400">
                Tổng điểm
              </span>
              <span className="mt-0.5 block truncate text-[13px] font-black tabular-nums text-egmf-primary-strong">
                {Number(item.TongDiem ?? 0)} đ
              </span>
            </div>
            <div className="min-w-0 border-l border-slate-200/80 pl-1">
              <span className="block text-[10px] font-bold uppercase text-slate-400">
                Điểm TB
              </span>
              <span
                className={`mt-0.5 block truncate text-[13px] font-black tabular-nums ${
                  item.DiemTrungBinh != null && Number(item.DiemTrungBinh) > 25
                    ? "text-rose-600"
                    : "text-slate-800"
                }`}
              >
                {formatShortNumber(item.DiemTrungBinh)}
              </span>
            </div>
            <div className="min-w-0 border-l border-slate-200/80 pl-1">
              <span className="block text-[10px] font-bold uppercase text-slate-400">
                Khổ TT
              </span>
              <span
                className={`mt-0.5 block truncate text-[12px] font-extrabold ${
                  hasWidthMeasured ? "text-slate-800" : "text-amber-600"
                }`}
              >
                {hasWidthMeasured ? String(item.KhoVaiThucTe) : "Chưa đo"}
              </span>
            </div>
            <div className="min-w-0 border-l border-slate-200/80 pl-1">
              <span className="block text-[10px] font-bold uppercase text-slate-400">
                SL TT / CT
              </span>
              <span className="mt-0.5 block truncate text-[12px] font-extrabold tabular-nums text-slate-800">
                {formatShortNumber(item.SoLuongThucTe)}/
                {formatShortNumber(item.SoLuongChungTu)}
              </span>
            </div>
          </div>

          {/* Dòng 3: 3 NÚT THAO TÁC CHÍNH 1 CHẠM — KHÔNG CẦN CUỘN, KHÔNG CẦN MỞ RỘNG */}
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setQuickDefectOpen(true)}
              className="inline-flex min-h-[46px] touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-egmf-primary px-2 text-[13px] font-extrabold text-white shadow-egmf-primary-compact transition hover:bg-egmf-primary-strong active:scale-[0.97] sm:text-sm"
            >
              <Plus size={16} strokeWidth={2.7} className="shrink-0" />
              <span className="truncate">Kiểm lỗi</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickActionByKey("measure")}
              className={`inline-flex min-h-[46px] touch-manipulation items-center justify-center gap-1.5 rounded-xl border px-2 text-[13px] font-extrabold transition active:scale-[0.97] sm:text-sm ${
                hasWidthMeasured
                  ? "border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100"
                  : "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
              }`}
            >
              {hasWidthMeasured ? (
                <Check size={15} strokeWidth={2.8} className="shrink-0 text-sky-600" />
              ) : (
                <Ruler size={15} strokeWidth={2.4} className="shrink-0" />
              )}
              <span className="truncate">Đo khổ</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickActionByKey("complete")}
              className={`inline-flex min-h-[46px] touch-manipulation items-center justify-center gap-1.5 rounded-xl border px-2 text-[13px] font-extrabold transition active:scale-[0.97] sm:text-sm ${
                isCompleted
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  : "border-emerald-600 bg-emerald-600 text-white shadow-xs hover:bg-emerald-700"
              }`}
            >
              <CheckCheck size={16} strokeWidth={2.5} className="shrink-0" />
              <span className="truncate">
                {isCompleted ? "Sửa xong" : "Xong cây"}
              </span>
            </button>
          </div>
        </div>

        {/* PHẦN CHI TIẾT MỞ RỘNG (KHI CẦN XEM ĐẦY ĐỦ / GHI CHÚ / XÓA) */}
        {isExpanded && (
          <>
            <div
              id={`fabric-roll-details-${item.CTId ?? index}`}
              className="border-t border-egmf-border-subtle px-3.5 py-3.5 sm:px-5 sm:py-4"
            >
              <div className="flex gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-egmf-ink">
                    <Package
                      size={16}
                      className="text-egmf-primary"
                      strokeWidth={2.2}
                    />
                    <h4 className="m-0 text-[14px] font-bold sm:text-[15px]">
                      Thông tin vật tư
                    </h4>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2">
                    <div className="min-w-0">
                      <p className="m-0 truncate text-[12px] font-medium text-egmf-muted">
                        Mã hàng
                      </p>
                      <p className="m-0 mt-0.5 break-words text-[14px] font-semibold text-egmf-ink-secondary">
                        {item.MaHang || "—"}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="m-0 truncate text-[12px] font-medium text-egmf-muted">
                        Mùa / ĐVT
                      </p>
                      <p className="m-0 mt-0.5 break-words text-[14px] font-semibold text-egmf-ink-secondary">
                        {item.Mua || "—"}
                        {item.DVT ? ` · ${item.DVT}` : ""}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="m-0 truncate text-[12px] font-medium text-egmf-muted">
                        Số roll / LOT
                      </p>
                      <p className="m-0 mt-0.5 break-words text-[14px] font-semibold text-egmf-ink-secondary">
                        {item.SoRoll || "—"} / {item.Lot || "—"}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="m-0 truncate text-[12px] font-medium text-egmf-muted">
                        Người kiểm
                      </p>
                      <p className="m-0 mt-0.5 break-words text-[14px] font-semibold text-egmf-ink-secondary">
                        {item.TenNguoiTao || "—"}
                      </p>
                    </div>
                  </div>
                </div>
                {item.MaCayVai && (
                  <div className="hidden shrink-0 place-items-center rounded-xl border border-egmf-border-subtle p-2 sm:grid">
                    <QRCode
                      value={String(item.MaCayVai)}
                      size={68}
                      type="svg"
                      bordered={false}
                      color="var(--egmf-ink)"
                      bgColor="var(--egmf-surface-raised)"
                    />
                  </div>
                )}
              </div>

              <div className="mt-3 border-t border-egmf-border-subtle pt-3">
                <p className="m-0 text-xs font-medium text-egmf-muted">
                  Diễn giải / tên nguyên phụ liệu
                </p>
                <p className="m-0 mt-1 break-words text-[14px] font-semibold leading-6 text-egmf-ink-secondary">
                  {item.TenNPL || "—"}
                </p>
              </div>

              <section
                className="mt-3 border-t border-egmf-border-subtle pt-3"
                aria-label="Thông số bổ sung"
              >
                <div className="flex items-center gap-2 text-egmf-ink">
                  <ClipboardList
                    size={16}
                    className="text-egmf-primary"
                    strokeWidth={2.2}
                  />
                  <h4 className="m-0 text-[14px] font-bold">Thông số kiểm</h4>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl border border-egmf-border-subtle p-2.5 text-xs sm:grid-cols-4">
                  <div className="min-w-0">
                    <span className="block text-egmf-muted">Khổ chứng từ</span>
                    <strong className="mt-0.5 block truncate text-sm text-egmf-ink">
                      {item.KhoVaiTenTem || "—"}
                    </strong>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-egmf-muted">Bù lỗi</span>
                    <strong className="mt-0.5 block truncate text-sm text-amber-700">
                      {item.BuLoi != null ? formatShortNumber(item.BuLoi) : "—"}
                    </strong>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-egmf-muted">Độ ẩm</span>
                    <strong className="mt-0.5 block truncate text-sm text-egmf-ink">
                      {item.DoAm != null ? `${formatShortNumber(item.DoAm)}%` : "—"}
                    </strong>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-egmf-muted">Trọng lượng</span>
                    <strong className="mt-0.5 block truncate font-mono text-sm text-egmf-ink">
                      {item.TrongLuongVai || "—"}
                    </strong>
                  </div>
                </div>
              </section>

              {/* Danh sách lỗi đã lưu (hiển thị Tiếng Việt sạch đẹp) */}
              <section className="mt-3 border-t border-egmf-border-subtle pt-3">
                <button
                  type="button"
                  onClick={handleDefectListToggle}
                  aria-expanded={isDefectListOpen}
                  aria-controls={`fabric-defect-list-${item.CTId}`}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-egmf-border bg-egmf-surface-subtle px-3 py-2.5 text-left transition hover:border-egmf-primary-border hover:bg-egmf-primary-tint"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-egmf-primary-soft text-egmf-primary">
                    <ListChecks size={17} strokeWidth={2.2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-egmf-ink">
                      Danh sách lỗi đã ghi
                    </span>
                    <span className="block text-xs font-medium text-egmf-muted">
                      Chạm để xem chi tiết lỗi trên cây vải
                    </span>
                  </span>
                  <ChevronDown
                    size={18}
                    strokeWidth={2.5}
                    className={`shrink-0 text-egmf-muted transition-transform ${
                      isDefectListOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isDefectListOpen && (
                  <div
                    id={`fabric-defect-list-${item.CTId}`}
                    className="mt-2.5 overflow-hidden rounded-xl border border-egmf-border-subtle"
                  >
                    {defectsLoading ? (
                      <DefectListMessage>
                        Đang tải danh sách lỗi...
                      </DefectListMessage>
                    ) : defectsError ? (
                      <DefectListMessage tone="error">
                        {defectsError}
                      </DefectListMessage>
                    ) : defects.length === 0 ? (
                      <DefectListMessage>Chưa có dữ liệu lỗi</DefectListMessage>
                    ) : (
                      <table className="w-full table-fixed border-collapse text-left text-xs text-egmf-ink-secondary sm:text-sm">
                        <colgroup>
                          <col className="w-8 sm:w-10" />
                          <col className="w-12 sm:w-16" />
                          <col />
                          <col className="w-14 sm:w-16" />
                        </colgroup>
                        <thead className="bg-egmf-primary-tint text-[10px] font-bold uppercase tracking-wide text-egmf-ink-secondary sm:text-[11px]">
                          <tr>
                            <th className="px-2 py-2 text-center">#</th>
                            <th className="border-l border-egmf-primary-border-soft px-2 py-2">
                              Mã
                            </th>
                            <th className="border-l border-egmf-primary-border-soft px-2 py-2">
                              Tên lỗi
                            </th>
                            <th className="border-l border-egmf-primary-border-soft px-2 py-2 text-center">
                              Điểm
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {defects.map((defect, defectIndex) => (
                            <tr
                              key={
                                defect.CTLId ?? `${defect.MaLoi}-${defectIndex}`
                              }
                              className="border-t border-egmf-border-subtle align-top"
                            >
                              <td className="px-2 py-2 text-center font-semibold">
                                {defectIndex + 1}
                              </td>
                              <td className="break-all border-l border-egmf-border-subtle px-2 py-2 font-semibold">
                                {defect.MaLoi ?? "—"}
                              </td>
                              <td className="break-words border-l border-egmf-border-subtle px-2 py-2 leading-4 sm:leading-5">
                                {getVietnameseDefectName(defect.TenLoi, "—")}
                              </td>
                              <td className="border-l border-egmf-border-subtle px-2 py-2 text-center font-bold text-egmf-primary-strong">
                                {defect.TongDIem ?? defect.TongDiem ?? "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </section>

              {(item.GhiChu || item.HuongXuLy) && (
                <section className="mt-3 grid gap-2.5 border-t border-egmf-border-subtle pt-3 sm:grid-cols-2">
                  {item.GhiChu && (
                    <div className="min-w-0">
                      <p className="m-0 text-[12px] font-bold text-egmf-ink-secondary">
                        Ghi chú
                      </p>
                      <p className="m-0 mt-0.5 break-words text-[13px] leading-5 text-egmf-muted">
                        {String(item.GhiChu)}
                      </p>
                    </div>
                  )}
                  {item.HuongXuLy && (
                    <div className="min-w-0">
                      <p className="m-0 text-[12px] font-bold text-egmf-ink-secondary">
                        Hướng xử lý
                      </p>
                      <p className="m-0 mt-0.5 break-words text-[13px] leading-5 text-egmf-muted">
                        {String(item.HuongXuLy)}
                      </p>
                    </div>
                  )}
                </section>
              )}
            </div>

            {/* Các thao tác phụ gọn gàng ở chân thẻ mở rộng */}
            <footer className="border-t border-egmf-border-subtle bg-egmf-surface-subtle px-3.5 py-2.5 sm:px-5">
              <div className="grid grid-cols-3 gap-2">
                {secondaryActions.map((action) => {
                  const Icon = action.icon || FilePenLine;
                  return (
                    <button
                      key={action.key}
                      type="button"
                      onClick={() => handleActionClick(action)}
                      className={`inline-flex min-h-10 touch-manipulation items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold transition-colors active:scale-[0.98] sm:text-[13px] ${ACTION_STYLES[action.tone ?? "default"]}`}
                    >
                      <Icon size={15} strokeWidth={2.2} className="shrink-0" />
                      <span className="truncate">{action.label}</span>
                    </button>
                  );
                })}
              </div>
            </footer>
          </>
        )}
      </article>

      <Modal
        closeIcon={<X size={22} strokeWidth={2.4} />}
        title={
          <div className="pr-8">
            <span className="block truncate text-base font-extrabold text-egmf-ink sm:text-lg">
              {selectedAction?.label}
            </span>
            <span className="block truncate text-xs font-semibold text-slate-500">
              {item.MaCayVai}
              {item.MaHang ? ` · ${item.MaHang}` : ""}
            </span>
          </div>
        }
        open={open}
        onCancel={() => !submitting && setOpen(false)}
        onOk={handleSubmit}
        confirmLoading={submitting}
        okText={
          selectedAction?.key === "delete"
            ? "Xóa"
            : selectedAction?.key === "complete"
              ? "Hoàn tất kiểm cây"
              : "Cập nhật"
        }
        cancelText="Hủy"
        centered
        width="min(500px, calc(100vw - 16px))"
        styles={{
          wrapper: {
            overflow: "hidden",
            padding: 0,
          },
          content: {
            overflow: "hidden",
            padding: 0,
            borderRadius: 18,
            maxHeight: "calc(100dvh - 16px)",
            display: "flex",
            flexDirection: "column",
          },
          header: {
            margin: 0,
            padding: "14px 16px 12px",
            borderBottom: "1px solid var(--egmf-border-subtle)",
            flexShrink: 0,
          },
          body: {
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overscrollBehavior: "contain",
            padding: "12px 16px",
          },
          footer: {
            display: "flex",
            gap: 10,
            margin: 0,
            padding: "10px 16px calc(12px + env(safe-area-inset-bottom))",
            borderTop: "1px solid var(--egmf-border-subtle)",
            flexShrink: 0,
          },
          close: {
            alignItems: "center",
            background: "var(--egmf-primary-soft)",
            borderRadius: 10,
            color: "var(--egmf-primary)",
            display: "flex",
            height: 38,
            insetBlockStart: 10,
            insetInlineEnd: 12,
            justifyContent: "center",
            width: 38,
          },
        }}
        okButtonProps={{
          danger: selectedAction?.key === "delete",
          className: `
            !m-0 !h-12 !flex-1 !rounded-xl !px-4
            !text-[15px] !font-bold
            ${
              selectedAction?.key === "delete"
                ? "!bg-red-600 hover:!bg-red-700"
                : "!bg-egmf-primary hover:!bg-egmf-primary-strong"
            }
          `,
        }}
        cancelButtonProps={{
          className:
            "!m-0 !h-12 !flex-1 !rounded-xl !border-egmf-border !px-4 !text-[15px] !font-bold !text-egmf-ink-secondary hover:!border-egmf-primary hover:!text-egmf-primary",
        }}
      >
        {selectedAction?.key === "measure" && (
          <FabricWidthForm formData={formData} setFormData={setFormData} />
        )}
        {selectedAction?.key === "update" && (
          <FabricNoteForm formData={formData} setFormData={setFormData} />
        )}
        {selectedAction?.key === "delete" && (
          <div className="flex flex-col items-center py-4 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
              <Trash2 size={28} strokeWidth={2} className="text-red-500" />
            </div>

            <p className="text-base font-medium text-gray-600">
              Bạn có chắc muốn xóa cây vải này?
            </p>

            <div className="mt-4 w-full rounded-xl bg-gray-50 px-4 py-4">
              <p className="text-xs font-medium text-gray-500">Mã cây vải</p>
              <p className="mt-1 break-all text-lg font-bold text-gray-900">
                {item.MaCayVai}
              </p>
            </div>

            <p className="mt-4 text-sm text-red-500">
              Dữ liệu đã xóa không thể khôi phục.
            </p>
          </div>
        )}
        {open && selectedAction?.key === "complete" && (
          <CompleteFabricRollForm
            formData={formData}
            setFormData={setFormData}
            item={item}
          />
        )}
        {selectedAction?.key === "fabric-edge" && (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-gray-50 px-6 py-10 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E9E8FB]">
              <Construction size={32} className="text-[#6865D9]" />
            </div>

            <h3 className="text-lg font-bold text-gray-800">
              Tính năng đang phát triển
            </h3>

            <p className="max-w-xs text-sm leading-relaxed text-gray-500">
              Chức năng này hiện chưa được hỗ trợ. Vui lòng quay lại sau!
            </p>
          </div>
        )}
      </Modal>

      <QuickFabricDefectModal
        open={quickDefectOpen}
        item={item}
        onClose={() => setQuickDefectOpen(false)}
        onSaved={async () => {
          if (isDefectListOpen) {
            await loadDefects();
          }
          await onReload?.();
        }}
        onScanNextRoll={onScanNextRoll}
      />
    </>
  );
}

function DefectListMessage({ children, tone = "default" }) {
  const textColor = tone === "error" ? "text-red-600" : "text-egmf-muted";

  return (
    <div className={`px-4 py-6 text-center text-sm font-medium ${textColor}`}>
      {children}
    </div>
  );
}
