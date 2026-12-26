export const FABRIC_REPORT_TEMPLATES = [
  {
    key: "four_point",
    label: "Hệ thống 4 điểm",
    subLabel: "Biểu mẫu thường",
    fullLabel: "Biểu mẫu thường - Hệ thống 4 điểm",
    fileSuffix: "4_diem",
  },
  {
    key: "roll_detail",
    label: "Chi tiết cuộn",
    subLabel: "Ma trận 17 lỗi",
    fullLabel: "Biên bản kiểm vải trong cuộn",
    fileSuffix: "chi_tiet_cuon",
  },
  {
    key: "combined",
    label: "Biên bản gộp",
    subLabel: "4 điểm + Cuộn",
    fullLabel: "Biên bản kiểm vải gộp (4 điểm + Chi tiết cuộn)",
    fileSuffix: "gop_4_diem_chi_tiet_cuon",
  },
  {
    key: "korean",
    label: "Nội địa Hàn",
    subLabel: "Korean Domestic",
    fullLabel: "Biểu mẫu nội địa Hàn",
    fileSuffix: "noi_dia_han",
  },
];

export const FABRIC_REPORT_DEFECT_ROWS = [
  { key: "MisdrawMispick", caption: "Misdraw / Mispick / Lỗi sợi" },
  { key: "ColorFly", caption: "Color fly / Lẫn sợi màu" },
  { key: "Holes", caption: "Holes / Lỗ thủng" },
  { key: "NeedleLines", caption: "Needle lines / Đường chân kim" },
  { key: "FabricScratch", caption: "Fabric scratch / Xước vải" },
  { key: "FabricRubbing", caption: "Fabric rubbing / Bóng vải" },
  { key: "Creases", caption: "Creases / Nếp nhăn vải" },
  { key: "PressOff", caption: "Press off / Nếp gãy vải" },
  { key: "Stain", caption: "Stain / Vết bẩn" },
  { key: "Soil", caption: "Soil / Vết bẩn dầu" },
  { key: "ColorShading", caption: "Color shading / Loang màu" },
  { key: "PrintingDefect", caption: "Printing defect / Lỗi in" },
  { key: "OffPattern", caption: "Off pattern / Mất hoa văn" },
  { key: "DefectLines", caption: "Defect lines / Lỗi dọc cây" },
  { key: "Float", caption: "Float / Vải bị phồng rộp" },
  { key: "Splice", caption: "Splice / Vết nối" },
  { key: "Other", caption: "Defect other / Lỗi khác" },
];

export function formatReportDate(isoOrDate) {
  if (!isoOrDate) return "";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatReportNumber(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return "";
  return num.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
}

export function formatReportCount(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num === 0) return "";
  return num.toLocaleString("vi-VN", { maximumFractionDigits: 0 });
}

export function formatReportPercent(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return "";
  return `${num.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`;
}

export function formatBilingualResult(result) {
  if (!result) return "";
  return String(result).toUpperCase() === "FAIL"
    ? "K.ĐẠT / FAIL"
    : "ĐẠT / PASS";
}

