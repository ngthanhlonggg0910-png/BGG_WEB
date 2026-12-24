/**
 * Pure rules used when turning an LSX + PO BOM (OMM_PO_BangDinhMuc) into a material order.
 * Kept in one place so that the BOM list, the order split by warehouse and the
 * server-side re-validation all classify and match lines the same way.
 */

export type LoaiKho = 'NguyenLieu' | 'PhuLieu';

export const LOAI_NPL_LABEL: Record<LoaiKho, string> = {
  NguyenLieu: 'NGUYÊN LIỆU',
  PhuLieu: 'PHỤ LIỆU',
};

function stripAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'D');
}

function hasVietnameseMarks(value: string): boolean {
  return stripAccents(value) !== value;
}

/**
 * Warehouse group of a BOM line.
 *
 * - "PHỤ LIỆU" wins over any fabric keyword, so "Phụ liệu - nhãn vải" stays a trim item.
 * - "VẢI" is only recognised with its accent (or as the word VAI in an unaccented text),
 *   so "Đệm vai" (shoulder pad) is not taken for fabric.
 * - An empty LoaiNPL falls back to MaChungLoai (N.xxx = nguyên liệu), as the desktop app does.
 */
export function classifyLoaiKho(loaiNPL?: string | null, maChungLoai?: string | null): LoaiKho {
  const raw = String(loaiNPL ?? '').normalize('NFC').trim().toUpperCase();
  if (raw) return classifyText(raw);

  const mc = String(maChungLoai ?? '').normalize('NFC').trim().toUpperCase();
  if (!mc) return 'PhuLieu';
  if (mc.startsWith('N.')) return 'NguyenLieu';
  return classifyText(mc);
}

function classifyText(upper: string): LoaiKho {
  const plain = stripAccents(upper);
  if (/\bPHU\s*LIEU\b/.test(plain)) return 'PhuLieu';
  if (/\bNGUYEN\s*LIEU\b/.test(plain)) return 'NguyenLieu';
  if (/\bMEX\b/.test(plain)) return 'NguyenLieu';
  if (/(^|[^\p{L}])VẢI($|[^\p{L}])/u.test(upper)) return 'NguyenLieu';
  if (!hasVietnameseMarks(upper) && /\bVAI\b/.test(upper)) return 'NguyenLieu';
  return 'PhuLieu';
}

export interface LsxRowKey {
  tenMau?: string | null;
  codeMau?: string | null;
  tenSize?: string | null;
}

