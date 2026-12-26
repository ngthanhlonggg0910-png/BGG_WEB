import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import sql from 'mssql';
import { IFabricInspectionRepository } from '../../domain/repositories/fbabric-inspection.repository.interface.js';
import { DatabaseService } from '../database/database.service.js';
import {
  QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi,
  QM_PhieuKiemVai_Cay_ChiTiet,
  QM_PhieuKiemVai_CayVai_TheoPKVId,
  QM_PhieuKiemVai_TheoTKId,
  QM_DoKhoVai,
  QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile,
  QM_PhieuKiemVai_ThemCayVaoPhieu,
  QM_PhieuKiemVai_XoaPhieu,
  type FabricInspectionMasterItem,
} from '../../domain/entities/fbabric-inspection.js';
import {
  buildFabricInspectionReportPayload,
  type FabricInspectionReportPayload,
} from '../../domain/fabric-inspection/fabric-report-builder.js';

@Injectable()
export class FabricInspectionRepository implements IFabricInspectionRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async loadPhieuTheoTKId(
    TKId: number,
    MaHang: string,
  ): Promise<QM_PhieuKiemVai_TheoTKId[]> {
    const pool = await this.databaseService.getPool();
    const maHangFilter = String(MaHang ?? '').trim();

    const result = await pool
      .request()
      .input('TKId', sql.BigInt, TKId)
      .input('MaHang', sql.NVarChar(500), maHangFilter)
      .query(`
        DECLARE @TenNV NVARCHAR(500) = N'';
        SELECT TOP 1 @TenNV = LTRIM(RTRIM(ISNULL(nv.HoVaTenLot, N'') + N' ' + ISNULL(nv.Ten, N'')))
        FROM dbo.Lib_TaiKhoan tk
        INNER JOIN dbo.Lib_NhanVien_TaiKhoan nvt
          ON nvt.TenDangNhap = tk.TenDangNhap AND nvt.isActived = 1
        INNER JOIN dbo.Lib_NhanVien nv ON nv.NVId = nvt.NVId
        WHERE tk.UId = @TKId;

        SELECT
          p.PKVId,
          p.SoPhieuKiem,
          ISNULL(ncc.TenNgan, N'') AS TenNgan,
          ISNULL(dh.MaHang, N'') AS MaHang,
          p.CumPO,
          p.NgayNhanVai,
          p.NgayKiemVai,
          p.SoLuongNhan,
          p.SoLuongKiem,
          p.ChungLoai,
          p.NhanVienKiem,
          p.Item,
          p.ChungTu,
          p.TrangThai,
          p.MaMau,
          p.CumPO AS Art,
          p.LOT
        FROM dbo.QM_PhieuKiemVai p
        LEFT JOIN dbo.OMM_DonHang dh ON p.DHId = dh.DHId
        LEFT JOIN dbo.Lib_NhaCungCap ncc ON ncc.NCCId = p.NCCId
        WHERE ISNULL(p.TrangThai, N'') <> N'HoanTat'
          AND (
            p.TKId = @TKId
            OR (
              @TenNV <> N''
              AND LTRIM(RTRIM(ISNULL(p.NhanVienKiem, N''))) = @TenNV
            )
          )
          AND (
            @MaHang = N''
            OR ISNULL(dh.MaHang, N'') LIKE N'%' + @MaHang + N'%'
          )
        ORDER BY p.NgayKiemVai DESC, p.SoPhieuKiem DESC
      `);

    return result.recordset || [];
  }

  async loadCayVaiTheoPhieuKiem(
    PKVId: number,
    MaCay: string,
  ): Promise<QM_PhieuKiemVai_CayVai_TheoPKVId[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('PKVId', sql.BigInt, PKVId)
      .input('MaCay', sql.NVarChar(200), MaCay)
      .execute('QM_PhieuKiemVai_CayVai_TheoPKVId');

    const rows: QM_PhieuKiemVai_CayVai_TheoPKVId[] = result.recordset || [];
    if (rows.length === 0) return rows;

    const ctIds = Array.from(
      new Set(
        rows
          .map((r) => Number(r.CTId))
          .filter((id) => Number.isSafeInteger(id) && id > 0),
      ),
    );
    if (ctIds.length === 0) return rows;

    try {
      const extraReq = pool.request();
      const paramNames = ctIds.map((id, idx) => {
        extraReq.input(`ct${idx}`, sql.BigInt, id);
        return `@ct${idx}`;
      });
      const extraRes = await extraReq.query(`
        SELECT
          c.CTId,
          CONVERT(float, c.BuLoi) AS BuLoi,
          ISNULL(NULLIF(LTRIM(RTRIM(ISNULL(npl.DVT, N''))), N''), N'') AS DVT
        FROM dbo.QM_PhieuKiemVai_CayVai c
        LEFT JOIN dbo.Lib_NguyenPhuLieu npl ON npl.VTId = c.VTId
        WHERE c.CTId IN (${paramNames.join(',')})
      `);

      const extraMap = new Map<number, { BuLoi: number | null; DVT: string }>();
      for (const ex of extraRes.recordset || []) {
        extraMap.set(Number(ex.CTId), {
          BuLoi:
            ex.BuLoi === null || ex.BuLoi === undefined
              ? null
              : Number(ex.BuLoi),
          DVT: String(ex.DVT || '').trim(),
        });
      }

      for (const row of rows) {
        const extra = extraMap.get(Number(row.CTId));
        if (extra) {
          row.BuLoi = extra.BuLoi;
          row.DVT = extra.DVT || null;
        }
      }
    } catch {
      // Giữ tương thích nếu môi trường chưa có cột BuLoi
    }

    return rows;
  }

  async loadDanhSachLoi(
    ViTri: string,
  ): Promise<QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('ViTri', sql.NVarChar(50), ViTri)
      .execute('QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi');
    return result.recordset;
  }

  async layChiTietCayVai(CTId: number): Promise<QM_PhieuKiemVai_Cay_ChiTiet[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool.request().input('CTId', sql.BigInt, CTId).query(`
        SELECT CTLId, MaLoi, TenLoi, ViTri, TongDiem AS TongDIem
        FROM QM_PhieuKiemVai_Cay_ChiTiet
        WHERE CTId = @CTId
      `);
    return result.recordset;
  }

  async themLoiCayVai(
    CTId: number,
    MaLoi: string,
    TenLoi: string,
    ViTriKiem: string,
    SoDiem: number,
    TuViTri: number,
    DenViTri: number,
    SoLoi: number,
    TongDiem: number,
    SoDiemTrungBinh: number,
    SoYard: number,
  ): Promise<void> {
    const pool = await this.databaseService.getPool();
    await pool
      .request()
      .input('CTId', sql.BigInt, CTId)
      .input('MaLoi', sql.NVarChar(200), MaLoi)
      .input('TenLoi', sql.NVarChar(200), TenLoi)
      .input('ViTriKiem', sql.NVarChar(200), ViTriKiem)
      .input('SoDiem', sql.BigInt, SoDiem)
      .input('TuViTri', sql.BigInt, TuViTri)
      .input('DenViTri', sql.BigInt, DenViTri)
      .input('SoLoi', sql.BigInt, SoLoi)
      .input('TongDiem', sql.Float, TongDiem)
      .input('SoDiemTrungBinh', sql.Float(), SoDiemTrungBinh)
      .input('SoYard', sql.Float(), SoYard)
      .execute('QM_PhieuKiemVai_Cay_ChiTiet_ThemMoi');
  }

  async doKho(
    CTId: number,
    ViTri: string,
    KhoCM: number,
    KhoIN: number,
  ): Promise<void> {
    const pool = await this.databaseService.getPool();
    await pool
      .request()
      .input('CTId', sql.BigInt, CTId)
      .input('ViTri', sql.NVarChar(200), ViTri)
      .input('KhoCM', sql.Float, KhoCM)
      .input('KhoIN', sql.Float, KhoIN)
      .execute('QM_DoKhoVai_ThemMoi');
  }

  async layKetQuaDo(CTId: number): Promise<QM_DoKhoVai[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('CTId', sql.BigInt, CTId)
      .query('select * from QM_DoKhoVai where CTId = @CTId');
    return result.recordset;
  }

  async capNhatGhiChuHuongXuLyCayVai(
    CTId: number,
    GhiChu: string,
    HuongXuLy: string,
  ): Promise<void> {
    const pool = await this.databaseService.getPool();
    await pool
      .request()
      .input('CTId', sql.BigInt, CTId)
      .input('GhiChu', sql.NVarChar(sql.MAX), GhiChu)
      .input('HuongXuLy', sql.NVarChar(sql.MAX), HuongXuLy)
      .execute('QM_PhieuKiemVai_CayVai_CapNhatGhiChu');
  }

  async xoaCayVai(
    CTId: number,
    CayId: number,
    MaCayVai: string,
  ): Promise<void> {
    const pool = await this.databaseService.getPool();
    await pool
      .request()
      .input('CTId', sql.BigInt, CTId)
      .input('CayId', sql.BigInt, CayId)
      .input('MaCayVai', sql.NVarChar(200), MaCayVai).query(`
        DELETE FROM QM_PhieuKiemVai_CayVai
        WHERE CTId = @CTId
          AND CayId = @CayId
          AND MaCayVai = @MaCayVai
      `);
  }

  async xongCayVai(
    CTId: number,
    GhiChu: string,
    KetQuaKiem: boolean,
    KetQuaDoAm: boolean,
    DoAm: number,
    DiemTrungBinh: number,
    SoLuongThucTe: number,
    NguoiXongCay: string,
    TrongLuongVai: string,
    BuLoi?: number | null,
  ): Promise<void> {
    const pool = await this.databaseService.getPool();
    await pool
      .request()
      .input('CTId', sql.BigInt, CTId)
      .input('GhiChu', sql.NVarChar(200), GhiChu)
      .input('KetQuaKiem', sql.Bit, KetQuaKiem)
      .input('KetQuaDoAm', sql.Bit, KetQuaDoAm)
      .input('DoAm', sql.Float, DoAm)
      .input('DiemTrungBinh', sql.Float, DiemTrungBinh)
      .input('SoLuongThucTe', sql.Float, SoLuongThucTe)
      .input('NguoiXongCay', sql.NVarChar(200), NguoiXongCay)
      .input('TrongLuongVai', sql.NVarChar(200), TrongLuongVai)
      .execute('QM_PhieuKiemVai_CayVai_XongCay_Android');

    if (BuLoi !== undefined) {
      const numericBuLoi =
        BuLoi === null || String(BuLoi).trim() === ''
          ? null
          : Number(BuLoi);
      await pool
        .request()
        .input('CTId', sql.BigInt, CTId)
        .input(
          'BuLoi',
          sql.Float,
          numericBuLoi !== null && Number.isFinite(numericBuLoi)
            ? numericBuLoi
            : null,
        )
        .query(`
          UPDATE dbo.QM_PhieuKiemVai_CayVai
          SET BuLoi = @BuLoi
          WHERE CTId = @CTId
        `);
    }
  }

  private async findExistingRollInspection(
    pool: sql.ConnectionPool,
    maCay: string,
  ): Promise<{ PKVId: number; SoPhieuKiem: string } | null> {
    const code = String(maCay ?? '').trim();
    if (!code) return null;

    const existingRes = await pool
      .request()
      .input('MaCay', sql.NVarChar(200), code)
      .query(`
        SELECT TOP 1
          cv.PKVId,
          ISNULL(pkv.SoPhieuKiem, N'') AS SoPhieuKiem
        FROM dbo.QM_PhieuKiemVai_CayVai cv
        INNER JOIN dbo.QM_PhieuKiemVai pkv ON pkv.PKVId = cv.PKVId
        WHERE LTRIM(RTRIM(ISNULL(cv.MaCayVai, N''))) = @MaCay
        ORDER BY cv.CTId DESC
      `);

    const row = existingRes.recordset?.[0];
    if (!row || row.PKVId == null) return null;
    return {
      PKVId: Number(row.PKVId),
      SoPhieuKiem: String(row.SoPhieuKiem || '').trim(),
    };
  }

  private async resolveFabricRollCode(
    pool: sql.ConnectionPool,
    scannedCode: string,
  ): Promise<string> {
    const code = String(scannedCode ?? '').trim();
    if (!code) return '';

    // Hỗ trợ trường hợp quét tem QR trắng đã map vào cây vải
    const mapRes = await pool
      .request()
      .input('Code', sql.NVarChar(200), code)
      .query(`
        SELECT TOP 1 LTRIM(RTRIM(ISNULL(MaCay, N''))) AS MaCay
        FROM dbo.WH_ChiTietPhieuGiamDinh_Cay
        WHERE LTRIM(RTRIM(ISNULL(QrTrangMapping, N''))) = @Code
          AND LTRIM(RTRIM(ISNULL(MaCay, N''))) <> N''
        ORDER BY CayId DESC
      `);

    const mappedMaCay = String(mapRes.recordset?.[0]?.MaCay || '').trim();
    return mappedMaCay || code;
  }

  async taoPhieuKiemVaiAuto(
    TKId: number,
    MaCay: string,
  ): Promise<QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile> {
    const pool = await this.databaseService.getPool();
    const resolvedMaCay = await this.resolveFabricRollCode(pool, MaCay);

    // Ưu tiên kiểm tra xem cây vải đã có trong phiếu kiểm nào chưa để vào thẳng phiếu luôn
    const existing = await this.findExistingRollInspection(pool, resolvedMaCay);
    if (existing) {
      return {
        ThongBao: `Cây vải ${resolvedMaCay} đã có trong phiếu kiểm ${existing.SoPhieuKiem || existing.PKVId}`,
        PKVID: existing.PKVId,
        SoPhieuKiem: existing.SoPhieuKiem || null,
        ExistingPKVId: existing.PKVId,
        ExistingSoPhieuKiem: existing.SoPhieuKiem || null,
        MaCayVai: resolvedMaCay,
      };
    }

    const result = await pool
      .request()
      .input('TKId', sql.BigInt, TKId)
      .input('MaCay', sql.NVarChar(200), resolvedMaCay)
      .execute('QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile');

    const row = result.recordset?.[0];
    if (row && row.PKVID != null && !row.SoPhieuKiem) {
      const info = await this.findExistingRollInspection(pool, resolvedMaCay);
      return {
        ...row,
        ExistingPKVId: Number(row.PKVID),
        ExistingSoPhieuKiem: info?.SoPhieuKiem || null,
        MaCayVai: resolvedMaCay,
      };
    }

    return row ? { ...row, MaCayVai: resolvedMaCay } : row;
  }

  async themCayVaoPhieu(
    TKId: number,
    MaCay: string,
    PKVId: number,
  ): Promise<QM_PhieuKiemVai_ThemCayVaoPhieu> {
    const pool = await this.databaseService.getPool();
    const resolvedMaCay = await this.resolveFabricRollCode(pool, MaCay);

    const existing = await this.findExistingRollInspection(pool, resolvedMaCay);
    if (existing) {
      return {
        ThanhCong: 0,
        ThongBao: `Cây vải ${resolvedMaCay} đã có trong phiếu kiểm ${existing.SoPhieuKiem || existing.PKVId}`,
        ExistingPKVId: existing.PKVId,
        ExistingSoPhieuKiem: existing.SoPhieuKiem || null,
        MaCayVai: resolvedMaCay,
      };
    }

    const result = await pool
      .request()
      .input('TKId', sql.BigInt, TKId)
      .input('MaCay', sql.NVarChar(200), resolvedMaCay)
      .input('PKVId', sql.BigInt, PKVId)
      .execute('QM_PhieuKiemVai_ThemCayVaoPhieu');
    const row = result.recordset?.[0];
    return row ? { ...row, MaCayVai: resolvedMaCay } : row;
  }

  async xoaPhieu(PKVId: number): Promise<QM_PhieuKiemVai_XoaPhieu> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('PKVId', sql.BigInt, PKVId)
      .execute('QM_PhieuKiemVai_XoaPhieu');
    return result.recordset[0];
  }

  async taoPhieuKiemThuCong(
    TKId: number,
    MaHang: string,
    ChungLoai: string,
    Item: string,
    Art: string,
    TenMau: string,
    NgayKiemVai: Date,
    NhaCungCap: string,
    LOT: string,
  ): Promise<{ SoPhieuKiem: string }> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('TKId', sql.BigInt, TKId)
      .input('MaHang', sql.NVarChar(200), MaHang)
      .input('ChungLoai', sql.NVarChar(200), ChungLoai)
      .input('Item', sql.NVarChar(200), Item)
      .input('Art', sql.NVarChar(200), Art)
      .input('TenMau', sql.NVarChar(200), TenMau)
      .input('NgayKiemVai', sql.NVarChar(500), NgayKiemVai)
      .input('NhaCungCap', sql.NVarChar(200), NhaCungCap)
      .input('LOT', sql.NVarChar(200), LOT)
      .execute('QM_PhieuKiemVai_TaoPhieuKiem');
    return result.recordset[0];
  }

  async layDanhSachMaHang(): Promise<{ MaHang: string }[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool.request().query(`
          select 
              OMM_DonHang.MaHang
          from OMM_DonHang
          inner join WH_PhieuGiamDinh 
              on OMM_DonHang.DHId = WH_PhieuGiamDinh.DHId
          GROUP BY OMM_DonHang.MaHang
          ORDER BY MAX(NgayGiamDinh) DESC,OMM_DonHang.MaHang   
      `);
    return result.recordset;
  }

  async layDanhSachChungLoaiCoItem(
    MaHang: string,
    Item: string,
  ): Promise<{ TenChungLoai: string }[]> {
    const pool = await this.databaseService.getPool();

    const result = await pool
      .request()
      .input('MaHang', sql.NVarChar(200), MaHang)
      .input('Item', sql.NVarChar(200), Item).query(`
      SELECT DISTINCT a.TenChungLoai
      FROM Lib_NguyenPhuLieu a
      INNER JOIN OMM_DonHang b ON a.DHId = b.DHId
      WHERE b.MaHang = @MaHang
        AND a.Item = @Item
    `);

    console.log('Repository result:', result.recordset);

    return result.recordset;
  }

  async layDanhSachChungLoaiKoItem(
    MaHang: string,
  ): Promise<{ TenChungLoai: string }[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('MaHang', sql.NVarChar(200), MaHang).query(`
        select distinct a.TenChungLoai
        from Lib_NguyenPhuLieu a
        join OMM_DonHang b on a.DHId = b.DHId
        where b.MaHang = @MaHang 
      `);
    return result.recordset;
  }

  async layDanhSachItem(MaHang: string): Promise<{ Item: string }[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool
      .request()
      .input('MaHang', sql.NVarChar(200), MaHang).query(`
        select distinct a.Item
        from Lib_NguyenPhuLieu a
        join OMM_DonHang b on a.DHId = b.DHId
        where MaHang = @MaHang
      `);

    return result.recordset;
  }

  async layMaMau(
    MaHang: string,
    Item: string = '',
    ChungLoai: string = '',
  ): Promise<{ MaMau: string }[]> {
    const pool = await this.databaseService.getPool();

    const result = await pool
      .request()
      .input('MaHang', sql.NVarChar(200), MaHang)
      .input('Item', sql.NVarChar(200), Item ?? '')
      .input('ChungLoai', sql.NVarChar(200), ChungLoai ?? '').query(`
      SELECT DISTINCT a.MaMau
      FROM Lib_NguyenPhuLieu a
      JOIN OMM_DonHang b ON a.DHId = b.DHId
      WHERE b.MaHang = @MaHang
        AND (
          NULLIF(TRIM(@ChungLoai), N'') IS NULL
          OR a.TenChungLoai LIKE N'%' + TRIM(@ChungLoai) + N'%'
        )
        AND (
          NULLIF(TRIM(@Item), N'') IS NULL
          OR a.Item = @Item
        )
        AND a.MaMau IS NOT NULL
        AND LTRIM(RTRIM(a.MaMau)) <> '';
    `);

    return result.recordset;
  }

  async layArt(
    MaHang: string,
    Item: string = '',
    ChungLoai: string = '',
    MaMau: string = '',
  ): Promise<{ QuyCach: string }[]> {
    try {
      const pool = await this.databaseService.getPool();

      const result = await pool
        .request()
        .input('MaHang', sql.NVarChar(200), MaHang)
        .input('Item', sql.NVarChar(200), Item ?? '')
        .input('ChungLoai', sql.NVarChar(200), ChungLoai ?? '')
        .input('MaMau', sql.NVarChar(200), MaMau ?? '').query(`
        SELECT DISTINCT a.QuyCach
        FROM Lib_NguyenPhuLieu a
        INNER JOIN OMM_DonHang b ON a.DHId = b.DHId
        WHERE b.MaHang = @MaHang
          AND (
            NULLIF(TRIM(@ChungLoai), N'') IS NULL
            OR a.TenChungLoai LIKE N'%' + TRIM(@ChungLoai) + N'%'
          )
          AND (
            NULLIF(TRIM(@Item), N'') IS NULL
            OR a.Item = @Item
          )
          AND (
            NULLIF(TRIM(@MaMau), N'') IS NULL
            OR a.MaMau = @MaMau
          )
          AND a.QuyCach IS NOT NULL
          AND LTRIM(RTRIM(a.QuyCach)) <> '';
      `);

      return result.recordset;
    } catch (error) {
      console.error('SQL ERROR layArt:', error);
      throw error;
    }
  }
  async layLot(
    MaHang: string,
    Item: string = '',
    ChungLoai: string = '',
    MaMau: string = '',
    QuyCach: string = '',
  ): Promise<{ Lot: string }[]> {
    const pool = await this.databaseService.getPool();

    const result = await pool
      .request()
      .input('MaHang', sql.NVarChar(200), MaHang)
      .input('Item', sql.NVarChar(200), Item ?? '')
      .input('ChungLoai', sql.NVarChar(200), ChungLoai ?? '')
      .input('MaMau', sql.NVarChar(200), MaMau ?? '')
      .input('Art', sql.NVarChar(200), QuyCach ?? '').query(`
      SELECT DISTINCT c.Lot
      FROM Lib_NguyenPhuLieu a
      JOIN OMM_DonHang b ON a.DHId = b.DHId
      JOIN WH_ChiTietPhieuGiamDinh c ON c.VTId = a.VTId
      WHERE b.MaHang = @MaHang
        AND (
          NULLIF(TRIM(@ChungLoai), N'') IS NULL
          OR a.TenChungLoai LIKE N'%' + TRIM(@ChungLoai) + N'%'
        )
        AND (
          NULLIF(TRIM(@Item), N'') IS NULL
          OR a.Item = @Item
        )
        AND (
          NULLIF(TRIM(@MaMau), N'') IS NULL
          OR a.MaMau = @MaMau
        )
        AND (
          NULLIF(TRIM(@Art), N'') IS NULL
          OR a.QuyCach = @Art
        )
        AND c.Lot IS NOT NULL
        AND LTRIM(RTRIM(c.Lot)) <> '';
    `);

    return result.recordset;
  }

  async layNCC(): Promise<{ TenNgan: string; NCCId: number }[]> {
    const pool = await this.databaseService.getPool();
    const result = await pool.request().query(`
      SELECT TenNgan, NCCId
      FROM Lib_NhaCungCap
    `);

    return result.recordset;
  }

  async getMasterList(filter: {
    tuNgay?: string;
    denNgay?: string;
    soPhieuKiem?: string;
    art?: string;
    lot?: string;
    maHang?: string;
    qaDanhGia?: 'ALL' | 'PASS' | 'FAIL' | 'PENDING';
  }): Promise<{
    items: FabricInspectionMasterItem[];
    tuNgay: string;
    denNgay: string;
  }> {
    const pool = await this.databaseService.getPool();

    let tuNgayStr = String(filter.tuNgay ?? '').trim();
    let denNgayStr = String(filter.denNgay ?? '').trim();

    if (!tuNgayStr || !denNgayStr) {
      const latestRes = await pool.request().query(`
        SELECT TOP 1 CONVERT(varchar(10), CAST(ISNULL(NgayTao, NgayKiemVai) AS DATE), 23) AS LatestDate
        FROM dbo.QM_PhieuKiemVai
        ORDER BY PKVId DESC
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

    const qaFilter = String(filter.qaDanhGia ?? 'ALL').toUpperCase();

    const result = await pool
      .request()
      .input('TuNgay', sql.Date, new Date(`${tuNgayStr}T00:00:00`))
      .input('DenNgay', sql.Date, new Date(`${denNgayStr}T00:00:00`))
      .input('SoPhieuKiem', sql.NVarChar(100), String(filter.soPhieuKiem ?? '').trim())
      .input('Art', sql.NVarChar(250), String(filter.art ?? '').trim())
      .input('Lot', sql.NVarChar(250), String(filter.lot ?? '').trim())
      .input('MaHang', sql.NVarChar(250), String(filter.maHang ?? '').trim())
      .input('QaFilter', sql.NVarChar(20), qaFilter)
      .query(`
        SELECT
          p.PKVId,
          ISNULL(p.SoPhieuKiem, N'') AS SoPhieuKiem,
          p.QADanhGia,
          p.KHId,
          p.DHId,
          ISNULL(p.CumPO, N'') AS CumPO,
          p.NgayNhanVai,
          p.NgayKiemVai,
          p.NCCId,
          CONVERT(float, p.SoLuongNhan) AS SoLuongNhan,
          CONVERT(float, p.SoLuongKiem) AS SoLuongKiem,
          ISNULL(p.ChungLoai, N'') AS ChungLoai,
          ISNULL(p.NhanVienKiem, N'') AS NhanVienKiem,
          p.NguoiTao,
          ISNULL(p.TenNguoiTao, N'') AS TenNguoiTao,
          p.NgayTao,
          p.TKId,
          ISNULL(p.Item, N'') AS Item,
          ISNULL(p.ChungTu, N'') AS ChungTu,
          ISNULL(p.TrangThai, N'') AS TrangThai,
          ISNULL(p.MaMau, N'') AS MaMau,
          ISNULL(p.LOT, N'') AS Lot,
          ISNULL(p.AnhMau, N'') AS AnhMau,
          ISNULL(p.TinhTrangXuLyCayVaiLoi, N'') AS TinhTrangXuLyCayVaiLoi,
          p.NgayKhoaPhieu,
          ISNULL(dh.MaHang, N'') AS MaHang,
          ISNULL(dh.MaChungLoai, N'') AS MaChungLoai,
          ISNULL(kh.MaKhachHang, N'') AS MaKhachHang,
          ISNULL(kh.TenNgan, N'') AS TenNganKH,
          ISNULL(ncc.MaNCC, N'') AS MaNCC,
          ISNULL(ncc.TenNgan, N'') AS TenNganNCC,
          ISNULL(ncc.TenNCCNew, N'') AS TenNCCNew,
          ISNULL(rollStats.SoCayDaKiem, 0) AS SoCayDaKiem,
          ISNULL(rollStats.SoCayDat, 0) AS SoCayDat,
          ISNULL(rollStats.SoCayKhongDat, 0) AS SoCayKhongDat,
          ISNULL(rollStats.TongThucTe, 0) AS TongSoLuongThucTe,
          ISNULL(rollStats.TongChungTu, 0) AS TongSoLuongChungTu,
          ISNULL(rollStats.TongDiem, 0) AS TongDiemPhieu,
          ISNULL(rollStats.isGold, 0) AS isGold,
          ISNULL(rollStats.isRed, 0) AS isRed,
          ISNULL(rollStats.DVT, N'') AS DVT
        FROM dbo.QM_PhieuKiemVai p
        LEFT JOIN dbo.OMM_DonHang dh ON dh.DHId = p.DHId
        LEFT JOIN dbo.Lib_KhachHang kh ON kh.KHId = p.KHId
        LEFT JOIN dbo.Lib_NhaCungCap ncc ON ncc.NCCId = p.NCCId
        OUTER APPLY (
          SELECT
            COUNT(c.CTId) AS SoCayDaKiem,
            SUM(CASE WHEN c.KetQuaKiem = 1 THEN 1 ELSE 0 END) AS SoCayDat,
            SUM(CASE WHEN c.KetQuaKiem = 0 THEN 1 ELSE 0 END) AS SoCayKhongDat,
            ROUND(SUM(ISNULL(c.SoLuongThucTe, 0)), 2) AS TongThucTe,
            ROUND(SUM(ISNULL(c.SoLuongChungTu, 0)), 2) AS TongChungTu,
            SUM(ISNULL(c.TongDiem, 0)) AS TongDiem,
            SUM(CASE WHEN ISNULL(c.KetQuaKiem, 0) = 0 AND ISNULL(hd.DefectRows, 0) > 0 THEN 1 ELSE 0 END) AS isGold,
            SUM(CASE WHEN ISNULL(c.DuocCap, 1) = 0 AND ISNULL(hd.DefectRows, 0) > 0 THEN 1 ELSE 0 END) AS isRed,
            MAX(npl.DVT) AS DVT
          FROM dbo.QM_PhieuKiemVai_CayVai c
          LEFT JOIN dbo.Lib_NguyenPhuLieu npl ON npl.VTId = c.VTId
          OUTER APPLY (
            SELECT COUNT(1) AS DefectRows
            FROM dbo.QM_PhieuKiemVai_Cay_ChiTiet ct
            WHERE ct.CTId = c.CTId
          ) hd
          WHERE c.PKVId = p.PKVId
        ) rollStats
        WHERE CAST(ISNULL(p.NgayTao, p.NgayKiemVai) AS DATE) BETWEEN @TuNgay AND @DenNgay
          AND (@SoPhieuKiem = N'' OR p.SoPhieuKiem LIKE N'%' + @SoPhieuKiem + N'%')
          AND (@Art = N'' OR ISNULL(p.CumPO, N'') LIKE N'%' + @Art + N'%')
          AND (@Lot = N'' OR ISNULL(p.LOT, N'') LIKE N'%' + @Lot + N'%')
          AND (@MaHang = N'' OR ISNULL(dh.MaHang, N'') LIKE N'%' + @MaHang + N'%')
          AND (
            @QaFilter = N'ALL'
            OR (@QaFilter = N'PASS' AND p.QADanhGia = 1)
            OR (@QaFilter = N'FAIL' AND p.QADanhGia = 0)
            OR (@QaFilter = N'PENDING' AND p.QADanhGia IS NULL)
          )
        ORDER BY p.PKVId DESC
      `);

    const items: FabricInspectionMasterItem[] = (result.recordset || []).map(
      (row) => ({
        ...row,
        PKVId: Number(row.PKVId),
        QADanhGia:
          row.QADanhGia === null || row.QADanhGia === undefined
            ? null
            : Boolean(row.QADanhGia),
        SoCayDaKiem: Number(row.SoCayDaKiem ?? 0),
        SoCayDat: Number(row.SoCayDat ?? 0),
        SoCayKhongDat: Number(row.SoCayKhongDat ?? 0),
        TongSoLuongThucTe: Number(row.TongSoLuongThucTe ?? 0),
        TongSoLuongChungTu: Number(row.TongSoLuongChungTu ?? 0),
        TongDiemPhieu: Number(row.TongDiemPhieu ?? 0),
        isGold: Number(row.isGold ?? 0),
        isRed: Number(row.isRed ?? 0),
      }),
    );

    return {
      items,
      tuNgay: tuNgayStr,
      denNgay: denNgayStr,
    };
  }

  async qaEvaluateInspections(input: {
    pkvIds: number[];
    ketQuaKiem: boolean;
    tkId?: number;
    nguoiThucHien?: string;
  }): Promise<{ updatedCount: number }> {
    const cleanIds = Array.from(
      new Set(
        (input.pkvIds || [])
          .map(Number)
          .filter((id) => Number.isSafeInteger(id) && id > 0),
      ),
    );
    if (cleanIds.length === 0) {
      throw new BadRequestException('Vui lòng chọn ít nhất 1 phiếu kiểm vải.');
    }

    const pool = await this.databaseService.getPool();
    const idParams = cleanIds.map((_, idx) => `@P${idx}`);

    const slipsReq = pool.request();
    cleanIds.forEach((id, idx) => slipsReq.input(`P${idx}`, sql.BigInt, id));
    const slipsRes = await slipsReq.query(`
      SELECT
        p.PKVId,
        p.SoPhieuKiem,
        (
          SELECT COUNT(1)
          FROM (
            SELECT ISNULL(b.HuongXuLy, N'') AS HuongXuLy
            FROM dbo.QM_PhieuKiemVai_CayVai b
            WHERE b.PKVId = p.PKVId
              AND LTRIM(RTRIM(ISNULL(b.HuongXuLy, N''))) <> N''
            GROUP BY ISNULL(b.HuongXuLy, N'')
          ) f
        ) AS DistinctHuongXuLy
      FROM dbo.QM_PhieuKiemVai p
      WHERE p.PKVId IN (${idParams.join(',')})
    `);

    const slips = slipsRes.recordset || [];
    for (const slip of slips) {
      if (Number(slip.DistinctHuongXuLy) > 1) {
        throw new BadRequestException(
          `Phiếu kiểm ${slip.SoPhieuKiem} có nhiều hơn 1 hướng xử lý!`,
        );
      }
    }

    let updatedCount = 0;
    for (const slip of slips) {
      const soPhieu = String(slip.SoPhieuKiem || '').trim();
      if (soPhieu) {
        await pool
          .request()
          .input('SoPhieuKiem', sql.NVarChar(50), soPhieu)
          .input('KetQuaKiem', sql.Bit, Boolean(input.ketQuaKiem))
          .execute('QM_PhieuKiemVai_QACapNhat_Phieu');
      }

      await pool
        .request()
        .input('PKVId', sql.BigInt, Number(slip.PKVId))
        .input('QADanhGia', sql.Bit, Boolean(input.ketQuaKiem))
        .query(`
          UPDATE dbo.QM_PhieuKiemVai
          SET QADanhGia = @QADanhGia
          WHERE PKVId = @PKVId
        `);

      await pool
        .request()
        .input(
          'ContentLog',
          sql.NVarChar(500),
          `Đánh giá ${input.ketQuaKiem ? 'ĐẠT' : 'KHÔNG ĐẠT'} cho PKV [${soPhieu || slip.PKVId}] (Web)`,
        )
        .input('TKId', sql.BigInt, Number(input.tkId || -1))
        .input('UserName', sql.NVarChar(200), String(input.nguoiThucHien || ''))
        .query(`
          INSERT INTO [eGMF_Log].[dbo].[Sys_Log] (
            TypeLog, ContentLog, TKId, UserName, MacAddess, DateLog
          )
          VALUES (
            N'Update_PKV', @ContentLog, @TKId, @UserName, N'', GETDATE()
          )
        `);

      updatedCount += 1;
    }

    return { updatedCount };
  }

  async updateHandlingStatus(input: {
    pkvIds: number[];
    tinhTrang: string;
  }): Promise<{ updatedCount: number }> {
    const cleanIds = Array.from(
      new Set(
        (input.pkvIds || [])
          .map(Number)
          .filter((id) => Number.isSafeInteger(id) && id > 0),
      ),
    );
    if (cleanIds.length === 0) {
      throw new BadRequestException('Vui lòng chọn ít nhất 1 phiếu kiểm vải.');
    }

    const allowed = ['', 'Đang xử lý', 'Đã xử lý'];
    const normalized = String(input.tinhTrang ?? '').trim();
    if (!allowed.includes(normalized)) {
      throw new BadRequestException('Tình trạng xử lý không hợp lệ.');
    }

    const pool = await this.databaseService.getPool();
    const req = pool
      .request()
      .input('TinhTrang', sql.NVarChar(100), normalized);
    const idParams = cleanIds.map((id, idx) => {
      req.input(`P${idx}`, sql.BigInt, id);
      return `@P${idx}`;
    });

    const res = await req.query(`
      UPDATE dbo.QM_PhieuKiemVai
      SET TinhTrangXuLyCayVaiLoi = @TinhTrang
      WHERE PKVId IN (${idParams.join(',')})
    `);

    return { updatedCount: res.rowsAffected?.[0] ?? cleanIds.length };
  }

  async getReportData(pkvIds: number[]): Promise<FabricInspectionReportPayload> {
    const cleanIds = Array.from(
      new Set(
        (pkvIds || [])
          .map(Number)
          .filter((id) => Number.isSafeInteger(id) && id > 0),
      ),
    );
    if (cleanIds.length === 0) {
      throw new BadRequestException('Vui lòng chọn ít nhất 1 phiếu kiểm vải.');
    }

    const pool = await this.databaseService.getPool();
    const bindIds = (req: sql.Request) =>
      cleanIds.map((id, idx) => {
        req.input(`PKV${idx}`, sql.BigInt, id);
        return `@PKV${idx}`;
      });

    // 1. Master headers
    const masterReq = pool.request();
    const masterPlaceholders = bindIds(masterReq);
    const masterRes = await masterReq.query(`
      SELECT
        p.PKVId,
        p.SoPhieuKiem,
        p.KHId,
        p.DHId,
        p.CumPO,
        p.NgayNhanVai,
        p.NgayKiemVai,
        p.NCCId,
        CONVERT(float, p.SoLuongNhan) AS SoLuongNhan,
        CONVERT(float, p.SoLuongKiem) AS SoLuongKiem,
        p.ChungLoai,
        p.NhanVienKiem,
        p.NguoiTao,
        p.TenNguoiTao,
        p.NgayTao,
        p.TKId,
        p.Item,
        p.ChungTu,
        p.TrangThai,
        p.MaMau,
        p.LOT,
        p.AnhMau,
        p.QADanhGia,
        dh.MaHang,
        dh.MaChungLoai,
        kh.MaKhachHang,
        kh.TenNgan AS TenNganKH,
        ncc.MaNCC,
        ncc.TenNgan AS TenNganNCC,
        ncc.TenNCCNew,
        rollMeta.DVT,
        rollMeta.NgayGiamDinhFallback
      FROM dbo.QM_PhieuKiemVai p
      LEFT JOIN dbo.OMM_DonHang dh ON dh.DHId = p.DHId
      LEFT JOIN dbo.Lib_KhachHang kh ON kh.KHId = p.KHId
      LEFT JOIN dbo.Lib_NhaCungCap ncc ON ncc.NCCId = p.NCCId
      OUTER APPLY (
        SELECT
          MAX(npl.DVT) AS DVT,
          MIN(ISNULL(pgd.NgayGiamDinh, c.NgayGiamDinh)) AS NgayGiamDinhFallback
        FROM dbo.QM_PhieuKiemVai_CayVai c
        LEFT JOIN dbo.Lib_NguyenPhuLieu npl ON npl.VTId = c.VTId
        LEFT JOIN dbo.WH_ChiTietPhieuGiamDinh_Cay gc ON gc.MaCay = c.MaCayVai
        LEFT JOIN dbo.WH_ChiTietPhieuGiamDinh ct ON ct.CTPGDId = gc.CTPGDId
        LEFT JOIN dbo.WH_PhieuGiamDinh pgd ON pgd.PGDId = ct.PGDId
        WHERE c.PKVId = p.PKVId
      ) rollMeta
      WHERE p.PKVId IN (${masterPlaceholders.join(',')})
    `);

    // 2. Supplemental report master per PKVId (same SP as Desktop)
    const supplementalMasters = new Map<number, Record<string, any>>();
    await Promise.all(
      cleanIds.map(async (id) => {
        try {
          const supRes = await pool
            .request()
            .input('PKVId', sql.BigInt, id)
            .execute('QM_PhieuKiemVai_Report_Master');
          if (supRes.recordset?.[0]) {
            supplementalMasters.set(id, supRes.recordset[0]);
          }
        } catch {
          // Non-fatal fallback if supplemental SP has missing joins
        }
      }),
    );

    // 3. Rolls, defects, and width measurements in parallel
    const rollsReq = pool.request();
    const rollsPlaceholders = bindIds(rollsReq);

    const defectsReq = pool.request();
    const defectsPlaceholders = bindIds(defectsReq);

    const widthsReq = pool.request();
    const widthsPlaceholders = bindIds(widthsReq);

    const [rollsRes, defectsRes, widthsRes] = await Promise.all([
      rollsReq.query(`
        SELECT
          c.*,
          npl.DVT,
          gdInfo.SoRoll,
          gdInfo.CaySLFallback,
          gdInfo.NgayGiamDinhFallback
        FROM dbo.QM_PhieuKiemVai_CayVai c
        LEFT JOIN dbo.Lib_NguyenPhuLieu npl ON npl.VTId = c.VTId
        OUTER APPLY (
          SELECT TOP 1
            gc.SoRoll,
            gc.SL AS CaySLFallback,
            pgd.NgayGiamDinh AS NgayGiamDinhFallback
          FROM dbo.WH_ChiTietPhieuGiamDinh_Cay gc
          LEFT JOIN dbo.WH_ChiTietPhieuGiamDinh ct ON ct.CTPGDId = gc.CTPGDId
          LEFT JOIN dbo.WH_PhieuGiamDinh pgd ON pgd.PGDId = ct.PGDId
          WHERE gc.MaCay = c.MaCayVai
        ) gdInfo
        WHERE c.PKVId IN (${rollsPlaceholders.join(',')})
        ORDER BY c.PKVId ASC, c.CTId ASC
      `),
      defectsReq.query(`
        SELECT
          d.*,
          l.MaLoi AS LookupMaLoi,
          l.TenLoi AS LookupTenLoi,
          l.Diem AS LookupDiem,
          n.MaNhom AS LookupMaNhom,
          n.TenNhom AS LookupTenNhom
        FROM dbo.QM_PhieuKiemVai_Cay_ChiTiet d
        INNER JOIN dbo.QM_PhieuKiemVai_CayVai c ON c.CTId = d.CTId
        LEFT JOIN dbo.Lib_DSLoi_KiemVai l
          ON (d.LId IS NOT NULL AND l.LId = d.LId)
          OR (d.LId IS NULL AND l.MaLoi = d.MaLoi)
        LEFT JOIN dbo.Lib_DSLoi_Nhom_KiemVai n ON n.NId = l.NId
        WHERE c.PKVId IN (${defectsPlaceholders.join(',')})
        ORDER BY d.CTId ASC, d.CTLId ASC
      `),
      widthsReq.query(`
        SELECT k.*
        FROM dbo.QM_DoKhoVai k
        INNER JOIN dbo.QM_PhieuKiemVai_CayVai c ON c.CTId = k.CTId
        WHERE c.PKVId IN (${widthsPlaceholders.join(',')})
        ORDER BY k.CTId ASC, k.KhoId ASC
      `),
    ]);

    const masters = masterRes.recordset || [];
    const rolls = rollsRes.recordset || [];
    const defects = defectsRes.recordset || [];
    const widths = widthsRes.recordset || [];

    const combined = buildFabricInspectionReportPayload({
      pkvIds: cleanIds,
      masters,
      supplementalMasters,
      rolls,
      defects,
      widths,
    });

    if (cleanIds.length > 1) {
      combined.individualReports = cleanIds.map((singleId) => {
        const singleRolls = rolls.filter((r) => Number(r.PKVId) === singleId);
        const singleCtIds = new Set(singleRolls.map((r) => Number(r.CTId)));
        return buildFabricInspectionReportPayload({
          pkvIds: [singleId],
          masters: masters.filter((m) => Number(m.PKVId) === singleId),
          supplementalMasters,
          rolls: singleRolls,
          defects: defects.filter((d) => singleCtIds.has(Number(d.CTId))),
          widths: widths.filter((w) => singleCtIds.has(Number(w.CTId))),
        });
      });
    }

    return combined;
  }
}
