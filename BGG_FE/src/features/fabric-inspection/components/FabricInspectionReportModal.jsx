import { useCallback, useEffect, useState } from "react";
import { Modal } from "antd";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Printer,
  RefreshCw,
  X,
} from "lucide-react";

import { getFabricInspectionReportData } from "../api/fabric-inspections.api";
import {
  chunkRollsForPages,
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

function ResultBadge({ value }) {
  if (!value) return <span className="text-slate-400">—</span>;
  const isFail = String(value).toUpperCase() === "FAIL";
  return (
    <span
      className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap ${
        isFail
          ? "border-rose-200 bg-rose-50 text-rose-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-700"
      }`}
    >
      {formatBilingualResult(value)}
    </span>
  );
}

function DocumentSheetHeader({ titleVi, titleEn, reportNo, metaItems }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-900 pb-3">
        <div className="flex items-center">
          <img
            src="/brand/bgg-report-logo.jpg"
            alt="BGG"
            className="h-12 w-auto object-contain sm:h-14"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

        <div className="flex-1 text-center">
          <h3 className="m-0 text-sm font-black uppercase tracking-wide text-slate-950 sm:text-base">
            {titleVi}
          </h3>
          <p className="m-0 mt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
            {titleEn}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-right text-xs">
          <span className="block text-[10px] font-semibold uppercase text-slate-500">
            Số phiếu / Report No
          </span>
          <strong className="font-mono text-sm font-black text-egmf-primary">
            {reportNo || "—"}
          </strong>
        </div>
      </div>

      <dl className="m-0 grid grid-cols-1 gap-x-5 gap-y-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
        {metaItems.map(([label, val]) => (
          <div key={label} className="flex items-baseline gap-1.5 min-w-0">
            <dt className="shrink-0 font-semibold text-slate-500">{label}:</dt>
            <dd className="m-0 truncate font-extrabold text-slate-900">
              {val || "—"}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function DocumentSignatureRow({ inspector, labels }) {
  const cols = labels || [
    { top: "ĐẠI DIỆN KHÁCH HÀNG", sub: "Customer" },
    { top: "QLĐH - PKH TT", sub: "Merchandising / Plan" },
    { top: "QA / PHÒNG QA", sub: "Quality Assurance" },
    {
      top: "NHÂN VIÊN KIỂM TRA",
      sub: "Ngày ..... tháng ..... năm .....",
      name: inspector,
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-4 border-t border-dashed border-slate-200 pt-4 text-center text-xs sm:grid-cols-4">
      {cols.map((col) => (
        <div key={col.top} className="flex flex-col items-center">
          <span className="font-extrabold text-slate-900">{col.top}</span>
          <span className="mt-0.5 text-[11px] italic text-slate-500">
            {col.sub}
          </span>
          <div className="h-10" />
          <span className="font-bold text-slate-700">{col.name || ""}</span>
        </div>
      ))}
    </div>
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
    <article className="space-y-4 rounded-2xl border border-slate-300/90 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.08)] sm:p-6">
      <DocumentSheetHeader
        titleVi="BÁO CÁO KIỂM TRA NGUYÊN LIỆU THEO HỆ THỐNG 4 ĐIỂM"
        titleEn="4 POINT SYSTEM FABRIC INSPECTION REPORT"
        reportNo={data.reportNumber}
        metaItems={metaItems}
      />

      <div className="overflow-x-auto rounded-xl border border-slate-300">
        <table className="w-full min-w-[1120px] border-collapse text-center text-xs">
          <thead className="bg-slate-100 text-[11px] font-extrabold text-slate-800">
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
                    {r.fabricWeightText
                      ? r.fabricWeightText
                      : r.fabricWeight != null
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

      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:flex-row sm:items-center">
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
        <div className="shrink-0 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-right shadow-2xs">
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

      <DocumentSignatureRow inspector={data.inspector} />
    </article>
  );
}

function RollDetailPreview({ data }) {
  const pages = chunkRollsForPages(data.rolls || [], 5);
  const distinctLots = Array.from(
    new Set((data.rolls || []).map((r) => r.lot).filter(Boolean)),
  ).join(" / ");

  const metaItems = [
    ["Fabric type / Loại vải", data.fabricType],
    ["Style / Buyer", [data.style, data.buyer].filter(Boolean).join(" / ")],
    ["Dye lot / Lô", distinctLots],
    ["Fabric item / Thành phần", data.item],
    ["Received date / Ngày về", formatReportDate(data.receivedDate)],
    ["Roll total / Tổng số cuộn", data.packageCount || "—"],
    ["Color / Màu", data.color],
    ["Standard moisture / T.c độ ẩm", `≤ ${data.moistureStandard || 5}%`],
    [
      "Inspection date / Tổng SL KT",
      [formatReportDate(data.inspectionDate), data.inspectedQuantityText]
        .filter(Boolean)
        .join(" / "),
    ],
  ];

  return (
    <div className="space-y-5">
      {pages.map((pageRolls, pageIdx) => {
        const isLast = pageIdx === pages.length - 1;
        return (
          <article
            key={pageIdx}
            className="space-y-4 rounded-2xl border border-slate-300/90 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.08)] sm:p-6"
          >
            <DocumentSheetHeader
              titleVi="BIÊN BẢN KIỂM VẢI TRONG CUỘN"
              titleEn="FABRIC INSPECTION ROLL REPORT"
              reportNo={`${data.reportNumber || "—"} (${pageIdx + 1}/${pages.length})`}
              metaItems={metaItems}
            />

            <div className="overflow-x-auto rounded-xl border border-slate-300">
              <table className="w-full min-w-[1040px] border-collapse text-center text-xs">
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
                      <td
                        key={i}
                        colSpan={5}
                        className="font-bold text-blue-700"
                      >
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

                  <tr className="bg-slate-200/80 font-extrabold text-slate-800">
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

            {isLast && (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:flex-row sm:items-center">
                <div className="space-y-1 text-slate-600">
                  <div className="flex flex-wrap items-center gap-2 font-extrabold text-slate-900">
                    <span>Kết quả Lot:</span>
                    <ResultBadge value={data.fourPointLotResult} />
                    <span>•</span>
                    <span>
                      Điểm TB 100Y²:{" "}
                      {formatReportNumber(data.averagePointsPer100SquareYards)}
                    </span>
                    <span>•</span>
                    <span>Tổng lỗi: {data.totalDefectCount || 0}</span>
                  </div>
                  <p className="m-0 italic">
                    Công thức: Tổng điểm/100Y² = Tổng điểm × 36 × 100 / (Dài
                    thực tế × Rộng thực tế inch). Chuẩn ≤ 25 ĐẠT.
                  </p>
                </div>
                <div className="shrink-0 text-center">
                  <span className="block text-[11px] italic text-slate-500">
                    Ngày ..... tháng ..... năm .....
                  </span>
                  <span className="block font-extrabold text-slate-900">
                    INSPECTOR / NGƯỜI KIỂM
                  </span>
                  <span className="mt-3 block font-bold text-slate-700">
                    {data.inspector || ""}
                  </span>
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

function KoreanPreview({ data }) {
  const rolls = data.rolls || [];
  const sumBy = (fn) => rolls.reduce((s, r) => s + (fn(r) || 0), 0);

  const metaItems = [
    ["No of package / Số kiện", data.packageCount || "—"],
    ["Buyer / Khách hàng", data.buyer],
    ["Color / Màu", data.color],
    ["Received date / Ngày về", formatReportDate(data.receivedDate)],
    ["Style / Mã hàng", data.style],
    ["Item #", data.item],
    ["Supplier / Nhà cung cấp", data.supplier],
    ["Inspection date / Ngày kiểm", formatReportDate(data.inspectionDate)],
    ["Inspector / Người kiểm", data.inspector],
    ["Received qty / SL nhận", data.receivedQuantityText],
    ["Inspected qty / SL kiểm", data.inspectedQuantityText],
    [
      "PO / Invoice - UOM",
      [data.purchaseOrder, data.unit].filter(Boolean).join(" - "),
    ],
  ];

  return (
    <article className="space-y-4 rounded-2xl border border-slate-300/90 bg-white p-4 shadow-[0_8px_28px_rgba(15,23,42,0.08)] sm:p-6">
      <DocumentSheetHeader
        titleVi="BÁO CÁO KIỂM TRA VẢI — NỘI ĐỊA HÀN"
        titleEn="FABRIC INSPECTION REPORT (KOREAN DOMESTIC)"
        reportNo={data.reportNumber}
        metaItems={metaItems}
      />

      <div className="overflow-x-auto rounded-xl border border-slate-300">
        <table className="w-full min-w-[1100px] border-collapse text-center text-xs">
          <thead className="bg-slate-100 text-[11px] font-extrabold text-slate-800">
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
            {rolls.length === 0 ? (
              <tr>
                <td colSpan={19} className="py-6 text-slate-500">
                  Phiếu kiểm này chưa có cây vải nào.
                </td>
              </tr>
            ) : (
              rolls.map((r) => (
                <tr key={r.ctId || r.sequence} className="hover:bg-blue-50/40">
                  <td>{r.sequence}</td>
                  <td className="font-mono font-extrabold">{r.rollNo}</td>
                  <td>{r.lot}</td>
                  <td>{r.widthLabel ? formatReportNumber(r.widthLabel) : ""}</td>
                  <td>
                    {r.widthActual ? formatReportNumber(r.widthActual) : ""}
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
                  <td className="tabular-nums">
                    {r.quantityActual > 0
                      ? formatReportPercent(r.koreanDefectPercent)
                      : ""}
                  </td>
                  <td>
                    <ResultBadge value={r.koreanResult} />
                  </td>
                </tr>
              ))
            )}
            <tr className="bg-slate-100 font-extrabold text-slate-900">
              <td colSpan={5}>TỔNG / TOTAL</td>
              <td className="tabular-nums">
                {formatReportNumber(data.totalQuantityLabel)}
              </td>
              <td className="tabular-nums text-blue-700">
                {formatReportNumber(data.totalQuantityActual)}
              </td>
              <td className="tabular-nums">
                {formatReportNumber(data.totalBalance)}
              </td>
              <td />
              <td>{formatReportCount(sumBy((r) => r.holeCount))}</td>
              <td>{formatReportCount(sumBy((r) => r.colorShadingCount))}</td>
              <td>{formatReportCount(sumBy((r) => r.stainCount))}</td>
              <td>{formatReportCount(sumBy((r) => r.dirtyCount))}</td>
              <td>{formatReportCount(sumBy((r) => r.coarseYarnCount))}</td>
              <td>{formatReportCount(sumBy((r) => r.otherDefectCount))}</td>
              <td>{formatReportCount(data.koreanTotalDefects)}</td>
              <td>{formatReportCount(data.koreanSupplierDefects)}</td>
              <td className="tabular-nums">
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

      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
        <p className="m-0">
          <strong>Ghi chú / Notes:</strong> {data.comments || "—"}
        </p>
        <p className="m-0 mt-1 italic">
          <strong>Tiêu chuẩn Nội địa Hàn:</strong> % lỗi = Tổng số lỗi × 0,5 /
          Số lượng thực tế; ≤ 50%: ĐẠT, &gt; 50%: KHÔNG ĐẠT. Độ ẩm tiêu chuẩn: ≤{" "}
          {data.moistureStandard || 5}%.
        </p>
      </div>

      <DocumentSignatureRow
        inspector={data.inspector}
        labels={[
          { top: "KHÁCH HÀNG", sub: "Customer" },
          { top: "QLĐH - PKH TT", sub: "Merchandising / Plan" },
          { top: "QA", sub: "Quality Assurance" },
          {
            top: "NGƯỜI KIỂM / Inspector",
            sub: "Ngày ..... tháng ..... năm .....",
            name: data.inspector,
          },
        ]}
      />
    </article>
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
        {/* TOP HEADER GỌN GÀNG, CHUYÊN NGHIỆP */}
        <header className="shrink-0 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-egmf-primary-soft text-egmf-primary">
                <FileText size={20} strokeWidth={2.3} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="m-0 truncate text-base font-black text-slate-900 sm:text-lg">
                    Biên bản kiểm vải
                  </h2>
                  {reportData?.reportNumber && (
                    <span className="rounded-lg bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-extrabold text-egmf-primary border border-blue-200">
                      {reportData.reportNumber}
                    </span>
                  )}
                  {reportData && (
                    <span className="hidden rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 sm:inline-block">
                      {reportData.rolls?.length || 0} cuộn •{" "}
                      {reportData.totalPoints || 0} điểm
                    </span>
                  )}
                </div>
                <p className="m-0 mt-0.5 text-xs font-medium text-slate-500">
                  Xem trước bản in chuẩn Desktop — chọn mẫu biên bản bên dưới và
                  nhấn In / Xuất PDF
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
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

          {/* 4 MẪU BIÊN BẢN VỪA KHÍT 100% KHUNG NGANG (KHÔNG TRÀN, KHÔNG CẮT CHỮ) */}
          <div
            role="tablist"
            aria-label="Chọn mẫu biên bản kiểm vải"
            className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-slate-100/90 p-1.5 sm:grid-cols-4"
          >
            {FABRIC_REPORT_TEMPLATES.map((tpl) => {
              const active = templateKind === tpl.key;
              return (
                <button
                  key={tpl.key}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setTemplateKind(tpl.key)}
                  className={`flex min-h-[46px] touch-manipulation flex-col items-center justify-center rounded-xl px-2.5 py-1.5 text-center transition active:scale-[0.98] ${
                    active
                      ? "bg-white text-egmf-primary shadow-sm ring-1 ring-egmf-primary/25"
                      : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-extrabold leading-tight sm:text-[13px]">
                    {active && (
                      <CheckCircle2
                        size={14}
                        className="shrink-0 text-egmf-primary"
                      />
                    )}
                    <span className="truncate">{tpl.label}</span>
                  </span>
                  <span
                    className={`mt-0.5 text-[10px] font-semibold leading-none ${
                      active ? "text-egmf-primary/80" : "text-slate-400"
                    }`}
                  >
                    {tpl.subLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </header>

        {/* DOCUMENT CANVAS */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
          {loading ? (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-xs">
              <Loader2 size={30} className="animate-spin text-egmf-primary" />
              <p className="m-0 text-sm font-bold">
                Đang tổng hợp dữ liệu biên bản kiểm vải...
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
            <div className="mx-auto max-w-[1220px] space-y-5">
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

        {/* FOOTER GỌN GÀNG */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-2.5 sm:px-6">
          <p className="m-0 hidden text-xs font-medium text-slate-500 sm:block">
            Mẹo: Trong hộp thoại In, chọn <strong>Lưu dưới dạng PDF</strong>{" "}
            (khổ ngang) để xuất biên bản PDF chuẩn nét.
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
