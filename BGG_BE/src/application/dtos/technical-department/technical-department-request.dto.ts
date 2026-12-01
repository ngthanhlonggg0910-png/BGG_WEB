export class layThongTinGiayDeNghiTheoBarcodeMau_RequestDTO {
  BarcodeMau: string;
}

export class layTrangThaiTheoBarcodeMau_RequestDTO {
  BarcodeMau: string;
}

export class layDanhSachFileTaiLieuTheoBarcodeMau_RequestDTO {
  BarcodeMau: string;
}

export class layTrangThaiTheoLoaiVaBarcodeMau_RequestDTO {
  BarcodeMau: string;
  Loai: string;
}

export class capNhatTrangThai_TEC_BarcodeMau_RequestDTO {
  TrangThai: string;
  isSua: boolean;
  BarcodeMau: string;
  LoaiKiemMau: string;
}

export class TEC_BarcodeMau_SelectThongTinKiemMau_RequestDTO {
  BarcodeMau: string;
  LoaiKiem: string;
}

export class TEC_KiemMau_Master_KiemTraTonTai_RequestDTO {
  BarcodeMau: string;
  LoaiKiem: string;
  NguoiKiemMau: string;
  TKId: number;
}

export class TEC_KiemMau_Detail_Insert_RequestDTO {
  IdKiemMauMaster: number;
  BarcodeMau: string;
  ViTriLoi: string;
  NguoiKhaiBao: string;
  MucDoNghiemTrong: string;
  MaLoi: string;
  TenLoi: string;
  CumLoiId: number;
  SL: number;
  BienPhapXuLy: string;
  GhiChu: string;
  LoaiKiem: string;
}

export class TEC_KiemMau_Detail_Select_RequestDTO {
  BarcodeMau: string;
}

export class TEC_KiemMau_Detail_Delete_RequestDTO {
  IdDetail: number;
}

export class TEC_KiemMau_Detail_Update_RequestDTO {
  IdDetail: number;
  IdKiemMauMaster: number;
  BarcodeMau: string;
  ViTriLoi: string;
  NguoiKhaiBao: string;
  MucDoNghiemTrong: string;
  MaLoi: string;
  TenLoi: string;
  CumLoiId: number;
  SL: number;
  BienPhapXuLy: string;
  GhiChu: string;
  LoaiKiem: string;
  RemoveImage?: boolean | string;
}

export class TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp_RequestDTO {
  BarcodeMau: string;
  DanhSach: string;
}

export class TEC_DanhSachPhieuKiemMau_Insert_RequestDTO {
  MaHang: string;
  Mua: string;
  LoaiMau: string;
  MaTemSP: string;
  TenNguoiTao: string;
  TKId: number;
}

export class TEC_DanhSachPhieuKiemMau_GetByBarcodeMau_RequestDTO {
  BarcodeMau: string;
}

export class TEC_DanhSachPhieuKiemMau_GetCheckListByPKM_RequestDTO {
  IdPKM: number;
}

export class TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau_RequestDTO {
  IdChiTiet: number;
  QA: boolean;
  DuyetMau: boolean;
}

export class TEC_DanhSachPhieuKiemMau_UpdateGhiChu_RequestDTO {
  MaTemSP: string;
  GhiChu?: string | null;
}

export class TEC_BangThongSo_KiemTraCoTheDoThongSo_RequestDTO {
  BarcodeMau: string;
}

export class TEC_BangThongSo_LayDanhSachVersion_RequestDTO {
  MaHang: string;
  Mua: string;
}

export class TEC_BangThongSo_LayDanhSachType_RequestDTO {
  MaHang: string;
  Mua: string;
  Version: number;
  isBanHanh: boolean;
}

export class TEC_BangThongSo_For_QA_Or_Auto_RequestDTO {
  BarcodeMau: string;
  Loai: string;
  NguoiTao: string;
  Type: string;
  TkId: number;
  Version: number;
  LoaiAoQuan?: string | null;
}

export class TEC_BangThongSo_Update_MayMau_Details_RequestDTO {
  GiaTri?: number | null;
  TkUpdateId?: number | null;
  NguoiUpdate?: string | null;
  ThoiGianUpdate?: string | Date | null;
  BarcodeMau?: string | null;
  ViTriId?: number | null;
  MaViTri?: string | null;
  Size?: string | null;
  Loai?: string | null;
  MaMayMau?: string | null;
  MacAddress?: string | null;
}

export class TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo_RequestDTO {
  KetQuaDo: string | null;
  BangThongSoMayMauId: number;
  Loai: string;
}

export class TEC_BangThongSo_Update_Lock_MayMau_RequestDTO {
  IsLock: boolean | number;
  TkIdLock: number;
  NguoiLock: string;
  BarcodeMau: string;
  Size: string;
  Loai: string;
  MaMayMau: string;
}

export class TEC_BangThongSo_Get_Lock_Or_Not_RequestDTO {
  BarcodeMau: string;
  Size: string;
  Loai: string;
  MaMayMau: string;
  Type?: string | null;
}

export class CapNhatNhieuDongChecklist_RequestDTO {
  items: TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau_RequestDTO[];
}
