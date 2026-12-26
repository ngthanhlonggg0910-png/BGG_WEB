export const FABRIC_REPORT_DEFECT_KEYS = [
  'MisdrawMispick',
  'ColorFly',
  'Holes',
  'NeedleLines',
  'FabricScratch',
  'FabricRubbing',
  'Creases',
  'PressOff',
  'Stain',
  'Soil',
  'ColorShading',
  'PrintingDefect',
  'OffPattern',
  'DefectLines',
  'Float',
  'Splice',
  'Other',
] as const;

export type FabricReportDefectKey = (typeof FABRIC_REPORT_DEFECT_KEYS)[number];

export const FABRIC_REPORT_DEFECT_CAPTIONS: Record<
  FabricReportDefectKey,
  string
> = {
  MisdrawMispick: 'Misdraw / Mispick / Lỗi sợi',
  ColorFly: 'Color fly / Lẫn sợi màu',
  Holes: 'Holes / Lỗ thủng',
  NeedleLines: 'Needle lines / Đường chân kim',
  FabricScratch: 'Fabric scratch / Xước vải',
  FabricRubbing: 'Fabric rubbing / Bóng vải',
  Creases: 'Creases / Nếp nhăn vải',
  PressOff: 'Press off / Nếp gãy vải',
  Stain: 'Stain / Vết bẩn',
  Soil: 'Soil / Vết bẩn dầu',
  ColorShading: 'Color shading / Loang màu',
  PrintingDefect: 'Printing defect / Lỗi in',
  OffPattern: 'Off pattern / Mất hoa văn',
  DefectLines: 'Defect lines / Lỗi dọc cây',
  Float: 'Float / Vải bị phồng rộp',
  Splice: 'Splice / Vết nối',
  Other: 'Defect other / Lỗi khác',
};

export interface FabricReportDefectBreakdown {
  key: FabricReportDefectKey;
  name: string;
  point1Count: number;
  point2Count: number;
  point3Count: number;
  point4Count: number;
  totalCount: number;
  totalPoints: number;
}

export interface FabricReportRollData {
  pkvId: number;
  ctId: number;
  sequence: number;
  rollNo: string;
  lot: string;
  color: string;
  unit: string;
  packingList: string;
  quantityLabel: number;
  quantityActual: number;
  balance: number;
  balancePercent: number;
  widthLabel: number;
  widthActual: number;
  widthLabelInches: number;
  widthLabelCentimeters: number;
  widthActualInches: number;
  widthActualCentimeters: number;
  point1Count: number;
  point2Count: number;
  point3Count: number;
  point4Count: number;
  totalDefectCount: number;
  totalPoints: number;
  pointsPer100SquareYards: number;
  defectPercentFourPoint: number;
  fourPointResult: string;
  holeCount: number;
  colorShadingCount: number;
  stainCount: number;
  dirtyCount: number;
  coarseYarnCount: number;
  otherDefectCount: number;
  koreanTotalDefectCount: number;
  supplierDefectCount: number;
  koreanDefectPercent: number;
  koreanResult: string;
  fabricWeight: number | null;
  fabricWeightText: string;
  fabricWeightResult: string;
  moisture: number | null;
  moistureResult: string;
  handfeel: string;
  shading: string;
  waterTest: string;
  handling: string;
  note: string;
  defectsByKey: Record<
    FabricReportDefectKey,
    {
      p1: number;
      p2: number;
      p3: number;
      p4: number;
      totalCount: number;
      totalPoints: number;
    }
  >;
  defects: FabricReportDefectBreakdown[];
}

export interface FabricInspectionReportPayload {
  pkvIds: number[];
  reportNumber: string;
  buyer: string;
  style: string;
  color: string;
  item: string;
  supplier: string;
  receivedDate: string | null;
  inspectionDate: string | null;
  inspector: string;
  receivedQuantity: number;
  inspectedQuantity: number;
  receivedQuantityText: string;
  inspectedQuantityText: string;
  purchaseOrder: string;
  unit: string;
  packageCount: number;
  fabricType: string;
  fabricWeightStandard: number | null;
  moistureStandard: number;
  comments: string;
  totalQuantityLabel: number;
  totalQuantityActual: number;
  totalBalance: number;
  totalBalancePercent: number;
  totalPoint1: number;
  totalPoint2: number;
  totalPoint3: number;
  totalPoint4: number;
  totalDefectCount: number;
  totalPoints: number;
  averagePointsPer100SquareYards: number;
  averagePointsPer100SquareMeters: number;
  fourPointDefectPercent: number;
  fourPointLotResult: string;
  koreanTotalDefects: number;
  koreanSupplierDefects: number;
  koreanDefectPercent: number;
  koreanLotResult: string;
  rolls: FabricReportRollData[];
  individualReports?: FabricInspectionReportPayload[];
}

