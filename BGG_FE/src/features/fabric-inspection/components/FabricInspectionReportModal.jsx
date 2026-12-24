import { useCallback, useEffect, useState } from "react";
import { Modal } from "antd";
import {
  AlertCircle,
  FileSpreadsheet,
  FileText,
  Layers,
  Loader2,
  Printer,
  RefreshCw,
  X,
} from "lucide-react";

import { getFabricInspectionReportData } from "../api/fabric-inspections.api";
import {
  chunkRollsForPages,
  exportFabricInspectionToExcel,
  FABRIC_REPORT_DEFECT_ROWS,
  FABRIC_REPORT_TEMPLATES,
  formatBilingualResult,
  formatReportCount,
  formatReportDate,
  formatReportNumber,
  formatReportPercent,
  formatRollWidth,
  printFabricInspectionReport,
} from "../utils/fabricInspectionReportExport";
import {
  showErrorToast,
  showSuccessToast,
} from "../../../shared/components/ui/CustomToast";

function ResultBadge({ value }) {
  if (!value) return <span className="text-slate-400">—</span>;
  const isFail = String(value).toUpperCase() === "FAIL";
  return (
    <span
      className={`inline-flex rounded-md border px-1.5 py-0.5 text-[11px] font-extrabold whitespace-nowrap ${
        isFail
          ? "border-rose-200 bg-rose-50 text-rose-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-700"
      }`}
    >
      {formatBilingualResult(value)}
    </span>
  );
}

