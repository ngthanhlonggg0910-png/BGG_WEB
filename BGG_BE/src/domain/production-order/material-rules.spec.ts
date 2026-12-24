import { describe, expect, it } from 'vitest';

import {
  CUTTING_MODULE_ID,
  SEWING_MODULE_ID,
  buildMaterialDisplay,
  classifyLoaiKho,
  hasKhoPermission,
  matchesColor,
  matchesSize,
  resolveQuyenDatHangLSX,
} from './material-rules.js';

describe('classifyLoaiKho', () => {
  it.each([
    ['NGUYÊN LIỆU', '', 'NguyenLieu'],
    ['Nguyen lieu', '', 'NguyenLieu'],
    ['Vải chính', '', 'NguyenLieu'],
    ['MEX', '', 'NguyenLieu'],
    ['VAI LOT', '', 'NguyenLieu'],
    ['PHỤ LIỆU', '', 'PhuLieu'],
    ['Phụ liệu - nhãn vải', '', 'PhuLieu'],
    ['Đệm vai', '', 'PhuLieu'],
    ['Chỉ may', '', 'PhuLieu'],
    ['', 'N.VAI01', 'NguyenLieu'],
    ['', 'P.CHI', 'PhuLieu'],
    ['', '', 'PhuLieu'],
  ])('%s / %s -> %s', (loai, mc, expected) => {
    expect(classifyLoaiKho(loai, mc)).toBe(expected);
  });
});

describe('matchesColor', () => {
  const row = { tenMau: 'RED', codeMau: '01' };

  it('matches whole values only', () => {
    expect(matchesColor('', 'DARK RED', row)).toBe(false);
    expect(matchesColor('101', '', row)).toBe(false);
    expect(matchesColor('', 'RED, BLUE', row)).toBe(true);
    expect(matchesColor('01 02', '', row)).toBe(true);
    expect(matchesColor('', 'RED - 01', row)).toBe(true);
  });

  it('preserves slashes inside colour names on multi-colour BOM lines (e.g. "L/GREY, NAVY")', () => {
    expect(matchesColor('', 'L/GREY, NAVY', { tenMau: 'L/GREY' })).toBe(true);
    expect(matchesColor('', 'L/GREY, NAVY', { tenMau: 'NAVY' })).toBe(true);
    expect(matchesColor('', 'L/GREY, NAVY', { tenMau: 'GREY' })).toBe(false);
    expect(matchesColor('', 'L/GREY, NAVY', { tenMau: 'L' })).toBe(false);
  });

  it('does not split single slash-named colours into partial false matches', () => {
    expect(matchesColor('', 'G/BLACK', { tenMau: 'G/BLACK' })).toBe(true);
    expect(matchesColor('', 'G/BLACK', { tenMau: 'BLACK' })).toBe(false);
    expect(matchesColor('', 'NAVY/WHITE', { tenMau: 'NAVY/WHITE' })).toBe(true);
    expect(matchesColor('', 'NAVY/WHITE', { tenMau: 'NAVY' })).toBe(false);
    expect(matchesColor('', 'NAVY/WHITE', { tenMau: 'WHITE' })).toBe(false);
    expect(matchesColor('', '09) L/GREY, 54) G/BLUE', { tenMau: '09) L/GREY' })).toBe(true);
    expect(matchesColor('', '09) L/GREY, 54) G/BLUE', { tenMau: 'L/GREY' })).toBe(true);
    expect(matchesColor('', '09) L/GREY, 54) G/BLUE', { tenMau: '54) G/BLUE' })).toBe(true);
    expect(matchesColor('', '09) L/GREY, 54) G/BLUE', { tenMau: '05) C/GREY' })).toBe(false);
  });

  it('applies colourless or ALL / ALL COLORS lines to every row', () => {
    expect(matchesColor('', '', row)).toBe(true);
    expect(matchesColor('ALL', '', row)).toBe(true);
    expect(matchesColor('', 'ALL COLORS', row)).toBe(true);
  });

  it('does not apply a coloured line to a row without colour', () => {
    expect(matchesColor('', 'RED', {})).toBe(false);
  });
});