export function formatRollWidth(cm, inches) {
  const parts = [];
  if (Number(cm) > 0) {
    parts.push(`${formatReportNumber(cm)} cm`);
  }
  if (Number(inches) > 0) {
    parts.push(`${formatReportNumber(inches)} in`);
  }
  return parts.join(" / ");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function chunkRollsForPages(rolls = [], perPage = 5) {
  if (!Array.isArray(rolls) || rolls.length === 0) {
    return [Array.from({ length: perPage }, () => null)];
  }
  const pages = [];
  for (let i = 0; i < rolls.length; i += perPage) {
    const slice = rolls.slice(i, i + perPage);
    while (slice.length < perPage) slice.push(null);
    pages.push(slice);
  }
  return pages;
}

// ======================= PRINT / SAVE AS PDF ENGINE =======================

function renderHeaderHtml(titleVi, titleEn, reportNumber, metaPairs) {
  const cellsHtml = metaPairs
    .map(
      ([label, val]) => `
        <div class="meta-item">
          <span class="meta-label">${escapeHtml(label)}:</span>
          <span class="meta-val">${escapeHtml(val || "—")}</span>
        </div>`,
    )
    .join("");

  return `
    <div class="doc-header">
      <div class="doc-brand">
        <img src="/brand/bgg-report-logo.jpg" alt="BGG" onerror="this.style.display='none'" />
      </div>
      <div class="doc-titles">
        <h1>${escapeHtml(titleVi)}</h1>
        <h2>${escapeHtml(titleEn)}</h2>
      </div>
      <div class="doc-no">
        <div>Số phiếu / Report No:</div>
        <strong>${escapeHtml(reportNumber || "—")}</strong>
      </div>
    </div>
    <div class="meta-grid">${cellsHtml}</div>
  `;
}

function renderFourPointPrintSection(data) {
  const metaPairs = [
    ["Buyer / Khách hàng", data.buyer],
    ["Received date / Ngày về", formatReportDate(data.receivedDate)],
    ["No of package / Số kiện", data.packageCount || ""],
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

  const rowsHtml = (data.rolls || [])
    .map((r) => {
      const widthText =
        formatRollWidth(r.widthActualCentimeters, r.widthActualInches) ||
        formatRollWidth(r.widthLabelCentimeters, r.widthLabelInches);
      const isFail = r.fourPointResult === "FAIL";
      return `
        <tr>
          <td>${r.sequence}</td>
          <td class="bold">${escapeHtml(r.rollNo)}</td>
          <td>${escapeHtml(r.lot)}</td>
          <td>${escapeHtml(widthText)}</td>
          <td class="num">${formatReportNumber(r.quantityLabel)}</td>
          <td class="num bold">${formatReportNumber(r.quantityActual)}</td>
          <td class="num">${formatReportNumber(r.balance)}</td>
          <td class="num">${formatReportPercent(r.balancePercent)}</td>
          <td>${formatReportCount(r.point1Count)}</td>
          <td>${formatReportCount(r.point2Count)}</td>
          <td>${formatReportCount(r.point3Count)}</td>
          <td>${formatReportCount(r.point4Count)}</td>
          <td class="num bold">${formatReportNumber(r.pointsPer100SquareYards)}</td>
          <td class="bold">${formatReportCount(r.totalPoints)}</td>
          <td class="num">${r.quantityActual > 0 ? formatReportPercent(r.defectPercentFourPoint) : ""}</td>
          <td class="bold ${isFail ? "fail" : "pass"}">${escapeHtml(formatBilingualResult(r.fourPointResult))}</td>
          <td>${escapeHtml(r.fabricWeightText || (r.fabricWeight != null ? formatReportNumber(r.fabricWeight) : ""))}</td>
          <td>${escapeHtml(formatBilingualResult(r.fabricWeightResult))}</td>
          <td>${escapeHtml(r.waterTest)}</td>
          <td class="left">${escapeHtml([r.note, r.handling].filter(Boolean).join(" / "))}</td>
        </tr>`;
    })
    .join("");

  const lotFail = data.fourPointLotResult === "FAIL";

  return `
    <section class="report-page">
      ${renderHeaderHtml(
        "BÁO CÁO KIỂM TRA NGUYÊN LIỆU THEO HỆ THỐNG 4 ĐIỂM",
        "4 POINT SYSTEM FABRIC INSPECTION REPORT",
        data.reportNumber,
        metaPairs,
      )}
      <table class="rpt-table">
        <thead>
          <tr>
            <th>Num<br/>STT</th>
            <th>Roll No<br/>Số cuộn</th>
            <th>LOT</th>
            <th>Width<br/>Khổ (cm/in)</th>
            <th>Q'ty on P/L<br/>SL trên tem</th>
            <th>Actual Q'ty<br/>SL thực tế</th>
            <th>Balance<br/>Cân đối</th>
            <th>% Balance<br/>% Cân đối</th>
            <th>1 pt<br/>1"-3"</th>
            <th>2 pts<br/>3"-6"</th>
            <th>3 pts<br/>6"-9"</th>
            <th>4 pts<br/>&gt;9"</th>
            <th>Penalty pts<br/>Điểm/100Y²</th>
            <th>Total pts<br/>Tổng điểm</th>
            <th>% Defect<br/>% lỗi</th>
            <th>Pass / Fail<br/>Đạt / K.đạt</th>
            <th>Weight<br/>Trọng lượng</th>
            <th>Weight<br/>Pass/Fail</th>
            <th>Water test<br/>Thử nước</th>
            <th>Defect remark<br/>Mẫu lỗi / xử lý</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || `<tr><td colspan="20">Chưa có dữ liệu cây vải</td></tr>`}
          <tr class="total-row">
            <td colspan="4">TỔNG / TOTAL</td>
            <td class="num">${formatReportNumber(data.totalQuantityLabel)}</td>
            <td class="num">${formatReportNumber(data.totalQuantityActual)}</td>
            <td class="num">${formatReportNumber(data.totalBalance)}</td>
            <td class="num">${data.totalQuantityLabel ? formatReportPercent(data.totalBalancePercent) : ""}</td>
            <td>${formatReportCount(data.totalPoint1)}</td>
            <td>${formatReportCount(data.totalPoint2)}</td>
            <td>${formatReportCount(data.totalPoint3)}</td>
            <td>${formatReportCount(data.totalPoint4)}</td>
            <td class="num">${formatReportNumber(data.averagePointsPer100SquareYards)}</td>
            <td>${formatReportCount(data.totalPoints)}</td>
            <td class="num">${data.totalQuantityActual > 0 ? formatReportPercent(data.fourPointDefectPercent) : ""}</td>
            <td class="${lotFail ? "fail" : "pass"}">${escapeHtml(formatBilingualResult(data.fourPointLotResult))}</td>
            <td colspan="4"></td>
          </tr>
        </tbody>
      </table>

      <div class="lot-bar">
        <div class="lot-rule">
          <div><em>Lưu ý / Rule:</em> 1 điểm: 1–3 inch; 2 điểm: &gt;3–6 inch; 3 điểm: &gt;6–9 inch; 4 điểm: &gt;9 inch. Cây ĐẠT khi điểm/100Y² ≤ 25.</div>
          <div><strong>Comment / Nhận xét:</strong> ${escapeHtml(data.comments || "—")}</div>
        </div>
        <div class="lot-summary">
          <div class="lot-res">ĐÁNH GIÁ LOT / LOT RESULT: <span class="${lotFail ? "fail" : "pass"}">${escapeHtml(formatBilingualResult(data.fourPointLotResult) || "—")}</span></div>
          <div>Tổng điểm bình quân 100Y² = <strong>${formatReportNumber(data.averagePointsPer100SquareYards)}</strong> &nbsp;|&nbsp; 100M² = <strong>${formatReportNumber(data.averagePointsPer100SquareMeters)}</strong></div>
        </div>
      </div>

      <div class="sig-grid">
        <div><strong>ĐẠI DIỆN KHÁCH HÀNG</strong><br/><span>Customer</span></div>
        <div><strong>QLĐH - PKH TT</strong><br/><span>Merchandising / Plan</span></div>
        <div><strong>QA / PHÒNG QA</strong><br/><span>Quality Assurance</span></div>
        <div><span>Ngày ..... tháng ..... năm .....</span><br/><strong>NHÂN VIÊN KIỂM TRA</strong><br/><span class="sig-name">${escapeHtml(data.inspector || "")}</span></div>
      </div>
    </section>
  `;
}

function renderKoreanPrintSection(data) {
  const metaPairs = [
    ["No of package / Số kiện", data.packageCount || ""],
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

  const rolls = data.rolls || [];
  const rowsHtml = rolls
    .map((r) => {
      const isFail = r.koreanResult === "FAIL";
      return `
        <tr>
          <td>${r.sequence}</td>
          <td class="bold">${escapeHtml(r.rollNo)}</td>
          <td>${escapeHtml(r.lot)}</td>
          <td>${r.widthLabel ? formatReportNumber(r.widthLabel) : ""}</td>
          <td>${r.widthActual ? formatReportNumber(r.widthActual) : ""}</td>
          <td class="num">${formatReportNumber(r.quantityLabel)}</td>
          <td></td>
          <td class="num bold">${formatReportNumber(r.quantityActual)}</td>
          <td class="num">${formatReportNumber(r.balance)}</td>
          <td class="num">${formatReportPercent(r.balancePercent)}</td>
          <td>${formatReportCount(r.holeCount)}</td>
          <td>${formatReportCount(r.colorShadingCount)}</td>
          <td>${formatReportCount(r.stainCount)}</td>
          <td>${formatReportCount(r.dirtyCount)}</td>
          <td>${formatReportCount(r.coarseYarnCount)}</td>
          <td>${formatReportCount(r.otherDefectCount)}</td>
          <td class="bold">${formatReportCount(r.koreanTotalDefectCount)}</td>
          <td>${formatReportCount(r.supplierDefectCount)}</td>
          <td class="num">${r.quantityActual > 0 ? formatReportPercent(r.koreanDefectPercent) : ""}</td>
          <td class="bold ${isFail ? "fail" : "pass"}">${escapeHtml(formatBilingualResult(r.koreanResult))}</td>
        </tr>`;
    })
    .join("");

  const sumBy = (fn) => rolls.reduce((s, r) => s + (fn(r) || 0), 0);
  const lotFail = data.koreanLotResult === "FAIL";

  return `
    <section class="report-page">
      ${renderHeaderHtml(
        "FABRIC INSPECTION REPORT",
        "BÁO CÁO KIỂM TRA VẢI - NỘI ĐỊA HÀN",
        data.reportNumber,
        metaPairs,
      )}
      <table class="rpt-table">
        <thead>
          <tr>
            <th>No<br/>(STT)</th>
            <th>Roll No<br/>(Số cuộn)</th>
            <th>LOT</th>
            <th>Width List<br/>Khổ tem</th>
            <th>Width actual<br/>Khổ thực tế</th>
            <th>Q'ty NET<br/>SL tem</th>
            <th>GROSS<br/>Bù lỗi</th>
            <th>Q'ty actual<br/>SL thực tế</th>
            <th>Balance<br/>(+/-)</th>
            <th>% Balance<br/>(% +/-)</th>
            <th>Hole<br/>Thủng, rách</th>
            <th>Color shading<br/>Loang màu</th>
            <th>Stain<br/>Vết bóng/ố</th>
            <th>Dirty<br/>Bẩn</th>
            <th>Coarse yarn<br/>Lỗi sợi</th>
            <th>Other defect<br/>Lỗi khác</th>
            <th>Total<br/>Tổng lỗi</th>
            <th>Lỗi CTY vải</th>
            <th>% Defect<br/>% lỗi</th>
            <th>Pass / Fail<br/>Đạt / K.đạt</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || `<tr><td colspan="20">Chưa có dữ liệu cây vải</td></tr>`}
          <tr class="total-row">
            <td colspan="5">TỔNG / TOTAL</td>
            <td class="num">${formatReportNumber(data.totalQuantityLabel)}</td>
            <td></td>
            <td class="num">${formatReportNumber(data.totalQuantityActual)}</td>
            <td class="num">${formatReportNumber(data.totalBalance)}</td>
            <td></td>
            <td>${formatReportCount(sumBy((r) => r.holeCount))}</td>
            <td>${formatReportCount(sumBy((r) => r.colorShadingCount))}</td>
            <td>${formatReportCount(sumBy((r) => r.stainCount))}</td>
            <td>${formatReportCount(sumBy((r) => r.dirtyCount))}</td>
            <td>${formatReportCount(sumBy((r) => r.coarseYarnCount))}</td>
            <td>${formatReportCount(sumBy((r) => r.otherDefectCount))}</td>
            <td>${formatReportCount(data.koreanTotalDefects)}</td>
            <td>${formatReportCount(data.koreanSupplierDefects)}</td>
            <td class="num">${data.totalQuantityActual > 0 ? formatReportPercent(data.koreanDefectPercent) : ""}</td>
            <td class="${lotFail ? "fail" : "pass"}">${escapeHtml(formatBilingualResult(data.koreanLotResult))}</td>
          </tr>
        </tbody>
      </table>

      <div class="lot-bar">
        <div class="lot-rule">
          <div><strong>Ghi chú / Notes:</strong> ${escapeHtml(data.comments || "—")}</div>
          <div><em>Tiêu chuẩn:</em> % lỗi = Tổng số lỗi × 0,5 / Số lượng thực tế; ≤ 50%: ĐẠT, &gt; 50%: KHÔNG ĐẠT. Độ ẩm tiêu chuẩn: ≤ ${data.moistureStandard || 5}%.</div>
        </div>
      </div>

      <div class="sig-grid">
        <div><strong>KHÁCH HÀNG</strong><br/><span>Customer</span></div>
        <div><strong>QLĐH - PKH TT</strong></div>
        <div><strong>QA</strong></div>
        <div><span>Ngày ..... tháng ..... năm .....</span><br/><strong>NGƯỜI KIỂM / Inspector</strong><br/><span class="sig-name">${escapeHtml(data.inspector || "")}</span></div>
      </div>
    </section>
  `;
}

function renderRollDetailPrintSections(data) {
  const pages = chunkRollsForPages(data.rolls || [], 5);
  const distinctLots = Array.from(
    new Set((data.rolls || []).map((r) => r.lot).filter(Boolean)),
  ).join(" / ");

  const metaPairs = [
    ["Fabric type / Loại vải", data.fabricType],
    ["Style / Buyer", [data.style, data.buyer].filter(Boolean).join(" / ")],
    ["Dye lot / Lô", distinctLots],
    ["Fabric item / Thành phần", data.item],
    ["Received date / Ngày về", formatReportDate(data.receivedDate)],
    ["Roll total / Tổng số cuộn", data.packageCount || ""],
    ["Color / Màu", data.color],
    ["Standard moisture / T.c độ ẩm", `≤ ${data.moistureStandard || 5}%`],
    [
      "Inspection date / Tổng SL KT",
      [formatReportDate(data.inspectionDate), data.inspectedQuantityText]
        .filter(Boolean)
        .join(" / "),
    ],
  ];

  const lotFail = data.fourPointLotResult === "FAIL";

  return pages
    .map((pageRolls, pageIdx) => {
      const renderSpanRow = (label, getter, bold = false) => `
        <tr>
          <td class="left bold">${escapeHtml(label)}</td>
          ${pageRolls
            .map(
              (r) =>
                `<td colspan="5" class="${bold ? "bold" : ""}">${escapeHtml(r ? getter(r) : "")}</td>`,
            )
            .join("")}
        </tr>`;

      const defectRowsHtml = FABRIC_REPORT_DEFECT_ROWS.map((def) => {
        const cols = pageRolls
          .map((r) => {
            const b = r?.defectsByKey?.[def.key];
            return `
              <td>${formatReportCount(b?.p1)}</td>
              <td>${formatReportCount(b?.p2)}</td>
              <td>${formatReportCount(b?.p3)}</td>
              <td>${formatReportCount(b?.p4)}</td>
              <td class="bold">${formatReportCount(b?.totalPoints)}</td>
            `;
          })
          .join("");
        return `<tr><td class="left">${escapeHtml(def.caption)}</td>${cols}</tr>`;
      }).join("");

      const totalPtCols = pageRolls
        .map(
          (r) => `
            <td class="bold">${formatReportCount(r?.point1Count)}</td>
            <td class="bold">${formatReportCount(r?.point2Count)}</td>
            <td class="bold">${formatReportCount(r?.point3Count)}</td>
            <td class="bold">${formatReportCount(r?.point4Count)}</td>
            <td class="bold">${formatReportCount(r?.totalPoints)}</td>
          `,
        )
        .join("");

      const isLastPage = pageIdx === pages.length - 1;

      return `
        <section class="report-page">
          ${renderHeaderHtml(
            "BIÊN BẢN KIỂM VẢI TRONG CUỘN",
            "FABRIC INSPECTION ROLL REPORT",
            `${data.reportNumber || "—"} (${pageIdx + 1}/${pages.length})`,
            metaPairs,
          )}
          <table class="rpt-table matrix-table">
            <tbody>
              ${renderSpanRow("Dye Lot # / Lot số", (r) => r.lot, true)}
              ${renderSpanRow("Roll # / Cuộn số", (r) => r.rollNo, true)}
              ${renderSpanRow("Length on B/L / Dài trên bill", (r) => formatReportNumber(r.quantityLabel))}
              ${renderSpanRow("Actual length / Dài thực tế", (r) => formatReportNumber(r.quantityActual))}
              ${renderSpanRow("Width on bill / Rộng theo bill", (r) => formatRollWidth(r.widthLabelCentimeters, r.widthLabelInches))}
              ${renderSpanRow("Actual width / Rộng thực tế", (r) => formatRollWidth(r.widthActualCentimeters, r.widthActualInches))}
              <tr class="subhead-row">
                <td class="left bold">Defects / Các loại lỗi</td>
                ${pageRolls
                  .map(
                    () =>
                      `<td>1</td><td>2</td><td>3</td><td>4</td><td>Total</td>`,
                  )
                  .join("")}
              </tr>
              ${defectRowsHtml}
              <tr class="total-row">
                <td class="left">Total points / Tổng số điểm</td>
                ${totalPtCols}
              </tr>
              ${renderSpanRow("Total points / 100 yard²", (r) => formatReportNumber(r.pointsPer100SquareYards), true)}
              ${renderSpanRow("Handfeel / Độ mềm vải", (r) => r.handfeel)}
              ${renderSpanRow("Shading / Lệch màu", (r) => r.shading)}
              ${renderSpanRow("Actual moisture / Độ ẩm thực tế", (r) => (r.moisture != null ? `${formatReportNumber(r.moisture)}% ${r.moistureResult || ""}`.trim() : ""))}
              ${renderSpanRow("ISP result per roll / Kết quả cuộn", (r) => formatBilingualResult(r.fourPointResult), true)}
            </tbody>
          </table>

          ${
            isLastPage
              ? `
            <table class="rpt-table" style="margin-top:6px">
              <tbody>
                <tr>
                  <td class="left bold">ISP result per lot / Kết quả kiểm tra lot</td>
                  <td class="bold">Điểm TB / Cost: ${formatReportNumber(data.averagePointsPer100SquareYards)}</td>
                  <td class="bold ${lotFail ? "fail" : "pass"}">${escapeHtml(formatBilingualResult(data.fourPointLotResult))}</td>
                  <td><em>Chuẩn / Limit: ≤ 25 điểm</em></td>
                </tr>
                <tr>
                  <td class="left bold">Total defect / Tổng lỗi: ${data.totalDefectCount || 0}</td>
                  <td class="bold">% lỗi: ${data.totalQuantityActual > 0 ? formatReportPercent(data.fourPointDefectPercent) : "—"}</td>
                  <td>Tổng SL kiểm: ${escapeHtml(data.inspectedQuantityText || "0")} ${escapeHtml(data.unit || "")}</td>
                  <td class="left">Ghi chú: ${escapeHtml(data.comments || "—")}</td>
                </tr>
              </tbody>
            </table>
            <div class="lot-bar" style="margin-top:6px">
              <div class="lot-rule">
                <em>Công thức: Tổng điểm/100Y² = Tổng điểm × 36 × 100 / (Dài thực tế × Rộng thực tế inch). Kết quả cuộn và lot: ≤ 25 ĐẠT, &gt; 25 KHÔNG ĐẠT.</em>
              </div>
              <div style="text-align:center;min-width:220px">
                <div>Ngày ..... tháng ..... năm .....</div>
                <strong>INSPECTOR / NGƯỜI KIỂM</strong>
                <div class="sig-name">${escapeHtml(data.inspector || "")}</div>
              </div>
            </div>
          `
              : ""
          }
        </section>
      `;
    })
    .join("");
}

export function printFabricInspectionReport(
  reportData,
  templateKind = "four_point",
) {
  if (!reportData) return;

  let bodySections = "";
  if (templateKind === "combined") {
    bodySections =
      renderFourPointPrintSection(reportData) +
      renderRollDetailPrintSections(reportData);
  } else if (templateKind === "roll_detail") {
    bodySections = renderRollDetailPrintSections(reportData);
  } else if (templateKind === "korean") {
    bodySections = renderKoreanPrintSection(reportData);
  } else {
    bodySections = renderFourPointPrintSection(reportData);
  }

  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Biên bản kiểm vải - ${escapeHtml(reportData.reportNumber || "")}</title>
  <style>
    @page { size: A4 landscape; margin: 7mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: Arial, "Segoe UI", sans-serif;
      font-size: 9.5px;
      color: #0f172a;
      background: #fff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .report-page {
      page-break-after: always;
      padding-bottom: 4px;
    }
    .report-page:last-child {
      page-break-after: auto;
    }
    .doc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1.5px solid #0f172a;
      padding-bottom: 5px;
      margin-bottom: 6px;
    }
    .doc-brand {
      display: flex;
      align-items: center;
      min-width: 96px;
    }
    .doc-brand img {
      height: 46px;
      width: auto;
      object-fit: contain;
    }
    .doc-titles {
      text-align: center;
      flex: 1;
    }
    .doc-titles h1 {
      margin: 0;
      font-size: 13.5px;
      font-weight: 800;
      letter-spacing: 0.02em;
    }
    .doc-titles h2 {
      margin: 2px 0 0;
      font-size: 10.5px;
      font-weight: 700;
      color: #334155;
    }
    .doc-no {
      min-width: 140px;
      text-align: right;
      font-size: 9.5px;
    }
    .doc-no strong {
      font-size: 11.5px;
      color: #1d4ed8;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 3px 12px;
      border: 1px solid #334155;
      padding: 5px 8px;
      margin-bottom: 6px;
      background: #f8fafc;
    }
    .meta-item {
      display: flex;
      gap: 4px;
      font-size: 9px;
      line-height: 1.35;
      overflow: hidden;
    }
    .meta-label {
      font-weight: 700;
      color: #334155;
      white-space: nowrap;
    }
    .meta-val {
      font-weight: 700;
      color: #0f172a;
    }
    .rpt-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: auto;
    }
    .rpt-table th,
    .rpt-table td {
      border: 1px solid #1e293b;
      padding: 2.5px 3.5px;
      text-align: center;
      vertical-align: middle;
      font-size: 8.5px;
      line-height: 1.25;
    }
    .rpt-table th {
      background: #e2e8f0;
      font-weight: 800;
    }
    .matrix-table td {
      padding: 1.8px 2.5px;
      font-size: 8px;
    }
    .matrix-table td.left {
      width: 175px;
    }
    .subhead-row td {
      background: #e2e8f0;
      font-weight: 800;
    }
    .total-row td {
      background: #f1f5f9;
      font-weight: 800;
    }
    .left { text-align: left !important; }
    .num { font-variant-numeric: tabular-nums; }
    .bold { font-weight: 700; }
    .pass { color: #047857; font-weight: 800; }
    .fail { color: #be123c; font-weight: 800; }
    .lot-bar {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-top: 6px;
      font-size: 9px;
    }
    .lot-rule {
      flex: 1;
      line-height: 1.45;
    }
    .lot-summary {
      border: 1px solid #1e293b;
      padding: 4px 10px;
      background: #f8fafc;
      text-align: right;
      white-space: nowrap;
    }
    .lot-res {
      font-weight: 800;
      font-size: 10px;
      margin-bottom: 2px;
    }
    .sig-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-top: 10px;
      text-align: center;
      font-size: 9px;
    }
    .sig-name {
      display: inline-block;
      margin-top: 26px;
      font-weight: 700;
    }
  </style>
</head>
<body>
  ${bodySections}
</body>
</html>`;

  const existingFrame = document.getElementById("egmf-fabric-report-print-frame");
  if (existingFrame) {
    existingFrame.remove();
  }

  const iframe = document.createElement("iframe");
  iframe.id = "egmf-fabric-report-print-frame";
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;
  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (err) {
      console.error("Không thể mở hộp thoại in:", err);
    }
  };

  window.setTimeout(triggerPrint, 280);
}
