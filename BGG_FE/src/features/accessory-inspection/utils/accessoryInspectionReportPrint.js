export function formatAccessoryDate(isoOrDate) {
  if (!isoOrDate) return "";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatAccessoryNumber(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return "";
  return num.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
}

export function formatAccessoryPercent(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return "";
  return `${num.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function printAccessoryInspectionReport(
  reportData,
  options = {},
) {
  if (!reportData) return;

  const {
    ketLuanBGG = "",
    yKienKhachHang = "",
    tenQA = "",
    nguoiLap = reportData.nguoiLap || "",
    sampleImages = [],
    ngayLap = reportData.ngayLap || new Date().toISOString(),
  } = options;

  const lapDate = new Date(ngayLap);
  const dayStr = Number.isNaN(lapDate.getTime())
    ? "....."
    : String(lapDate.getDate()).padStart(2, "0");
  const monthStr = Number.isNaN(lapDate.getTime())
    ? "....."
    : String(lapDate.getMonth() + 1).padStart(2, "0");
  const yearStr = Number.isNaN(lapDate.getTime())
    ? "......"
    : String(lapDate.getFullYear());

  const metaPairs = [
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
    ["Người lập (Inspector)", nguoiLap],
  ];

  const metaHtml = metaPairs
    .map(
      ([label, val]) => `
        <div class="meta-item">
          <span class="meta-label">${escapeHtml(label)}:</span>
          <span class="meta-val">${escapeHtml(val || "—")}</span>
        </div>`,
    )
    .join("");

  const rows = reportData.rows || [];
  // Đảm bảo có tối thiểu 4 dòng trong bảng để nhìn cân đối trên tờ A4 ngang
  const minDisplayRows = Math.max(rows.length, 4);
  const rowsHtml = Array.from({ length: minDisplayRows }, (_, idx) => {
    const r = rows[idx];
    if (!r) {
      return `
        <tr class="empty-row">
          <td>${idx + 1}</td>
          <td></td><td></td><td></td><td></td><td></td><td></td>
          <td></td><td></td><td></td><td></td><td></td><td></td><td></td>
        </tr>`;
    }
    const isPass = r.result === "PASS";
    const isFail = r.result === "FAIL";
    const noteHtml = escapeHtml(r.defectNote || "").replace(/\n/g, "<br/>");
    return `
      <tr>
        <td>${r.stt}</td>
        <td class="bold">${escapeHtml(r.maHang)}</td>
        <td class="left">${escapeHtml(r.tenVatTu)}</td>
        <td>${escapeHtml(r.dvt)}</td>
        <td>${escapeHtml(r.soCT)}</td>
        <td>${escapeHtml(r.mau)}</td>
        <td>${escapeHtml(r.coQuyCach)}</td>
        <td class="num">${r.listQty ? formatAccessoryNumber(r.listQty) : ""}</td>
        <td class="num bold">${r.checkingQty ? formatAccessoryNumber(r.checkingQty) : ""}</td>
        <td class="num ${r.defectQty > 0 ? "fail" : ""}">${r.defectQty > 0 ? formatAccessoryNumber(r.defectQty) : ""}</td>
        <td class="num ${r.defectPercent > 0 ? "fail" : ""}">${r.checkingQty > 0 || r.defectQty > 0 ? formatAccessoryPercent(r.defectPercent) : ""}</td>
        <td class="pass">${isPass ? "✓" : ""}</td>
        <td class="fail">${isFail ? "✗" : ""}</td>
        <td class="left">${noteHtml}</td>
      </tr>`;
  }).join("");

  const photosHtml =
    Array.isArray(sampleImages) && sampleImages.length > 0
      ? `<div class="sample-photos">${sampleImages
          .map(
            (img) =>
              `<div class="sample-photo-box"><img src="${img.dataUrl}" alt="${escapeHtml(img.name || "Mẫu lỗi")}" /></div>`,
          )
          .join("")}</div>`
      : `<div class="sample-empty"></div>`;

  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Báo cáo giám định chất lượng nguyên phụ liệu - ${escapeHtml(reportData.soPhieuGD || "")}</title>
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
    .doc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1.5px solid #0f172a;
      padding-bottom: 5px;
      margin-bottom: 6px;
      gap: 10px;
    }
    .doc-brand {
      display: flex;
      flex-direction: column;
      align-items: center;
      min-width: 96px;
    }
    .doc-brand img {
      height: 44px;
      width: auto;
      object-fit: contain;
    }
    .doc-iso {
      font-size: 8px;
      font-weight: 700;
      color: #334155;
      margin-top: 2px;
    }
    .doc-titles {
      flex: 1;
      text-align: center;
    }
    .doc-titles h1 {
      margin: 0;
      font-size: 14px;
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
      min-width: 145px;
      text-align: right;
      font-size: 9px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      padding: 4px 8px;
      border-radius: 4px;
    }
    .doc-no strong {
      display: block;
      font-size: 11px;
      color: #1d4ed8;
      margin-top: 1px;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 3px 12px;
      border: 1px solid #334155;
      padding: 6px 8px;
      margin-bottom: 7px;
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
    }
    .rpt-table th,
    .rpt-table td {
      border: 1px solid #1e293b;
      padding: 3px 4px;
      text-align: center;
      vertical-align: middle;
      font-size: 8.5px;
      line-height: 1.25;
    }
    .rpt-table th {
      background: #e2e8f0;
      font-weight: 800;
    }
    .rpt-table th span {
      font-weight: 600;
      font-size: 7.5px;
      color: #334155;
    }
    .empty-row td {
      height: 18px;
    }
    .left { text-align: left !important; }
    .num { font-variant-numeric: tabular-nums; text-align: right !important; }
    .bold { font-weight: 700; }
    .pass { color: #047857; font-weight: 800; font-size: 11px; }
    .fail { color: #be123c; font-weight: 800; }
    .sample-label-cell {
      background: #f8fafc;
      font-weight: 800;
      font-size: 9px;
      vertical-align: middle;
    }
    .sample-body-cell {
      padding: 5px !important;
      vertical-align: middle;
    }
    .sample-empty {
      height: 110px;
    }
    .sample-photos {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      justify-content: flex-start;
      min-height: 100px;
    }
    .sample-photo-box {
      border: 1px solid #cbd5e1;
      padding: 3px;
      background: #fff;
      border-radius: 3px;
    }
    .sample-photo-box img {
      height: 102px;
      width: auto;
      max-width: 200px;
      object-fit: contain;
      display: block;
    }
    .statements {
      margin-top: 8px;
      font-size: 9.5px;
      line-height: 1.65;
    }
    .stmt-row {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }
    .stmt-label {
      font-weight: 800;
      white-space: nowrap;
    }
    .stmt-val {
      flex: 1;
      border-bottom: 1px dotted #334155;
      min-height: 15px;
      padding: 0 4px;
      font-weight: 600;
    }
    .date-line {
      text-align: right;
      font-style: italic;
      font-size: 9.5px;
      margin-top: 7px;
    }
    .sig-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 8px;
      margin-top: 6px;
      text-align: center;
      font-size: 9px;
    }
    .sig-title {
      font-weight: 800;
    }
    .sig-sub {
      font-size: 8px;
      font-style: italic;
      color: #475569;
    }
    .sig-name {
      margin-top: 34px;
      font-weight: 700;
    }
  </style>
</head>
<body>
  <div class="doc-header">
    <div class="doc-brand">
      <img src="/brand/bgg-report-logo.jpg" alt="BGG" onerror="this.style.display='none'" />
      <span class="doc-iso">ISO 9001:2015</span>
    </div>
    <div class="doc-titles">
      <h1>BÁO CÁO GIÁM ĐỊNH CHẤT LƯỢNG NGUYÊN PHỤ LIỆU</h1>
      <h2>(MATERIAL CHECKING REPORT)</h2>
    </div>
    <div class="doc-no">
      <span>Số phiếu GĐ / Report No:</span>
      <strong>${escapeHtml(reportData.soPhieuGD || "—")}</strong>
    </div>
  </div>

  <div class="meta-grid">${metaHtml}</div>

  <table class="rpt-table">
    <thead>
      <tr>
        <th rowspan="2" style="width:28px">TT<br/><span>(NO)</span></th>
        <th rowspan="2" style="width:88px">MÃ HÀNG<br/><span>(STYLE No)</span></th>
        <th rowspan="2" style="width:150px">TÊN VẬT TƯ<br/><span>(ITEM)</span></th>
        <th rowspan="2" style="width:36px">ĐVT<br/><span>(UNIT)</span></th>
        <th rowspan="2" style="width:55px">SỐ CT<br/><span>(CARTON NO)</span></th>
        <th rowspan="2" style="width:70px">MÀU<br/><span>(COLOR)</span></th>
        <th rowspan="2" style="width:74px">CỠ, QUY CÁCH<br/><span>(SIZE/WIDTH)</span></th>
        <th colspan="4">SL KIỂM (CHECKING QUANTITY)<br/><span>(Chất lượng tối thiểu 10% - minimum 10%)</span></th>
        <th colspan="2">KẾT LUẬN<br/><span>(RESULT)</span></th>
        <th rowspan="2">GHI CHÚ (LOẠI LỖI)<br/><span>(Note)</span></th>
      </tr>
      <tr>
        <th style="width:62px">LIST<br/><span>(Packing List)</span></th>
        <th style="width:60px">SL KIỂM<br/><span>(Checking Q'ty)</span></th>
        <th style="width:58px">SL LỖI<br/><span>(Defect Q'ty)</span></th>
        <th style="width:50px">% LỖI<br/><span>(% Defect)</span></th>
        <th style="width:40px">ĐẠT<br/><span>(Pass)</span></th>
        <th style="width:44px">Ko ĐẠT<br/><span>(Fail)</span></th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
      <tr>
        <td colspan="2" class="sample-label-cell">MẪU LỖI<br/><span>(DEFECT SAMPLE)</span></td>
        <td colspan="12" class="sample-body-cell">${photosHtml}</td>
      </tr>
    </tbody>
  </table>

  <div class="statements">
    <div class="stmt-row">
      <span class="stmt-label">KẾT LUẬN BGG (STATEMENT):</span>
      <span class="stmt-val">${escapeHtml(ketLuanBGG)}</span>
    </div>
    <div class="stmt-row">
      <span class="stmt-label">Ý KIẾN KHÁCH HÀNG (STATEMENT OF CUSTOMER):</span>
      <span class="stmt-val">${escapeHtml(yKienKhachHang)}</span>
    </div>
  </div>

  <div class="date-line">
    NGÀY (DATE) <strong>${dayStr}</strong> THÁNG (MONTH) <strong>${monthStr}</strong> NĂM (YEAR) <strong>${yearStr}</strong>
  </div>

  <div class="sig-grid">
    <div>
      <div class="sig-title">KHÁCH HÀNG</div>
      <div class="sig-sub">(Customer)</div>
      <div class="sig-name"></div>
    </div>
    <div>
      <div class="sig-title">PHÒNG KHTT</div>
      <div class="sig-sub">(Plan - Marketing Dept)</div>
      <div class="sig-name"></div>
    </div>
    <div>
      <div class="sig-title">QUẢN LÝ KHO</div>
      <div class="sig-sub">(Warehouse)</div>
      <div class="sig-name"></div>
    </div>
    <div>
      <div class="sig-title">QA</div>
      <div class="sig-sub">(Quality Assurance)</div>
      <div class="sig-name">${escapeHtml(tenQA)}</div>
    </div>
    <div>
      <div class="sig-title">Người lập</div>
      <div class="sig-sub">(ký, ghi rõ họ tên)</div>
      <div class="sig-name">${escapeHtml(nguoiLap)}</div>
    </div>
  </div>
</body>
</html>`;

  const existingFrame = document.getElementById(
    "egmf-accessory-report-print-frame",
  );
  if (existingFrame) existingFrame.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "egmf-accessory-report-print-frame";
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

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (err) {
      console.error("Không thể mở hộp thoại in biên bản phụ liệu:", err);
    }
  }, 280);
}
