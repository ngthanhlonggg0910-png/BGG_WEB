import sql from 'mssql';
import { Injectable } from '@nestjs/common';
import { ITechnicalDepartmentRepository } from '../../domain/repositories/technical-department.repository.interface.js';
import { DatabaseService } from '../database/database.service.js';
import {
  TEC_BarcodeMau_UpdateTrangThai_Mobile,
  TEC_BarcodeMau_SelectThongTinKiemMau,
  TEC_GetGiayDeNghi_ByBarcodeMau,
  TEC_GetTrangThai_ByBarCodeMau,
  TEC_GetTrangThai_ByBarcodeMauAndLoai,
  TEC_KiemMau_DanhSachLoi,
  TEC_KiemMau_Detail_Insert,
  TEC_KiemMau_Detail_Select,
  TEC_KiemMau_Master_KiemTraTonTai,
  TEC_TaiLieuKyThuat_LayDanhSachFile_TheoBarcodeMau,
  TEC_DanhSachPhieuKiemMau_Insert,
  TEC_DanhSachPhieuKiemMau_GetByBarcodeMau,
  TEC_DanhSachPhieuKiemMau_GetCheckListByPKM,
  TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau,
  TEC_DanhSachPhieuKiemMau_UpdateGhiChu,
  TEC_BangThongSo_KiemTraCoTheDoThongSo,
  TEC_BangThongSo_LayDanhSachVersion,
  TEC_BangThongSo_LayDanhSachType,
  TEC_BangThongSo_For_QA_Or_Auto,
  ChecklistPermission,
} from '../../domain/entities/technical-department.js';