function FourPointPreview({ data }) {
  const metaItems = [
    ["Buyer / Khách hàng", data.buyer],
    ["Received date / Ngày về", formatReportDate(data.receivedDate)],
    ["No of package / Số kiện", data.packageCount || "—"],
    ["Style / Mã hàng", data.style],
    ["Inspector / Người kiểm", data.inspector],
    ["Check date / Ngày kiểm", formatReportDate(data.inspectionDate)],
    [
      "Item # / Chủng loại",
      [data.item, data.fabricType].filter(Boolean).join(" / "),
    ],
    ["Color / Màu", data.color],
    [
      "Fabric weight standard",
      data.fabricWeightStandard
        ? `${formatReportNumber(data.fabricWeightStandard)} (TOL: ±5%)`
        : "TOL: ±5%",
    ],
    ["Supplier / Nhà cung cấp", data.supplier],
    [
      "Received / Inspected qty",
      `${data.receivedQuantityText || "0"} / ${data.inspectedQuantityText || "0"} ${data.unit || ""}`.trim(),
    ],
    [
      "PO / Invoice - UOM",
      [data.purchaseOrder, data.unit].filter(Boolean).join(" / "),
    ],
  ];

  return (
    <div className="space-y-3 rounded-2xl border border-slate-300 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <img
            src="/brand/bgg-kho-logo.png"
            alt="BGG"
            className="h-9 w-auto object-contain"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
          <span className="text-xs font-black tracking-wide text-blue-900">
            BGG GARMENT
          </span>
        </div>
        <div className="text-center">
          <h3 className="m-0 text-sm font-black uppercase text-slate-900 sm:text-base">
            BÁO CÁO KIỂM TRA NGUYÊN LIỆU THEO HỆ THỐNG 4 ĐIỂM
          </h3>
          <p className="m-0 mt-0.5 text-xs font-bold text-slate-600">
            4 POINT SYSTEM FABRIC INSPECTION REPORT
          </p>
        </div>
        <div className="text-right text-xs">
          <span className="block font-semibold text-slate-500">
            Số phiếu kiểm:
          </span>
          <strong className="font-mono text-sm font-black text-egmf-primary">
            {data.reportNumber || "—"}
          </strong>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
        {metaItems.map(([label, val]) => (
          <div key={label} className="flex items-baseline gap-1.5">
            <dt className="shrink-0 font-semibold text-slate-500">{label}:</dt>
            <dd className="m-0 truncate font-extrabold text-slate-900">
              {val || "—"}
            </dd>
          </div>
        ))}
      </dl>

      <div className="overflow-x-auto rounded-xl border border-slate-300">
        <table className="w-full min-w-[1150px] border-collapse text-center text-xs">
          <thead className="bg-slate-200/90 text-[11px] font-extrabold text-slate-800">
            <tr className="[&>th]:border [&>th]:border-slate-300 [&>th]:px-2 [&>th]:py-2">
              <th>STT</th>
              <th>Roll No / Số cuộn</th>
              <th>LOT</th>
              <th>Khổ (cm / in)</th>
              <th>SL trên tem</th>
              <th>SL thực tế</th>
              <th>Cân đối</th>
              <th>% Cân đối</th>
              <th>1đ (1"-3")</th>
              <th>2đ (3"-6")</th>
              <th>3đ (6"-9")</th>
              <th>4đ (&gt;9")</th>
              <th>Điểm/100Y²</th>
              <th>Tổng điểm</th>
              <th>% Lỗi</th>
              <th>Kết quả</th>
              <th>Trọng lượng</th>
              <th>KQ TL</th>
              <th>Mẫu lỗi / Xử lý</th>
            </tr>
          </thead>
          <tbody className="[&>tr>td]:border [&>tr>td]:border-slate-200 [&>tr>td]:px-2 [&>tr>td]:py-1.5">
            {(data.rolls || []).length === 0 ? (
              <tr>
                <td colSpan={19} className="py-6 text-slate-500">
                  Phiếu kiểm này chưa có cây vải nào.
                </td>
              </tr>
            ) : (
              data.rolls.map((r) => (
                <tr key={r.ctId || r.sequence} className="hover:bg-blue-50/40">
                  <td>{r.sequence}</td>
                  <td className="font-mono font-extrabold text-slate-900">
                    {r.rollNo || "—"}
                  </td>
                  <td>{r.lot || ""}</td>
                  <td className="whitespace-nowrap">
                    {formatRollWidth(
                      r.widthActualCentimeters,
                      r.widthActualInches,
                    ) ||
                      formatRollWidth(
                        r.widthLabelCentimeters,
                        r.widthLabelInches,
                      )}
                  </td>
                  <td className="tabular-nums">
                    {formatReportNumber(r.quantityLabel)}
                  </td>
                  <td className="font-bold tabular-nums text-blue-700">
                    {formatReportNumber(r.quantityActual)}
                  </td>
                  <td className="tabular-nums">
                    {formatReportNumber(r.balance)}
                  </td>
                  <td className="tabular-nums">
                    {formatReportPercent(r.balancePercent)}
                  </td>
                  <td>{formatReportCount(r.point1Count)}</td>
                  <td>{formatReportCount(r.point2Count)}</td>
                  <td>{formatReportCount(r.point3Count)}</td>
                  <td>{formatReportCount(r.point4Count)}</td>
                  <td className="font-extrabold tabular-nums">
                    {formatReportNumber(r.pointsPer100SquareYards)}
                  </td>
                  <td className="font-extrabold text-slate-900">
                    {formatReportCount(r.totalPoints)}
                  </td>
                  <td className="tabular-nums">
                    {r.quantityActual > 0
                      ? formatReportPercent(r.defectPercentFourPoint)
                      : ""}
                  </td>
                  <td>
                    <ResultBadge value={r.fourPointResult} />
                  </td>
                  <td>
                    {r.fabricWeight != null
                      ? formatReportNumber(r.fabricWeight)
                      : ""}
                  </td>
                  <td>
                    {r.fabricWeightResult ? (
                      <ResultBadge value={r.fabricWeightResult} />
                    ) : (
                      ""
                    )}
                  </td>
                  <td className="max-w-[200px] text-left">
                    {[r.note, r.handling].filter(Boolean).join(" / ")}
                  </td>
                </tr>
              ))
            )}
            <tr className="bg-slate-100 font-extrabold text-slate-900">
              <td colSpan={4}>TỔNG / TOTAL</td>
              <td className="tabular-nums">
                {formatReportNumber(data.totalQuantityLabel)}
              </td>
              <td className="tabular-nums text-blue-700">
                {formatReportNumber(data.totalQuantityActual)}
              </td>
              <td className="tabular-nums">
                {formatReportNumber(data.totalBalance)}
              </td>
              <td className="tabular-nums">
                {data.totalQuantityLabel
                  ? formatReportPercent(data.totalBalancePercent)
                  : ""}
              </td>
              <td>{formatReportCount(data.totalPoint1)}</td>
              <td>{formatReportCount(data.totalPoint2)}</td>
              <td>{formatReportCount(data.totalPoint3)}</td>
              <td>{formatReportCount(data.totalPoint4)}</td>
              <td className="tabular-nums">
                {formatReportNumber(data.averagePointsPer100SquareYards)}
              </td>
              <td>{formatReportCount(data.totalPoints)}</td>
              <td className="tabular-nums">
                {data.totalQuantityActual > 0
                  ? formatReportPercent(data.fourPointDefectPercent)
                  : ""}
              </td>
              <td>
                <ResultBadge value={data.fourPointLotResult} />
              </td>
              <td colSpan={3} />
            </tr>
          </tbody>
        </table>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs sm:flex-row sm:items-center">
        <div className="space-y-1 text-slate-600">
          <p className="m-0 italic">
            <strong>Quy tắc:</strong> 1 điểm: 1–3 inch; 2 điểm: &gt;3–6 inch; 3
            điểm: &gt;6–9 inch; 4 điểm: &gt;9 inch. Cây &amp; Lot ĐẠT khi
            điểm/100Y² ≤ 25.
          </p>
          <p className="m-0">
            <strong>Nhận xét:</strong> {data.comments || "—"}
          </p>
        </div>
        <div className="shrink-0 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-right">
          <div className="flex items-center justify-end gap-2 font-extrabold text-slate-900">
            <span>ĐÁNH GIÁ LOT:</span>
            <ResultBadge value={data.fourPointLotResult} />
          </div>
          <div className="mt-1 font-semibold text-slate-700">
            TB 100Y²:{" "}
            <strong>
              {formatReportNumber(data.averagePointsPer100SquareYards)}
            </strong>{" "}
            • TB 100M²:{" "}
            <strong>
              {formatReportNumber(data.averagePointsPer100SquareMeters)}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}

function RollDetailPreview({ data }) {
  const pages = chunkRollsForPages(data.rolls || [], 5);

  return (
    <div className="space-y-4">
      {pages.map((pageRolls, pageIdx) => (
        <div
          key={pageIdx}
          className="space-y-3 rounded-2xl border border-slate-300 bg-white p-4 shadow-xs sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-800 pb-2.5">
            <div>
              <h3 className="m-0 text-sm font-black uppercase text-slate-900 sm:text-base">
                BIÊN BẢN KIỂM VẢI TRONG CUỘN (FABRIC INSPECTION ROLL REPORT)
              </h3>
              <p className="m-0 mt-0.5 text-xs font-semibold text-slate-600">
                Style/Buyer:{" "}
                <strong>
                  {[data.style, data.buyer].filter(Boolean).join(" / ") || "—"}
                </strong>{" "}
                • Item: <strong>{data.item || "—"}</strong> • Màu:{" "}
                <strong>{data.color || "—"}</strong>
              </p>
            </div>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-extrabold text-slate-800">
              {data.reportNumber || "—"} • Trang {pageIdx + 1}/{pages.length}
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-300">
            <table className="w-full min-w-[1060px] border-collapse text-center text-xs">
              <tbody className="[&>tr>td]:border [&>tr>td]:border-slate-200 [&>tr>td]:px-1.5 [&>tr>td]:py-1">
                <tr className="bg-slate-50 font-bold">
                  <td className="w-52 text-left">Dye Lot # / Lot số</td>
                  {pageRolls.map((r, i) => (
                    <td key={i} colSpan={5}>
                      {r?.lot || ""}
                    </td>
                  ))}
                </tr>
                <tr className="bg-blue-50/50 font-extrabold text-slate-900">
                  <td className="text-left">Roll # / Cuộn số</td>
                  {pageRolls.map((r, i) => (
                    <td key={i} colSpan={5} className="font-mono">
                      {r?.rollNo || ""}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="text-left font-semibold">
                    Length on B/L / Dài trên bill
                  </td>
                  {pageRolls.map((r, i) => (
                    <td key={i} colSpan={5}>
                      {r ? formatReportNumber(r.quantityLabel) : ""}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="text-left font-semibold">
                    Actual length / Dài thực tế
                  </td>
                  {pageRolls.map((r, i) => (
                    <td key={i} colSpan={5} className="font-bold text-blue-700">
                      {r ? formatReportNumber(r.quantityActual) : ""}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="text-left font-semibold">
                    Width on bill / Rộng theo bill
                  </td>
                  {pageRolls.map((r, i) => (
                    <td key={i} colSpan={5}>
                      {r
                        ? formatRollWidth(
                            r.widthLabelCentimeters,
                            r.widthLabelInches,
                          )
                        : ""}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="text-left font-semibold">
                    Actual width / Rộng thực tế
                  </td>
                  {pageRolls.map((r, i) => (
                    <td key={i} colSpan={5}>
                      {r
                        ? formatRollWidth(
                            r.widthActualCentimeters,
                            r.widthActualInches,
                          )
                        : ""}
                    </td>
                  ))}
                </tr>

                <tr className="bg-slate-200 font-extrabold text-slate-800">
                  <td className="text-left">Defects / Các loại lỗi</td>
                  {pageRolls.map((_, i) =>
                    ["1", "2", "3", "4", "Total"].map((lbl) => (
                      <td key={`${i}-${lbl}`} className="w-9">
                        {lbl}
                      </td>
                    )),
                  )}
                </tr>

                {FABRIC_REPORT_DEFECT_ROWS.map((def) => (
                  <tr key={def.key} className="hover:bg-slate-50">
                    <td className="text-left font-medium text-slate-800">
                      {def.caption}
                    </td>
                    {pageRolls.map((r, i) => {
                      const b = r?.defectsByKey?.[def.key];
                      return [
                        <td key={`${i}-1`}>{formatReportCount(b?.p1)}</td>,
                        <td key={`${i}-2`}>{formatReportCount(b?.p2)}</td>,
                        <td key={`${i}-3`}>{formatReportCount(b?.p3)}</td>,
                        <td key={`${i}-4`}>{formatReportCount(b?.p4)}</td>,
                        <td
                          key={`${i}-t`}
                          className="bg-slate-50/70 font-extrabold text-slate-900"
                        >
                          {formatReportCount(b?.totalPoints)}
                        </td>,
                      ];
                    })}
                  </tr>
                ))}

                <tr className="bg-slate-100 font-extrabold">
                  <td className="text-left">Total points / Tổng số điểm</td>
                  {pageRolls.map((r, i) => [
                    <td key={`${i}-p1`}>
                      {formatReportCount(r?.point1Count)}
                    </td>,
                    <td key={`${i}-p2`}>
                      {formatReportCount(r?.point2Count)}
                    </td>,
                    <td key={`${i}-p3`}>
                      {formatReportCount(r?.point3Count)}
                    </td>,
                    <td key={`${i}-p4`}>
                      {formatReportCount(r?.point4Count)}
                    </td>,
                    <td key={`${i}-pt`} className="text-egmf-primary">
                      {formatReportCount(r?.totalPoints)}
                    </td>,
                  ])}
                </tr>

                <tr className="font-extrabold">
                  <td className="text-left">Total points / 100 yard²</td>
                  {pageRolls.map((r, i) => (
                    <td key={i} colSpan={5}>
                      {r ? formatReportNumber(r.pointsPer100SquareYards) : ""}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="text-left font-semibold">
                    Actual moisture / Độ ẩm thực tế
                  </td>
                  {pageRolls.map((r, i) => (
                    <td key={i} colSpan={5}>
                      {r?.moisture != null
                        ? `${formatReportNumber(r.moisture)}% ${r.moistureResult || ""}`.trim()
                        : ""}
                    </td>
                  ))}
                </tr>
                <tr className="bg-slate-50 font-extrabold">
                  <td className="text-left">
                    ISP result per roll / Kết quả cuộn
                  </td>
                  {pageRolls.map((r, i) => (
                    <td key={i} colSpan={5}>
                      {r ? <ResultBadge value={r.fourPointResult} /> : ""}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

function KoreanPreview({ data }) {
  return (
    <div className="space-y-3 rounded-2xl border border-slate-300 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-800 pb-3">
        <div>
          <h3 className="m-0 text-sm font-black uppercase text-slate-900 sm:text-base">
            FABRIC INSPECTION REPORT — BÁO CÁO KIỂM TRA VẢI (NỘI ĐỊA HÀN)
          </h3>
          <p className="m-0 mt-0.5 text-xs font-semibold text-slate-600">
            Buyer: <strong>{data.buyer || "—"}</strong> • Style:{" "}
            <strong>{data.style || "—"}</strong> • Item:{" "}
            <strong>{data.item || "—"}</strong> • Màu:{" "}
            <strong>{data.color || "—"}</strong>
          </p>
        </div>
        <span className="font-mono text-sm font-black text-egmf-primary">
          {data.reportNumber || "—"}
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-300">
        <table className="w-full min-w-[1100px] border-collapse text-center text-xs">
          <thead className="bg-slate-200/90 text-[11px] font-extrabold text-slate-800">
            <tr className="[&>th]:border [&>th]:border-slate-300 [&>th]:px-2 [&>th]:py-2">
              <th>STT</th>
              <th>Số cuộn</th>
              <th>LOT</th>
              <th>Khổ tem</th>
              <th>Khổ thực tế</th>
              <th>SL tem</th>
              <th>SL thực tế</th>
              <th>Balance</th>
              <th>% Balance</th>
              <th>Hole (Thủng)</th>
              <th>Loang màu</th>
              <th>Stain (Ố)</th>
              <th>Dirty (Bẩn)</th>
              <th>Lỗi sợi</th>
              <th>Lỗi khác</th>
              <th>Tổng lỗi</th>
              <th>Lỗi CTY vải</th>
              <th>% Defect</th>
              <th>Kết quả</th>
            </tr>
          </thead>
          <tbody className="[&>tr>td]:border [&>tr>td]:border-slate-200 [&>tr>td]:px-2 [&>tr>td]:py-1.5">
            {(data.rolls || []).map((r) => (
              <tr key={r.ctId || r.sequence} className="hover:bg-blue-50/40">
                <td>{r.sequence}</td>
                <td className="font-mono font-extrabold">{r.rollNo}</td>
                <td>{r.lot}</td>
                <td>{r.widthLabel ? formatReportNumber(r.widthLabel) : ""}</td>
                <td>
                  {r.widthActual ? formatReportNumber(r.widthActual) : ""}
                </td>
                <td>{formatReportNumber(r.quantityLabel)}</td>
                <td className="font-bold text-blue-700">
                  {formatReportNumber(r.quantityActual)}
                </td>
                <td>{formatReportNumber(r.balance)}</td>
                <td>{formatReportPercent(r.balancePercent)}</td>
                <td>{formatReportCount(r.holeCount)}</td>
                <td>{formatReportCount(r.colorShadingCount)}</td>
                <td>{formatReportCount(r.stainCount)}</td>
                <td>{formatReportCount(r.dirtyCount)}</td>
                <td>{formatReportCount(r.coarseYarnCount)}</td>
                <td>{formatReportCount(r.otherDefectCount)}</td>
                <td className="font-extrabold">
                  {formatReportCount(r.koreanTotalDefectCount)}
                </td>
                <td>{formatReportCount(r.supplierDefectCount)}</td>
                <td>
                  {r.quantityActual > 0
                    ? formatReportPercent(r.koreanDefectPercent)
                    : ""}
                </td>
                <td>
                  <ResultBadge value={r.koreanResult} />
                </td>
              </tr>
            ))}
            <tr className="bg-slate-100 font-extrabold">
              <td colSpan={5}>TỔNG / TOTAL</td>
              <td>{formatReportNumber(data.totalQuantityLabel)}</td>
              <td className="text-blue-700">
                {formatReportNumber(data.totalQuantityActual)}
              </td>
              <td>{formatReportNumber(data.totalBalance)}</td>
              <td />
              <td colSpan={6} />
              <td>{formatReportCount(data.koreanTotalDefects)}</td>
              <td>{formatReportCount(data.koreanSupplierDefects)}</td>
              <td>
                {data.totalQuantityActual > 0
                  ? formatReportPercent(data.koreanDefectPercent)
                  : ""}
              </td>
              <td>
                <ResultBadge value={data.koreanLotResult} />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="m-0 text-xs italic text-slate-600">
        Tiêu chuẩn Nội địa Hàn: % lỗi = Tổng số lỗi × 0,5 / Số lượng thực tế; ≤
        50%: ĐẠT, &gt; 50%: KHÔNG ĐẠT.
      </p>
    </div>
  );
}

export default function FabricInspectionReportModal({
  open,
  pkvIds = [],
  initialTemplate = "four_point",
  onClose,
}) {
  const [templateKind, setTemplateKind] = useState(initialTemplate);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const idsKey = (pkvIds || []).join(",");

  const fetchReport = useCallback(async () => {
    const cleanIds = (pkvIds || [])
      .map(Number)
      .filter((id) => Number.isFinite(id) && id > 0);
    if (cleanIds.length === 0) return;

    setLoading(true);
    setError("");
    try {
      const res = await getFabricInspectionReportData(cleanIds);
      if (!res?.success || !res?.data) {
        throw new Error(
          res?.message || "Không lấy được dữ liệu biên bản kiểm vải.",
        );
      }
      setReportData(res.data);
    } catch (err) {
      console.error("Lỗi tải biên bản kiểm vải:", err);
      setError(err?.message || "Không thể tải dữ liệu biên bản kiểm vải.");
      setReportData(null);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  useEffect(() => {
    if (!open) return;
    setTemplateKind(initialTemplate || "four_point");
    void fetchReport();
  }, [open, initialTemplate, fetchReport]);

  const handlePrintPdf = () => {
    if (!reportData) return;
    printFabricInspectionReport(reportData, templateKind);
  };

  const handleExportExcel = (splitSheetsBySlip = false) => {
    if (!reportData) return;
    try {
      exportFabricInspectionToExcel(reportData, templateKind, {
        splitSheetsBySlip,
      });
      showSuccessToast("Đã xuất file Excel biên bản kiểm vải!");
    } catch (err) {
      showErrorToast(err?.message || "Không thể xuất file Excel.");
    }
  };

  const hasMultiSlips =
    Array.isArray(reportData?.individualReports) &&
    reportData.individualReports.length > 1;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closeIcon={null}
      centered
      width="min(1280px, calc(100vw - 16px))"
      styles={{
        content: { overflow: "hidden", padding: 0, borderRadius: 20 },
        body: { padding: 0 },
      }}
    >
      <div className="flex h-[min(92dvh,900px)] flex-col bg-slate-100">
        {/* HEADER: CHỌN MẪU BIÊN BẢN & NÚT IN PDF / XUẤT EXCEL */}
        <header className="shrink-0 border-b border-slate-200 bg-white px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-egmf-primary-soft text-egmf-primary">
                <FileText size={20} strokeWidth={2.3} />
              </span>
              <div className="min-w-0">
                <h2 className="m-0 truncate text-base font-black text-slate-900 sm:text-lg">
                  Biên bản kiểm vải{" "}
                  {reportData?.reportNumber
                    ? `— ${reportData.reportNumber}`
                    : ""}
                </h2>
                <p className="m-0 text-xs font-medium text-slate-500">
                  Chuẩn mẫu Desktop (4 điểm • Chi tiết cuộn • Gộp • Nội địa Hàn)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={loading || !reportData}
                onClick={handlePrintPdf}
                className="inline-flex min-h-10 touch-manipulation items-center gap-1.5 rounded-xl bg-egmf-primary px-3.5 text-xs font-extrabold text-white shadow-egmf-primary-compact transition hover:bg-egmf-primary-strong active:scale-95 disabled:opacity-50 sm:px-4 sm:text-sm"
              >
                <Printer size={16} />
                <span>In / Xuất PDF</span>
              </button>

              <button
                type="button"
                disabled={loading || !reportData}
                onClick={() => handleExportExcel(false)}
                className="inline-flex min-h-10 touch-manipulation items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-emerald-700 active:scale-95 disabled:opacity-50 sm:px-4 sm:text-sm"
              >
                <FileSpreadsheet size={16} />
                <span>
                  {hasMultiSlips ? "Xuất Excel (Gộp)" : "Xuất Excel (.xlsx)"}
                </span>
              </button>

              {hasMultiSlips && (
                <button
                  type="button"
                  disabled={loading || !reportData}
                  onClick={() => handleExportExcel(true)}
                  className="inline-flex min-h-10 touch-manipulation items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100 active:scale-95 disabled:opacity-50"
                >
                  <Layers size={15} />
                  <span>Excel tách sheet</span>
                </button>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={fetchReport}
                title="Tải lại dữ liệu biên bản"
                className="grid size-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-egmf-primary hover:text-egmf-primary disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng biên bản"
                className="grid size-10 place-items-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                <X size={20} strokeWidth={2.4} />
              </button>
            </div>
          </div>

          {/* 4 MẪU BIÊN BẢN GIỐNG DESKTOP */}
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {FABRIC_REPORT_TEMPLATES.map((tpl) => {
              const active = templateKind === tpl.key;
              return (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => setTemplateKind(tpl.key)}
                  className={`shrink-0 touch-manipulation rounded-xl border px-3.5 py-2 text-xs font-extrabold transition sm:text-sm ${
                    active
                      ? "border-slate-900 bg-slate-900 text-white shadow-2xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-egmf-primary hover:bg-white hover:text-egmf-primary"
                  }`}
                >
                  {tpl.fullLabel}
                </button>
              );
            })}
          </div>
        </header>

        {/* BODY: XEM TRƯỚC BIÊN BẢN */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
          {loading ? (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-slate-600">
              <Loader2 size={30} className="animate-spin text-egmf-primary" />
              <p className="m-0 text-sm font-bold">
                Đang tổng hợp dữ liệu biên bản kiểm vải...
              </p>
            </div>
          ) : error ? (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-white px-4 text-center">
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
            <div className="space-y-5">
              {(templateKind === "four_point" ||
                templateKind === "combined") && (
                <FourPointPreview data={reportData} />
              )}
              {(templateKind === "roll_detail" ||
                templateKind === "combined") && (
                <RollDetailPreview data={reportData} />
              )}
              {templateKind === "korean" && (
                <KoreanPreview data={reportData} />
              )}
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
