import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  ClipboardCheck,
  ClipboardList,
  FileCheck,
  FolderOpen,
  Printer,
  Ruler,
  Search,
} from "lucide-react";
import {
  layHoacTaoBangThongSoQAAuto,
  capNhatGiaTriQa,
  capNhatKetQuaDo,
  banHanhPhieu,
  checkIsLock,
} from "../api/technical-department.api";
import { formatDateTime } from "../../../shared/utils/formatDateTime";
import { useTechnicalDocuments } from "../hook/useTechnicalDocuments";
import MainLayout from "../../../layouts/MainLayout/MainLayout";
import { showSuccessToast } from "../../../shared/components/ui/CustomToast";
import DocumentPreviewModal from "../components/DocumentPreviewModal";
import { getCurrentUser } from "../../../shared/auth/session";
import {
  showErrorToast,
  showWarningToast,
} from "../../../shared/components/ui/CustomToast";
import { Modal } from "antd";

export default function SampleMeasurementPage() {
  const [keyword, setKeyword] = useState("");
  const [duLieuBangThongSo, setDuLieuBangThongSo] = useState([]);
  const [dangTaiBangThongSo, setDangTaiBangThongSo] = useState(false);
  const dsThongSo = useMemo(
    () => (Array.isArray(duLieuBangThongSo) ? duLieuBangThongSo : []),
    [duLieuBangThongSo],
  );

  const user = getCurrentUser();
  const location = useLocation();
  const loai = location.state?.Loai;
  const barcodeMau = location.state?.barcodeMau;

  const qaInputRefs = useRef({});

  const [qaValues, setQaValues] = useState({});
  const [checkQA, setCheckQA] = useState(false);
  const [ketQuaDanhGia, setKetQuaDanhGia] = useState("");
  const [openConfirmDanhGia, setOpenConfirmDanhGia] = useState(false);
  const [savingDanhGia, setSavingDanhGia] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  //Hooks xem tài liệu
  const {
    isDocumentModalOpen,
    setIsDocumentModalOpen,
    dsFileName,
    loadingFile,
    selectedDocumentIndex,
    setSelectedDocumentIndex,
    handleViewDocuments,
  } = useTechnicalDocuments(barcodeMau);

  //Enter sau khi nhập gọi api chuyển input
  const handleQaKeyDown = async (event, item, index) => {
    if (event.key !== "Enter") return;

    event.preventDefault();

    const qaValue = event.currentTarget.value.trim();
    const giaTri = Number(qaValue);

    if (qaValue === "" || !Number.isFinite(giaTri)) {
      showWarningToast("Vui lòng nhập giá trị QA hợp lệ.");
      return;
    }

    try {
      const response = await capNhatGiaTriQa({
        GiaTri: giaTri,
        TkUpdateId: user.data?.TKId ?? null,
        NguoiUpdate: [user.data?.HoVaTenLot, user.data?.Ten]
          .filter(Boolean)
          .join(" "),
        ThoiGianUpdate: new Date().toISOString(),
        BarcodeMau: barcodeMau,
        ViTriId: Number(item.ViTriId),
        MaViTri: item.MaViTri,
        Size: item.Size,
        Loai: location.state?.Loai, // qa / auto
        MaMayMau: item.MaMayMau,

        // Web browser không lấy MAC address được.
        MacAddress: null,
      });

      if (!response.success) {
        showErrorToast(response.message || "Lưu giá trị QA thất bại.");
        return;
      }

      // Cập nhật lại giá trị local đã lưu.
      setQaValues((prev) => ({
        ...prev,
        [getQaValueKey(item)]: {
          ...createQaValue(item, loai),
          ...prev[getQaValueKey(item)],
          QaValue: qaValue,
        },
      }));

      // Focus ô card kế tiếp.
      const nextItem = filteredThongSo[index + 1];

      if (nextItem) {
        requestAnimationFrame(() => {
          qaInputRefs.current[getQaValueKey(nextItem)]?.focus();
        });
      }
    } catch (error) {
      console.error("Lỗi cập nhật giá trị QA:", error);

      showErrorToast(error.message || "Có lỗi khi cập nhật giá trị QA.");
    }
  };

  const filteredThongSo = useMemo(() => {
    const search = keyword.trim().toLowerCase();
    return dsThongSo.filter((item) =>
      `${item.MaViTri ?? ""} ${item.MoTaViTri ?? ""} ${item.Size ?? ""} ${item.MaMucDoQuanTrong ?? ""}`
        .toLowerCase()
        .includes(search),
    );
  }, [dsThongSo, keyword]);

  console.log(filteredThongSo);

  const validateCard = (item) => {
    const qa = item?.QaValue;
    return qa == null || String(qa).trim() === "";
  };

  const checkVuotDungSai = (item) => {
    const qaValue = Number(item?.QaValue);
    const thongSo = Number(item?.thongSoChuan);
    const dungSizeAm = Number(item?.DungSizeAm);
    const dungSizeDuong = Number(item?.DungSizeDuong);

    if (
      !Number.isFinite(qaValue) ||
      !Number.isFinite(thongSo) ||
      !Number.isFinite(dungSizeAm) ||
      !Number.isFinite(dungSizeDuong)
    ) {
      return false;
    }

    const canDuoi = thongSo - dungSizeAm;
    const canTren = thongSo + dungSizeDuong;

    return qaValue < canDuoi || qaValue > canTren;
  };

  const handleDanhGia = async () => {
    setCheckQA(true);
    const hasEmptyQA = Object.values(qaValues).some((item) =>
      validateCard(item),
    );
    if (hasEmptyQA) {
      showWarningToast("Vui lòng nhập đủ giá trị QA mẫu.");
      return;
    }

    const hasVuotDungSai = Object.values(qaValues).some((item) =>
      checkVuotDungSai(item),
    );

    if (hasVuotDungSai) {
      setKetQuaDanhGia("NOK");
      setOpenConfirmDanhGia(true);
      return;
    }

    setKetQuaDanhGia("OK");
    setOpenConfirmDanhGia(true);
  };

  const handleConfirmDanhGia = async () => {
    setSavingDanhGia(true);
    try {
      const payload = {
        KetQuaDo: ketQuaDanhGia,
        BangThongSoMayMauId: Number(dsThongSo[0]?.Id),
        Loai: location.state?.Loai,
      };
      const response = await capNhatKetQuaDo(payload);
      if (!response.success) {
        showErrorToast(response.message || "Cập nhật đánh giá thất bại.");
        return;
      }
      showSuccessToast(`Đánh giá ${ketQuaDanhGia} thành công.`);
      setOpenConfirmDanhGia(false);
    } catch (error) {
      showErrorToast(error.message || "Lỗi cập nhật đánh giá.");
    } finally {
      setSavingDanhGia(false);
    }
  };

  const handleBanHanh = async () => {
    const nextIsLocked = !isLocked;

    try {
      const response = await banHanhPhieu({
        IsLock: nextIsLocked,
        TkIdLock: Number(user.data?.TKId),
        NguoiLock: [user.data?.HoVaTenLot, user.data?.Ten]
          .filter(Boolean)
          .join(" "),
        BarcodeMau: barcodeMau,
        Size: dsThongSo[0]?.Size,
        Loai: location.state?.Loai,
        MaMayMau: dsThongSo[0]?.MaMayMau,
      });

      if (!response?.success) {
        throw new Error(response?.message || "Ban hành phiếu thất bại.");
      }

      showSuccessToast(
        nextIsLocked
          ? "Ban hành phiếu thành công."
          : "Mở khóa phiếu thành công.",
      );
      setIsLocked(nextIsLocked);
    } catch (error) {
      showErrorToast(error?.message || "Ban hành phiếu thất bại.");
    }
  };

  const sampleDetails = [
    { label: "Người tạo", value: dsThongSo[0]?.NguoiTao },
    { label: "Ngày tạo", value: formatDateTime(dsThongSo[0]?.ThoiGianTao) },
    {
      label: "Ngày cập nhật",
      value: formatDateTime(dsThongSo[0]?.ThoiGianUpdate),
    },
    { label: "Kết quả đo", value: dsThongSo[0]?.KetQuaDo },
  ];

  const actions = [
    {
      label: isLocked ? "Mở khóa" : "Ban hành",
      icon: FileCheck,
      className:
        "border-egmf-primary-border bg-egmf-primary-soft text-egmf-primary hover:border-egmf-primary-border hover:bg-egmf-primary-tint hover:text-egmf-primary-strong",
      onClick: handleBanHanh,
    },
    {
      label: "Đánh giá",
      icon: ClipboardCheck,
      className:
        "border-egmf-primary-border bg-egmf-primary-soft text-egmf-primary hover:border-egmf-primary-border hover:bg-egmf-primary-tint hover:text-egmf-primary-strong",
      onClick: handleDanhGia,
    },
    {
      label: "Tài liệu",
      icon: FolderOpen,
      className:
        "border-egmf-primary-border bg-egmf-primary-soft text-egmf-primary hover:border-egmf-primary-border hover:bg-egmf-primary-tint hover:text-egmf-primary-strong",
      onClick: handleViewDocuments,
    },
    {
      label: "In báo cáo",
      icon: Printer,
      className:
        "border-egmf-primary-border bg-egmf-primary-soft text-egmf-primary hover:border-egmf-primary-border hover:bg-egmf-primary-tint hover:text-egmf-primary-strong",
      onClick: () => {},
    },
  ];

  console.log("LOAI: ", location.state?.Loai);

  useEffect(() => {
    let daHuy = false;

    const taiBangThongSoQAAuto = async () => {
      // if (!barcodeMau || !user?.data?.TKId || !location.state?.Loai) return;

      const payload = {
        BarcodeMau: barcodeMau,
        Loai: location.state.Loai,
        NguoiTao: [user.data.HoVaTenLot, user.data.Ten]
          .filter(Boolean)
          .join(" "),
        Type: location.state?.Type,
        TkId: user.data.TKId,
        Version: location.state.Version,
        LoaiAoQuan: null,
      };
      console.log("payload: ", payload);

      try {
        setDangTaiBangThongSo(true);

        const response = await layHoacTaoBangThongSoQAAuto(payload);

        if (!response?.success) {
          throw new Error(response?.message || "Khong the tai bang thong so.");
        }

        const firstThongSo = response.data?.[0];
        const lockResponse = await checkIsLock({
          BarcodeMau: barcodeMau,
          Size: firstThongSo?.Size,
          Loai: location.state?.Loai,
          MaMayMau: firstThongSo?.MaMayMau,
          Type: location.state?.Type ?? null,
        });

        if (!lockResponse?.success) {
          throw new Error(
            lockResponse?.message || "Không thể kiểm tra trạng thái ban hành.",
          );
        }

        if (!daHuy) {
          const measurementRows = response.data || [];

          setDuLieuBangThongSo(measurementRows);
          setQaValues(
            Object.fromEntries(
              measurementRows.map((item) => [
                getQaValueKey(item),
                createQaValue(item, loai),
              ]),
            ),
          );
          setIsLocked(Number(lockResponse?.data?.isLockResult) === 1);
        }
      } catch (error) {
        if (!daHuy) {
          showErrorToast(
            error?.message || "Co loi xay ra khi tai bang thong so.",
          );
        }
      } finally {
        if (!daHuy) {
          setDangTaiBangThongSo(false);
        }
      }
    };

    taiBangThongSoQAAuto();

    return () => {
      daHuy = true;
    };
  }, [
    barcodeMau,
    loai,
    location.state?.Loai,
    location.state?.Type,
    location.state?.Version,
    user?.data?.TKId,
    user?.data?.HoVaTenLot,
    user?.data?.Ten,
  ]);

  return (
    <MainLayout screenTitle="Đo thông số">
      <main className="flex min-h-full flex-1 flex-col bg-egmf-surface px-3 py-3 text-egmf-ink sm:px-5 sm:py-4 lg:px-8 lg:py-6">
        <div className="mx-auto flex w-full max-w-[96rem] flex-1 flex-col gap-3 lg:gap-4">
          <section className="rounded-lg border border-egmf-border bg-egmf-surface-raised lg:rounded-2xl lg:shadow-sm">
            <div className="flex flex-col gap-3 px-3 py-3 sm:px-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-6 lg:py-3">
              <div className="flex min-w-0 items-center gap-2 lg:gap-3">
                <ClipboardList
                  size={18}
                  className="shrink-0 text-egmf-primary"
                />
                <h2 className="m-0 text-sm font-bold text-egmf-ink lg:text-base">
                  Đo thông số QA
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-x-5 gap-y-2 rounded-xl border border-egmf-border px-3.5 py-3 sm:max-w-xl lg:w-full lg:max-w-2xl lg:px-5 lg:py-3">
                {sampleDetails.map(({ label, value }, index) => (
                  <HeaderChip
                    key={label}
                    label={label}
                    value={value}
                    alignRight={index % 2 === 1}
                  />
                ))}
              </div>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-3 lg:mx-auto lg:w-full lg:max-w-5xl lg:grid-cols-4 lg:gap-3">
            {actions.map(({ label, icon: Icon, className, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                className={`flex min-h-16 w-full items-center justify-center gap-2.5 rounded-xl border px-3 py-4 text-sm font-bold shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-egmf-primary/20 sm:px-5 lg:min-h-14 lg:px-4 lg:py-3 lg:text-sm ${className}`}
              >
                <Icon size={21} strokeWidth={2} className="shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <section className="flex min-h-[28rem] flex-1 flex-col overflow-hidden rounded-lg border border-egmf-border bg-egmf-surface-raised lg:rounded-2xl lg:shadow-sm">
            <header className="flex flex-col gap-3 border-b border-egmf-border-subtle px-4 py-3 sm:flex-row sm:items-center sm:justify-between lg:px-6 lg:py-3">
              <div className="flex min-w-0 items-center gap-2 justify-between lg:gap-3">
                <Ruler size={18} className="shrink-0 text-egmf-primary" />
                <div>
                  <h2 className="m-0 text-sm font-bold text-egmf-ink">
                    Danh sách thông số
                  </h2>
                  <p className="m-0 mt-0.5 text-xs text-egmf-muted">
                    Nhập giá trị đo thực tế cho từng vị trí.
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-egmf-surface-tint px-2.5 py-1.5 text-xs font-semibold text-egmf-muted">
                  {dangTaiBangThongSo
                    ? "Đang tải..."
                    : `${filteredThongSo.length} thông số`}
                </span>
              </div>

              <div className="flex items-center gap-2 sm:w-auto">
                <label className="flex h-11 flex-1 items-center gap-2.5 rounded-xl border border-egmf-primary-border bg-egmf-primary-tint px-3 shadow-sm transition duration-200 focus-within:border-egmf-primary focus-within:bg-egmf-surface-raised focus-within:shadow-md focus-within:ring-4 focus-within:ring-egmf-primary/10 sm:w-72 lg:w-80">
                  <Search size={17} className="shrink-0 text-egmf-primary" />
                  <input
                    type="search"
                    value={keyword}
                    onChange={(event) => setKeyword(event.target.value)}
                    placeholder="Tìm vị trí, mã, size..."
                    className="w-full min-w-0 bg-transparent text-sm font-medium text-egmf-ink outline-none placeholder:font-normal placeholder:text-egmf-muted"
                  />
                </label>
              </div>
            </header>

            {dangTaiBangThongSo ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-8 text-center">
                <span className="size-6 animate-spin rounded-full border-2 border-egmf-primary-border-soft border-t-egmf-primary" />
                <p className="m-0 text-sm text-egmf-muted">
                  Đang tải danh sách thông số...
                </p>
              </div>
            ) : filteredThongSo.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
                <ClipboardList size={26} className="text-egmf-muted" />
                <p className="m-0 mt-3 text-sm font-semibold text-egmf-ink">
                  {keyword.trim()
                    ? "Không tìm thấy thông số phù hợp"
                    : "Chưa có dữ liệu đo thông số"}
                </p>
                <p className="m-0 mt-1 text-xs text-egmf-muted">
                  {keyword.trim()
                    ? "Hãy thử lại với từ khóa khác."
                    : "Danh sách thông số của mẫu sẽ hiển thị tại đây."}
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-5">
                <div className="grid gap-3 lg:gap-4 xl:grid-cols-2 2xl:grid-cols-3">
                  {filteredThongSo.map((item, index) => {
                    const itemId = item.Id ?? item.DetailsId;
                    const qaValueKey = getQaValueKey(item);
                    const qaValue =
                      qaValues[qaValueKey] ?? createQaValue(item, loai);
                    const vuotDungSai =
                      !validateCard(qaValue) && checkVuotDungSai(qaValue);
                    const thieuGiaTri = checkQA && validateCard(qaValue);

                    return (
                      <div
                        key={`${itemId}-${index}`}
                        className="rounded-2xl border border-egmf-border bg-egmf-surface-raised p-5 shadow-[0_2px_8px_rgb(15_23_42/0.12)] sm:p-6 2xl:p-4"
                      >
                        <div className="flex min-w-0 items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="m-0 break-words text-xl font-bold leading-6 text-egmf-ink sm:text-2xl lg:text-xl 2xl:text-lg 2xl:leading-5">
                              {item.MoTaViTri || "Chưa có mô tả vị trí"}
                              {item.MaViTri ? ` ${item.MaViTri}` : ""}
                            </h3>
                          </div>
                          <span className="max-w-[40%] shrink-0 truncate pt-0.5 text-right text-base font-medium italic text-egmf-ink sm:text-lg lg:text-base 2xl:text-sm">
                            {item.MoTaMucDo ||
                              item.MaMucDoQuanTrong ||
                              "Bình thường"}
                          </span>
                        </div>

                        <div
                          className="mt-5 grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_11.75rem] sm:gap-6 lg:gap-5 2xl:mt-3 2xl:grid-cols-[minmax(0,1fr)_9.5rem] 2xl:gap-3"
                          title={
                            isLocked
                              ? "Phiếu đã ban hành, không thể nhập giá trị QA."
                              : undefined
                          }
                        >
                          <p className="m-0 min-w-0 self-center break-words text-xl font-medium leading-7 tabular-nums text-egmf-ink sm:text-2xl lg:text-xl 2xl:text-lg 2xl:leading-6">
                            {item.Size || "—"}:{" "}
                            {formatMeasurement(getThongSoBySize(item))}
                            <span className="ml-1 whitespace-nowrap">
                              (+{formatMeasurement(item.DungSizeDuong, false)}/-
                              {formatMeasurement(item.DungSizeAm, false)})
                            </span>
                          </p>
                          <div className="relative">
                            <label htmlFor={`qa-${itemId}`} className="sr-only">
                              Giá trị QA thực tế
                            </label>
                            <input
                              id={`qa-${itemId}`}
                              type="number"
                              inputMode="decimal"
                              step="any"
                              disabled={isLocked}
                              value={qaValue.QaValue ?? ""}
                              placeholder="Nhập giá trị đo"
                              aria-label={`QA mẫu: ${item.MoTaViTri || item.MaViTri || index + 1}`}
                              className={`h-14 w-full rounded-xl border px-3 text-center text-2xl font-medium tabular-nums shadow-sm outline-none transition-[background-color,border-color,box-shadow] duration-200 ease-out placeholder:text-base placeholder:font-normal placeholder:text-egmf-muted hover:shadow-md focus:outline-none disabled:cursor-not-allowed disabled:pointer-events-none disabled:shadow-none 2xl:h-12 2xl:text-xl ${
                                vuotDungSai
                                  ? "border-egmf-danger/45 bg-egmf-danger/15 text-egmf-ink shadow-[inset_0_0_0_1px_rgb(220_38_38/0.04)] focus:border-egmf-danger focus:bg-egmf-danger/20 focus:ring-4 focus:ring-egmf-danger/15"
                                  : !validateCard(qaValue)
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-900 focus:border-emerald-500 focus:bg-emerald-50 focus:ring-4 focus:ring-emerald-100"
                                    : isLocked
                                      ? "border-egmf-border bg-egmf-surface-subtle text-egmf-muted"
                                      : thieuGiaTri
                                        ? "border-amber-300 bg-white text-egmf-ink focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                                        : "border-egmf-primary-border bg-egmf-surface-raised text-egmf-ink focus:border-egmf-primary focus:bg-white focus:ring-4 focus:ring-egmf-primary/15"
                              }`}
                              onChange={(e) => {
                                const inputValue = e.target.value;

                                setQaValues((prev) => ({
                                  ...prev,
                                  [qaValueKey]: {
                                    ...createQaValue(item, loai),
                                    ...prev[qaValueKey],
                                    QaValue:
                                      inputValue === ""
                                        ? ""
                                        : Number(inputValue),
                                  },
                                }));
                              }}
                              onKeyDown={(event) =>
                                handleQaKeyDown(event, item, index)
                              }
                              ref={(element) => {
                                qaInputRefs.current[qaValueKey] = element;
                              }}
                            />
                            {item.DVT ? (
                              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-egmf-muted">
                                {item.DVT}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <DocumentPreviewModal
        isOpen={isDocumentModalOpen}
        onClose={() => setIsDocumentModalOpen(false)}
        fileNames={dsFileName}
        hasDocuments={Boolean(dsFileName.length)}
        isLoadingFiles={loadingFile}
        selectedIndex={selectedDocumentIndex}
        onSelectedIndexChange={setSelectedDocumentIndex}
      />

      <Modal
        title="Xác nhận đánh giá"
        className="[&_.ant-modal-content]:rounded-xl [&_.ant-modal-footer]:mt-5 [&_.ant-modal-footer]:flex [&_.ant-modal-footer]:gap-2 [&_.ant-modal-footer]:text-left [&_.ant-modal-footer_.ant-btn]:m-0 [&_.ant-modal-footer_.ant-btn]:min-h-11 [&_.ant-modal-footer_.ant-btn]:flex-1"
        open={openConfirmDanhGia}
        onCancel={() => setOpenConfirmDanhGia(false)}
        onOk={handleConfirmDanhGia}
        okText="Đồng ý"
        cancelText="Hủy"
        confirmLoading={savingDanhGia}
        okButtonProps={{
          danger: ketQuaDanhGia === "NOK",
        }}
      >
        {ketQuaDanhGia === "OK" ? (
          <p className="text-green-600">
            Tất cả giá trị QA nằm trong dung sai. Bạn muốn đánh giá là <b>OK</b>
            ?
          </p>
        ) : (
          <p className="text-red-600">
            Có giá trị QA vượt dung sai. Bạn muốn đánh giá là <b>NOK</b>?
          </p>
        )}
      </Modal>
    </MainLayout>
  );
}

function HeaderChip({ label, value, alignRight = false }) {
  return <InfoItem label={label} value={value} alignRight={alignRight} />;
}

function InfoItem({ label, value, alignRight = false }) {
  return (
    <div className={`min-w-0 ${alignRight ? "text-right" : "text-left"}`}>
      <p className="m-0 text-xs font-semibold text-egmf-muted">{label}</p>
      <p
        className="m-0 mt-0.5 truncate text-sm font-bold text-egmf-ink"
        title={value ?? "—"}
      >
        {value ?? "—"}
      </p>
    </div>
  );
}

function getThongSoBySize(item) {
  return item?.[`${item.Size}_ThongSo`];
}

function getQaBySize(item, loai) {
  return (
    item?.[`${item.Size}_${loai === "auto" ? "auto" : "qa"}`] ??
    item?.GiaTri ??
    item?.QaValue ??
    item?.GiaTriQa ??
    item?.GiaTriQA ??
    ""
  );
}

function getQaValueKey(item) {
  return String(item?.DetailsId ?? item?.Id);
}

function createQaValue(item, loai) {
  return {
    DetailsId: Number(item?.DetailsId),
    QaValue: normalizeQaInputValue(getQaBySize(item, loai)),
    DungSizeAm: item?.DungSizeAm,
    DungSizeDuong: item?.DungSizeDuong,
    thongSoChuan: getThongSoBySize(item),
  };
}

function normalizeQaInputValue(value) {
  if (value === null || value === undefined || value === "") return "";

  const numericValue = Number(String(value).trim().replace(",", "."));
  return Number.isFinite(numericValue) ? numericValue : "";
}

function formatMeasurement(value, showThreeDecimals = true) {
  if (value === null || value === undefined || value === "") return "—";

  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return value;

  return showThreeDecimals ? numericValue.toFixed(3) : String(numericValue);
}