describe('matchesSize', () => {
  it('matches exact size tokens', () => {
    expect(matchesSize('', 'XS, XL', { tenSize: 'S' })).toBe(false);
    expect(matchesSize('', 'XS, XL', { tenSize: 'L' })).toBe(false);
    expect(matchesSize('', 'XS, XL', { tenSize: 'XL' })).toBe(true);
    expect(matchesSize('S/M', '', { tenSize: 'M' })).toBe(true);
    expect(matchesSize('M', 'S M L', { tenSize: 'L' })).toBe(true);
  });

  it('applies ALL / FREE / empty to every size', () => {
    expect(matchesSize('', '', { tenSize: 'M' })).toBe(true);
    expect(matchesSize('FREE', '', { tenSize: 'M' })).toBe(true);
    expect(matchesSize('', 'ALL', { tenSize: 'M' })).toBe(true);
  });

  it('does not apply a sized line to a row without size', () => {
    expect(matchesSize('M', '', {})).toBe(false);
  });
});

describe('buildMaterialDisplay', () => {
  it('builds code and name like the BOM screen', () => {
    expect(
      buildMaterialDisplay({ Item: 'ITM1', MaMau: '01', MaChungLoai: 'N.VAI', DienGiai: 'Vải chính', Size: 'M' }),
    ).toEqual({ maVatTu: 'ITM1 (01)', tenVatTu: 'N.VAI - Vải chính [Cỡ: M]' });
  });
});

describe('resolveQuyenDatHangLSX', () => {
  it('grants cutting-only permissions when XÍ NGHIỆP MAY 1 has module 4', () => {
    const perms = resolveQuyenDatHangLSX(['XÍ NGHIỆP MAY 1'], [CUTTING_MODULE_ID]);
    expect(perms).toEqual({
      datHang: true,
      huyDon: true,
      datNguyenLieu: true,
      datPhuLieu: false,
      huyNguyenLieu: true,
      huyPhuLieu: false,
    });
    expect(hasKhoPermission(perms, 'datHang', 'NguyenLieu')).toBe(true);
    expect(hasKhoPermission(perms, 'datHang', 'PhuLieu')).toBe(false);
    expect(hasKhoPermission(perms, 'huyDon', 'NguyenLieu')).toBe(true);
    expect(hasKhoPermission(perms, 'huyDon', 'PhuLieu')).toBe(false);
  });

  it('grants sewing-only permissions when XÍ NGHIỆP MAY 1 has module 5', () => {
    const perms = resolveQuyenDatHangLSX(['XÍ NGHIỆP MAY 1'], [SEWING_MODULE_ID]);
    expect(perms).toEqual({
      datHang: true,
      huyDon: true,
      datNguyenLieu: false,
      datPhuLieu: true,
      huyNguyenLieu: false,
      huyPhuLieu: true,
    });
    expect(hasKhoPermission(perms, 'datHang', 'NguyenLieu')).toBe(false);
    expect(hasKhoPermission(perms, 'datHang', 'PhuLieu')).toBe(true);
  });

  it('grants both permissions when XÍ NGHIỆP MAY 2 has modules 4 and 5', () => {
    const perms = resolveQuyenDatHangLSX(['xi nghiep may 2'], [CUTTING_MODULE_ID, SEWING_MODULE_ID]);
    expect(perms).toEqual({
      datHang: true,
      huyDon: true,
      datNguyenLieu: true,
      datPhuLieu: true,
      huyNguyenLieu: true,
      huyPhuLieu: true,
    });
  });

  it('denies XÍ NGHIỆP MAY 1 without module 4 or 5', () => {
    const perms = resolveQuyenDatHangLSX(['XÍ NGHIỆP MAY 1'], [6, 13]);
    expect(perms.datHang).toBe(false);
    expect(perms.huyDon).toBe(false);
    expect(perms.datNguyenLieu).toBe(false);
    expect(perms.datPhuLieu).toBe(false);
  });

  it('grants full permissions to DEVELOPER regardless of modules', () => {
    const perms = resolveQuyenDatHangLSX(['DEVELOPER'], [1, 2, 6]);
    expect(perms).toEqual({
      datHang: true,
      huyDon: true,
      datNguyenLieu: true,
      datPhuLieu: true,
      huyNguyenLieu: true,
      huyPhuLieu: true,
    });
  });

  it('denies non-factory departments even with module 4 or 5', () => {
    const perms = resolveQuyenDatHangLSX(['TỔ KHO CÔNG TY'], [CUTTING_MODULE_ID, SEWING_MODULE_ID]);
    expect(perms.datHang).toBe(false);
    expect(perms.huyDon).toBe(false);
  });
});

