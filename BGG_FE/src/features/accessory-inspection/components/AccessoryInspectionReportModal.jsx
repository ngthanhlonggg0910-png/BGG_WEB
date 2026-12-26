import { useCallback, useEffect, useRef, useState } from "react";
import { Modal } from "antd";
import {
  AlertCircle,
  Camera,
  ChevronDown,
  ChevronUp,
  FileText,
  ImagePlus,
  Loader2,
  Printer,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";

import { getAccessoryReportData } from "../api/accessoryInspectionApi";
import {
  formatAccessoryDate,
  formatAccessoryNumber,
  formatAccessoryPercent,
  printAccessoryInspectionReport,
} from "../utils/accessoryInspectionReportPrint";
import { getCurrentUser } from "../../../shared/auth/session";

export default function AccessoryInspectionReportModal({
  open,
  pgdIds = [],
  onClose,
}) {
  const user = getCurrentUser();
  const currentUserName = [user?.data?.HoVaTenLot, user?.data?.Ten]
    .filter(Boolean)
    .join(" ");

  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Thông tin nhập nhanh trước khi in / xuất PDF
  const [optionsOpen, setOptionsOpen] = useState(true);
  const [ketLuanBGG, setKetLuanBGG] = useState("");
  const [yKienKhachHang, setYKienKhachHang] = useState("");
  const [tenQA, setTenQA] = useState("");
  const [nguoiLap, setNguoiLap] = useState("");
  const [sampleImages, setSampleImages] = useState([]);
  const photoInputRef = useRef(null);

  const idsKey = (pgdIds || []).join(",");

  const fetchReport = useCallback(async () => {
    const cleanIds = (pgdIds || [])
      .map(Number)
      .filter((id) => Number.isFinite(id) && id > 0);
    if (cleanIds.length === 0) return;

    setLoading(true);
    setError("");
    try {
      const res = await getAccessoryReportData(cleanIds);
      if (!res?.success || !res?.data) {
        throw new Error(
          res?.message || "Không tải được dữ liệu biên bản kiểm phụ liệu.",
        );
      }
      setReportData(res.data);
      setNguoiLap(res.data.nguoiLap || currentUserName || "");
    } catch (err) {
      console.error("Lỗi tải biên bản kiểm phụ liệu:", err);
      setError(err?.message || "Không thể tải dữ liệu biên bản kiểm phụ liệu.");
      setReportData(null);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  useEffect(() => {
    if (!open) return;
    setKetLuanBGG("");
    setYKienKhachHang("");
    setTenQA("");
    setSampleImages([]);
    setOptionsOpen(true);
    void fetchReport();
  }, [open, fetchReport]);

  const handleSelectPhotos = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = String(e.target?.result || "");
        if (!dataUrl) return;
        setSampleImages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            dataUrl,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });

    event.target.value = "";
  };

  const handleRemovePhoto = (id) => {
    setSampleImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handlePrintPdf = () => {
    if (!reportData) return;
    printAccessoryInspectionReport(reportData, {
      ketLuanBGG,
      yKienKhachHang,
      tenQA,
      nguoiLap,
      sampleImages,
      ngayLap: reportData.ngayLap,
    });
  };

  const lapDate = reportData?.ngayLap
    ? new Date(reportData.ngayLap)
    : new Date();
  const metaItems = reportData
    ? [
        [
          "Lô hàng / Số kiện (Cartons)",
          reportData.soKien ? `${reportData.soKien} KIỆN` : "—",
        ],
        ["Khách hàng (Customer)", reportData.khachHang],
        ["Mã hàng (Style No)", reportData.maHang],
        ["Bill No / Chứng từ", reportData.billNo],
        ["NCC (Supplier)", reportData.nhaCungCap],
        [
          "Ngày về kho (Date to WH)",
          formatAccessoryDate(reportData.ngayVeKho),
        ],
        ["PO No", reportData.danhSachPO],
        ["Tiêu chuẩn kiểm (AQL)", reportData.tieuChuanAQL],
        ["Người lập (Inspector)", nguoiLap || reportData.nguoiLap],
      ]
    : [];

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closeIcon={null}
      centered
      width="min(1320px, calc(100vw - 20px))"
      styles={{
        content: { overflow: "hidden", padding: 0, borderRadius: 20 },
        body: { padding: 0 },
      }}
    >
      <div className="flex h-[min(92dvh,920px)] flex-col bg-slate-200/75">
        {/* HEADER */}
        <header className="shrink-0 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-egmf-primary-soft text-egmf-primary">
                <FileText size={20} strokeWidth={2.3} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="m-0 truncate text-base font-black text-slate-900 sm:text-lg">
                    Biên bản kiểm chất lượng phụ liệu
                  </h2>
                  {reportData?.soPhieuGD && (
                    <span className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-extrabold text-egmf-primary">
                      {reportData.soPhieuGD}
                    </span>
                  )}
                  {reportData && (
                    <span className="hidden rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 sm:inline-block">
                      {reportData.summary?.totalRows || 0} vật tư • SL lỗi:{" "}
                      {formatAccessoryNumber(
                        reportData.summary?.totalDefectQty || 0,
                      )}
                    </span>
                  )}
                </div>
                <p className="m-0 mt-0.5 text-xs font-medium text-slate-500">
                  Báo cáo giám định chất lượng nguyên phụ liệu (A4 Ngang) — chuẩn
                  hóa theo mẫu thực tế BGG
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOptionsOpen((prev) => !prev)}
                className="inline-flex h-10 touch-manipulation items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-extrabold text-slate-700 transition hover:border-egmf-primary hover:bg-white hover:text-egmf-primary"
              >
                <SlidersHorizontal size={15} />
                <span className="hidden sm:inline">
                  Kết luận &amp; Ảnh mẫu lỗi
                </span>
                {optionsOpen ? (
                  <ChevronUp size={15} />
                ) : (
                  <ChevronDown size={15} />
                )}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={fetchReport}
                title="Tải lại dữ liệu"
                className="grid size-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-egmf-primary hover:text-egmf-primary disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
              </button>

              <button
                type="button"
                disabled={loading || !reportData}
                onClick={handlePrintPdf}
                className="inline-flex h-10 touch-manipulation items-center gap-2 rounded-xl bg-egmf-primary px-4 text-sm font-extrabold text-white shadow-egmf-primary-compact transition hover:bg-egmf-primary-strong active:scale-95 disabled:opacity-50 sm:px-5"
              >
                <Printer size={17} />
                <span>In / Xuất PDF</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng biên bản"
                className="grid size-10 place-items-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
              >
                <X size={20} strokeWidth={2.4} />
              </button>
            </div>
          </div>

          {/* KHU VỰC NHẬP NHANH KẾT LUẬN, NGƯỜI KÝ & ĐÍNH ẢNH MẪU LỖI */}
          {optionsOpen && (
            <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50/90 p-3">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                    Kết luận BGG (Statement)
                  </label>
                  <input
                    type="text"
                    value={ketLuanBGG}
                    onChange={(e) => setKetLuanBGG(e.target.value)}
                    placeholder="VD: Chờ xử lý / Đề nghị NCC khắc phục lỗi..."
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 outline-none focus:border-egmf-primary"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                    Tên QA ký duyệt
                  </label>
                  <input
                    type="text"
                    value={tenQA}
                    onChange={(e) => setTenQA(e.target.value)}
                    placeholder="VD: Trần Thụy"
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 outline-none focus:border-egmf-primary"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                    Người lập biểu
                  </label>
                  <input
                    type="text"
                    value={nguoiLap}
                    onChange={(e) => setNguoiLap(e.target.value)}
                    placeholder="Nhập họ tên người lập..."
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 outline-none focus:border-egmf-primary"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                    Ý kiến khách hàng (Statement of Customer)
                  </label>
                  <input
                    type="text"
                    value={yKienKhachHang}
                    onChange={(e) => setYKienKhachHang(e.target.value)}
                    placeholder="Để trống nếu in ra cho khách hàng ghi tay..."
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 outline-none focus:border-egmf-primary"
                  />
                </div>

                <div className="flex flex-wrap items-end gap-2 sm:col-span-2">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleSelectPhotos}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex h-9 touch-manipulation items-center gap-1.5 rounded-xl border border-egmf-primary-border bg-white px-3.5 text-xs font-extrabold text-egmf-primary shadow-2xs transition hover:bg-egmf-primary-tint active:scale-95"
                  >
                    <ImagePlus size={15} />
                    <span>
                      Đính ảnh vào khung Mẫu lỗi
                      {sampleImages.length > 0
                        ? ` (${sampleImages.length})`
                        : ""}
                    </span>
                  </button>
                  {sampleImages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSampleImages([])}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-600 hover:bg-rose-100"
                    >
                      <Trash2 size={14} />
                      <span>Xóa ảnh</span>
                    </button>
                  )}
                  <span className="text-[11px] text-slate-500">
                    (Không đính ảnh sẽ chừa khung trống để ghim mẫu thật khi in
                    giấy)
                  </span>
                </div>
              </div>
            </div>
          )}
        </header>

        {/* DOCUMENT CANVAS */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
          {loading ? (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-xs">
              <Loader2 size={30} className="animate-spin text-egmf-primary" />
              <p className="m-0 text-sm font-bold">
                Đang tổng hợp dữ liệu biên bản kiểm phụ liệu...
              </p>
            </div>
          ) : error ? (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-white px-4 text-center shadow-xs">
              <span className="grid size-12 place-items-center rounded-2xl bg-rose-50 text-rose-600">
                <AlertCircle size={25} />
              </span>
              <p className="m-0 text-sm font-extrabold text-slate-900">
                {error}
              </p>
              <button
                type="button"
                onClick={fetchReport}
                className="rounded-xl bg-egmf-primary px-4 py-2 text-xs font-extrabold text-white"
              >
                Thử lại
              </button>
            </div>
          ) : reportData ? (
            <article className="mx-auto max-w-[1220px] space-y-4 rounded-2xl border border-slate-300/90 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.08)] sm:p-6">
              {/* ĐẦU PHIẾU: LOGO BGG PHI MÔ + TIÊU ĐỀ + SỐ PHIẾU GĐ */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-900 pb-3">
                <div className="flex flex-col items-center">
                  <img
                    src="/brand/bgg-report-logo.jpg"
                    alt="BGG"
                    className="h-12 w-auto object-contain sm:h-14"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <span className="mt-0.5 text-[10px] font-bold text-slate-600">
                    ISO 9001:2015
                  </span>
                </div>

                <div className="flex-1 text-center">
                  <h3 className="m-0 text-sm font-black uppercase tracking-wide text-slate-950 sm:text-base">
                    BÁO CÁO GIÁM ĐỊNH CHẤT LƯỢNG NGUYÊN PHỤ LIỆU
                  </h3>
                  <p className="m-0 mt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    (MATERIAL CHECKING REPORT)
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-right text-xs">
                  <span className="block text-[10px] font-semibold uppercase text-slate-500">
                    Số phiếu GĐ / Report No
                  </span>
                  <strong className="font-mono text-sm font-black text-egmf-primary">
                    {reportData.soPhieuGD || "—"}
                  </strong>
                </div>
              </div>

              {/* LƯỚI THÔNG TIN CHUNG 3 CỘT GỌN ĐẸP GIỐNG BIÊN BẢN KIỂM VẢI */}
              <dl className="m-0 grid grid-cols-1 gap-x-5 gap-y-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
                {metaItems.map(([label, val]) => (
                  <div key={label} className="flex min-w-0 items-baseline gap-1.5">
                    <dt className="shrink-0 font-semibold text-slate-500">
                      {label}:
                    </dt>
                    <dd className="m-0 truncate font-extrabold text-slate-900">
                      {val || "—"}
                    </dd>
                  </div>
                ))}
              </dl>

              {/* BẢNG 14 CỘT ĐÚNG MẪU GIẤY THỰC TẾ + KHUNG MẪU LỖI */}
              <div className="overflow-x-auto rounded-xl border border-slate-300">
                <table className="w-full min-w-[1100px] border-collapse text-center text-xs">
                  <thead className="bg-slate-100 text-[11px] font-extrabold text-slate-800">
                    <tr className="[&>th]:border [&>th]:border-slate-300 [&>th]:px-2 [&>th]:py-1.5">
                      <th rowSpan={2} className="w-9">
                        TT
                        <br />
                        <span className="font-normal text-slate-500">(NO)</span>
                      </th>
                      <th rowSpan={2} className="w-28">
                        MÃ HÀNG
                        <br />
                        <span className="font-normal text-slate-500">
                          (STYLE No)
                        </span>
                      </th>
                      <th rowSpan={2} className="w-44">
                        TÊN VẬT TƯ
                        <br />
                        <span className="font-normal text-slate-500">
                          (ITEM)
                        </span>
                      </th>
                      <th rowSpan={2} className="w-12">
                        ĐVT
                        <br />
                        <span className="font-normal text-slate-500">
                          (UNIT)
                        </span>
                      </th>
                      <th rowSpan={2} className="w-20">
                        SỐ CT
                        <br />
                        <span className="font-normal text-slate-500">
                          (CARTON NO)
                        </span>
                      </th>
                      <th rowSpan={2} className="w-24">
                        MÀU
                        <br />
                        <span className="font-normal text-slate-500">
                          (COLOR)
                        </span>
                      </th>
                      <th rowSpan={2} className="w-24">
                        CỠ, QUY CÁCH
                        <br />
                        <span className="font-normal text-slate-500">
                          (SIZE/WIDTH)
                        </span>
                      </th>
                      <th colSpan={4}>
                        SL KIỂM (CHECKING QUANTITY)
                        <br />
                        <span className="font-normal italic text-slate-500">
                          (Chất lượng tối thiểu 10% - minimum 10%)
                        </span>
                      </th>
                      <th colSpan={2}>
                        KẾT LUẬN
                        <br />
                        <span className="font-normal text-slate-500">
                          (RESULT)
                        </span>
                      </th>
                      <th rowSpan={2}>
                        GHI CHÚ (LOẠI LỖI)
                        <br />
                        <span className="font-normal text-slate-500">
                          (Note)
                        </span>
                      </th>
                    </tr>
                    <tr className="[&>th]:border [&>th]:border-slate-300 [&>th]:px-1.5 [&>th]:py-1.5">
                      <th className="w-20">
                        LIST
                        <br />
                        <span className="font-normal text-slate-500">
                          (Packing List)
                        </span>
                      </th>
                      <th className="w-20">
                        SL KIỂM
                        <br />
                        <span className="font-normal text-slate-500">
                          (Checking Q'ty)
                        </span>
                      </th>
                      <th className="w-20">
                        SL LỖI
                        <br />
                        <span className="font-normal text-slate-500">
                          (Defect Q'ty)
                        </span>
                      </th>
                      <th className="w-16">
                        % LỖI
                        <br />
                        <span className="font-normal text-slate-500">
                          (% Defect)
                        </span>
                      </th>
                      <th className="w-12">
                        ĐẠT
                        <br />
                        <span className="font-normal text-slate-500">
                          (Pass)
                        </span>
                      </th>
                      <th className="w-14">
                        Ko ĐẠT
                        <br />
                        <span className="font-normal text-slate-500">
                          (Fail)
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="[&>tr>td]:border [&>tr>td]:border-slate-200 [&>tr>td]:px-2 [&>tr>td]:py-1.5">
                    {(reportData.rows || []).length === 0 ? (
                      <tr>
                        <td colSpan={14} className="py-6 text-slate-500">
                          Phiếu giám định này chưa có dòng vật tư phụ liệu nào.
                        </td>
                      </tr>
                    ) : (
                      reportData.rows.map((r) => (
                        <tr
                          key={r.ctpgdId || r.stt}
                          className="hover:bg-blue-50/40"
                        >
                          <td>{r.stt}</td>
                          <td className="font-semibold text-slate-900">
                            {r.maHang || ""}
                          </td>
                          <td className="text-left font-semibold text-slate-900">
                            {r.tenVatTu || "—"}
                          </td>
                          <td>{r.dvt || ""}</td>
                          <td>{r.soCT || ""}</td>
                          <td>{r.mau || ""}</td>
                          <td>{r.coQuyCach || ""}</td>
                          <td className="text-right tabular-nums">
                            {r.listQty ? formatAccessoryNumber(r.listQty) : ""}
                          </td>
                          <td className="text-right font-bold tabular-nums text-blue-700">
                            {r.checkingQty
                              ? formatAccessoryNumber(r.checkingQty)
                              : ""}
                          </td>
                          <td
                            className={`text-right font-bold tabular-nums ${
                              r.defectQty > 0
                                ? "text-rose-700"
                                : "text-slate-400"
                            }`}
                          >
                            {r.defectQty > 0
                              ? formatAccessoryNumber(r.defectQty)
                              : ""}
                          </td>
                          <td
                            className={`text-right font-bold tabular-nums ${
                              r.defectPercent > 0
                                ? "text-rose-700"
                                : "text-slate-400"
                            }`}
                          >
                            {r.checkingQty > 0 || r.defectQty > 0
                              ? formatAccessoryPercent(r.defectPercent)
                              : ""}
                          </td>
                          <td className="text-sm font-black text-emerald-700">
                            {r.result === "PASS" ? "✓" : ""}
                          </td>
                          <td className="text-sm font-black text-rose-700">
                            {r.result === "FAIL" ? "✗" : ""}
                          </td>
                          <td className="whitespace-pre-line text-left text-[11px] text-slate-800">
                            {r.defectNote || ""}
                          </td>
                        </tr>
                      ))
                    )}

                    {/* KHUNG MẪU LỖI (DEFECT SAMPLE) */}
                    <tr>
                      <td
                        colSpan={2}
                        className="bg-slate-50 py-6 font-extrabold text-slate-800"
                      >
                        MẪU LỖI
                        <br />
                        <span className="text-[11px] font-normal text-slate-500">
                          (DEFECT SAMPLE)
                        </span>
                      </td>
                      <td colSpan={12} className="p-3 text-left align-middle">
                        {sampleImages.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-3">
                            {sampleImages.map((img) => (
                              <div
                                key={img.id}
                                className="relative rounded-lg border border-slate-300 bg-white p-1 shadow-2xs"
                              >
                                <img
                                  src={img.dataUrl}
                                  alt={img.name}
                                  className="h-24 w-auto max-w-[200px] rounded object-contain"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemovePhoto(img.id)}
                                  title="Bỏ ảnh này"
                                  className="absolute -right-2 -top-2 grid size-5 place-items-center rounded-full bg-rose-600 text-white shadow"
                                >
                                  <X size={12} strokeWidth={3} />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex min-h-[86px] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 text-center text-xs text-slate-500">
                            <Camera size={18} className="text-slate-400" />
                            <span>
                              Khung trống để ghim mẫu lỗi thực tế khi in ra giấy
                              — hoặc bấm{" "}
                              <button
                                type="button"
                                onClick={() => photoInputRef.current?.click()}
                                className="font-extrabold text-egmf-primary hover:underline"
                              >
                                Đính ảnh mẫu lỗi
                              </button>
                            </span>
                          </div>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* KẾT LUẬN BGG & Ý KIẾN KHÁCH HÀNG */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
                <div className="flex items-baseline gap-2">
                  <span className="shrink-0 font-extrabold text-slate-800">
                    KẾT LUẬN BGG (STATEMENT):
                  </span>
                  <span className="min-h-[18px] flex-1 border-b border-dotted border-slate-500 font-semibold text-slate-900">
                    {ketLuanBGG}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="shrink-0 font-extrabold text-slate-800">
                    Ý KIẾN KHÁCH HÀNG (STATEMENT OF CUSTOMER):
                  </span>
                  <span className="min-h-[18px] flex-1 border-b border-dotted border-slate-500 font-semibold text-slate-900">
                    {yKienKhachHang}
                  </span>
                </div>
              </div>

              {/* NGÀY LẬP & 5 Ô CHỮ KÝ */}
              <div className="text-right text-xs italic text-slate-600">
                NGÀY (DATE){" "}
                <strong>{String(lapDate.getDate()).padStart(2, "0")}</strong>{" "}
                THÁNG (MONTH){" "}
                <strong>
                  {String(lapDate.getMonth() + 1).padStart(2, "0")}
                </strong>{" "}
                NĂM (YEAR) <strong>{lapDate.getFullYear()}</strong>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-dashed border-slate-200 pt-3 text-center text-xs sm:grid-cols-5">
                {[
                  { top: "KHÁCH HÀNG", sub: "(Customer)", name: "" },
                  {
                    top: "PHÒNG KHTT",
                    sub: "(Plan - Marketing Dept)",
                    name: "",
                  },
                  { top: "QUẢN LÝ KHO", sub: "(Warehouse)", name: "" },
                  { top: "QA", sub: "(Quality Assurance)", name: tenQA },
                  {
                    top: "Người lập",
                    sub: "(ký, ghi rõ họ tên)",
                    name: nguoiLap,
                  },
                ].map((sig) => (
                  <div key={sig.top} className="flex flex-col items-center">
                    <span className="font-extrabold text-slate-900">
                      {sig.top}
                    </span>
                    <span className="text-[11px] italic text-slate-500">
                      {sig.sub}
                    </span>
                    <div className="h-10" />
                    <span className="font-bold text-slate-800">{sig.name}</span>
                  </div>
                ))}
              </div>
            </article>
          ) : null}
        </div>

        {/* FOOTER */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-2.5 sm:px-6">
          <p className="m-0 hidden text-xs font-medium text-slate-500 sm:block">
            Mẹo: Nhấn <strong>In / Xuất PDF</strong> → chọn{" "}
            <strong>Lưu dưới dạng PDF</strong> (khổ A4 ngang) để tải hoặc in
            biên bản chuẩn nét.
          </p>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={loading || !reportData}
              onClick={handlePrintPdf}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-egmf-primary px-4 text-xs font-extrabold text-white shadow-egmf-primary-compact transition hover:bg-egmf-primary-strong disabled:opacity-50 sm:text-sm"
            >
              <Printer size={16} />
              <span>In / Xuất PDF</span>
            </button>
          </div>
        </footer>
      </div>
    </Modal>
  );
}