function normalizeSearchText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function containsAny(source: string, ...keywords: string[]): boolean {
  if (!source) return false;
  return keywords.some((kw) => source.includes(kw));
}

export function resolveFabricDefectKey(value: unknown): FabricReportDefectKey {
  const raw = String(value ?? '').trim();
  if (!raw) return 'Other';

  for (const key of FABRIC_REPORT_DEFECT_KEYS) {
    if (key.toLowerCase() === raw.toLowerCase()) {
      return key;
    }
  }

  const text = normalizeSearchText(raw);
  if (
    containsAny(
      text,
      'misdraw',
      'mispick',
      'loi soi',
      'sai soi',
      'soi tho',
      'coarse yarn',
    )
  ) {
    return 'MisdrawMispick';
  }
  if (
    containsAny(
      text,
      'color fly',
      'lan soi',
      'bay mau',
      'xo mau',
      'xo soi mau',
    )
  ) {
    return 'ColorFly';
  }
  if (containsAny(text, 'hole', 'thung', 'rach', 'lo kim')) {
    return 'Holes';
  }
  if (containsAny(text, 'needle line', 'duong chan kim', 'duong kim', 'vet kim')) {
    return 'NeedleLines';
  }
  if (containsAny(text, 'scratch', 'xay xuoc', 'tray xuoc', 'xuoc vai')) {
    return 'FabricScratch';
  }
  if (containsAny(text, 'rubbing', 'bong vai', 'cha vai', 'ma sat', 'bam mat')) {
    return 'FabricRubbing';
  }
  if (containsAny(text, 'crease', 'nhan', 'gap nep', 'nep gap')) {
    return 'Creases';
  }
  if (containsAny(text, 'press off', 'nep gay', 'ep bong', 'bong ep')) {
    return 'PressOff';
  }
  if (containsAny(text, 'stain', 'vet dau', 'ban dau', 'oil')) {
    return 'Stain';
  }
  if (containsAny(text, 'soil', 'dirty', 'vet ban', 'ban vai', 'do ban', 'bui ban')) {
    return 'Soil';
  }
  if (
    containsAny(
      text,
      'color shading',
      'shading',
      'lech mau',
      'khac mau',
      'loang mau',
      'soc mau',
    )
  ) {
    return 'ColorShading';
  }
  if (containsAny(text, 'printing defect', 'loi in', 'in loi', 'lem in')) {
    return 'PrintingDefect';
  }
  if (
    containsAny(
      text,
      'off pattern',
      'mat hoa van',
      'lech hoa',
      'sai hoa',
      'lech soc',
      'sai pattern',
    )
  ) {
    return 'OffPattern';
  }
  if (
    containsAny(
      text,
      'defect line',
      'loi doc cay',
      'duong loi',
      'vet doc',
      'vet ngang',
      'soc vet',
    )
  ) {
    return 'DefectLines';
  }
  if (containsAny(text, 'float', 'phong rop', 'noi soi', 'soi noi')) {
    return 'Float';
  }
  if (containsAny(text, 'splice', 'vet noi', 'noi vai', 'moi noi')) {
    return 'Splice';
  }
  return 'Other';
}

function isSupplierDefect(value: unknown): boolean {
  const text = normalizeSearchText(value);
  return containsAny(
    text,
    'cty vai',
    'cong ty vai',
    'nha cung cap',
    'supplier',
    'mill defect',
  );
}

