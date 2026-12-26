import { useEffect, useRef, useState } from "react";
import { Camera, Check, Keyboard, ScanBarcode, ScanQrCode } from "lucide-react";
import MainLayout from "../../../layouts/MainLayout/MainLayout";
import { useLocation, useNavigate } from "react-router-dom";
import { getCurrentUser } from "../../../shared/auth/session";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../../../shared/components/ui/CustomToast";
import BarcodeScannerModal from "../../../shared/components/ui/BarcodeScannerModal";
import { useBarcodeScanner } from "../../../shared/hooks/useBarcodeScanner";
import { taoPhieuKiemVaiAuto } from "../../fabric-inspection/api/fabric-inspections.api";
import { themCayTaiPhieu } from "../../fabric-inspection/api/fabric-inspections.api";
import { kiemTraCayDeNoi } from "../../cutting-management/api/cutting.api";

export default function PickingOrderScan() {
  const location = useLocation();
  const navigate = useNavigate();

  const [basketCode, setBasketCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const scanType =
    location.state?.scanType ??
    new URLSearchParams(location.search).get("scanType");

  const PhieuSoanHangId =
    location.state?.PhieuSoanHangId ??
    new URLSearchParams(location.search).get("phieuSoanHangId");

  const kho = location.state?.kho;
  const PKVId = location.state?.PKVId;
  const phieu = location?.state?.phieu;
  const form = location.state?.form;
  const phieuHoachToanId = Number(
    location.state?.PhieuHoachToanId ??
      phieu?.PhieuHoachToanId ??
      form?.maPhieu,
  );

  const user = getCurrentUser();
  const TKId = user?.data?.TKId;
  const inputRef = useRef(null);

  const processCode = async (rawCode) => {
    const code = String(rawCode ?? "").trim();

    if (!code || submitting) {
      return;
    }

    setSubmitting(true);
    try {

    // TRƯỜNG HỢP 1: SOẠN HÀNG - QUÉT MÃ RỔ
    if (scanType === "picking") {
      if (!PhieuSoanHangId || !code) {
        showWarningToast("Thiếu mã phiếu soạn hàng hoặc mã rổ");
        return;
      }

      const payload = {
        PhieuSoanHangId: PhieuSoanHangId,
        MaRo: code,
        kho: kho,
      };

      if (kho === "NA") {
        navigate("/picking-order-materials", {
          state: payload,
        });
      } else {
        navigate("/accessory-picking", {
          state: payload,
        });
      }
    }

    //TRƯỜNG HỢP 2: TẠO PHIẾU KIỂM VẢI HOẶC VÀO THẲNG PHIẾU NẾU CÂY ĐÃ CÓ
    if (scanType === "fabric-inspection") {
      try {
        const response = await taoPhieuKiemVaiAuto(TKId, code);

        const targetPkvId =
          response?.data?.ExistingPKVId ?? response?.data?.PKVID ?? null;
        const resolvedMaCay = response?.data?.MaCayVai || code;

        // Cây đã có trong phiếu kiểm -> mở thẳng phiếu kiểm đó luôn
        if (
          targetPkvId &&
          (response?.data?.ExistingPKVId || response?.data?.SoPhieuKiem == null)
        ) {
          showSuccessToast(
            response?.message ||
              `Mở phiếu kiểm ${response?.data?.ExistingSoPhieuKiem || targetPkvId}`,
          );
          navigate(`/fabric-inspection/${targetPkvId}/rolls`, {
            state: { scannedMaCay: resolvedMaCay },
          });
          return;
        }

        // SQL báo thất bại và không có phiếu sẵn
        if (!response?.success || !targetPkvId) {
          showErrorToast(response?.message || "Tạo phiếu kiểm vải thất bại");
          return;
        }

        // Thêm cây / tạo phiếu thành công
        showSuccessToast(response.message);

        // Chuyển đến phiếu kiểm vải
        navigate(`/fabric-inspection/${targetPkvId}/rolls`, {
          state: { scannedMaCay: resolvedMaCay },
        });
      } catch (error) {
        showErrorToast(
          error.response?.data?.message ||
            "Có lỗi xảy ra khi tạo phiếu kiểm vải",
        );
      }
    }

    //TH3: THÊM CÂY VẢI VÀO PHIẾU HIỆN TẠI (NẾU CÂY ĐÃ CÓ TRONG PHIẾU -> VÀO THẲNG PHIẾU ĐÓ)
    if (scanType === "ADD_ROLL_TO_INSPECTION") {
      try {
        const payload = {
          TKId: TKId,
          MaCay: code,
          PKVId: PKVId,
        };
        const response = await themCayTaiPhieu(payload);
        const resolvedMaCay = response?.data?.MaCayVai || code;

        if (response.success && response.data?.ThanhCong === 1) {
          showSuccessToast(response.data.ThongBao);
          navigate(`/fabric-inspection/${PKVId}/rolls`, {
            state: { scannedMaCay: resolvedMaCay },
          });
        } else if (response?.data?.ExistingPKVId) {
          showSuccessToast(
            response.data.ThongBao ||
              `Cây vải đã có trong phiếu ${response.data.ExistingSoPhieuKiem || response.data.ExistingPKVId}`,
          );
          navigate(`/fabric-inspection/${response.data.ExistingPKVId}/rolls`, {
            state: { scannedMaCay: resolvedMaCay },
          });
        } else {
          showErrorToast(response.message);
        }
      } catch (error) {
        console.error("Lỗi thêm cây:", error);
        showErrorToast("Có lỗi xảy ra khi thêm cây vải!");
      }
    }

    //TH4: QUÉT KIỂM TRA CÂY CÓ HỢP LỆ ĐỂ NỐI
    if (
      scanType === "NOI_CAY_TAO_GOC" ||
      scanType === "NOI_CAY_TIEP" ||
      scanType === "HOACH_TOAN_THUONG"
    ) {
      try {
        const isNoiCayTiep = scanType === "NOI_CAY_TIEP";
        const isHoachToanThuong = scanType === "HOACH_TOAN_THUONG";

        const currentPhieuHoachToanId = Number(
          location?.state?.PhieuHoachToanId ?? 0,
        );

        const chiTietPhieuHoachToanId = isNoiCayTiep
          ? Number(location?.state?.ChiTietPhieuHoachToanId ?? 0)
          : 0;

        if (!currentPhieuHoachToanId) {
          showErrorToast("Không xác định được Phiếu hoạch toán.");
          return;
        }

        if (isNoiCayTiep && !chiTietPhieuHoachToanId) {
          showErrorToast("Không xác định được cây gốc để nối tiếp.");
          return;
        }

        const payload = {
          PhieuHoachToanId: currentPhieuHoachToanId,
          ChiTietPhieuHoachToanId: chiTietPhieuHoachToanId, //ChiTietPhieuHoachToanId = 0 ? Tạo cây gốc : Tạo cây nối
          MaCay: code,
        };

        const response = await kiemTraCayDeNoi(payload);

        if (!response?.success || response?.data?.HopLe === false) {
          showErrorToast(
            response?.message ||
              response?.data?.ThongBao ||
              "Cây không hợp lệ để nối.",
          );
          return;
        }

        navigate("/fabric-splicing", {
          state: {
            scanType: scanType,
            PhieuHoachToanId: currentPhieuHoachToanId,
            ChiTietPhieuHoachToanId: chiTietPhieuHoachToanId,
            MaCay: code,
            form: location?.state?.form,
            phieu: location?.state?.phieu,
            mode:
              scanType === "HOACH_TOAN_THUONG"
                ? "HOACH_TOAN_THUONG"
                : scanType === "NOI_CAY_TIEP"
                  ? "THEM_CAY_NOI"
                  : "TAO_CAY_GOC",
            MaCayGoc: location?.state?.MaCayGoc,
          },
        });
      } catch (error) {
        console.error("[kiemTraCayDeNoi] Lỗi:", error);
        showErrorToast(
          error.message || "Có lỗi xảy ra khi kiểm tra cây vải để nối.",
        );
      }
    }
    return;
    } finally {
      setSubmitting(false);
    }
  };

  const handleScan = async (e) => {
    e.preventDefault();
    const code = inputRef.current?.value.trim() ?? basketCode.trim();
    await processCode(code);
  };

  const {
    cameraFeatures,
    closeScanner,
    openScanner,
    scanError,
    scanStatus,
    scanTarget,
    setZoom,
    toggleTorch,
    torchOn,
    videoRef,
  } = useBarcodeScanner((scannedValue) => {
    const code = String(scannedValue ?? "").trim();
    if (!code) return;
    setBasketCode(code);
    void processCode(code);
  });

  const handleOpenCamera = () => {
    inputRef.current?.blur();
    openScanner("picking-order-scan");
  };

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  const isFabricInspectionScan =
    scanType === "fabric-inspection" || scanType === "ADD_ROLL_TO_INSPECTION";
  const isFabricRollScan =
    isFabricInspectionScan ||
    scanType === "NOI_CAY_TAO_GOC" ||
    scanType === "NOI_CAY_TIEP" ||
    scanType === "HOACH_TOAN_THUONG";

  const screenTitle = isFabricInspectionScan
    ? "Quét mã cây vải"
    : isFabricRollScan
      ? "Quét mã cây vải"
      : scanType === "picking" && kho === "NA"
        ? "Quét mã rọ soạn hàng"
        : "Quét rổ soạn hàng";

  const headingTitle = isFabricRollScan
    ? "Quét mã cây vải"
    : scanType === "picking" && kho === "NA"
      ? "Quét mã rọ"
      : "Quét mã QR trắng";

  const descriptionText = isFabricInspectionScan
    ? "Dùng máy quét mã vạch, camera hoặc nhập mã cây vải để mở phiếu kiểm."
    : isFabricRollScan
      ? "Dùng máy quét mã vạch, camera hoặc nhập mã cây vải để tiếp tục."
      : "Dùng máy quét mã vạch, camera hoặc nhập mã rổ để tiếp tục soạn hàng.";

  const placeholderText = isFabricRollScan
    ? "Nhập hoặc quét mã cây vải..."
    : "Nhập hoặc quét mã ...";

  return (
    <MainLayout screenTitle={screenTitle}>
      <div className="flex min-h-0 flex-1 flex-col bg-egmf-surface px-4 py-4 sm:px-6 sm:py-8 md:px-8">
        <section className="relative isolate mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col justify-center overflow-hidden rounded-2xl border border-egmf-border bg-white p-4 shadow-[0_12px_28px_rgba(15,23,42,0.08)] sm:p-7">
          <ScanQrCode
            aria-hidden="true"
            strokeWidth={1}
            className="pointer-events-none absolute left-1/2 top-1/2 z-0 size-72 -translate-x-1/2 -translate-y-1/2 text-egmf-primary/15 sm:size-96"
          />

          <div className="relative z-10 mb-5 text-center sm:mb-7">
            <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-egmf-primary-soft text-egmf-primary sm:mb-4 sm:size-14">
              <ScanBarcode size={27} strokeWidth={2} />
            </div>

            <h1 className="text-lg font-extrabold tracking-tight text-egmf-ink sm:text-2xl">
              {headingTitle}
            </h1>
            <p className="mx-auto mt-1.5 max-w-md text-sm font-medium leading-5 text-egmf-ink-soft sm:mt-2 sm:leading-6 sm:text-[15px]">
              {descriptionText}
            </p>
          </div>

          <form
            data-submit-on-scan="true"
            onSubmit={handleScan}
            className="relative z-10 space-y-3"
          >
            <div className="flex h-14 items-center gap-3 rounded-xl border border-egmf-border bg-egmf-surface px-3.5 transition-colors focus-within:border-egmf-primary focus-within:ring-4 focus-within:ring-egmf-primary/10">
              <ScanBarcode
                size={22}
                strokeWidth={2}
                className="shrink-0 text-egmf-primary"
              />

              <input
                ref={inputRef}
                name="basketCode"
                type="text"
                value={basketCode}
                onChange={(e) => setBasketCode(e.target.value)}
                placeholder={placeholderText}
                autoComplete="off"
                spellCheck={false}
                aria-label={headingTitle}
                className="min-w-0 flex-1 bg-transparent text-base font-semibold text-egmf-ink outline-none placeholder:font-medium placeholder:text-egmf-muted sm:text-[17px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleOpenCamera}
                disabled={submitting}
                className="inline-flex min-h-12 touch-manipulation items-center justify-center gap-2 rounded-xl border border-egmf-primary-border bg-egmf-primary-tint px-3 text-sm font-extrabold text-egmf-primary transition hover:bg-egmf-primary-soft active:scale-[0.98] disabled:opacity-50"
              >
                <Camera size={18} strokeWidth={2.3} />
                <span>Quét camera</span>
              </button>

              <button
                type="submit"
                disabled={submitting || !basketCode.trim()}
                className="inline-flex min-h-12 touch-manipulation items-center justify-center gap-2 rounded-xl bg-egmf-primary px-3 text-sm font-extrabold text-white shadow-egmf-primary-compact transition hover:bg-egmf-primary-strong active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check size={18} strokeWidth={2.6} />
                <span>{submitting ? "Đang xử lý..." : "Xác nhận"}</span>
              </button>
            </div>
          </form>

          <div className="relative z-10 mt-4 flex items-center justify-center gap-2 border-t border-egmf-border pt-4 text-center sm:mt-5 sm:pt-5">
            <Keyboard size={16} className="shrink-0 text-egmf-muted" />
            <p className="text-xs font-medium text-egmf-ink-soft sm:text-sm">
              Mã quét từ camera hoặc máy quét sẽ được xử lý tự động.
            </p>
          </div>
        </section>
      </div>

      <BarcodeScannerModal
        cameraFeatures={cameraFeatures}
        error={scanError}
        onClose={closeScanner}
        open={Boolean(scanTarget)}
        scanStatus={scanStatus}
        setZoom={setZoom}
        title={headingTitle}
        toggleTorch={toggleTorch}
        torchOn={torchOn}
        videoRef={videoRef}
      />
    </MainLayout>
  );
}
