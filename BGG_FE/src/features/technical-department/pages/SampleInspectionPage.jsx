import { Modal, Radio } from "antd";
import {
  ChessKing,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  PackageCheck,
  Search,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

//Import Custom Hook
import { useTechnicalDocuments } from "../hook/useTechnicalDocuments";

import {
  capNhatTrangThaiBarcodeMau,
  layThongTinGiayDeNghiTheoBarcodeMau,
  layTrangThaiTheoBarcodeMau,
  themDongPhieuKiemMau,
  kiemTraDieuKienDoThongSo,
  layDanhSachVersion,
  layDanhSachType,
} from "../api/technical-department.api";
import DocumentPreviewModal from "../components/DocumentPreviewModal";
import SampleImageCard from "../components/SampleImageCard";
import SelectSampleInspection from "../components/SelectSampleInspection";
import SelectedInspectionType from "../components/SelectedInspectionType";
import { displayPreviewValue } from "../utils/sampleInspection.utils";
import MainLayout from "../../../layouts/MainLayout/MainLayout";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../../../shared/components/ui/CustomToast";
import { formatDateTime } from "../../../shared/utils/formatDateTime";
import { getCurrentUser } from "../../../shared/auth/session";

const actions = [
  { label: "KIỂM MẪU" },
  { label: "XEM TÀI LIỆU KỸ THUẬT" },
  { label: "CHECK LIST" },
  { label: "ĐTS (QA MẪU)" },
  { label: "ĐTS (AUTONOMY)" },
];

const detailGridClass =
  "grid grid-cols-2 gap-x-5 gap-y-3 sm:gap-x-6 [&>div]:min-w-0 [&_dt]:leading-4 [&_dd]:mt-0.5 [&_dd]:leading-5 [&_dd]:break-words";

export default function SampleInspectionPage() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const [barCodeMau, setBarCodeMau] = useState("");
  const [thongTinPhieu, setThongTinPhieu] = useState({});
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [expanded, setExpanded] = useState(false); // Trạng thái hiển thị chi tiết phiếu.
  const [openPopup, setOpenPopup] = useState(false);
  const [openPopupConfirm, setOpenPopupConfirm] = useState(false);
  const [modeModal, setModeModal] = useState("Chọn loại");
  const [selectedType, setSelectedType] = useState("QA");
  const [kqKiem, setKqKiem] = useState("");
  const [modeDoThongSo, setModeDoThongSo] = useState("");
  const [responseCheck, setResponseCheck] = useState([]);
  const [dsVersion, setDsVersion] = useState([]);
  const [dsType, setDsType] = useState([]);
  const [isOpenPopupVersion, setIsOpenPopupVersion] = useState(false);
  const [isOpenPopupType, setIsOpenPopupType] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState("");
  const [selectedTypeThongSo, setSelectedTypeThongSo] = useState("");

  // Tải thông tin phiếu và trạng thái QA/Autonomy theo BarcodeMau.
  const fetchTTGiayDeNghi = async () => {
    setIsLoading(true);
    try {
      const [response1, response2] = await Promise.all([
        layThongTinGiayDeNghiTheoBarcodeMau(barCodeMau),
        layTrangThaiTheoBarcodeMau(barCodeMau),
      ]);

      const data1 = response1?.data ?? response1;
      const data2 = response2?.data ?? response2;
      if (response1?.success === false) {
        showErrorToast(
          `Lỗi BE: ${response1.message || "Không thể lấy thông tin phiếu đề nghị"}`,
        );
        setThongTinPhieu({});
        return;
      }
      if (response2?.success === false) {
        showErrorToast(
          `Lỗi BE: ${response2.message || "Không thể trạng thái của BarcodeMau"}`,
        );
        setThongTinPhieu({});
        return;
      }
      setThongTinPhieu(
        {
          ...data1,
          ...data2,
        } || {},
      );
      setExpanded(false);
    } catch (error) {
      console.error("[FE][Lấy thông tin phiếu đề nghị]:", error);
      showErrorToast(
        `Lỗi FE: ${error.message || "Không thể kết nối hoặc xử lý dữ liệu phiếu đề nghị"}`,
      );
      setThongTinPhieu({});
    } finally {
      setIsLoading(false);
    }
  };

  //Gọi hook
  const {
    selectedDocumentIndex,
    setSelectedDocumentIndex,
    isDocumentModalOpen,
    setIsDocumentModalOpen,
    dsFileName,
    handleViewDocuments,
    dsFile,
    loadingFile,
  } = useTechnicalDocuments(barCodeMau);

  // Kiểm tra dữ liệu đầu vào trước khi bắt đầu tra cứu.
  const handleSearch = () => {
    if (!barCodeMau.trim()) {
      showErrorToast("Vui lòng nhập hoặc quét Barcode màu");
      return;
    }
    setHasSearched(true);
    fetchTTGiayDeNghi();
  };

  // Điều phối các nút thao tác nhanh.
  const handleAction = async (action) => {
    switch (action) {
      case "XEM TÀI LIỆU KỸ THUẬT": {
        try {
          handleViewDocuments();
        } catch (error) {
          console.error(error);
        }
        break;
      }

      case "KIỂM MẪU": {
        try {
          setOpenPopup(true);
        } catch (error) {
          console.error(error);
        }
        break;
      }

      case "CHECK LIST": {
        try {
          const payload = {
            MaHang: thongTinPhieu?.MaHang,
            Mua: thongTinPhieu?.Mua,
            LoaiMau: thongTinPhieu?.LoaiMau,
            MaTemSP: thongTinPhieu?.BarcodeMau,
            TenNguoiTao: `${user.data?.HoVaTenLot} ${user.data?.Ten}`,
            TKId: Number(user.data?.TKId),
          };
          const response = await themDongPhieuKiemMau(payload);
          if (!response.success) {
            showErrorToast(response.message || "Không thể mở checklist");
            return;
          }
          const idPKM = response.data?.Id;
          if (!idPKM) {
            showErrorToast("Không nhận được ID phiếu checklist");
            return;
          }
          if (response.data?.DaTonTai)
            console.log("Checklist đã tồn tại đang mở lại phiếu cũ");
          else console.log("Đã tạo checklist mới");
          navigate("/sample-checklist", {
            state: {
              idPKM: idPKM,
              BarcodeMau: barCodeMau,
              thongTinPhieu: thongTinPhieu,
            },
          });
        } catch (error) {
          console.error("[Checklist]", error);
          showErrorToast(error.message || "Không thể mở checklist.");
        }
        break;
      }

      case "ĐTS (QA MẪU)": {
        setModeDoThongSo("qa");
        const loaiDoThongSo = "qa";
        try {
          const barcodeMau = barCodeMau.trim();
          if (!barcodeMau) {
            showErrorToast("Vui lòng nhập BarcodeMau!");
            return;
          }
          const checkResult = await kiemTraDieuKienDoThongSo(barcodeMau);
          if (!checkResult.success || !checkResult.data?.HopLe) {
            showErrorToast(
              checkResult.data?.ThongBao || "Không thể mở màn Đo thông số",
            );
            return;
          }
          setResponseCheck(checkResult);
          const versionResult = await layDanhSachVersion({
            MaHang: checkResult.data?.MaHang,
            Mua: checkResult.data?.Mua,
          });
          const versions = versionResult.data ?? [];
          if (versions.length === 0) {
            showErrorToast("Không tìm thấy Version bảng thông số");
            return;
          }

          if (versions.length > 1) {
            setDsVersion(versions);
            setSelectedVersion("");
            setIsOpenPopupVersion(true);
            return;
          }

          const responseType = await layDanhSachType({
            MaHang: checkResult.data?.MaHang,
            Mua: checkResult.data?.Mua,
            Version: versionResult.data[0].Version,
            isBanHanh: versionResult.data[0].isBanHanh,
          });

          navigate("/sample-measurement", {
            state: {
              barcodeMau: checkResult.data.BarcodeMau,
              MaHang: checkResult.data.MaHang,
              Mua: checkResult.data.Mua,
              Size: checkResult.data.Size,
              Version: versionResult.data[0].Version,
              Type:
                responseType.data[0].type === "kd"
                  ? null
                  : responseType.data[0].type,
              Loai: loaiDoThongSo,
            },
          });
        } catch (error) {
          console.error("Kiểm tra điều kiện đo thông số lỗi:", error);
          showErrorToast(
            error.message ||
              "Có lỗi xảy ra khi kiểm tra điều kiện đo thông số.",
          );
        }
        break;
      }

      case "ĐTS (AUTONOMY)": {
        setModeDoThongSo("auto");
        const loaiDoThongSo = "auto";
        try {
          const barcodeMau = barCodeMau.trim();
          if (!barcodeMau) {
            showErrorToast("Vui lòng nhập BarcodeMau!");
            return;
          }
          const checkResult = await kiemTraDieuKienDoThongSo(barcodeMau);
          if (!checkResult.success || !checkResult.data?.HopLe) {
            showErrorToast(
              checkResult.data?.ThongBao || "Không thể mở màn Đo thông số",
            );
            return;
          }
          setResponseCheck(checkResult);
          const versionResult = await layDanhSachVersion({
            MaHang: checkResult.data?.MaHang,
            Mua: checkResult.data?.Mua,
          });
          const versions = versionResult.data ?? [];
          if (versions.length === 0) {
            showErrorToast("Không tìm thấy Version bảng thông số");
            return;
          }
          console.log("cd: ", versions.length);
          if (versions.length > 1) {
            setDsVersion(versions);
            setSelectedVersion("");
            setIsOpenPopupVersion(true);
            return;
          }

          const responseType = await layDanhSachType({
            MaHang: checkResult.data?.MaHang,
            Mua: checkResult.data?.Mua,
            Version: versionResult.data[0].Version,
            isBanHanh: versionResult.data[0].isBanHanh,
          });

          navigate("/sample-measurement", {
            state: {
              barcodeMau: checkResult.data.BarcodeMau,
              MaHang: checkResult.data.MaHang,
              Mua: checkResult.data.Mua,
              Size: checkResult.data.Size,
              Version: versionResult.data[0].Version,
              Type:
                responseType.data[0].type === "kd"
                  ? null
                  : responseType.data[0].type,
              Loai: loaiDoThongSo,
            },
          });
        } catch (error) {
          console.error("Kiểm tra điều kiện đo thông số lỗi:", error);
          showErrorToast(
            error.message ||
              "Có lỗi xảy ra khi kiểm tra điều kiện đo thông số.",
          );
        }
        break;
      }
      default:
        showWarningToast("Chưa hỗ trợ chức năng này!");
        break;
    }
  };

  //XỬ LÝ NÚT XÁC NHẬN TRONG MODAL
  const handleComfirmModal = async () => {
    console.log(modeModal);
    if (modeModal === "Chọn loại") {
      setModeModal("Chọn kết quả kiểm");
      return;
    }

    if (
      modeModal === "Chọn kết quả kiểm" &&
      ["HÀNG ĐẠT", "CHƯA KIỂM"].includes(kqKiem)
    ) {
      const payload = {
        TrangThai: kqKiem,
        isSua: kqKiem === "HÀNG SỬA" ? true : false,
        BarcodeMau: barCodeMau,
        LoaiKiemMau: selectedType,
      };

      const response = await capNhatTrangThaiBarcodeMau(payload);
      if (!response.success) {
        showErrorToast(response.message || "Cập nhật trạng thái thất bại");
        return;
      }
      showSuccessToast(response.message || "Cập nhật trạng thái thành công");
      setOpenPopup(false);
      setModeModal("Chọn loại");
      fetchTTGiayDeNghi();
    }

    if (modeModal === "Chọn kết quả kiểm" && ["HÀNG LỖI"].includes(kqKiem)) {
      try {
        const response = await capNhatTrangThaiBarcodeMau({
          BarcodeMau: barCodeMau,
          LoaiKiemMau: selectedType,
          TrangThai: kqKiem,
          isSua: false,
        });
        if (!response.success) {
          showErrorToast(
            response.message || "Không thể cập nhật trạng thái kiểm mẫu.",
          );
          return;
        }
        navigate("/sample-inspection/defects", {
          state: {
            barcodeMau: barCodeMau,
            loaiKiem: selectedType,
            kqKiem,
          },
        });
      } catch (error) {
        showErrorToast(
          error.message || "Có lỗi khi cập nhật trạng thái kiểm mẫu.",
        );
      }
    }

    if (modeModal === "Chọn kết quả kiểm" && ["HÀNG SỬA"].includes(kqKiem)) {
      setOpenPopupConfirm(true);
      return;
    }
  };

  //Xác nhận tại modal2
  const handleComfirmRepair = async () => {
    try {
      const payload = {
        TrangThai: kqKiem,
        isSua: true,
        BarcodeMau: barCodeMau,
        LoaiKiemMau: selectedType,
      };
      const response = await capNhatTrangThaiBarcodeMau(payload);
      if (!response.success) {
        showErrorToast(response.message || "Cập nhật trạng thái thất bại");
        return;
      }
      showSuccessToast(response.message);
      setOpenPopupConfirm(false);
      setOpenPopup(false);
      setModeModal("Chọn loại");
      fetchTTGiayDeNghi();
    } catch (error) {
      showErrorToast(
        error.message || "Có lỗi khi cập nhật trạng thái kiểm mẫu.",
      );
    }
  };

  const handleConfirmVersion = async () => {
    const versionDaChon = dsVersion.find(
      (item) => Number(item.Version) === Number(selectedVersion),
    );
    if (!versionDaChon) {
      showWarningToast("Vui lòng chọn Version");
      return;
    }
    try {
      const response = await layDanhSachType({
        MaHang: responseCheck.data?.MaHang,
        Mua: responseCheck.data?.Mua,
        Version: versionDaChon.Version,
        isBanHanh: versionDaChon.isBanHanh,
      });
      setDsType(response.data || []);
      setIsOpenPopupVersion(false);
      setIsOpenPopupType(true);
    } catch (error) {
      console.error(error);
      showErrorToast(error.message || "Lấy danh sách type thất bại");
    }
  };

  const handleConfirmType = async () => {
    const versionDaChon = dsVersion.find(
      (item) => Number(item.Version) === Number(selectedVersion),
    );
    const typeDaChon = dsType.find((item) => item.type === selectedTypeThongSo);
    console.log("test: ", versionDaChon, typeDaChon);
    if (!versionDaChon || !typeDaChon) {
      showErrorToast("Vui lòng chọn Version và Dàn");
      return;
    }
    setIsOpenPopupType(false);
    navigate("/sample-measurement", {
      state: {
        barcodeMau: responseCheck.data.BarcodeMau,
        MaHang: responseCheck.data.MaHang,
        Mua: responseCheck.data.Mua,
        Size: responseCheck.data.Size,
        Version: versionDaChon.Version,
        Type: typeDaChon.type === "kd" ? null : typeDaChon.type,
        Loai: modeDoThongSo,
      },
    });
  };

  return (
    <MainLayout screenTitle="Phòng kỹ thuật">
      <div className="flex min-h-full flex-1 flex-col bg-egmf-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-3 py-3 sm:px-5 sm:py-5 lg:px-7 lg:py-6">
          <div className="mb-3 hidden items-end justify-between gap-4 md:flex">
            <div>
              <p className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-egmf-primary">
                Phòng kỹ thuật
              </p>
              <h1 className="m-0 mt-1 text-2xl font-extrabold tracking-tight text-egmf-ink">
                Kiểm mẫu
              </h1>
            </div>
            <p className="m-0 text-sm text-egmf-muted">
              Tra cứu và xử lý phiếu mẫu
            </p>
          </div>

          <section className="overflow-hidden rounded-2xl border border-egmf-border bg-egmf-surface-raised shadow-egmf-card">
            <header className="flex min-h-14 items-center gap-2.5 border-b border-egmf-border-subtle px-3.5 py-3 sm:px-4">
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-egmf-primary-soft text-egmf-primary">
                <Search size={17} strokeWidth={2.25} />
              </span>
              <h2 className="m-0 text-[15px] font-extrabold text-egmf-ink">
                Tra cứu phiếu
              </h2>
            </header>
            <div className="p-3 sm:p-4">
              <div className="relative min-w-0">
                <label>
                  <span className="sr-only">Mã phiếu kiểm mẫu</span>
                  <Search
                    aria-hidden="true"
                    size={20}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-egmf-muted"
                  />
                  <input
                    value={barCodeMau}
                    onChange={(event) => setBarCodeMau(event.target.value)}
                    onKeyDown={(event) =>
                      event.key === "Enter" && handleSearch()
                    }
                    placeholder="Nhập mã phiếu"
                    className="h-12 w-full rounded-xl border border-egmf-border bg-white py-2 pl-11 pr-[76px] text-base font-semibold text-egmf-ink outline-none transition placeholder:font-normal placeholder:text-egmf-placeholder focus:border-egmf-primary focus:ring-4 focus:ring-egmf-primary/10"
                  />
                </label>
              </div>
            </div>
          </section>

          {hasSearched ? (
            <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(340px,0.85fr)] xl:gap-5">
              <div className="contents">
                <section className="order-1 overflow-hidden rounded-2xl border border-egmf-border bg-egmf-surface-raised shadow-egmf-card xl:col-span-2">
                  <header className="flex min-h-14 items-center justify-between gap-3 border-b border-egmf-border-subtle px-3.5 py-3 sm:px-4">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-egmf-primary-soft text-egmf-primary">
                        <ClipboardCheck size={17} strokeWidth={2.25} />
                      </span>
                      <h2 className="m-0 truncate text-[15px] font-extrabold text-egmf-ink">
                        Thao tác nhanh
                      </h2>
                    </div>
                    <span className="rounded-full bg-egmf-primary-tint px-2.5 py-1 text-xs font-bold text-egmf-primary">
                      {actions.length} thao tác
                    </span>
                  </header>
                  <div className="grid grid-cols-2 gap-3 p-3 sm:p-4">
                    {actions.map(({ label }) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => handleAction(label)}
                        className="flex min-h-16 min-w-0 items-center justify-center rounded-xl border border-egmf-primary-border bg-egmf-primary-soft px-3 py-4 text-center text-xs font-extrabold tracking-wide text-egmf-primary shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-egmf-primary-border hover:bg-egmf-primary-tint hover:text-egmf-primary-strong hover:shadow-md active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-egmf-primary/15 sm:px-5"
                      >
                        <span className="max-w-full break-words leading-4">
                          {label}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                <div className="order-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-1 xl:gap-5">
                  <SampleImageCard title="Ảnh mặt trước" src="" />
                  <SampleImageCard title="Ảnh mặt sau" src="" />
                </div>
              </div>

              <section className="order-2 overflow-hidden rounded-2xl border border-egmf-border bg-egmf-surface-raised shadow-egmf-card">
                <header className="flex min-h-14 items-center justify-between gap-3 border-b border-egmf-border-subtle px-3.5 py-3 sm:px-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-egmf-primary-soft text-egmf-primary">
                      <PackageCheck size={17} strokeWidth={2.25} />
                    </span>
                    <h2 className="m-0 truncate text-[15px] font-extrabold text-egmf-ink">
                      Thông tin phiếu
                    </h2>
                  </div>
                </header>
                <div className="p-3 sm:p-4 [&_dt]:!text-xs [&_dd]:!text-sm [&_h3]:!text-xs">
                  <div className="grid grid-cols-2 gap-x-5 gap-y-2 text-sm text-egmf-ink sm:text-base">
                    <p className="m-0 min-w-0 break-words">
                      Mã hàng: {displayPreviewValue(thongTinPhieu.MaHang)}
                    </p>
                    <p className="m-0 min-w-0 break-words">
                      Màu: {displayPreviewValue(thongTinPhieu.Mau)}
                    </p>
                    <p className="m-0 min-w-0 break-words">
                      Mùa: {displayPreviewValue(thongTinPhieu.Mua)}
                    </p>
                    <p className="m-0 min-w-0 break-words">
                      Size: {displayPreviewValue(thongTinPhieu.Size)}
                    </p>
                    <p
                      className={`m-0 min-w-0 break-words font-extrabold ${
                        thongTinPhieu.TrangThai === "HÀNG LỖI"
                          ? "text-red-500"
                          : thongTinPhieu.TrangThai === "HÀNG ĐẠT"
                            ? "text-egmf-success"
                            : thongTinPhieu.TrangThai === "HÀNG SỬA"
                              ? "text-orange-500"
                              : "text-slate-500"
                      }`}
                    >
                      Trạng thái QA:{" "}
                      {displayPreviewValue(thongTinPhieu.TrangThai)}
                    </p>
                    <p
                      className={`m-0 min-w-0 break-words font-extrabold ${
                        thongTinPhieu.TrangThaiAutonomy === "HÀNG LỖI"
                          ? "text-red-500"
                          : thongTinPhieu.TrangThaiAutonomy === "HÀNG ĐẠT"
                            ? "text-egmf-success"
                            : thongTinPhieu.TrangThaiAutonomy === "HÀNG SỬA"
                              ? "text-orange-500"
                              : "text-slate-500"
                      }`}
                    >
                      Trạng thái AUTONOMY:{" "}
                      {displayPreviewValue(thongTinPhieu.TrangThaiAutonomy)}
                    </p>
                  </div>

                  <dl className={`hidden mt-3 ${detailGridClass}`}>
                    <div className="min-w-0">
                      <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                        Mã hàng
                      </dt>
                      <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                        {displayPreviewValue(thongTinPhieu.MaHang)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                        Mùa
                      </dt>
                      <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                        {displayPreviewValue(thongTinPhieu.Mua)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                        Brand
                      </dt>
                      <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                        {displayPreviewValue(thongTinPhieu.Brand)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                        Màu
                      </dt>
                      <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                        {displayPreviewValue(thongTinPhieu.Mau)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                        Size
                      </dt>
                      <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                        {displayPreviewValue(thongTinPhieu.Size)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                        Loại mẫu
                      </dt>
                      <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                        {displayPreviewValue(thongTinPhieu.LoaiMau)}
                      </dd>
                    </div>
                    <div className="col-span-full min-w-0 sm:col-span-2">
                      <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                        KTTP
                      </dt>
                      <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                        {displayPreviewValue(thongTinPhieu.TenKTTP)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                        Nhóm may
                      </dt>
                      <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                        {displayPreviewValue(thongTinPhieu.NhomMay)}
                      </dd>
                    </div>
                    <div className="col-span-full min-w-0">
                      <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                        Ngày đồng bộ
                      </dt>
                      <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                        {displayPreviewValue(
                          formatDateTime(thongTinPhieu.NgayDongBo),
                        )}
                      </dd>
                    </div>
                    <div className="col-span-full min-w-0">
                      <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                        Danh sách người may mẫu
                      </dt>
                      <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                        {displayPreviewValue(thongTinPhieu.DanhSachNguoiMayMau)}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => setExpanded((current) => !current)}
                    aria-expanded={expanded}
                    className="hidden mt-4 min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-egmf-primary-border-soft bg-egmf-primary-soft px-4 text-base font-extrabold text-egmf-primary shadow-sm transition hover:border-egmf-primary-border hover:bg-egmf-primary-tint hover:text-egmf-primary-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-egmf-primary/15"
                  >
                    {expanded
                      ? "Thu gọn thông tin chi tiết"
                      : "Xem thông tin chi tiết"}
                    {expanded ? (
                      <ChevronUp size={18} />
                    ) : (
                      <ChevronDown size={18} />
                    )}
                  </button>

                  {expanded && (
                    <div className="mt-3 space-y-4 border-t border-egmf-border-subtle pt-3">
                      <section>
                        <h3 className="m-0 mb-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-egmf-primary">
                          Thông tin yêu cầu
                        </h3>
                        <dl className={detailGridClass}>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Trạng thái API
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.StatusCode)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Barcode mẫu
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.BarcodeMau)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Mã Master
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.MasterId)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              ID thông tin SP
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                thongTinPhieu.IdProductInformation,
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Site
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.Site)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Mã khách hàng
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.MaKhachHang)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Chủng loại
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.ChungLoai)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              PLI
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.PLI)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              PE/PM
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.PePm)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              R3 code
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.R3Code)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ngày đề nghị
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                formatDateTime(thongTinPhieu.NgayDeNghi),
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Hình thức TT
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                thongTinPhieu.HinhThucThanhToan,
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Có mẫu
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {thongTinPhieu.IsCoMau == null
                                ? "—"
                                : thongTinPhieu.IsCoMau
                                  ? "Có"
                                  : "Không"}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              SL xuất
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.SLXuat)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              SL lưu
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.SLLuu)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Tổng SL
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.TongSL)}
                            </dd>
                          </div>
                          <div className="col-span-full">
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ghi chú KTTP
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.GhiChuKTTP)}
                            </dd>
                          </div>
                        </dl>
                      </section>

                      <section>
                        <h3 className="m-0 mb-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-egmf-primary">
                          Cắt & gửi mẫu
                        </h3>
                        <dl className={detailGridClass}>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Xác nhận QL phòng
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                thongTinPhieu.XacNhanQLPhong,
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ngày cắt
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                formatDateTime(thongTinPhieu.NgayCat),
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ngày yêu cầu gửi mẫu
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                formatDateTime(thongTinPhieu.NgayYeuCauGuiMau),
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Người yêu cầu gửi mail
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                thongTinPhieu.NguoiYeuCauGuiMai,
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ngày thực tế gửi mail
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                formatDateTime(thongTinPhieu.NgayThucTeGuiMai),
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Số lần gửi mail
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                thongTinPhieu.SoLanGuiMailAutonomy,
                              )}
                            </dd>
                          </div>
                          <div className="col-span-full">
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ghi chú cắt
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.GhiChuCat)}
                            </dd>
                          </div>
                        </dl>
                      </section>

                      <section>
                        <h3 className="m-0 mb-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-egmf-primary">
                          Duyệt mẫu
                        </h3>
                        <dl className={detailGridClass}>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Kết quả duyệt mẫu
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                thongTinPhieu.KetQuaDuyetMau,
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ngày nhận KQ duyệt
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                formatDateTime(
                                  thongTinPhieu.NgayNhanKQDuyetMau,
                                ),
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Kết quả GOPROD
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.KqGOPROD)}
                            </dd>
                          </div>
                          <div className="col-span-full">
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Lý do NOK
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.LyDoNOK)}
                            </dd>
                          </div>
                          <div className="col-span-full">
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              NOK từ
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.LyDoNOKFrom)}
                            </dd>
                          </div>
                          <div className="col-span-full">
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ghi chú tiến độ mẫu
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                thongTinPhieu.GhiChuTienDoMau,
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ngày gửi mẫu lần 2
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                formatDateTime(thongTinPhieu.NgayGuiMau2),
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Kết quả duyệt lần 2
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                thongTinPhieu.KetQuaDuyetMau2,
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ngày nhận KQ lần 2
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                formatDateTime(thongTinPhieu.NgayNhanKQ2),
                              )}
                            </dd>
                          </div>
                          <div className="col-span-full">
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Lý do NOK lần 2
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.LyDoNOK2)}
                            </dd>
                          </div>
                          <div className="col-span-full">
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ghi chú gửi lần 2
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.GhiChuGui2)}
                            </dd>
                          </div>
                        </dl>
                      </section>

                      <section>
                        <h3 className="m-0 mb-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-egmf-primary">
                          Thống kê & xác nhận
                        </h3>
                        <dl className={detailGridClass}>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ngày xuất
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                formatDateTime(thongTinPhieu.NgayXuat),
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              SL xuất thống kê
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.SLXuatThongKe)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              SL xuất còn lại
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.SLXuatConLai)}
                            </dd>
                          </div>
                          <div className="col-span-full">
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Ghi chú thống kê
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.GhiChuThongKe)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Hoàn thành giấy đề nghị
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {thongTinPhieu.XacNhanHoanThanhGiayDeNghi == null
                                ? "—"
                                : thongTinPhieu.XacNhanHoanThanhGiayDeNghi
                                  ? "Có"
                                  : "Không"}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Người xác nhận
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.NguoiXacNhan)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Thời gian xác nhận
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                formatDateTime(thongTinPhieu.ThoiGianXacNhan),
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Người tạo
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.NguoiTao)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Tài khoản tạo
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.TKId)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Thời gian tạo
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                formatDateTime(thongTinPhieu.ThoiGianTao),
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              New/Recolor/Carry Over
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                thongTinPhieu.NewRecolorCarryOver,
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Số người may mẫu
                            </dt>
                            <dd className="m-0 text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(thongTinPhieu.SoNguoiMayMau)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase text-egmf-muted">
                              Người chỉnh sửa mới nhất
                            </dt>
                            <dd className="m-0 break-words text-[13px] font-semibold text-egmf-ink-secondary">
                              {displayPreviewValue(
                                thongTinPhieu.NguoiChinhSuaMoiNhat,
                              )}
                            </dd>
                          </div>
                        </dl>
                      </section>
                    </div>
                  )}
                </div>
              </section>
            </div>
          ) : (
            <section className="mt-4 mb-4 flex min-h-52 flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-egmf-primary-border-soft bg-egmf-surface-raised px-5 py-8 text-center sm:min-h-60 md:mb-0 md:flex-none">
              <span className="grid size-12 place-items-center rounded-2xl bg-egmf-primary-soft text-egmf-primary">
                <Search size={24} strokeWidth={2} />
              </span>
              <h2 className="m-0 mt-4 text-base font-extrabold text-egmf-ink">
                Tra cứu phiếu kiểm mẫu
              </h2>
              <p className="m-0 mt-1 max-w-md text-sm leading-6 text-egmf-muted">
                Nhập hoặc quét mã phiếu để xem trạng thái, thông tin mẫu và tài
                liệu kỹ thuật.
              </p>
            </section>
          )}
        </div>
      </div>

      <DocumentPreviewModal
        isOpen={isDocumentModalOpen}
        onClose={() => setIsDocumentModalOpen(false)}
        fileNames={dsFileName}
        hasDocuments={Boolean(dsFile.length)}
        isLoadingFiles={loadingFile}
        selectedIndex={selectedDocumentIndex}
        onSelectedIndexChange={setSelectedDocumentIndex}
      />

      {openPopup && (
        <Modal
          title="Kiểm mẫu"
          open={openPopup}
          onCancel={() => setOpenPopup(false)}
          okText="Xác nhận"
          cancelText="Hủy"
          onOk={handleComfirmModal}
          zIndex={1000}
        >
          {modeModal === "Chọn loại" && (
            <SelectedInspectionType
              value={selectedType}
              onChange={setSelectedType}
            />
          )}
          {modeModal === "Chọn kết quả kiểm" && (
            <SelectSampleInspection
              barcodeMau={barCodeMau}
              loai={selectedType}
              value={kqKiem}
              onChange={setKqKiem}
            />
          )}
        </Modal>
      )}

      <Modal
        title={
          <div className="flex items-center gap-2">
            <TriangleAlert size={22} className="text-amber-500" />
            <span>Xác nhận cập nhật</span>
          </div>
        }
        open={openPopupConfirm}
        onCancel={() => setOpenPopupConfirm(false)}
        okText="Cập nhật"
        cancelText="Hủy"
        onOk={handleComfirmRepair}
        zIndex={1100}
      >
        <p className="text-base leading-relaxed">
          Bạn có chắc muốn cập nhật trạng thái từ{" "}
          <span className="font-bold text-red-600">[HÀNG LỖI]</span> sang{" "}
          <span className="font-bold text-amber-600">[HÀNG SỬA]</span> cho
          Barcode: <span className="font-bold">{barCodeMau}</span> hay không?
        </p>
      </Modal>

      {isOpenPopupVersion && (
        <Modal
          title="Chọn một version để tiếp tục."
          open={isOpenPopupVersion}
          onCancel={() => setIsOpenPopupVersion(false)}
          okButtonProps={{ disabled: !selectedVersion }}
          onOk={handleConfirmVersion}
        >
          <Radio.Group
            value={selectedVersion}
            onChange={(event) => setSelectedVersion(event.target.value)}
            className="flex w-full flex-col gap-3"
          >
            {dsVersion.map((item) => (
              <label
                key={item.Version}
                className="mb-2 flex cursor-pointer items-center rounded-lg border border-egmf-border px-3 py-2.5 transition hover:border-egmf-primary-border hover:bg-egmf-primary-soft"
              >
                <Radio value={item.Version} className="mr-0">
                  <span className="font-semibold text-egmf-ink">
                    {item.Version}
                  </span>
                </Radio>
              </label>
            ))}
          </Radio.Group>
        </Modal>
      )}

      {isOpenPopupType && (
        <Modal
          title="Chọn type phù hợp để tiếp tục"
          open={isOpenPopupType}
          onCancel={() => setIsOpenPopupType(false)}
          onOk={handleConfirmType}
        >
          <Radio.Group
            value={selectedTypeThongSo}
            onChange={(event) => setSelectedTypeThongSo(event.target.value)}
            className="flex max-h-[55vh] w-full flex-col gap-3 overflow-y-auto pr-1"
          >
            {dsType.map((item) => (
              <label
                key={item.type}
                className="mb-2 flex min-h-12 cursor-pointer items-center rounded-lg border border-egmf-border px-3 py-2.5 transition hover:border-egmf-primary-border hover:bg-egmf-primary-soft active:bg-egmf-primary-soft"
              >
                <Radio value={item.type} className="mr-0">
                  <span className="font-semibold text-egmf-ink">
                    {item.TenType}
                  </span>
                </Radio>
              </label>
            ))}
          </Radio.Group>
        </Modal>
      )}
    </MainLayout>
  );
}
