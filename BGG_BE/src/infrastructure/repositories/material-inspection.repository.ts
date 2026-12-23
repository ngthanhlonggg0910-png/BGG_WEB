import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import sql from 'mssql';
import type {
  AccessoryInspectionStatusData,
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
}