export function parseNumericFromText(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  const str = String(value).trim();
  if (!str) return null;

  // Handle fraction/dual width like "53/60\"" -> take first positive number (usable width)
  const match = str.match(/[-+]?\d[\d\s.,]*/);
  if (!match) return null;

  let token = match[0].replace(/[\s\u00A0]/g, '');
  const lastComma = token.lastIndexOf(',');
  const lastDot = token.lastIndexOf('.');

  if (lastComma >= 0 && lastDot >= 0) {
    const decimalSep = lastComma > lastDot ? ',' : '.';
    const thousandSep = decimalSep === ',' ? '.' : ',';
    token = token.split(thousandSep).join('');
    if (decimalSep === ',') token = token.replace(',', '.');
  } else if (lastComma >= 0) {
    token = token.replace(',', '.');
  }

  const parsed = Number(token);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseWidthSpec(raw: unknown): {
  numeric: number;
  inches: number;
  centimeters: number;
} {
  const num = parseNumericFromText(raw);
  if (!num || num <= 0) {
    return { numeric: 0, inches: 0, centimeters: 0 };
  }
  const str = String(raw ?? '').toLowerCase();
  if (str.includes('"') || str.includes('in')) {
    return {
      numeric: round2(num),
      inches: round2(num),
      centimeters: round2(num * 2.54),
    };
  }
  if (str.includes('cm')) {
    return {
      numeric: round2(num),
      inches: round2(num / 2.54),
      centimeters: round2(num),
    };
  }
  if (num > 80) {
    return {
      numeric: round2(num),
      inches: round2(num / 2.54),
      centimeters: round2(num),
    };
  }
  return {
    numeric: round2(num),
    inches: round2(num),
    centimeters: round2(num * 2.54),
  };
}

function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

function mergeDistinctText(items: Array<string | null | undefined>): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const trimmed = String(item ?? '').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(trimmed);
    }
  }
  return out.join(' / ');
}

function extractTrailingUnit(text: unknown): string {
  const raw = String(text ?? '').trim();
  if (!raw) return '';
  const m = raw.match(/[A-Za-zÀ-ỹ]+\s*$/);
  return m ? m[0].trim() : '';
}

function getEffectiveLengthYards(qtyActual: number, unit: string): number {
  if (qtyActual <= 0) return 0;
  const u = String(unit ?? '').trim().toUpperCase();
  if (u.includes('YARD') || u === 'YD' || u === 'YDS' || u === 'Y') {
    return qtyActual;
  }
  if (u.includes('GROSS') || u === 'GRS') {
    return qtyActual * 144;
  }
  // Mặc định lưu theo mét -> quy đổi sang yard chia 0.9144 (khớp Desktop FabricInspectionReportData.cs)
  return qtyActual / 0.9144;
}

