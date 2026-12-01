export class TEC_GetGiayDeNghi_ByBarcodeMau {
  StatusCode: number;
  BarcodeMau: string;
  MasterId: number;
  IdProductInformation: number;
  MaHang: string;
  Mua: string;
  Site: string;
  MaKhachHang: string;
  Brand: string;
  PLI: string | null;
  TenKTTP: string;
  ChungLoai: string;
  PePm: string | null;
  NgayDeNghi: Date | null;
  LoaiMau: string;
  HinhThucThanhToan: string;
  IsCoMau: boolean;
  R3Code: string | null;
  Mau: string;
  Size: string;
  SLXuat: number;
  SLLuu: number;
  TongSL: number;
  GhiChuKTTP: string | null;
  XacNhanQLPhong: boolean | null;
  NgayCat: Date | null;
  NhomMay: string | null;
  NgayYeuCauGuiMau: Date | null;
  NguoiYeuCauGuiMai: string | null;
  GhiChuCat: string | null;
  NgayDongBo: Date | null;
  NgayThucTeGuiMai: Date | null;
  KetQuaDuyetMau: string | null;
  NgayNhanKQDuyetMau: Date | null;
  KqGOPROD: string | null;
  LyDoNOK: string | null;
  LyDoNOKFrom: string | null;
  GhiChuTienDoMau: string | null;
  NgayGuiMau2: Date | null;
  KetQuaDuyetMau2: string | null;
  NgayNhanKQ2: Date | null;
  LyDoNOK2: string | null;
  GhiChuGui2: string | null;
  NgayXuat: Date | null;
  SLXuatThongKe: number | null;
  SLXuatConLai: number | null;
  GhiChuThongKe: string | null;
  XacNhanHoanThanhGiayDeNghi: boolean;
  NguoiXacNhan: string | null;
  ThoiGianXacNhan: Date | null;
  NguoiTao: string;
  TKId: number;
  ThoiGianTao: Date | null;
  NewRecolorCarryOver: string | null;
  DanhSachNguoiMayMau: string | null;
  SoNguoiMayMau: number;
  SoLanGuiMailAutonomy: number;
  NguoiChinhSuaMoiNhat: string | null;
}

export class TEC_GetTrangThai_ByBarCodeMau {
  TrangThai: string;
  TrangThaiAutonomy: string;
}

export class TEC_TaiLieuKyThuat_LayDanhSachFile_TheoBarcodeMau {
  DuongDanLocal: string;
  TenLoaiTaiLieu: string;
  TenTaiLieu: string;
  NguoiTao: string;
  NgayTao: Date;
  TrangThai: string;
}

export class TEC_GetTrangThai_ByBarcodeMauAndLoai {
  TrangThai: string;
}

export class TEC_BarcodeMau_UpdateTrangThai_Mobile {
  RowsUpdated: number;
  RowsDeleted: number;
}

export class TEC_BarcodeMau_SelectThongTinKiemMau {
  MaHang: string;
  Color: string;
  Mua: string;
  MaKhachHang: string;
  Size: string;
  LoaiMau: string;
  SLMau: number;
  NguoiKiemMau: string;
  NgayKiemMau: Date;
  NV1: string;
  NV2: string;
  NV3: string;
  NV4: string;
  NV5: string;
  TrangThai: string;
  TrangThaiAutonomy: string;
  IdMaster: number;
  LoaiKiem: string;
}

export class TEC_KiemMau_DanhSachLoi {
  id: number;
  ten: string;
  ma_loi: string;
  ten_loi: string;
  idloi: number;
}

export class TEC_KiemMau_Master_KiemTraTonTai {
  NewId: number;
}

export class TEC_KiemMau_Detail_Insert {
  NewId: number;
}

export class TEC_DanhSachPhieuKiemMau_Insert {
  Id: number;
  DaTonTai: boolean;
  ThongBao: string;
}

export class TEC_DanhSachPhieuKiemMau_GetByBarcodeMau {
  Id: number;
  MaHang: string;
  Mua: string;
  LoaiMau: string;
  MaTemSP: string;
  TenNguoiTao: string;
  ThoiGianTao: Date;
  TKId: number;
  GhiChu: string | null;
}

export class TEC_DanhSachPhieuKiemMau_GetCheckListByPKM {
  IdChiTiet: number;
  IdPKM: number;
  IdContent: number;
  DuyetMau: boolean;
  QA: boolean;
  Type: string;
  TypeIndex: number;
  Content: string;
}

export class TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau {
  RowsAffected: number;
}

export class TEC_DanhSachPhieuKiemMau_UpdateGhiChu {
  RowsAffected: number;
}

export class TEC_BangThongSo_KiemTraCoTheDoThongSo {
  HopLe: boolean;
  ThongBao: string;
  BarcodeMau: string;
  MaHang: string;
  Mua: string;
  Size: string;
  Version: number;
  Type: string | null;
}

export class TEC_BangThongSo_LayDanhSachVersion {
  Version: number;
  isBanHanh: boolean;
}

export class TEC_BangThongSo_LayDanhSachType {
  Type: string;
  TenType: string;
}

export class TEC_BangThongSo_For_QA_Or_Auto {
  Id: number;
  MaMayMau: string;
  DetailsId: number;
  BarcodeMau: string;
  ViTriId: number;
  MaViTri: string;
  MoTaViTri: string;
  MaMucDoQuanTrong: string;
  MoTaMucDo: string;
  DungSizeDuong: number;
  DungSizeAm: number;
  VersionBTS: number;
  VersionViTriSize: number;
  VersionVitriSizeDetails: number;
  TkId: number;
  NguoiTao: string;
  ThoiGianTao: Date;
  TkUpdateId: number | null;
  NguoiUpdate: string | null;
  ThoiGianUpdate: Date | null;
  isLock: boolean;
  ThoiGianImport: Date | null;
  Size: string;
  KetQuaDo: number | null;
  '95_ThongSo': number | null;
  '95_qa': number | null;
}

export class TEC_BangThongSo_Get_Lock_Or_Not {
  isLockResult: boolean;
}

export class TEC_KiemMau_Detail_Select {
  IdDetail: number;
  IdKiemMauMaster: number;
  BarcodeMau: string;
  ViTriLoi: string;
  NguoiKhaiBao: string;
  ThoiGianKhaiBao: Date;
  MucDoNghiemTrong: string;
  MaLoi: string;
  TenLoi: string;
  SL: number;
  ImagePath: string | null;
  BienPhapXuLy: string;
  LoaiKiem: string;
  GhiChu: string;
  CumLoiId: number;
  TenCumLoi: string;
  KetQuaCuoi: string | null;
}

export class ChecklistPermission {
  canCheckQA: boolean;
  canApproveSample: boolean;
}
