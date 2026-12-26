import type {
  QM_PhieuKiemVai_TheoTKId,
  QM_PhieuKiemVai_CayVai_TheoPKVId,
  QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi,
  QM_PhieuKiemVai_Cay_ChiTiet,
  QM_DoKhoVai,
  QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile,
  QM_PhieuKiemVai_ThemCayVaoPhieu,
  QM_PhieuKiemVai_XoaPhieu,
  FabricInspectionMasterItem,
} from '../entities/fbabric-inspection.js';
import type { FabricInspectionReportPayload } from '../fabric-inspection/fabric-report-builder.js';

export interface IFabricInspectionRepository {
  loadPhieuTheoTKId(
    TKId: number,
    MaHang: string,
  ): Promise<QM_PhieuKiemVai_TheoTKId[]>;

  loadCayVaiTheoPhieuKiem(
    PKVId: number,
    MaCay: string,
  ): Promise<QM_PhieuKiemVai_CayVai_TheoPKVId[]>;

  loadDanhSachLoi(
    ViTri: string,
  ): Promise<QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi[]>;

  layChiTietCayVai(CTId: number): Promise<QM_PhieuKiemVai_Cay_ChiTiet[]>;

  themLoiCayVai(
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
  ): Promise<void>;

  //ĐO KHỔ
  doKho(
    CTId: number,
    ViTri: string,
    KhoCM: number,
    KhoIN: number,
  ): Promise<void>;

  //LẤY KẾT QUẢ ĐO
  layKetQuaDo(CTId: number): Promise<QM_DoKhoVai[]>;

  //Update ghi chú && hướng xử lý
  capNhatGhiChuHuongXuLyCayVai(
    CTId: number,
    GhiChu: string,
    HuongXuLy: string,
  ): Promise<void>;

  //XÓA CÂY
  xoaCayVai(CTId: number, CayId: number, MaCayVai: string): Promise<void>;

  //XONG CÂY
  xongCayVai(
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
  ): Promise<void>;

  taoPhieuKiemVaiAuto(
    TKId: number,
    MaCay: string,
  ): Promise<QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile>;

  themCayVaoPhieu(
    TKId: number,
    MaCay: string,
    PKVId: number,
  ): Promise<QM_PhieuKiemVai_ThemCayVaoPhieu>;

  xoaPhieu(PKVId: number): Promise<QM_PhieuKiemVai_XoaPhieu>;

  taoPhieuKiemThuCong(
    TKId: number,
    MaHang: string,
    ChungLoai: string,
    Item: string,
    Art: string,
    TenMau: string,
    NgayKiemVai: Date,
    NhaCungCap: string,
    LOT: string,
  ): Promise<{ SoPhieuKiem: string }>;

  layDanhSachMaHang(): Promise<{ MaHang: string }[]>;

  layDanhSachChungLoaiCoItem(
    MaHang: string,
    Item: string,
  ): Promise<{ TenChungLoai: string }[]>;

  layDanhSachChungLoaiKoItem(
    MaHang: string,
  ): Promise<{ TenChungLoai: string }[]>;

  layDanhSachItem(MaHang: string): Promise<{ Item: string }[]>;

  layMaMau(
    MaHang: string,
    Item: string,
    ChungLoai: string,
  ): Promise<{ MaMau: string }[]>;

  layArt(
    MaHang: string,
    Item: string,
    ChungLoai: string,
    MaMau: string,
  ): Promise<{ QuyCach: string }[]>;

  layLot(
    MaHang: string,
    Item: string,
    ChungLoai: string,
    MaMau: string,
    QuyCach: string,
  ): Promise<{ Lot: string }[]>;

  layNCC(): Promise<{ TenNgan: string; NCCId: number }[]>;

  getMasterList(filter: {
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
  }>;

  qaEvaluateInspections(input: {
    pkvIds: number[];
    ketQuaKiem: boolean;
    tkId?: number;
    nguoiThucHien?: string;
  }): Promise<{ updatedCount: number }>;

  updateHandlingStatus(input: {
    pkvIds: number[];
    tinhTrang: string;
  }): Promise<{ updatedCount: number }>;

  getReportData(pkvIds: number[]): Promise<FabricInspectionReportPayload>;
}