export function buildFabricInspectionReportPayload(params: {
  pkvIds: number[];
  masters: Record<string, any>[];
  supplementalMasters: Map<number, Record<string, any>>;
  rolls: Record<string, any>[];
  defects: Record<string, any>[];
  widths: Record<string, any>[];
}): FabricInspectionReportPayload {
  const { pkvIds, masters, supplementalMasters, rolls, defects, widths } =
    params;

  const unitsByPkv = new Map<number, string>();
  const reportNumbers: string[] = [];
  const buyers: string[] = [];
  const styles: string[] = [];
  const colors: string[] = [];
  const items: string[] = [];
  const suppliers: string[] = [];
  const inspectors: string[] = [];
  const pos: string[] = [];
  const units: string[] = [];
  const fabricTypes: string[] = [];
  const commentsList: string[] = [];

  let minReceivedDate: Date | null = null;
  let maxInspectionDate: Date | null = null;
  let totalReceivedQty = 0;
  let hasHeaderReceivedQty = false;
  let totalInspectedQtyHeader = 0;
  let hasHeaderInspectedQty = false;
  let receivedQtyTextFallback = '';
  let inspectedQtyTextFallback = '';
  let packageCount = 0;
  let fabricWeightStandard: number | null = null;
  let moistureStandard = 5;

  const orderedMasters = [...masters].sort(
    (a, b) => pkvIds.indexOf(Number(a.PKVId)) - pkvIds.indexOf(Number(b.PKVId)),
  );

  for (const m of orderedMasters) {
    const pkvId = Number(m.PKVId);
    const sup = supplementalMasters.get(pkvId);

    reportNumbers.push(m.SoPhieuKiem || sup?.SoPhieuKiem);
    buyers.push(
      sup?.TenKhachHangNew || m.TenNganKH || m.MaKhachHang,
    );
    styles.push(m.MaHang || sup?.MaHang);
    colors.push(m.MaMau);
    items.push(m.Item || sup?.Item);
    suppliers.push(m.TenNCCNew || m.TenNganNCC || sup?.TenNCC || m.MaNCC);
    inspectors.push(m.NhanVienKiem || sup?.NhanVienKiem || m.TenNguoiTao);
    pos.push(m.ChungTu || m.CumPO || sup?.ChungTu);

    const pkvUnit =
      String(m.DVT || '').trim() ||
      extractTrailingUnit(sup?.TongSoLuong) ||
      '';
    if (pkvUnit) {
      units.push(pkvUnit);
      unitsByPkv.set(pkvId, pkvUnit);
    }

    fabricTypes.push(sup?.ArtVai || m.CumPO || m.ChungLoai || sup?.ChungLoai);
    commentsList.push(m.AnhMau ? `Ánh màu: ${m.AnhMau}` : '');

    const weightStd =
      parseNumericFromText(m.DinhLuongTieuChuan) ??
      parseNumericFromText(sup?.DinhLuongTieuChuan) ??
      parseNumericFromText(m.TrongLuongTieuChuan) ??
      parseNumericFromText(sup?.TrongLuongTieuChuan);
    if (weightStd !== null && weightStd > 0 && fabricWeightStandard === null) {
      fabricWeightStandard = weightStd;
    }

    const recvDateRaw = m.NgayNhanVai || sup?.NgayNhanVai || m.NgayGiamDinhFallback;
    if (recvDateRaw) {
      const d = new Date(recvDateRaw);
      if (!Number.isNaN(d.getTime())) {
        if (!minReceivedDate || d < minReceivedDate) minReceivedDate = d;
      }
    }

    const inspDateRaw = m.NgayKiemVai || sup?.NgayKiemVai || m.NgayTao;
    if (inspDateRaw) {
      const d = new Date(inspDateRaw);
      if (!Number.isNaN(d.getTime())) {
        if (!maxInspectionDate || d > maxInspectionDate) maxInspectionDate = d;
      }
    }

    const recvQty =
      parseNumericFromText(m.SoLuongNhan) ??
      parseNumericFromText(sup?.TongSoLuong);
    if (recvQty !== null && recvQty > 0) {
      totalReceivedQty += recvQty;
      hasHeaderReceivedQty = true;
    } else if (sup?.TongSoLuong && !receivedQtyTextFallback) {
      receivedQtyTextFallback = String(sup.TongSoLuong).trim();
    }

    const inspQty =
      parseNumericFromText(sup?.TongSoLuongKiem) ??
      parseNumericFromText(m.SoLuongKiem);
    if (inspQty !== null && inspQty > 0) {
      totalInspectedQtyHeader += inspQty;
      hasHeaderInspectedQty = true;
    } else if (sup?.TongSoLuongKiem && !inspectedQtyTextFallback) {
      inspectedQtyTextFallback = String(sup.TongSoLuongKiem).trim();
    }

    const pkg =
      parseNumericFromText(sup?.SoCuonDatMua) ??
      parseNumericFromText(sup?.SoLuongCay);
    if (pkg !== null && pkg > 0) {
      packageCount += Math.round(pkg);
    }
  }

  // Group widths by CTId
  const widthsByCtId = new Map<number, Record<string, any>[]>();
  for (const w of widths) {
    const ctId = Number(w.CTId);
    if (!ctId) continue;
    const arr = widthsByCtId.get(ctId) || [];
    arr.push(w);
    widthsByCtId.set(ctId, arr);
  }

  // Group defects by CTId
  const defectsByCtId = new Map<number, Record<string, any>[]>();
  for (const d of defects) {
    const ctId = Number(d.CTId);
    if (!ctId) continue;
    const arr = defectsByCtId.get(ctId) || [];
    arr.push(d);
    defectsByCtId.set(ctId, arr);
  }

  const orderedRolls = [...rolls].sort((a, b) => {
    const pDiff =
      pkvIds.indexOf(Number(a.PKVId)) - pkvIds.indexOf(Number(b.PKVId));
    if (pDiff !== 0) return pDiff;
    return Number(a.CTId) - Number(b.CTId);
  });

  const builtRolls: FabricReportRollData[] = orderedRolls.map((r, idx) => {
    const pkvId = Number(r.PKVId);
    const ctId = Number(r.CTId);
    const unit =
      String(r.DVT || '').trim() ||
      unitsByPkv.get(pkvId) ||
      mergeDistinctText(units) ||
      '';

    const quantityLabel = round2(
      parseNumericFromText(r.SoLuongChungTu) ??
        parseNumericFromText(r.CaySLFallback) ??
        0,
    );
    const quantityActual = round2(parseNumericFromText(r.SoLuongThucTe) ?? 0);
    const balance = round2(quantityLabel - quantityActual);
    const balancePercent =
      quantityLabel === 0 ? 0 : round2((balance * 100) / quantityLabel);

    const labelW = parseWidthSpec(r.KhoVaiTenTem);
    let actualW = parseWidthSpec(r.KhoVaiThucTe || r.KhoCat);

    const measuredWidths = widthsByCtId.get(ctId) || [];
    if (measuredWidths.length > 0) {
      const inVals = measuredWidths
        .map((w) => parseNumericFromText(w.KhoIN))
        .filter((v): v is number => v !== null && v > 0);
      const cmVals = measuredWidths
        .map((w) => parseNumericFromText(w.KhoCM))
        .filter((v): v is number => v !== null && v > 0);

      let avgIn =
        inVals.length > 0
          ? round2(inVals.reduce((s, v) => s + v, 0) / inVals.length)
          : 0;
      let avgCm =
        cmVals.length > 0
          ? round2(cmVals.reduce((s, v) => s + v, 0) / cmVals.length)
          : 0;

      if (avgIn <= 0 && avgCm > 0) avgIn = round2(avgCm / 2.54);
      if (avgCm <= 0 && avgIn > 0) avgCm = round2(avgIn * 2.54);

      if (avgIn > 0 || avgCm > 0) {
        actualW = {
          numeric: actualW.numeric > 0 ? actualW.numeric : avgIn || avgCm,
          inches: avgIn,
          centimeters: avgCm,
        };
      }
    }

    // Aggregate defects for this roll
    const emptyBuckets = {} as FabricReportRollData['defectsByKey'];
    for (const k of FABRIC_REPORT_DEFECT_KEYS) {
      emptyBuckets[k] = {
        p1: 0,
        p2: 0,
        p3: 0,
        p4: 0,
        totalCount: 0,
        totalPoints: 0,
      };
    }

    const defectNameByKey = new Map<FabricReportDefectKey, string>();
    let supplierDefectCount = 0;

    for (const d of defectsByCtId.get(ctId) || []) {
      const defectName = String(
        d.TenLoi || d.LookupTenLoi || d.MaLoi || d.LookupMaLoi || '',
      )
        .replace(/\s+/g, ' ')
        .trim();
      const groupName = String(d.LookupTenNhom || '').trim();
      let point = Math.round(
        parseNumericFromText(d.SoDiem) ??
          parseNumericFromText(d.LookupDiem) ??
          0,
      );
      let count = Math.round(parseNumericFromText(d.SoLoi) ?? 0);
      const rowTotal = parseNumericFromText(d.TongDiem);

      if (count <= 0 && point >= 1 && point <= 4 && rowTotal && rowTotal > 0) {
        count = Math.max(1, Math.round(rowTotal / point));
      }
      if ((point < 1 || point > 4) && rowTotal && count > 0) {
        point = Math.max(1, Math.min(4, Math.round(rowTotal / count)));
      }
      if (point < 1 || point > 4 || count <= 0) continue;

      const sourceText = `${defectName} ${groupName}`.trim();
      const key = resolveFabricDefectKey(sourceText);
      const bucket = emptyBuckets[key];
      if (point === 1) bucket.p1 += count;
      else if (point === 2) bucket.p2 += count;
      else if (point === 3) bucket.p3 += count;
      else if (point === 4) bucket.p4 += count;
      bucket.totalCount += count;
      bucket.totalPoints += count * point;

      if (!defectNameByKey.has(key) && defectName) {
        defectNameByKey.set(key, defectName);
      }
      if (isSupplierDefect(sourceText)) {
        supplierDefectCount += count;
      }
    }

    const point1Count = FABRIC_REPORT_DEFECT_KEYS.reduce(
      (s, k) => s + emptyBuckets[k].p1,
      0,
    );
    const point2Count = FABRIC_REPORT_DEFECT_KEYS.reduce(
      (s, k) => s + emptyBuckets[k].p2,
      0,
    );
    const point3Count = FABRIC_REPORT_DEFECT_KEYS.reduce(
      (s, k) => s + emptyBuckets[k].p3,
      0,
    );
    const point4Count = FABRIC_REPORT_DEFECT_KEYS.reduce(
      (s, k) => s + emptyBuckets[k].p4,
      0,
    );

    const detailDefectCount =
      point1Count + point2Count + point3Count + point4Count;
    const detailPoints =
      point1Count + point2Count * 2 + point3Count * 3 + point4Count * 4;
    const storedPoints = Math.round(parseNumericFromText(r.TongDiem) ?? 0);
    const storedAvg = parseNumericFromText(r.DiemTrungBinh);

    const totalDefectCount = detailDefectCount > 0 ? detailDefectCount : 0;
    const totalPoints = detailPoints > 0 ? detailPoints : storedPoints;

    const effectiveWidthInches =
      actualW.inches > 0
        ? actualW.inches
        : labelW.inches > 0
          ? labelW.inches
          : 0;
    const lengthYards = getEffectiveLengthYards(quantityActual, unit);

    let pointsPer100SquareYards = 0;
    if (lengthYards > 0 && effectiveWidthInches > 0) {
      pointsPer100SquareYards = round2(
        (totalPoints * 3600) / (lengthYards * effectiveWidthInches),
      );
    } else if (storedAvg !== null && storedAvg > 0) {
      pointsPer100SquareYards = round2(storedAvg);
    }

    const hasFourPointMetric =
      (quantityActual > 0 && effectiveWidthInches > 0) ||
      (storedAvg !== null && storedAvg > 0);
    let fourPointResult = '';
    if (hasFourPointMetric) {
      fourPointResult = pointsPer100SquareYards <= 25 ? 'PASS' : 'FAIL';
    } else if (r.KetQuaKiem !== null && r.KetQuaKiem !== undefined) {
      fourPointResult = r.KetQuaKiem ? 'PASS' : 'FAIL';
    }

    const defectPercentFourPoint =
      quantityActual <= 0
        ? 0
        : round2((totalDefectCount * 0.25 * 100) / quantityActual);

    // Korean domestic metrics
    const holeCount = emptyBuckets.Holes.totalCount;
    const colorShadingCount = emptyBuckets.ColorShading.totalCount;
    const stainCount = emptyBuckets.Stain.totalCount;
    const dirtyCount = emptyBuckets.Soil.totalCount;
    const coarseYarnCount = emptyBuckets.MisdrawMispick.totalCount;
    const separateKeys = new Set<FabricReportDefectKey>([
      'Holes',
      'ColorShading',
      'Stain',
      'Soil',
      'MisdrawMispick',
    ]);
    const otherDefectCount = FABRIC_REPORT_DEFECT_KEYS.filter(
      (k) => !separateKeys.has(k),
    ).reduce((s, k) => s + emptyBuckets[k].totalCount, 0);

    const koreanTotalDefectCount =
      holeCount +
      colorShadingCount +
      stainCount +
      dirtyCount +
      coarseYarnCount +
      otherDefectCount;

    const koreanDefectPercent =
      quantityActual <= 0
        ? 0
        : round2((koreanTotalDefectCount * 0.5 * 100) / quantityActual);

    let koreanResult = '';
    if (quantityActual > 0) {
      koreanResult = koreanDefectPercent <= 50 ? 'PASS' : 'FAIL';
    } else if (r.KetQuaKiem !== null && r.KetQuaKiem !== undefined) {
      koreanResult = r.KetQuaKiem ? 'PASS' : 'FAIL';
    }

    const rawFabricWeightText = String(r.TrongLuongVai ?? '').trim();
    let fabricWeight: number | null = null;
    if (rawFabricWeightText.includes('/')) {
      const weightValues = rawFabricWeightText
        .split('/')
        .map((part) => parseNumericFromText(part))
        .filter((v): v is number => v !== null && v > 0);
      if (weightValues.length > 0) {
        fabricWeight = round2(
          weightValues.reduce((sum, v) => sum + v, 0) / weightValues.length,
        );
      }
    } else {
      fabricWeight = parseNumericFromText(rawFabricWeightText);
    }
    const fabricWeightText =
      rawFabricWeightText ||
      (fabricWeight !== null ? String(fabricWeight) : '');
    let fabricWeightResult = '';
    if (
      fabricWeight !== null &&
      fabricWeightStandard !== null &&
      fabricWeightStandard > 0
    ) {
      fabricWeightResult =
        fabricWeight >= fabricWeightStandard * 0.95 &&
        fabricWeight <= fabricWeightStandard * 1.05
          ? 'PASS'
          : 'FAIL';
    }

    const moisture = parseNumericFromText(r.DoAm);
    let moistureResult = '';
    if (r.KetQuaDoAm !== null && r.KetQuaDoAm !== undefined) {
      moistureResult = r.KetQuaDoAm ? 'PASS' : 'FAIL';
    } else if (moisture !== null) {
      moistureResult = moisture <= moistureStandard ? 'PASS' : 'FAIL';
    }

    const activeDefects: FabricReportDefectBreakdown[] =
      FABRIC_REPORT_DEFECT_KEYS.filter((k) => emptyBuckets[k].totalCount > 0).map(
        (k) => ({
          key: k,
          name: defectNameByKey.get(k) || FABRIC_REPORT_DEFECT_CAPTIONS[k],
          point1Count: emptyBuckets[k].p1,
          point2Count: emptyBuckets[k].p2,
          point3Count: emptyBuckets[k].p3,
          point4Count: emptyBuckets[k].p4,
          totalCount: emptyBuckets[k].totalCount,
          totalPoints: emptyBuckets[k].totalPoints,
        }),
      );

    if (!minReceivedDate && r.NgayGiamDinhFallback) {
      const fd = new Date(r.NgayGiamDinhFallback);
      if (!Number.isNaN(fd.getTime())) minReceivedDate = fd;
    }

    return {
      pkvId,
      ctId,
      sequence: idx + 1,
      rollNo: String(r.SoRoll || r.MaCayVai || '').trim(),
      lot: String(r.Lot || '').trim(),
      color: String(r.MaMau || '').trim(),
      unit,
      packingList: String(r.ChungTu || '').trim(),
      quantityLabel,
      quantityActual,
      balance,
      balancePercent,
      widthLabel: labelW.numeric,
      widthActual: actualW.numeric,
      widthLabelInches: labelW.inches,
      widthLabelCentimeters: labelW.centimeters,
      widthActualInches: actualW.inches,
      widthActualCentimeters: actualW.centimeters,
      point1Count,
      point2Count,
      point3Count,
      point4Count,
      totalDefectCount,
      totalPoints,
      pointsPer100SquareYards,
      defectPercentFourPoint,
      fourPointResult,
      holeCount,
      colorShadingCount,
      stainCount,
      dirtyCount,
      coarseYarnCount,
      otherDefectCount,
      koreanTotalDefectCount,
      supplierDefectCount,
      koreanDefectPercent,
      koreanResult,
      fabricWeight,
      fabricWeightText,
      fabricWeightResult,
      moisture,
      moistureResult,
      handfeel: '',
      shading: String(r.AnhMau || '').trim(),
      waterTest: '',
      handling: String(r.HuongXuLy || '').trim(),
      note: String(r.GhiChu || '').trim(),
      defectsByKey: emptyBuckets,
      defects: activeDefects,
    };
  });

  const totalQuantityLabel = round2(
    builtRolls.reduce((s, r) => s + r.quantityLabel, 0),
  );
  const totalQuantityActual = round2(
    builtRolls.reduce((s, r) => s + r.quantityActual, 0),
  );
  const totalBalance = round2(totalQuantityLabel - totalQuantityActual);
  const totalBalancePercent =
    totalQuantityLabel === 0
      ? 0
      : round2((totalBalance * 100) / totalQuantityLabel);

  const totalPoint1 = builtRolls.reduce((s, r) => s + r.point1Count, 0);
  const totalPoint2 = builtRolls.reduce((s, r) => s + r.point2Count, 0);
  const totalPoint3 = builtRolls.reduce((s, r) => s + r.point3Count, 0);
  const totalPoint4 = builtRolls.reduce((s, r) => s + r.point4Count, 0);
  const totalDefectCount = builtRolls.reduce(
    (s, r) => s + r.totalDefectCount,
    0,
  );
  const totalPoints = builtRolls.reduce((s, r) => s + r.totalPoints, 0);

  // Area-weighted average points / 100 sq yards (exact Desktop formula)
  let totalInspectedArea = 0;
  let totalMeasuredPoints = 0;
  for (const r of builtRolls) {
    const wIn =
      r.widthActualInches > 0 ? r.widthActualInches : r.widthLabelInches;
    const lenYd = getEffectiveLengthYards(r.quantityActual, r.unit);
    if (lenYd > 0 && wIn > 0) {
      totalInspectedArea += lenYd * wIn;
      totalMeasuredPoints += r.totalPoints;
    }
  }

  const averagePointsPer100SquareYards =
    totalInspectedArea <= 0
      ? 0
      : round2((totalMeasuredPoints * 3600) / totalInspectedArea);
  const averagePointsPer100SquareMeters =
    averagePointsPer100SquareYards <= 0
      ? 0
      : round2(averagePointsPer100SquareYards / 0.83612736);

  let fourPointLotResult = '';
  if (totalInspectedArea > 0) {
    fourPointLotResult =
      averagePointsPer100SquareYards <= 25 ? 'PASS' : 'FAIL';
  } else if (builtRolls.some((r) => r.fourPointResult === 'FAIL')) {
    fourPointLotResult = 'FAIL';
  } else if (builtRolls.some((r) => r.fourPointResult === 'PASS')) {
    fourPointLotResult = 'PASS';
  }

  const fourPointDefectPercent =
    totalQuantityActual <= 0
      ? 0
      : round2((totalDefectCount * 0.25 * 100) / totalQuantityActual);

  const koreanTotalDefects = builtRolls.reduce(
    (s, r) => s + r.koreanTotalDefectCount,
    0,
  );
  const koreanSupplierDefects = builtRolls.reduce(
    (s, r) => s + r.supplierDefectCount,
    0,
  );
  const koreanDefectPercent =
    totalQuantityActual <= 0
      ? 0
      : round2((koreanTotalDefects * 0.5 * 100) / totalQuantityActual);
  const koreanLotResult =
    totalQuantityActual <= 0
      ? ''
      : koreanDefectPercent <= 50
        ? 'PASS'
        : 'FAIL';

  const finalUnit =
    mergeDistinctText(units) ||
    mergeDistinctText(builtRolls.map((r) => r.unit));
  const finalColor =
    mergeDistinctText(colors) ||
    mergeDistinctText(builtRolls.map((r) => r.color));
  const finalPackageCount =
    packageCount > 0 ? packageCount : builtRolls.length;
  const finalReceivedQty = hasHeaderReceivedQty
    ? round2(totalReceivedQty)
    : totalQuantityLabel;
  const finalInspectedQty =
    totalQuantityActual > 0
      ? totalQuantityActual
      : hasHeaderInspectedQty
        ? round2(totalInspectedQtyHeader)
        : 0;

  return {
    pkvIds,
    reportNumber: mergeDistinctText(reportNumbers),
    buyer: mergeDistinctText(buyers),
    style: mergeDistinctText(styles),
    color: finalColor,
    item: mergeDistinctText(items),
    supplier: mergeDistinctText(suppliers),
    receivedDate: minReceivedDate ? minReceivedDate.toISOString() : null,
    inspectionDate: maxInspectionDate ? maxInspectionDate.toISOString() : null,
    inspector: mergeDistinctText(inspectors),
    receivedQuantity: finalReceivedQty,
    inspectedQuantity: finalInspectedQty,
    receivedQuantityText:
      receivedQtyTextFallback ||
      (finalReceivedQty > 0 ? String(finalReceivedQty) : ''),
    inspectedQuantityText:
      inspectedQtyTextFallback ||
      (finalInspectedQty > 0 ? String(finalInspectedQty) : ''),
    purchaseOrder: mergeDistinctText(pos),
    unit: finalUnit,
    packageCount: finalPackageCount,
    fabricType: mergeDistinctText(fabricTypes),
    fabricWeightStandard,
    moistureStandard,
    comments: mergeDistinctText(commentsList),
    totalQuantityLabel,
    totalQuantityActual,
    totalBalance,
    totalBalancePercent,
    totalPoint1,
    totalPoint2,
    totalPoint3,
    totalPoint4,
    totalDefectCount,
    totalPoints,
    averagePointsPer100SquareYards,
    averagePointsPer100SquareMeters,
    fourPointDefectPercent,
    fourPointLotResult,
    koreanTotalDefects,
    koreanSupplierDefects,
    koreanDefectPercent,
    koreanLotResult,
    rolls: builtRolls,
  };
}
