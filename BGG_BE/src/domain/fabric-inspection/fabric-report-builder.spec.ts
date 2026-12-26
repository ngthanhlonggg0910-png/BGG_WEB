import { describe, expect, it } from 'vitest';
import {
  buildFabricInspectionReportPayload,
  parseNumericFromText,
  resolveFabricDefectKey,
} from './fabric-report-builder.js';

describe('fabric-report-builder', () => {
  it('maps bilingual Vietnamese/English defect names to exact Desktop 17 keys', () => {
    expect(resolveFabricDefectKey('Misdraw/Mispick (Lỗi sợi)')).toBe(
      'MisdrawMispick',
    );
    expect(resolveFabricDefectKey('Color fly (Lẫn sợi)')).toBe('ColorFly');
    expect(resolveFabricDefectKey('Holes (Lỗ thủng)')).toBe('Holes');
    expect(resolveFabricDefectKey('Needle Lines (Đường chân kim)')).toBe(
      'NeedleLines',
    );
    expect(resolveFabricDefectKey('Creases (Nếp nhăn, gấp nếp)')).toBe(
      'Creases',
    );
    expect(resolveFabricDefectKey('Color shading (Loang màu)')).toBe(
      'ColorShading',
    );
    expect(resolveFabricDefectKey('Defect others (Lỗi khác)')).toBe('Other');
  });

  it('parses dual width and localized decimals safely', () => {
    expect(parseNumericFromText('53/60"')).toBe(53);
    expect(parseNumericFromText('146 CM')).toBe(146);
    expect(parseNumericFromText('10.139,5')).toBe(10139.5);
  });

  it('calculates 4-point and Korean metrics matching Desktop formulas', () => {
    const payload = buildFabricInspectionReportPayload({
      pkvIds: [63],
      masters: [
        {
          PKVId: 63,
          SoPhieuKiem: 'KV12260002',
          TenNganKH: 'EDO',
          MaHang: 'VT3QSBL611',
          Item: 'HC9416-3',
          ChungLoai: 'VẢI CHÍNH',
          MaMau: 'NAVY',
          TenNganNCC: 'EDO',
          NhanVienKiem: 'Tester',
          DVT: 'YDS',
        },
      ],
      supplementalMasters: new Map(),
      rolls: [
        {
          PKVId: 63,
          CTId: 103,
          MaCayVai: 'NAH261204853',
          SoRoll: 1,
          Lot: 'L01',
          SoLuongChungTu: 100,
          SoLuongThucTe: 100,
          KhoVaiTenTem: '60"',
          KhoVaiThucTe: '60"',
          DVT: 'YDS',
        },
      ],
      defects: [
        {
          CTId: 103,
          MaLoi: '01',
          TenLoi: 'Misdraw/Mispick (Lỗi sợi)',
          SoDiem: 1,
          SoLoi: 4,
          TongDiem: 4,
        },
        {
          CTId: 103,
          MaLoi: '03',
          TenLoi: 'Holes (Lỗ thủng)',
          SoDiem: 4,
          SoLoi: 2,
          TongDiem: 8,
        },
      ],
      widths: [],
    });

    expect(payload.rolls).toHaveLength(1);
    const roll = payload.rolls[0];
    expect(roll.totalPoints).toBe(12);
    expect(roll.totalDefectCount).toBe(6);
    // 12 * 3600 / (100 * 60) = 7.2 <= 25 -> PASS
    expect(roll.pointsPer100SquareYards).toBe(7.2);
    expect(roll.fourPointResult).toBe('PASS');
    expect(payload.fourPointLotResult).toBe('PASS');
    // Korean: 6 * 0.5 * 100 / 100 = 3% <= 50% -> PASS
    expect(roll.koreanDefectPercent).toBe(3);
    expect(roll.koreanResult).toBe('PASS');
  });

  it('preserves 3-part fabric weight format (123/125/124) and computes average for tolerance check', () => {
    const payload = buildFabricInspectionReportPayload({
      pkvIds: [70],
      masters: [
        {
          PKVId: 70,
          SoPhieuKiem: 'KV12260009',
          DinhLuongTieuChuan: 125,
        },
      ],
      supplementalMasters: new Map(),
      rolls: [
        {
          PKVId: 70,
          CTId: 201,
          MaCayVai: 'NAH261209999',
          SoLuongChungTu: 100,
          SoLuongThucTe: 100,
          KhoVaiThucTe: '150 CM',
          TrongLuongVai: '123/125/124',
          DVT: 'M',
        },
      ],
      defects: [],
      widths: [],
    });

    const roll = payload.rolls[0];
    expect(roll.fabricWeightText).toBe('123/125/124');
    expect(roll.fabricWeight).toBe(124);
    expect(roll.fabricWeightResult).toBe('PASS');
  });
});