@Injectable()
export class TechnicalDepartmentRepository implements ITechnicalDepartmentRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async layThongTinGiayDeNghiTheoBarcodeMau(
    BarcodeMau: string,
  ): Promise<TEC_GetGiayDeNghi_ByBarcodeMau> {
    const pool = await this.databaseService.getPool();

    const result = await pool
      .request()
      .input('BarcodeMau', sql.NVarChar(200), BarcodeMau)
      .execute('TEC_GetGiayDeNghi_ByBarcodeMau');

    return result.recordset[0];
  }

  async layTrangThaiTheoBarcodeMau(
    BarcodeMau: string,
  ): Promise<TEC_GetTrangThai_ByBarCodeMau> {
    const pool = await this.databaseService.getPool();

    const result = await pool
      .request()
      .input('BarcodeMau', sql.NVarChar(200), BarcodeMau)
      .execute('TEC_GetTrangThai_ByBarCodeMau');

    return result.recordset[0];
  }

  async layDanhSachFileTaiLieuTheoBarcodeMau(
    BarcodeMau: string,
  ): Promise<TEC_TaiLieuKyThuat_LayDanhSachFile_TheoBarcodeMau[]> {
    const pool = await this.databaseService.getPool();

    const result = await pool
      .request()
      .input('BarcodeMau', sql.NVarChar(200), BarcodeMau)
      .execute('TEC_TaiLieuKyThuat_LayDanhSachFile_TheoBarcodeMau');
    return result.recordset;
  }

  async layTrangThaiTheoLoaiVaBarcodeMau(
    BarcodeMau: string,
    Loai: string,
  ): Promise<TEC_GetTrangThai_ByBarcodeMauAndLoai> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('BarcodeMau', sql.NVarChar(200), BarcodeMau)
      .input('Loai', sql.NVarChar(200), Loai)
      .execute('TEC_GetTrangThai_ByBarcodeMauAndLoai');
    return result.recordset[0];
  }

  async capNhatTrangThai_TEC_BarcodeMau(
    TrangThai: string,
    isSua: boolean,
    BarcodeMau: string,
    LoaiKiemMau: string,
  ): Promise<TEC_BarcodeMau_UpdateTrangThai_Mobile> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('TrangThai', sql.NVarChar(200), TrangThai)
      .input('isSua', sql.Bit, isSua)
      .input('Barcode', sql.NVarChar(200), BarcodeMau)
      .input('LoaiKiemMau', sql.NVarChar(200), LoaiKiemMau)
      .execute('TEC_BarcodeMau_UpdateTrangThai_Mobile');
    return result.recordset[0];
  }

  async TEC_BarcodeMau_SelectThongTinKiemMau(
    BarcodeMau: string,
    LoaiKiem: string,
  ): Promise<TEC_BarcodeMau_SelectThongTinKiemMau> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('barcode', sql.NVarChar(200), BarcodeMau)
      .input('loaiKiem', sql.NVarChar(200), LoaiKiem)
      .execute('TEC_KiemMau_ThongTinBarcode_Mobile');

    return result.recordset[0];
  }

  async layDanhSachLoi(): Promise<TEC_KiemMau_DanhSachLoi[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool.request().execute('TEC_KiemMau_DanhSachLoi');
    return result.recordset;
  }

  async TEC_KiemMau_Master_KiemTraTonTai(
    BarcodeMau: string,
    LoaiKiem: string,
    NguoiKiemMau: string,
    TKId: number,
  ): Promise<TEC_KiemMau_Master_KiemTraTonTai> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('BarcodeMau', sql.NVarChar(200), BarcodeMau)
      .input('LoaiKiem', sql.NVarChar(200), LoaiKiem)
      .input('NguoiKiemMau', sql.NVarChar(200), NguoiKiemMau)
      .input('TKId', sql.BigInt, TKId)
      .execute('TEC_KiemMau_Master_KiemTraTonTai');
    return result.recordset[0];
  }

  async TEC_KiemMau_Detail_Insert(
    IdKiemMauMaster: number,
    BarcodeMau: string,
    ViTriLoi: string,
    NguoiKhaiBao: string,
    MucDoNghiemTrong: string,
    MaLoi: string,
    TenLoi: string,
    CumLoiId: number,
    SL: number,
    BienPhapXuLy: string,
    GhiChu: string,
    LoaiKiem: string,
    Image: string | null,
  ): Promise<TEC_KiemMau_Detail_Insert> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('IdKiemMauMaster', sql.BigInt, IdKiemMauMaster)
      .input('BarcodeMau', sql.NVarChar(200), BarcodeMau)
      .input('ViTriLoi', sql.NVarChar(200), ViTriLoi)
      .input('NguoiKhaiBao', sql.NVarChar(200), NguoiKhaiBao)
      .input('MucDoNghiemTrong', sql.NVarChar(200), MucDoNghiemTrong)
      .input('MaLoi', sql.NVarChar(200), MaLoi)
      .input('TenLoi', sql.NVarChar(200), TenLoi)
      .input('CumLoiId', sql.BigInt, CumLoiId)
      .input('SL', sql.BigInt, SL)
      .input('BienPhapXuLy', sql.NVarChar(200), BienPhapXuLy)
      .input('GhiChu', sql.NVarChar(sql.MAX), GhiChu)
      .input('LoaiKiem', sql.NVarChar(200), LoaiKiem)
      .input('Image', sql.NVarChar(1000), Image || null)
      .execute('TEC_KiemMau_Detail_Insert');
    return result.recordset[0];
  }

  async TEC_KiemMau_Detail_Select(
    BarcodeMau: string,
  ): Promise<TEC_KiemMau_Detail_Select[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('BarcodeMau', sql.NVarChar(200), BarcodeMau)
      .query(
        `
          select
            a.IdDetail,
            a.IdKiemMauMaster,
            a.BarcodeMau,
            a.ViTriLoi,
            a.NguoiKhaiBao,
            a.ThoiGianKhaiBao,
            a.MucDoNghiemTrong,
            a.MaLoi,
            a.TenLoi,
            a.SL,
            a.ImagePath,
            a.BienPhapXuLy,
            a.GhiChu,
            a.CumLoiId,
            a.KetQuaCuoi,
            a.LoaiKiem,
            b.ten as TenCumLoi
          from TEC_KiemMau_Detail a
          join TEC_CumLoi b on a.CumLoiId = b.id
          where a.BarcodeMau = @BarcodeMau
       `,
      );
    return result.recordset;
  }

  async TEC_KiemMau_Detail_Delete(IdDetail: number): Promise<number> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('IdDetail', sql.BigInt, IdDetail)
      .query('DELETE FROM TEC_KiemMau_Detail WHERE IdDetail = @IdDetail');

    return result.rowsAffected[0] ?? 0;
  }

  async TEC_KiemMau_Detail_LayImagePath(
    IdDetail: number,
  ): Promise<string | null | undefined> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('IdDetail', sql.BigInt, IdDetail)
      .query(
        'SELECT ImagePath FROM dbo.TEC_KiemMau_Detail WHERE IdDetail = @IdDetail',
      );

    if (!result.recordset[0]) return undefined;
    return result.recordset[0].ImagePath ?? null;
  }

  async TEC_KiemMau_Detail_DemSuDungImagePath(
    ImagePath: string,
  ): Promise<number> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('ImagePath', sql.NVarChar(1000), ImagePath)
      .query(
        'SELECT COUNT_BIG(1) AS ReferenceCount FROM dbo.TEC_KiemMau_Detail WHERE ImagePath = @ImagePath',
      );

    return Number(result.recordset[0]?.ReferenceCount ?? 0);
  }

  async TEC_KiemMau_Detail_Update(
    IdDetail: number,
    IdKiemMauMaster: number,
    BarcodeMau: string,
    ViTriLoi: string,
    NguoiKhaiBao: string,
    MucDoNghiemTrong: string,
    MaLoi: string,
    TenLoi: string,
    CumLoiId: number,
    SL: number,
    BienPhapXuLy: string,
    GhiChu: string,
    LoaiKiem: string,
    Image: string | null,
    RemoveImage: boolean,
  ): Promise<{ UpdatedId: number }> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('IdDetail', sql.BigInt, IdDetail)
      .input('IdKiemMauMaster', sql.BigInt, IdKiemMauMaster)
      .input('BarcodeMau', sql.NVarChar(200), BarcodeMau)
      .input('ViTriLoi', sql.NVarChar(200), ViTriLoi)
      .input('NguoiKhaiBao', sql.NVarChar(200), NguoiKhaiBao)
      .input('MucDoNghiemTrong', sql.NVarChar(200), MucDoNghiemTrong)
      .input('MaLoi', sql.NVarChar(200), MaLoi)
      .input('TenLoi', sql.NVarChar(200), TenLoi)
      .input('CumLoiId', sql.BigInt, CumLoiId)
      .input('SL', sql.Int, SL)
      .input('BienPhapXuLy', sql.NVarChar(200), BienPhapXuLy)
      .input('GhiChu', sql.NVarChar(sql.MAX), GhiChu)
      .input('LoaiKiem', sql.NVarChar(200), LoaiKiem)
      .input('Image', sql.NVarChar(1000), Image)
      .input('RemoveImage', sql.Bit, RemoveImage)
      .execute('TEC_KiemMau_Detail_Update');
    return result.recordset[0];
  }

  async TEC_KiemMau_LayDanhSachNVMM(
    BarcodeMau: string,
  ): Promise<{ TenNhanVienMayMau: string }[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('BarcodeMau', sql.NVarChar(200), BarcodeMau)
      .execute('TEC_KiemMau_LayDanhSachNVMM');
    return result.recordset;
  }

  async TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp(
    BarcodeMau: string,
    DanhSach: string,
  ): Promise<void> {
    const pool = await this.databaseService.getPool();
    await pool
      .request()
      .input('BarcodeMau', sql.NVarChar(200), BarcodeMau)
      .input('DanhSach', sql.NVarChar(sql.MAX), DanhSach)
      .execute('TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp');
  }

  async TEC_DanhSachPhieuKiemMau_Insert(
    MaHang: string,
    Mua: string,
    LoaiMau: string,
    MaTemSP: string,
    TenNguoiTao: string,
    TKId: number,
  ): Promise<TEC_DanhSachPhieuKiemMau_Insert> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('MaHang', sql.NVarChar(100), MaHang)
      .input('Mua', sql.NVarChar(100), Mua)
      .input('LoaiMau', sql.NVarChar(100), LoaiMau)
      .input('MaTemSP', sql.NVarChar(100), MaTemSP)
      .input('TenNguoiTao', sql.NVarChar(255), TenNguoiTao)
      .input('TKId', sql.BigInt, TKId)
      .execute('TEC_DanhSachPhieuKiemMau_Insert');

    return result.recordset[0];
  }

  async TEC_DanhSachPhieuKiemMau_GetByBarcodeMau(
    BarcodeMau: string,
  ): Promise<TEC_DanhSachPhieuKiemMau_GetByBarcodeMau> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('BarcodeMau', sql.NVarChar(100), BarcodeMau)
      .query(
        `
          SELECT TOP 1
            Id,
            MaHang,
            Mua,
            LoaiMau,
            MaTemSP,
            TenNguoiTao,
            ThoiGianTao,
            TKId,
            GhiChu
          FROM TEC_DanhSachPhieuKiemMau
          WHERE MaTemSP = @BarcodeMau;
        `,
      );

    return result.recordset[0];
  }

  async TEC_DanhSachPhieuKiemMau_GetCheckListByPKM(
    IdPKM: number,
  ): Promise<TEC_DanhSachPhieuKiemMau_GetCheckListByPKM[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('IdPKM', sql.Int, IdPKM)
      .execute('TEC_DanhSachPhieuKiemMau_GetCheckListByPKM');

    return result.recordset;
  }

  async TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau(
    IdChiTiet: number,
    QA: boolean,
    DuyetMau: boolean,
    transaction?: sql.Transaction,
  ): Promise<TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau> {
    const pool = await this.databaseService.getPool();
    const request = transaction
      ? transaction.request()
      : (await this.databaseService.getPool()).request();

    const result = await request
      .input('IdChiTiet', sql.BigInt, IdChiTiet)
      .input('QA', sql.Bit, QA)
      .input('DuyetMau', sql.Bit, DuyetMau).execute(`
        TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau
      `);
    return (
      result.recordset[0] ?? {
        RowsAffected: 0,
      }
    );
  }

  async TEC_DanhSachPhieuKiemMau_UpdateGhiChu(
    MaTemSP: string,
    GhiChu: string | null,
  ): Promise<TEC_DanhSachPhieuKiemMau_UpdateGhiChu> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('MaTemSP', sql.NVarChar(100), MaTemSP)
      .input('GhiChu', sql.NVarChar(sql.MAX), GhiChu)
      .execute('TEC_DanhSachPhieuKiemMau_UpdateGhiChu');

    return result.recordset[0];
  }

  async TEC_BangThongSo_KiemTraCoTheDoThongSo(
    BarcodeMau: string,
  ): Promise<TEC_BangThongSo_KiemTraCoTheDoThongSo> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('BarcodeMau', sql.NVarChar(200), BarcodeMau)
      .execute('TEC_BangThongSo_KiemTraCoTheDoThongSo');

    return result.recordset[0];
  }

  async TEC_BangThongSo_LayDanhSachVersion(
    MaHang: string,
    Mua: string,
  ): Promise<TEC_BangThongSo_LayDanhSachVersion[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('MaHang', sql.NVarChar(200), MaHang)
      .input('Mua', sql.NVarChar(200), Mua)
      .execute('TEC_BangThongSo_LayDanhSachVersion');

    return result.recordset;
  }

  async TEC_BangThongSo_LayDanhSachType(
    MaHang: string,
    Mua: string,
    Version: number,
    isBanHanh: boolean,
  ): Promise<TEC_BangThongSo_LayDanhSachType[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('MaHang', sql.NVarChar(200), MaHang)
      .input('Mua', sql.NVarChar(200), Mua)
      .input('Version', sql.Int, Version)
      .input('isBanHanh', sql.Bit, isBanHanh)
      .execute('TEC_BangThongSo_LayDanhSachType');

    return result.recordset;
  }

  async TEC_BangThongSo_For_QA_Or_Auto(
    BarcodeMau: string,
    Loai: string,
    NguoiTao: string,
    Type: string,
    TkId: number,
    Version: number,
    LoaiAoQuan: string | null,
  ): Promise<TEC_BangThongSo_For_QA_Or_Auto[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('BarcodeMau', sql.NVarChar(255), BarcodeMau)
      .input('Loai', sql.NVarChar(255), Loai)
      .input('NguoiTao', sql.NVarChar(255), NguoiTao)
      .input('Type', sql.NVarChar(50), Type)
      .input('TkId', sql.BigInt, TkId)
      .input('Version', sql.Int, Version)
      .input('LoaiAoQuan', sql.NVarChar(255), LoaiAoQuan)
      .execute('TEC_BangThongSo_For_QA_Or_Auto_Web');

    return result.recordset;
  }

  async TEC_BangThongSo_Update_MayMau_Details(
    GiaTri: number | null,
    TkUpdateId: number | null,
    NguoiUpdate: string | null,
    ThoiGianUpdate: Date | null,
    BarcodeMau: string | null,
    ViTriId: number | null,
    MaViTri: string | null,
    Size: string | null,
    Loai: string | null,
    MaMayMau: string | null,
    MacAddress: string | null,
  ): Promise<void> {
    const pool = await this.databaseService.getPool();
    await pool
      .request()
      .input('GiaTri', sql.Decimal(18, 2), GiaTri)
      .input('TkUpdateId', sql.BigInt, TkUpdateId)
      .input('NguoiUpdate', sql.NVarChar(255), NguoiUpdate)
      .input('ThoiGianUpdate', sql.DateTime, ThoiGianUpdate)
      .input('BarcodeMau', sql.NVarChar(255), BarcodeMau)
      .input('ViTriId', sql.BigInt, ViTriId)
      .input('MaViTri', sql.NVarChar(255), MaViTri)
      .input('Size', sql.NVarChar(255), Size)
      .input('Loai', sql.NVarChar(255), Loai)
      .input('MaMayMau', sql.NVarChar(255), MaMayMau)
      .input('MacAddress', sql.NVarChar(255), MacAddress)
      .execute('TEC_BangThongSo_Update_MayMau_Details');
  }

  async TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo(
    KetQuaDo: string | null,
    BangThongSoMayMauId: number,
    Loai: string,
  ): Promise<void> {
    const pool = await this.databaseService.getPool();
    await pool
      .request()
      .input('KetQuaDo', sql.NVarChar(255), KetQuaDo)
      .input('BangThongSoMayMauId', sql.BigInt, BangThongSoMayMauId)
      .input('Loai', sql.NVarChar(255), Loai)
      .query(`
        UPDATE dbo.TEC_BangThongSo_ViTri_Size_Details
        SET KetQuaDo = @KetQuaDo
        WHERE BangThongSoMayMauId = @BangThongSoMayMauId
          AND Loai = @Loai;
      `);
  }

  async TEC_BangThongSo_Update_Lock_MayMau(
    IsLock: boolean,
    TkIdLock: number,
    NguoiLock: string,
    BarcodeMau: string,
    Size: string,
    Loai: string,
    MaMayMau: string,
  ): Promise<void> {
    const pool = await this.databaseService.getPool();
    await pool
      .request()
      .input('IsLock', sql.Bit, IsLock)
      .input('TkIdLock', sql.BigInt, TkIdLock)
      .input('NguoiLock', sql.NVarChar(255), NguoiLock)
      .input('BarcodeMau', sql.NVarChar(255), BarcodeMau)
      .input('Size', sql.NVarChar(255), Size)
      .input('Loai', sql.NVarChar(255), Loai)
      .input('MaMayMau', sql.NVarChar(255), MaMayMau)
      .execute('TEC_BangThongSo_Update_Lock_MayMau');
  }

  async TEC_BangThongSo_Get_Lock_Or_Not(
    BarcodeMau: string,
    Size: string,
    Loai: string,
    MaMayMau: string,
    Type: string | null,
  ): Promise<{ isLockResult: boolean }> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('BarcodeMau', sql.NVarChar(255), BarcodeMau)
      .input('Size', sql.NVarChar(255), Size)
      .input('Loai', sql.NVarChar(255), Loai)
      .input('MaMayMau', sql.NVarChar(255), MaMayMau)
      .input('Type', sql.NVarChar(255), Type)
      .execute('TEC_BangThongSo_Get_Lock_Or_Not');

    return {
      isLockResult: Boolean(result.recordset[0]?.isLockResult),
    };
  }

  async layQuyenChecklist(TKId: number): Promise<ChecklistPermission> {
    const pool = await this.databaseService.getPool();
    const [qaResult, duyetMauResult] = await Promise.all([
      pool
        .request()
        .input('TKId', sql.BigInt, TKId)
        .execute('GetPhanQuyenQA_CheckList'),

      pool
        .request()
        .input('TKId', sql.BigInt, TKId)
        .execute('GetPhanQuyenDuyetMau_CheckList'),
    ]);

    return {
      canCheckQA: Number(qaResult.recordset[0]?.PhanQuyen ?? 0) > 0,
      canApproveSample: Number(duyetMauResult.recordset[0]?.PhanQuyen ?? 0) > 0,
    };
  }
}
