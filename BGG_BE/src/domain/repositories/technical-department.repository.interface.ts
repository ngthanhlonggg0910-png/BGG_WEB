import sql from 'mssql';

import {
  TEC_GetGiayDeNghi_ByBarcodeMau,
  TEC_GetTrangThai_ByBarCodeMau,
  TEC_TaiLieuKyThuat_LayDanhSachFile_TheoBarcodeMau,
  TEC_GetTrangThai_ByBarcodeMauAndLoai,
  TEC_BarcodeMau_UpdateTrangThai_Mobile,
  TEC_BarcodeMau_SelectThongTinKiemMau,
  TEC_KiemMau_DanhSachLoi,
  TEC_KiemMau_Master_KiemTraTonTai,
  TEC_KiemMau_Detail_Insert,
  TEC_KiemMau_Detail_Select,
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
} from '../entities/technical-department.js';

export interface ITechnicalDepartmentRepository {
  layThongTinGiayDeNghiTheoBarcodeMau(
    BarcodeMau: string,
  ): Promise<TEC_GetGiayDeNghi_ByBarcodeMau>;

  layTrangThaiTheoBarcodeMau(
    BarcodeMau: string,
  ): Promise<TEC_GetTrangThai_ByBarCodeMau>;

  layDanhSachFileTaiLieuTheoBarcodeMau(
    BarcodeMau: string,
  ): Promise<TEC_TaiLieuKyThuat_LayDanhSachFile_TheoBarcodeMau[]>;

  layTrangThaiTheoLoaiVaBarcodeMau(
    BarcodeMau: string,
    Loai: string,
  ): Promise<TEC_GetTrangThai_ByBarcodeMauAndLoai>;

  capNhatTrangThai_TEC_BarcodeMau(
    TrangThai: string,
    isSua: boolean,
    BarcodeMau: string,
    LoaiKiemMau: string,
  ): Promise<TEC_BarcodeMau_UpdateTrangThai_Mobile>;

  TEC_BarcodeMau_SelectThongTinKiemMau(
    BarcodeMau: string,
    LoaiKiem: string,
  ): Promise<TEC_BarcodeMau_SelectThongTinKiemMau>;

  layDanhSachLoi(): Promise<TEC_KiemMau_DanhSachLoi[]>;

  TEC_KiemMau_Master_KiemTraTonTai(
    BarcodeMau: string,
    LoaiKiem: string,
    NguoiKiemMau: string,
    TKId: number,
  ): Promise<TEC_KiemMau_Master_KiemTraTonTai>;

  TEC_KiemMau_Detail_Insert(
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
  ): Promise<TEC_KiemMau_Detail_Insert>;

  TEC_KiemMau_Detail_Select(
    BarcodeMau: string,
  ): Promise<TEC_KiemMau_Detail_Select[]>;

  TEC_KiemMau_Detail_Delete(IdDetail: number): Promise<number>;

  TEC_KiemMau_Detail_LayImagePath(
    IdDetail: number,
  ): Promise<string | null | undefined>;

  TEC_KiemMau_Detail_DemSuDungImagePath(ImagePath: string): Promise<number>;

  TEC_KiemMau_Detail_Update(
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
  ): Promise<{ UpdatedId: number }>;

  TEC_KiemMau_LayDanhSachNVMM(
    BarcodeMau: string,
  ): Promise<{ TenNhanVienMayMau: string }[]>;

  TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp(
    BarcodeMau: string,
    DanhSach: string,
  ): Promise<void>;

  TEC_DanhSachPhieuKiemMau_Insert(
    MaHang: string,
    Mua: string,
    LoaiMau: string,
    MaTemSP: string,
    TenNguoiTao: string,
    TKId: number,
  ): Promise<TEC_DanhSachPhieuKiemMau_Insert>;

  TEC_DanhSachPhieuKiemMau_GetByBarcodeMau(
    BarcodeMau: string,
  ): Promise<TEC_DanhSachPhieuKiemMau_GetByBarcodeMau>;

  TEC_DanhSachPhieuKiemMau_GetCheckListByPKM(
    IdPKM: number,
  ): Promise<TEC_DanhSachPhieuKiemMau_GetCheckListByPKM[]>;

  TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau(
    IdChiTiet: number,
    QA: boolean,
    DuyetMau: boolean,
    transaction?: sql.Transaction,
  ): Promise<TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau>;

  TEC_DanhSachPhieuKiemMau_UpdateGhiChu(
    MaTemSP: string,
    GhiChu: string | null,
  ): Promise<TEC_DanhSachPhieuKiemMau_UpdateGhiChu>;

  TEC_BangThongSo_KiemTraCoTheDoThongSo(
    BarcodeMau: string,
  ): Promise<TEC_BangThongSo_KiemTraCoTheDoThongSo>;

  TEC_BangThongSo_LayDanhSachVersion(
    MaHang: string,
    Mua: string,
  ): Promise<TEC_BangThongSo_LayDanhSachVersion[]>;

  TEC_BangThongSo_LayDanhSachType(
    MaHang: string,
    Mua: string,
    Version: number,
    isBanHanh: boolean,
  ): Promise<TEC_BangThongSo_LayDanhSachType[]>;

  TEC_BangThongSo_For_QA_Or_Auto(
    BarcodeMau: string,
    Loai: string,
    NguoiTao: string,
    Type: string,
    TkId: number,
    Version: number,
    LoaiAoQuan: string | null,
  ): Promise<TEC_BangThongSo_For_QA_Or_Auto[]>;

  TEC_BangThongSo_Update_MayMau_Details(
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
  ): Promise<void>;

  TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo(
    KetQuaDo: string | null,
    BangThongSoMayMauId: number,
    Loai: string,
  ): Promise<void>;

  TEC_BangThongSo_Update_Lock_MayMau(
    IsLock: boolean,
    TkIdLock: number,
    NguoiLock: string,
    BarcodeMau: string,
    Size: string,
    Loai: string,
    MaMayMau: string,
  ): Promise<void>;

  TEC_BangThongSo_Get_Lock_Or_Not(
    BarcodeMau: string,
    Size: string,
    Loai: string,
    MaMayMau: string,
    Type: string | null,
  ): Promise<{ isLockResult: boolean }>;

  layQuyenChecklist(TKId: number): Promise<ChecklistPermission>;
}
