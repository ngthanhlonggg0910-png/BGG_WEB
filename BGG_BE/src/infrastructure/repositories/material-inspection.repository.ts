import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import sql from 'mssql';
import type {
  AccessoryInspectionManageItem,
  AccessoryInspectionReportPayload,
  AccessoryInspectionStatusData,
  AccessoryReportRowItem,
} from '../../application/dtos/material-inspection/material-inspection-response.dto.js';
import type {
  MaterialAccessoryDefect,
  MaterialInspectionAccessoryDefect,
} from '../../domain/entities/material-inspection.entity.js';
import type { IMaterialInspectionRepository } from '../../domain/repositories/material-inspection.repository.interface.js';
import { DatabaseService } from '../database/database.service.js';

@Injectable()
export class MaterialInspectionRepository implements IMaterialInspectionRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async getAccessoryDefects(): Promise<MaterialAccessoryDefect[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool.request().query(`
      SELECT
        Id,
        MaLoi,
        TenLoi,
        TenLoiEN,
        CAST(ISNULL(Nhe, 0) AS BIT) AS Nhe,
        CAST(ISNULL(Nang, 0) AS BIT) AS Nang,
        CAST(ISNULL(NghiemTrong, 0) AS BIT) AS NghiemTrong,
        CAST(ISNULL(IsActive, 1) AS BIT) AS IsActive
      FROM dbo.Lib_DSLoi_PhuLieu
      WHERE ISNULL(IsActive, 1) = 1
      ORDER BY MaLoi ASC
    `);

    return result.recordset;
  }

  async getAllAccessoryDefectsCatalog(): Promise<MaterialAccessoryDefect[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool.request().query(`
      SELECT
        a.Id,
        a.MaLoi,
        a.TenLoi,
        a.TenLoiEN,
        CAST(ISNULL(a.Nhe, 0) AS BIT) AS Nhe,
        CAST(ISNULL(a.Nang, 0) AS BIT) AS Nang,
        CAST(ISNULL(a.NghiemTrong, 0) AS BIT) AS NghiemTrong,
        CAST(ISNULL(a.IsActive, 1) AS BIT) AS IsActive,
        ISNULL(u.SoLanSuDung, 0) AS SoLanSuDung
      FROM dbo.Lib_DSLoi_PhuLieu a
      OUTER APPLY (
        SELECT COUNT(1) AS SoLanSuDung
        FROM dbo.WH_ChiTietPhieuGiamDinh_KiemPhuLieu b
        WHERE b.MaLoi = a.MaLoi
      ) u
      ORDER BY ISNULL(a.IsActive, 1) DESC, a.MaLoi ASC, a.Id ASC
    `);

    return (result.recordset || []).map((row) => ({
      Id: Number(row.Id),
      MaLoi: String(row.MaLoi ?? ''),
      TenLoi: String(row.TenLoi ?? ''),
      TenLoiEN: row.TenLoiEN != null ? String(row.TenLoiEN) : null,
      Nhe: Boolean(row.Nhe),
      Nang: Boolean(row.Nang),
      NghiemTrong: Boolean(row.NghiemTrong),
      IsActive: Boolean(row.IsActive),
      SoLanSuDung: Number(row.SoLanSuDung ?? 0),
    }));
  }

  async createAccessoryDefectCatalog(input: {
    maLoi: string;
    tenLoi: string;
    tenLoiEN: string | null;
    nhe: boolean;
    nang: boolean;
    nghiemTrong: boolean;
    isActive: boolean;
  }): Promise<MaterialAccessoryDefect> {
    const pool = await this.databaseService.getPool();

    const dup = await pool
      .request()
      .input('MaLoi', sql.NVarChar(50), input.maLoi)
      .query(`
        SELECT TOP 1 Id, MaLoi
        FROM dbo.Lib_DSLoi_PhuLieu
        WHERE UPPER(LTRIM(RTRIM(ISNULL(MaLoi, N'')))) = UPPER(LTRIM(RTRIM(@MaLoi)))
      `);

    if (dup.recordset.length > 0) {
      throw new ConflictException(
        `Mã lỗi [${input.maLoi}] đã tồn tại trong danh mục.`,
      );
    }

    const res = await pool
      .request()
      .input('MaLoi', sql.NVarChar(50), input.maLoi)
      .input('TenLoi', sql.NVarChar(500), input.tenLoi)
      .input('TenLoiEN', sql.NVarChar(500), input.tenLoiEN)
      .input('Nhe', sql.Bit, input.nhe)
      .input('Nang', sql.Bit, input.nang)
      .input('NghiemTrong', sql.Bit, input.nghiemTrong)
      .input('IsActive', sql.Bit, input.isActive)
      .query(`
        INSERT INTO dbo.Lib_DSLoi_PhuLieu (
          MaLoi, TenLoi, TenLoiEN, Nhe, Nang, NghiemTrong, IsActive
        )
        VALUES (
          @MaLoi, @TenLoi, @TenLoiEN, @Nhe, @Nang, @NghiemTrong, @IsActive
        );
        SELECT CAST(SCOPE_IDENTITY() AS BIGINT) AS NewId;
      `);

    const newId = Number(res.recordset[0]?.NewId);
    return {
      Id: newId,
      MaLoi: input.maLoi,
      TenLoi: input.tenLoi,
      TenLoiEN: input.tenLoiEN,
      Nhe: input.nhe,
      Nang: input.nang,
      NghiemTrong: input.nghiemTrong,
      IsActive: input.isActive,
      SoLanSuDung: 0,
    };
  }

  async updateAccessoryDefectCatalog(input: {
    id: number;
    maLoi: string;
    tenLoi: string;
    tenLoiEN: string | null;
    nhe: boolean;
    nang: boolean;
    nghiemTrong: boolean;
    isActive: boolean;
  }): Promise<MaterialAccessoryDefect> {
    const pool = await this.databaseService.getPool();
    const tx = new sql.Transaction(pool);

    await tx.begin(sql.ISOLATION_LEVEL.READ_COMMITTED);
    try {
      const existingRes = await new sql.Request(tx)
        .input('Id', sql.BigInt, input.id)
        .query(`
          SELECT TOP 1 Id, LTRIM(RTRIM(ISNULL(MaLoi, N''))) AS OldMaLoi
          FROM dbo.Lib_DSLoi_PhuLieu WITH (UPDLOCK, HOLDLOCK)
          WHERE Id = @Id
        `);

      if (!existingRes.recordset.length) {
        throw new NotFoundException(
          `Không tìm thấy danh mục lỗi phụ liệu có Id = ${input.id}`,
        );
      }

      const oldMaLoi = String(existingRes.recordset[0].OldMaLoi || '');

      const dup = await new sql.Request(tx)
        .input('Id', sql.BigInt, input.id)
        .input('MaLoi', sql.NVarChar(50), input.maLoi)
        .query(`
          SELECT TOP 1 Id
          FROM dbo.Lib_DSLoi_PhuLieu
          WHERE Id <> @Id
            AND UPPER(LTRIM(RTRIM(ISNULL(MaLoi, N'')))) = UPPER(LTRIM(RTRIM(@MaLoi)))
        `);

      if (dup.recordset.length > 0) {
        throw new ConflictException(
          `Mã lỗi [${input.maLoi}] đã tồn tại ở dòng khác trong danh mục.`,
        );
      }

      await new sql.Request(tx)
        .input('Id', sql.BigInt, input.id)
        .input('MaLoi', sql.NVarChar(50), input.maLoi)
        .input('TenLoi', sql.NVarChar(500), input.tenLoi)
        .input('TenLoiEN', sql.NVarChar(500), input.tenLoiEN)
        .input('Nhe', sql.Bit, input.nhe)
        .input('Nang', sql.Bit, input.nang)
        .input('NghiemTrong', sql.Bit, input.nghiemTrong)
        .input('IsActive', sql.Bit, input.isActive)
        .query(`
          UPDATE dbo.Lib_DSLoi_PhuLieu
          SET MaLoi = @MaLoi,
              TenLoi = @TenLoi,
              TenLoiEN = @TenLoiEN,
              Nhe = @Nhe,
              Nang = @Nang,
              NghiemTrong = @NghiemTrong,
              IsActive = @IsActive
          WHERE Id = @Id
        `);

      // Đồng bộ MaLoi trong lịch sử kiểm nếu đổi mã lỗi để không bị đứt liên kết
      if (oldMaLoi && oldMaLoi !== input.maLoi) {
        await new sql.Request(tx)
          .input('OldMaLoi', sql.NVarChar(50), oldMaLoi)
          .input('NewMaLoi', sql.NVarChar(50), input.maLoi)
          .query(`
            UPDATE dbo.WH_ChiTietPhieuGiamDinh_KiemPhuLieu
            SET MaLoi = @NewMaLoi
            WHERE MaLoi = @OldMaLoi
          `);
      }

      const usageRes = await new sql.Request(tx)
        .input('MaLoi', sql.NVarChar(50), input.maLoi)
        .query(`
          SELECT COUNT(1) AS Cnt
          FROM dbo.WH_ChiTietPhieuGiamDinh_KiemPhuLieu
          WHERE MaLoi = @MaLoi
        `);

      await tx.commit();

      return {
        Id: input.id,
        MaLoi: input.maLoi,
        TenLoi: input.tenLoi,
        TenLoiEN: input.tenLoiEN,
        Nhe: input.nhe,
        Nang: input.nang,
        NghiemTrong: input.nghiemTrong,
        IsActive: input.isActive,
        SoLanSuDung: Number(usageRes.recordset[0]?.Cnt ?? 0),
      };
    } catch (err) {
      await tx.rollback();
      throw err;
    }
  }

  async deleteAccessoryDefectCatalog(
    id: number,
  ): Promise<{ deleted: boolean; deactivated: boolean }> {
    const pool = await this.databaseService.getPool();

    const checkRes = await pool
      .request()
      .input('Id', sql.BigInt, id)
      .query(`
        SELECT TOP 1
          a.Id,
          a.MaLoi,
          (
            SELECT COUNT(1)
            FROM dbo.WH_ChiTietPhieuGiamDinh_KiemPhuLieu b
            WHERE b.MaLoi = a.MaLoi
          ) AS SoLanSuDung
        FROM dbo.Lib_DSLoi_PhuLieu a
        WHERE a.Id = @Id
      `);

    if (!checkRes.recordset.length) {
      throw new NotFoundException(
        `Không tìm thấy danh mục lỗi phụ liệu có Id = ${id}`,
      );
    }

    const soLanSuDung = Number(checkRes.recordset[0].SoLanSuDung ?? 0);
    if (soLanSuDung > 0) {
      await pool
        .request()
        .input('Id', sql.BigInt, id)
        .query(`
          UPDATE dbo.Lib_DSLoi_PhuLieu
          SET IsActive = 0
          WHERE Id = @Id
        `);
      return { deleted: false, deactivated: true };
    }

    const delRes = await pool
      .request()
      .input('Id', sql.BigInt, id)
      .query(`
        DELETE FROM dbo.Lib_DSLoi_PhuLieu
        WHERE Id = @Id
      `);

    if ((delRes.rowsAffected[0] ?? 0) === 0) {
      throw new BadRequestException('Không thể xóa dòng lỗi phụ liệu này.');
    }

    return { deleted: true, deactivated: false };
  }

  async getDeclaredAccessoryDefects(
    ctpgdId?: number,
  ): Promise<MaterialInspectionAccessoryDefect[]> {
    const pool = await this.databaseService.getPool();
    const request = pool.request();
    const hasFilter =
      ctpgdId !== undefined && Number.isSafeInteger(ctpgdId) && ctpgdId > 0;

    if (hasFilter) {
      request.input('CTPGDId', sql.BigInt, ctpgdId);
    }

    const result = await request.query(`
      SELECT
        b.Id,
        b.CTPGDId,
        b.MaLoi,
        ISNULL(a.TenLoi, b.MaLoi) AS TenLoi,
        a.TenLoiEN,
        CAST(ISNULL(a.Nhe, 0) AS BIT) AS Nhe,
        CAST(ISNULL(a.Nang, 0) AS BIT) AS Nang,
        CAST(ISNULL(a.NghiemTrong, 0) AS BIT) AS NghiemTrong,
        b.SoLuongLoi,
        b.TenNguoiTao,
        b.ThoiGian
      FROM dbo.WH_ChiTietPhieuGiamDinh_KiemPhuLieu b
      LEFT JOIN dbo.Lib_DSLoi_PhuLieu a ON a.MaLoi = b.MaLoi
      ${hasFilter ? 'WHERE b.CTPGDId = @CTPGDId' : ''}
      ORDER BY b.ThoiGian DESC, b.Id DESC
    `);

    return result.recordset;
  }

  async deleteDeclaredAccessoryDefect(id: number): Promise<number> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('Id', sql.BigInt, id)
      .query(`
        DELETE FROM WH_ChiTietPhieuGiamDinh_KiemPhuLieu
        WHERE Id = @Id
      `);

    return result.rowsAffected[0] ?? 0;
  }

  async getInspectionStatusByCtpgdId(
    ctpGdId: number,
  ): Promise<AccessoryInspectionStatusData | null> {
    const pool = await this.databaseService.getPool();
    const res = await pool
      .request()
      .input('CTPGDId', sql.BigInt, ctpGdId)
      .query(`
        SELECT TOP 1
          CTPGDId,
          LoaiTiLe,
          CONVERT(float, TiLe) AS TiLe,
          CONVERT(float, SLKiem) AS SLKiem,
          ChoXuLy
        FROM dbo.WH_ChiTietPhieuGiamDinh
        WHERE CTPGDId = @CTPGDId
      `);

    const row = res.recordset?.[0];
    if (!row) return null;

    return {
      CTPGDId: Number(row.CTPGDId),
      LoaiTiLe: row.LoaiTiLe != null ? String(row.LoaiTiLe).trim() : null,
      TiLe: row.TiLe != null ? Number(row.TiLe) : null,
      SLKiem: row.SLKiem != null ? Number(row.SLKiem) : null,
      ChoXuLy:
        row.ChoXuLy === null || row.ChoXuLy === undefined
          ? null
          : Boolean(row.ChoXuLy),
    };
  }

  async updateInspectionRate(
    tiLe: number,
    loaiTiLe: string,
    ctpGdId: number,
  ): Promise<AccessoryInspectionStatusData | null> {
    const pool = await this.databaseService.getPool();
    await pool
      .request()
      .input('TiLe', sql.Float, tiLe)
      .input('LoaiTiLe', sql.NVarChar(250), loaiTiLe)
      .input('CTPGDId', sql.BigInt, ctpGdId)
      .execute('wh_chitietphieugiamdinh_capnhat_tilekiem');

    // Khi chọn AQL % tùy chỉnh (AQL0), đảm bảo SLKiem được tính theo @TiLe mới vừa truyền
    if (loaiTiLe.trim().toUpperCase() === 'AQL0' && tiLe > 0) {
      await pool
        .request()
        .input('TiLe', sql.Float, tiLe)
        .input('CTPGDId', sql.BigInt, ctpGdId)
        .query(`
          DECLARE @TongSL FLOAT = 0;
          SELECT @TongSL = ISNULL(SUM(ISNULL(SL, 0)), 0)
          FROM dbo.WH_ChiTietPhieuGiamDinh_Cay
          WHERE CTPGDId = @CTPGDId;

          UPDATE dbo.WH_ChiTietPhieuGiamDinh
          SET TiLe = @TiLe,
              SLKiem = ROUND(@TongSL * @TiLe / 100.0, 0)
          WHERE CTPGDId = @CTPGDId;
        `);
    }

    return this.getInspectionStatusByCtpgdId(ctpGdId);
  }

  async updateHuongXuLy(
    Option: string,
    CTPGDId: number,
  ): Promise<{ KetQua: number }> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('Option', sql.NVarChar(200), Option)
      .input('CTPGDId', sql.BigInt, CTPGDId)
      .output('KetQua', sql.Int)
      .execute('wh_KiemPhuLieu_CapNhatHuongXuLy_Mobile');

    return {
      KetQua: result.output.KetQua,
    };
  }

  async updateTrangThai(
    PGDId: number,
    TrangThai: string,
    NoiDung: string,
    NguoiThayDoi: string,
    TaiKhoanThayDoi: string,
    MacAddress: string,
    ComputerName: string,
  ): Promise<{ KetQua: number }> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('PGDId', sql.BigInt, PGDId)
      .input('TrangThai', sql.NVarChar(200), TrangThai)
      .input('NoiDung', sql.NVarChar(200), NoiDung)
      .input('NguoiThayDoi', sql.NVarChar(200), NguoiThayDoi)
      .input('TaiKhoanThayDoi', sql.NVarChar(200), TaiKhoanThayDoi)
      .input('MACAddress', sql.NVarChar(200), MacAddress)
      .input('ComputerName', sql.NVarChar(200), ComputerName)
      .execute('wh_PhieuGiamDinh_CapNhatTrangThai');

    return {
      KetQua: result.recordset?.[0]?.KetQua ?? 0,
    };
  }

  async khaiBaoLoiPhuLieu(
    CTPGDId: number,
    MaLoi: string,
    SoLuongLoi: number,
    TenNguoiTao: string,
  ): Promise<{ KetQua: number }> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('CTPGDId', sql.BigInt, CTPGDId)
      .input('MaLoi', sql.NVarChar(200), MaLoi)
      .input('SoLuongLoi', sql.Float, SoLuongLoi)
      .input('TenNguoiTao', sql.NVarChar(200), TenNguoiTao)
      .output('KetQua', sql.Int)
      .execute('wh_UpdateOrInsertKiemPhuLieu_KhaiBaoLoiPL_Mobile');

    return {
      KetQua: result.output.KetQua,
    };
  }

  async getAccessoryManageList(filter: {
    tuNgay?: string;
    denNgay?: string;
    maPhieu?: string;
    maHang?: string;
    khachHang?: string;
    inspectionStatus?: 'ALL' | 'HAS_DEFECT' | 'PASS' | 'WAITING' | 'UNINSPECTED';
  }): Promise<{
    items: AccessoryInspectionManageItem[];
    tuNgay: string;
    denNgay: string;
  }> {
    const pool = await this.databaseService.getPool();

    let tuNgayStr = String(filter.tuNgay ?? '').trim();
    let denNgayStr = String(filter.denNgay ?? '').trim();

    if (!tuNgayStr || !denNgayStr) {
      const latestRes = await pool.request().query(`
        SELECT TOP 1 CONVERT(varchar(10), CAST(NgayGiamDinh AS DATE), 23) AS LatestDate
        FROM dbo.WH_PhieuGiamDinh
        WHERE UPPER(LTRIM(RTRIM(ISNULL(LoaiGiamDinh, N'')))) = N'PL'
        ORDER BY PGDId DESC
      `);
      const latestDate =
        latestRes.recordset?.[0]?.LatestDate ||
        new Date().toISOString().slice(0, 10);
      if (!denNgayStr) denNgayStr = latestDate;
      if (!tuNgayStr) {
        const d = new Date(`${denNgayStr}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() - 30);
        tuNgayStr = d.toISOString().slice(0, 10);
      }
    }

    const statusFilter = String(filter.inspectionStatus ?? 'ALL').toUpperCase();

    const result = await pool
      .request()
      .input('TuNgay', sql.Date, new Date(`${tuNgayStr}T00:00:00`))
      .input('DenNgay', sql.Date, new Date(`${denNgayStr}T00:00:00`))
      .input('MaPhieu', sql.NVarChar(100), String(filter.maPhieu ?? '').trim())
      .input('MaHang', sql.NVarChar(250), String(filter.maHang ?? '').trim())
      .input('KhachHang', sql.NVarChar(250), String(filter.khachHang ?? '').trim())
      .input('StatusFilter', sql.NVarChar(30), statusFilter)
      .query(`
        SELECT
          p.PGDId,
          ISNULL(p.MaPhieu, N'') AS MaPhieu,
          ISNULL(p.TrangThai, N'') AS TrangThai,
          p.NgayGiamDinh,
          p.NgayXacNhan,
          ISNULL(p.MaHang, N'') AS MaHang,
          ISNULL(p.DanhSachPO, N'') AS DanhSachPO,
          ISNULL(kh.TenKhachHangNew, ISNULL(kh.TenNgan, N'')) AS TenKhachHang,
          ISNULL(kh.TenNgan, N'') AS TenNganKH,
          ISNULL(p.TenNguoiTao, N'') AS TenNguoiTao,
          ISNULL(p.TenNguoiGiamDinh, N'') AS TenNguoiGiamDinh,
          ISNULL(p.TenNguoiXacNhan, N'') AS TenNguoiXacNhan,
          CASE
            WHEN ISNULL(kienStats.SoBarcodeKien, 0) > 0 THEN kienStats.SoBarcodeKien
            ELSE ISNULL(ctStats.SoThungMapped, 0)
          END AS SoKien,
          ISNULL(ctStats.SoVatTu, 0) AS SoVatTu,
          ISNULL(ctStats.SoVatTuPass, 0) AS SoVatTuPass,
          ISNULL(ctStats.SoVatTuChoXuLy, 0) AS SoVatTuChoXuLy,
          ISNULL(ctStats.SoVatTuChuaKiem, 0) AS SoVatTuChuaKiem,
          ISNULL(ctStats.SoDongLoi, 0) AS SoDongLoi,
          ISNULL(ctStats.TongSoLuongLoi, 0) AS TongSoLuongLoi,
          ISNULL(ctStats.TongSLKiem, 0) AS TongSLKiem
        FROM dbo.WH_PhieuGiamDinh p
        LEFT JOIN dbo.Lib_KhachHang kh ON kh.KHId = p.KHId
        OUTER APPLY (
          SELECT COUNT(1) AS SoBarcodeKien
          FROM dbo.Lib_BarcodeKien bk
          WHERE bk.PGDId = p.PGDId
        ) kienStats
        OUTER APPLY (
          SELECT
            COUNT(ct.CTPGDId) AS SoVatTu,
            SUM(CASE WHEN ct.ChoXuLy = 0 THEN 1 ELSE 0 END) AS SoVatTuPass,
            SUM(CASE WHEN ct.ChoXuLy = 1 THEN 1 ELSE 0 END) AS SoVatTuChoXuLy,
            SUM(CASE WHEN ct.ChoXuLy IS NULL THEN 1 ELSE 0 END) AS SoVatTuChuaKiem,
            SUM(ISNULL(defStats.DefectLines, 0)) AS SoDongLoi,
            ROUND(SUM(ISNULL(defStats.TotalDefectQty, 0)), 4) AS TongSoLuongLoi,
            ROUND(SUM(ISNULL(ct.SLKiem, 0)), 2) AS TongSLKiem,
            MAX(ISNULL(cayStats.SoThung, 0)) AS SoThungMapped
          FROM dbo.WH_ChiTietPhieuGiamDinh ct
          OUTER APPLY (
            SELECT
              COUNT(1) AS DefectLines,
              SUM(ISNULL(k.SoLuongLoi, 0)) AS TotalDefectQty
            FROM dbo.WH_ChiTietPhieuGiamDinh_KiemPhuLieu k
            WHERE k.CTPGDId = ct.CTPGDId AND ISNULL(k.SoLuongLoi, 0) > 0
          ) defStats
          OUTER APPLY (
            SELECT COUNT(DISTINCT NULLIF(LTRIM(RTRIM(ISNULL(c.QrTrangMapping, N''))), N'')) AS SoThung
            FROM dbo.WH_ChiTietPhieuGiamDinh_Cay c
            WHERE c.CTPGDId = ct.CTPGDId
          ) cayStats
          WHERE ct.PGDId = p.PGDId
        ) ctStats
        WHERE UPPER(LTRIM(RTRIM(ISNULL(p.LoaiGiamDinh, N'')))) = N'PL'
          AND ISNULL(p.TrangThai, N'') <> N'HUY'
          AND CAST(p.NgayGiamDinh AS DATE) BETWEEN @TuNgay AND @DenNgay
          AND (@MaPhieu = N'' OR p.MaPhieu LIKE N'%' + @MaPhieu + N'%')
          AND (@MaHang = N'' OR ISNULL(p.MaHang, N'') LIKE N'%' + @MaHang + N'%')
          AND (
            @KhachHang = N''
            OR ISNULL(kh.TenKhachHangNew, N'') LIKE N'%' + @KhachHang + N'%'
            OR ISNULL(kh.TenNgan, N'') LIKE N'%' + @KhachHang + N'%'
          )
          AND (
            @StatusFilter = N'ALL'
            OR (@StatusFilter = N'HAS_DEFECT' AND ISNULL(ctStats.SoDongLoi, 0) > 0)
            OR (@StatusFilter = N'PASS' AND ISNULL(ctStats.SoVatTuPass, 0) > 0 AND ISNULL(ctStats.SoVatTuChoXuLy, 0) = 0)
            OR (@StatusFilter = N'WAITING' AND ISNULL(ctStats.SoVatTuChoXuLy, 0) > 0)
            OR (@StatusFilter = N'UNINSPECTED' AND ISNULL(ctStats.SoVatTuChuaKiem, 0) = ISNULL(ctStats.SoVatTu, 0))
          )
        ORDER BY p.PGDId DESC
      `);

    const items: AccessoryInspectionManageItem[] = (result.recordset || []).map(
      (r) => ({
        PGDId: Number(r.PGDId),
        MaPhieu: String(r.MaPhieu || ''),
        TrangThai: String(r.TrangThai || ''),
        NgayGiamDinh: r.NgayGiamDinh ?? null,
        NgayXacNhan: r.NgayXacNhan ?? null,
        MaHang: String(r.MaHang || ''),
        DanhSachPO: String(r.DanhSachPO || ''),
        TenKhachHang: String(r.TenKhachHang || ''),
        TenNganKH: String(r.TenNganKH || ''),
        TenNguoiTao: String(r.TenNguoiTao || ''),
        TenNguoiGiamDinh: String(r.TenNguoiGiamDinh || ''),
        TenNguoiXacNhan: String(r.TenNguoiXacNhan || ''),
        SoKien: Number(r.SoKien ?? 0),
        SoVatTu: Number(r.SoVatTu ?? 0),
        SoVatTuPass: Number(r.SoVatTuPass ?? 0),
        SoVatTuChoXuLy: Number(r.SoVatTuChoXuLy ?? 0),
        SoVatTuChuaKiem: Number(r.SoVatTuChuaKiem ?? 0),
        SoDongLoi: Number(r.SoDongLoi ?? 0),
        TongSoLuongLoi: Number(r.TongSoLuongLoi ?? 0),
        TongSLKiem: Number(r.TongSLKiem ?? 0),
      }),
    );

    return {
      items,
      tuNgay: tuNgayStr,
      denNgay: denNgayStr,
    };
  }

  async getAccessoryReportData(
    pgdIds: number[],
  ): Promise<AccessoryInspectionReportPayload> {
    const cleanIds = Array.from(
      new Set(
        (pgdIds || [])
          .map(Number)
          .filter((id) => Number.isSafeInteger(id) && id > 0),
      ),
    );
    if (cleanIds.length === 0) {
      throw new BadRequestException(
        'Vui lòng chọn ít nhất 1 phiếu giám định phụ liệu.',
      );
    }

    const pool = await this.databaseService.getPool();
    const bindIds = (req: sql.Request) =>
      cleanIds.map((id, idx) => {
        req.input(`PGD${idx}`, sql.BigInt, id);
        return `@PGD${idx}`;
      });

    const headerReq = pool.request();
    const headerParams = bindIds(headerReq);

    const detailReq = pool.request();
    const detailParams = bindIds(detailReq);

    const defectReq = pool.request();
    const defectParams = bindIds(defectReq);

    const [headerRes, detailRes, defectRes] = await Promise.all([
      headerReq.query(`
        SELECT
          p.PGDId,
          ISNULL(p.MaPhieu, N'') AS MaPhieu,
          ISNULL(p.MaHang, N'') AS MaHang,
          ISNULL(p.DanhSachPO, N'') AS DanhSachPO,
          COALESCE(p.NgayNhanNL, p.NgayGiamDinh) AS NgayGiamDinh,
          p.NgayXacNhan,
          COALESCE(
            NULLIF(LTRIM(RTRIM(ISNULL(p.TenNguoiXacNhan, N''))), N''),
            NULLIF(LTRIM(RTRIM(ISNULL(p.TenNguoiGiamDinh, N''))), N''),
            ISNULL(p.TenNguoiTao, N'')
          ) AS NguoiLap,
          ISNULL(kh.TenKhachHangNew, ISNULL(kh.TenDayDu, ISNULL(kh.TenNgan, N''))) AS TenKhachHang,
          ISNULL(kh.TenNgan, N'') AS TenNganKH,
          (SELECT COUNT(1) FROM dbo.Lib_BarcodeKien bk WHERE bk.PGDId = p.PGDId) AS SoBarcodeKien
        FROM dbo.WH_PhieuGiamDinh p
        LEFT JOIN dbo.Lib_KhachHang kh ON kh.KHId = p.KHId
        WHERE p.PGDId IN (${headerParams.join(',')})
      `),
      detailReq.query(`
        SELECT
          ct.CTPGDId,
          ct.PGDId,
          ISNULL(p.MaPhieu, N'') AS MaPhieu,
          ISNULL(p.MaHang, N'') AS MaHang,
          ISNULL(npl.Item, N'') AS Item,
          ISNULL(npl.DienGiai, N'') AS DienGiai,
          ISNULL(npl.TenChungLoai, N'') AS TenChungLoai,
          ISNULL(npl.DVT, N'') AS DVT,
          ISNULL(npl.MaMau, N'') AS MaMau,
          ISNULL(npl.Size, N'') AS Size,
          ISNULL(npl.QuyCach, N'') AS QuyCach,
          COALESCE(
            NULLIF(LTRIM(RTRIM(ISNULL(ct.SoBill, N''))), N''),
            NULLIF(LTRIM(RTRIM(ISNULL(ct.ChungTu, N''))), N''),
            NULLIF(LTRIM(RTRIM(ISNULL(p.Bill, N''))), N''),
            ISNULL(ctFob.SoChungTu, N'')
          ) AS BillNo,
          ISNULL(ncc.TenNgan, ISNULL(ncc.TenNCCNew, ISNULL(ncc.TenDayDu, N''))) AS TenNCC,
          CONVERT(float, ISNULL(ct.SoLuongChungTuThucTe, ISNULL(ct.PKList, 0))) AS ListQty,
          CONVERT(float, ISNULL(cayAgg.ActualQty, 0)) AS ActualQty,
          CONVERT(float, ISNULL(ct.SLKiem, 0)) AS SLKiem,
          CONVERT(float, ISNULL(ct.SLKDat, 0)) AS SLKDat,
          ISNULL(ct.LoaiTiLe, N'') AS LoaiTiLe,
          CONVERT(float, ct.TiLe) AS TiLe,
          ct.ChoXuLy,
          ISNULL(ct.HuongXuLy, N'') AS HuongXuLy,
          ISNULL(soCtAgg.SoCT, N'') AS SoCT,
          ISNULL(cayAgg.SoThung, 0) AS SoThung
        FROM dbo.WH_ChiTietPhieuGiamDinh ct
        INNER JOIN dbo.WH_PhieuGiamDinh p ON p.PGDId = ct.PGDId
        INNER JOIN dbo.Lib_NguyenPhuLieu npl ON npl.VTId = ct.VTId
        LEFT JOIN dbo.OMM_DonHang_ChungTu ctFob ON ctFob.Id = ct.idChungTuFOB
        LEFT JOIN dbo.Lib_NhaCungCap ncc ON ncc.NCCId = ct.NCCId
        OUTER APPLY (
          SELECT
            ROUND(SUM(ISNULL(c.SL, 0)), 4) AS ActualQty,
            COUNT(DISTINCT NULLIF(LTRIM(RTRIM(ISNULL(c.QrTrangMapping, N''))), N'')) AS SoThung
          FROM dbo.WH_ChiTietPhieuGiamDinh_Cay c
          WHERE c.CTPGDId = ct.CTPGDId
        ) cayAgg
        OUTER APPLY (
          SELECT STUFF((
            SELECT DISTINCT N', ' + LTRIM(RTRIM(c2.MaSoKien))
            FROM dbo.WH_ChiTietPhieuGiamDinh_Cay c2
            WHERE c2.CTPGDId = ct.CTPGDId
              AND LTRIM(RTRIM(ISNULL(c2.MaSoKien, N''))) <> N''
            FOR XML PATH(''), TYPE
          ).value('.', 'NVARCHAR(MAX)'), 1, 2, N'') AS SoCT
        ) soCtAgg
        WHERE ct.PGDId IN (${detailParams.join(',')})
        ORDER BY ct.PGDId ASC, ct.CTPGDId ASC
      `),
      defectReq.query(`
        SELECT
          k.CTPGDId,
          k.MaLoi,
          ISNULL(l.TenLoi, k.MaLoi) AS TenLoi,
          ROUND(SUM(ISNULL(k.SoLuongLoi, 0)), 4) AS SoLuongLoi
        FROM dbo.WH_ChiTietPhieuGiamDinh_KiemPhuLieu k
        INNER JOIN dbo.WH_ChiTietPhieuGiamDinh ct ON ct.CTPGDId = k.CTPGDId
        LEFT JOIN dbo.Lib_DSLoi_PhuLieu l ON l.MaLoi = k.MaLoi
        WHERE ct.PGDId IN (${defectParams.join(',')})
          AND ISNULL(k.SoLuongLoi, 0) > 0
        GROUP BY k.CTPGDId, k.MaLoi, ISNULL(l.TenLoi, k.MaLoi)
        ORDER BY k.CTPGDId ASC, k.MaLoi ASC
      `),
    ]);

    const mergeDistinct = (vals: unknown[]): string => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const v of vals) {
        const s = String(v ?? '').trim();
        if (!s) continue;
        const k = s.toLowerCase();
        if (!seen.has(k)) {
          seen.add(k);
          out.push(s);
        }
      }
      return out.join(' / ');
    };

    const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

    const defectsByCtpgd = new Map<
      number,
      { maLoi: string; tenLoi: string; soLuongLoi: number }[]
    >();
    for (const d of defectRes.recordset || []) {
      const cid = Number(d.CTPGDId);
      const list = defectsByCtpgd.get(cid) || [];
      list.push({
        maLoi: String(d.MaLoi || '').trim(),
        tenLoi: String(d.TenLoi || d.MaLoi || '').trim(),
        soLuongLoi: round2(Number(d.SoLuongLoi || 0)),
      });
      defectsByCtpgd.set(cid, list);
    }

    const headers = headerRes.recordset || [];
    const details = detailRes.recordset || [];

    let totalBarcodeKien = 0;
    let earliestNgayVe: Date | null = null;
    let latestNgayLap: Date | null = null;
    for (const h of headers) {
      totalBarcodeKien += Number(h.SoBarcodeKien || 0);
      if (h.NgayGiamDinh) {
        const d = new Date(h.NgayGiamDinh);
        if (!Number.isNaN(d.getTime()) && (!earliestNgayVe || d < earliestNgayVe)) {
          earliestNgayVe = d;
        }
      }
      const lapRaw = h.NgayXacNhan || h.NgayGiamDinh;
      if (lapRaw) {
        const d = new Date(lapRaw);
        if (!Number.isNaN(d.getTime()) && (!latestNgayLap || d > latestNgayLap)) {
          latestNgayLap = d;
        }
      }
    }

    const formatAqlCode = (code: string, tiLe: number | null): string => {
      const c = String(code || '').trim().toUpperCase();
      if (!c) return '';
      if (c === 'AQL4') return 'AQL 4.0';
      if (c === 'AQL25') return 'AQL 2.5';
      if (c === 'AQL1') return 'AQL 1.0';
      if (c === 'AQL0') return tiLe && tiLe > 0 ? `AQL ${tiLe}%` : 'AQL %';
      return c;
    };

    const aqlLabels: string[] = [];
    const billNos: string[] = [];
    const nccs: string[] = [];
    let fallbackSoThung = 0;

    const rows: AccessoryReportRowItem[] = details.map((d, idx) => {
      const ctpgdId = Number(d.CTPGDId);
      const itemDefects = defectsByCtpgd.get(ctpgdId) || [];
      const sumDeclaredDefect = round2(
        itemDefects.reduce((s, x) => s + x.soLuongLoi, 0),
      );
      const listQty = round2(Number(d.ListQty || 0));
      const actualQty = round2(Number(d.ActualQty || 0));
      const checkingQty = round2(Number(d.SLKiem || 0));
      const defectQty =
        sumDeclaredDefect > 0 ? sumDeclaredDefect : round2(Number(d.SLKDat || 0));
      const defectPercent =
        checkingQty > 0
          ? round2((defectQty * 100) / checkingQty)
          : defectQty > 0
            ? 100
            : 0;

      let result: '' | 'PASS' | 'FAIL' = '';
      if (d.ChoXuLy === false || d.ChoXuLy === 0) result = 'PASS';
      else if (d.ChoXuLy === true || d.ChoXuLy === 1) result = 'FAIL';

      const aqlStr = formatAqlCode(d.LoaiTiLe, d.TiLe != null ? Number(d.TiLe) : null);
      if (aqlStr) aqlLabels.push(aqlStr);
      if (d.BillNo) billNos.push(d.BillNo);
      if (d.TenNCC) nccs.push(d.TenNCC);
      fallbackSoThung += Number(d.SoThung || 0);

      const noteParts: string[] = [];
      for (const def of itemDefects) {
        noteParts.push(`- ${def.tenLoi} (${def.soLuongLoi})`);
      }
      const huongXuLy = String(d.HuongXuLy || '').trim();
      if (huongXuLy) {
        noteParts.push(huongXuLy);
      }

      const itemText = String(d.Item || '').trim();
      const dienGiaiText = String(d.DienGiai || d.TenChungLoai || '').trim();
      const tenVatTu =
        itemText && dienGiaiText && !dienGiaiText.toLowerCase().includes(itemText.toLowerCase())
          ? `${itemText} - ${dienGiaiText}`
          : dienGiaiText || itemText;

      const coQuyCach = mergeDistinct([d.Size, d.QuyCach]);

      return {
        stt: idx + 1,
        ctpgdId,
        pgdId: Number(d.PGDId),
        maPhieu: String(d.MaPhieu || '').trim(),
        maHang: String(d.MaHang || '').trim(),
        tenVatTu,
        item: itemText,
        dienGiai: dienGiaiText,
        dvt: String(d.DVT || '').trim(),
        soCT: String(d.SoCT || '').trim(),
        mau: String(d.MaMau || '').trim(),
        coQuyCach,
        listQty,
        actualQty,
        checkingQty,
        defectQty,
        defectPercent,
        result,
        loaiTiLe: String(d.LoaiTiLe || '').trim(),
        tiLe: d.TiLe != null ? Number(d.TiLe) : null,
        defectNote: noteParts.join('\n'),
        defects: itemDefects,
      };
    });

    const summary = {
      totalRows: rows.length,
      totalListQty: round2(rows.reduce((s, r) => s + r.listQty, 0)),
      totalCheckingQty: round2(rows.reduce((s, r) => s + r.checkingQty, 0)),
      totalDefectQty: round2(rows.reduce((s, r) => s + r.defectQty, 0)),
      passCount: rows.filter((r) => r.result === 'PASS').length,
      failCount: rows.filter((r) => r.result === 'FAIL').length,
      uninspectedCount: rows.filter((r) => r.result === '').length,
    };

    return {
      pgdIds: cleanIds,
      soPhieuGD: mergeDistinct(headers.map((h) => h.MaPhieu)),
      khachHang: mergeDistinct(headers.map((h) => h.TenNganKH || h.TenKhachHang)),
      maHang: mergeDistinct(headers.map((h) => h.MaHang)),
      billNo: mergeDistinct(billNos),
      nhaCungCap: mergeDistinct(nccs),
      ngayVeKho: earliestNgayVe ? earliestNgayVe.toISOString() : null,
      soKien: totalBarcodeKien > 0 ? totalBarcodeKien : fallbackSoThung,
      danhSachPO: mergeDistinct(headers.map((h) => h.DanhSachPO)),
      tieuChuanAQL: mergeDistinct(aqlLabels) || 'Tối thiểu 10%',
      nguoiLap: mergeDistinct(headers.map((h) => h.NguoiLap)),
      ngayLap: latestNgayLap ? latestNgayLap.toISOString() : new Date().toISOString(),
      rows,
      summary,
    };
  }
}