function norm(value?: string | null): string {
  return String(value ?? '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

const ALL_COLOR_VALUES = new Set(['ALL', 'ALL COLOR', 'ALL COLORS']);

/** Split a BOM code / size cell ("01 02", "S;M;L", "S/M") into exact tokens. */
function tokens(value: string, splitOnSpace: boolean): string[] {
  const re = splitOnSpace ? /[\s,;/|+]+/ : /[,;/|+]+/;
  return value
    .split(re)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Split a BOM product-colour name cell ("L/GREY, NAVY", "04) GREY; 56) NAVY") into colour items.
 * Slash "/" is intentionally NOT a list separator here because garment colour names commonly
 * contain slashes (e.g. "L/GREY", "O/WHITE", "G/BLACK", "922) T/GREEN", "NAVY/WHITE").
 */
function colorNameTokens(value: string): string[] {
  return value
    .split(/[,;|+]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Whether a BOM line applies to the colour of an LSX row. Only whole values match:
 * "RED" does not match "DARK RED", "01" does not match "101", "L/GREY" does not match "GREY".
 * A BOM line without colour applies to every row; a row without colour only gets those lines.
 */
export function matchesColor(bomCodeMauSP: string, bomMauSanPham: string, row: LsxRowKey): boolean {
  const rawCode = norm(bomCodeMauSP);
  const rawMau = norm(bomMauSanPham);
  if (!rawCode && !rawMau) return true;
  if (ALL_COLOR_VALUES.has(rawCode) || ALL_COLOR_VALUES.has(rawMau)) return true;

  const candidates = [norm(row.tenMau), norm(row.codeMau)].filter(Boolean);
  if (candidates.length === 0) return false;

  const allowed = new Set<string>();
  if (rawCode) {
    allowed.add(rawCode);
    tokens(rawCode, true).forEach((t) => allowed.add(t));
  }
  if (rawMau) {
    allowed.add(rawMau);
    for (const t of colorNameTokens(rawMau)) {
      allowed.add(t);
      // "NAVY - 410" / "NAVY (410)" / "09) L/GREY": accept each named part as a whole value.
      t.split(/\s+-\s+|[()]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((p) => allowed.add(p));
    }
  }
  return candidates.some((c) => allowed.has(c));
}

/**
 * Whether a BOM line applies to the size of an LSX row, by exact size token
 * ("XS, XL" does not match S or L). ALL / FREE / empty apply to every size.
 */
export function matchesSize(bomSize: string, bomPhoiSize: string, row: LsxRowKey): boolean {
  const rawSize = norm(bomSize);
  const rawPhoi = norm(bomPhoiSize);
  if (!rawSize && !rawPhoi) return true;
  if (['ALL', 'FREE'].includes(rawSize) || (!rawSize && ['ALL', 'FREE'].includes(rawPhoi))) {
    return true;
  }

  const rowSize = norm(row.tenSize);
  if (!rowSize) return false;

  const allowed = new Set<string>([...tokens(rawSize, true), ...tokens(rawPhoi, true)]);
  if (rawSize) allowed.add(rawSize);
  return allowed.has(rowSize);
}

export interface BomDisplaySource {
  Item?: string | null;
  MaMau?: string | null;
  MaChungLoai?: string | null;
  DienGiai?: string | null;
  Size?: string | null;
}

/** Material code / name shown on the order, built from the BOM row (also used to re-check orders). */
export function buildMaterialDisplay(bom: BomDisplaySource): { maVatTu: string; tenVatTu: string } {
  const itemCode = String(bom.Item ?? '').trim();
  const maMau = String(bom.MaMau ?? '').trim();
  const maChungLoai = String(bom.MaChungLoai ?? '').trim();
  const dienGiai = String(bom.DienGiai ?? '').trim();
  const size = String(bom.Size ?? '').trim();

  let maVatTu = itemCode || maChungLoai;
  if (maMau && !maVatTu.toUpperCase().endsWith(`(${maMau.toUpperCase()})`)) {
    maVatTu = `${maVatTu} (${maMau})`.trim();
  }
  maVatTu = maVatTu.substring(0, 50);

  let tenVatTu = dienGiai;
  if (maChungLoai && !tenVatTu.toUpperCase().startsWith(maChungLoai.toUpperCase())) {
    tenVatTu = tenVatTu ? `${maChungLoai} - ${tenVatTu}` : maChungLoai;
  }
  if (size && size.toUpperCase() !== 'ALL') {
    tenVatTu = `${tenVatTu} [Cỡ: ${size}]`.trim();
  }
  tenVatTu = tenVatTu.substring(0, 250);

  return { maVatTu, tenVatTu };
}

/**
 * Departments (Lib_PhongBan.TenPhongBan, compared case- and accent-insensitively) whose accounts
 * may place and cancel LSX material orders.
 */
export const MATERIAL_ORDER_DEPARTMENTS = ['XÍ NGHIỆP MAY 1', 'XÍ NGHIỆP MAY 2', 'DEVELOPER'];

/** Departments that always have both cutting (NguyenLieu) and sewing (PhuLieu) ordering permissions. */
export const FULL_ACCESS_MATERIAL_ORDER_DEPARTMENTS = ['DEVELOPER'];

/** SYS_Module.MId values distinguishing cutting vs sewing staff within XÍ NGHIỆP MAY 1 / 2. */
export const CUTTING_MODULE_ID = 4; // 04. Module Quản lý khâu cắt
export const SEWING_MODULE_ID = 5; // 05. Module Quản lý khâu may

export interface QuyenDatHangLSX {
  datHang: boolean;
  huyDon: boolean;
  datNguyenLieu: boolean;
  datPhuLieu: boolean;
  huyNguyenLieu: boolean;
  huyPhuLieu: boolean;
}

function normalizeDepartmentName(value?: string | null): string {
  return stripAccents(String(value ?? '').normalize('NFC').trim().toUpperCase());
}

const NORMALIZED_ORDER_DEPARTMENTS = new Set(
  MATERIAL_ORDER_DEPARTMENTS.map(normalizeDepartmentName),
);
const NORMALIZED_FULL_ACCESS_DEPARTMENTS = new Set(
  FULL_ACCESS_MATERIAL_ORDER_DEPARTMENTS.map(normalizeDepartmentName),
);

/**
 * Resolves per-account LSX ordering & cancellation permissions from active department names
 * and assigned SYS_Module IDs (Lib_TaiKhoan_Module).
 *
 * - DEVELOPER: full access to both cutting (NguyenLieu) and sewing (PhuLieu).
 * - XÍ NGHIỆP MAY 1 / 2:
 *   - MId = 4 (Quản lý khâu cắt) -> NguyenLieu (Nhà Cắt / Kho Vải)
 *   - MId = 5 (Quản lý khâu may) -> PhuLieu (Nhà May / Kho Phụ Liệu)
 *   - Both MId 4 and 5 -> both warehouses
 *   - Neither -> no ordering permission
 * - Other departments -> no ordering permission
 */
export function resolveQuyenDatHangLSX(
  departments: ReadonlyArray<string | null | undefined>,
  moduleIds: ReadonlyArray<number | string | null | undefined>,
): QuyenDatHangLSX {
  const normalizedDepts = departments.map(normalizeDepartmentName).filter(Boolean);

  if (normalizedDepts.some((dept) => NORMALIZED_FULL_ACCESS_DEPARTMENTS.has(dept))) {
    return {
      datHang: true,
      huyDon: true,
      datNguyenLieu: true,
      datPhuLieu: true,
      huyNguyenLieu: true,
      huyPhuLieu: true,
    };
  }

  const inAllowedDepartment = normalizedDepts.some((dept) =>
    NORMALIZED_ORDER_DEPARTMENTS.has(dept),
  );
  if (!inAllowedDepartment) {
    return {
      datHang: false,
      huyDon: false,
      datNguyenLieu: false,
      datPhuLieu: false,
      huyNguyenLieu: false,
      huyPhuLieu: false,
    };
  }

  const assignedModules = new Set(
    moduleIds.map((id) => Number(id)).filter((id) => Number.isFinite(id)),
  );
  const datNguyenLieu = assignedModules.has(CUTTING_MODULE_ID);
  const datPhuLieu = assignedModules.has(SEWING_MODULE_ID);

  return {
    datHang: datNguyenLieu || datPhuLieu,
    huyDon: datNguyenLieu || datPhuLieu,
    datNguyenLieu,
    datPhuLieu,
    huyNguyenLieu: datNguyenLieu,
    huyPhuLieu: datPhuLieu,
  };
}

export function hasKhoPermission(
  quyen: QuyenDatHangLSX,
  action: 'datHang' | 'huyDon',
  loaiKho: LoaiKho,
): boolean {
  if (action === 'datHang') {
    return loaiKho === 'NguyenLieu' ? quyen.datNguyenLieu : quyen.datPhuLieu;
  }
  return loaiKho === 'NguyenLieu' ? quyen.huyNguyenLieu : quyen.huyPhuLieu;
}
