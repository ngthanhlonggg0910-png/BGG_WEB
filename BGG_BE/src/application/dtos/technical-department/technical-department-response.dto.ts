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
  TEC_BangThongSo_Get_Lock_Or_Not,
  ChecklistPermission,
} from '../../../domain/entities/technical-department.js';

export class layThongTinGiayDeNghiTheoBarcodeMau_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_GetGiayDeNghi_ByBarcodeMau;
}

export class layTrangThaiTheoBarcodeMau_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_GetTrangThai_ByBarCodeMau;
}

export class layDanhSachFileTaiLieuTheoBarcodeMau_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_TaiLieuKyThuat_LayDanhSachFile_TheoBarcodeMau[];
}

export class layTrangThaiTheoLoaiVaBarcodeMau_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_GetTrangThai_ByBarcodeMauAndLoai;
}

export class capNhatTrangThai_TEC_BarcodeMau_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_BarcodeMau_UpdateTrangThai_Mobile;
}

export class TEC_BarcodeMau_SelectThongTinKiemMau_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_BarcodeMau_SelectThongTinKiemMau;
}

export class layDanhSachLoi_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_KiemMau_DanhSachLoi[];
}

export class TEC_KiemMau_Master_KiemTraTonTai_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_KiemMau_Master_KiemTraTonTai;
}

export class TEC_KiemMau_Detail_Insert_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_KiemMau_Detail_Insert;
}

export class TEC_KiemMau_Detail_Select_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_KiemMau_Detail_Select[];
}

export class TEC_KiemMau_Detail_Delete_ResponseDTO {
  success: boolean;
  message: string;
  rowsAffected: number;
}

export class TEC_KiemMau_Detail_Update_ResponseDTO {
  success: boolean;
  message: string;
  data: { UpdatedId: number } | null;
}

export class TEC_KiemMau_LayDanhSachNVMM_ResponseDTO {
  success: boolean;
  message: string;
  data: { TenNhanVienMayMau: string }[];
}

export class TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp_ResponseDTO {
  success: boolean;
  message: string;
}

export class TEC_DanhSachPhieuKiemMau_Insert_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_DanhSachPhieuKiemMau_Insert;
}

export class TEC_DanhSachPhieuKiemMau_GetByBarcodeMau_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_DanhSachPhieuKiemMau_GetByBarcodeMau;
}

export class TEC_DanhSachPhieuKiemMau_GetCheckListByPKM_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_DanhSachPhieuKiemMau_GetCheckListByPKM[];
}

export class CapNhatNhieuDongChecklist_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau;
}

export class TEC_DanhSachPhieuKiemMau_UpdateGhiChu_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_DanhSachPhieuKiemMau_UpdateGhiChu;
}

export class TEC_BangThongSo_KiemTraCoTheDoThongSo_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_BangThongSo_KiemTraCoTheDoThongSo;
}

export class TEC_BangThongSo_LayDanhSachVersion_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_BangThongSo_LayDanhSachVersion[];
}

export class TEC_BangThongSo_LayDanhSachType_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_BangThongSo_LayDanhSachType[];
}

export class TEC_BangThongSo_For_QA_Or_Auto_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_BangThongSo_For_QA_Or_Auto[];
}

export class TEC_BangThongSo_Update_MayMau_Details_ResponseDTO {
  success: boolean;
  message: string;
}

export class TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo_ResponseDTO {
  success: boolean;
  message: string;
}

export class TEC_BangThongSo_Update_Lock_MayMau_ResponseDTO {
  success: boolean;
  message: string;
}

export class TEC_BangThongSo_Get_Lock_Or_Not_ResponseDTO {
  success: boolean;
  message: string;
  data: TEC_BangThongSo_Get_Lock_Or_Not;
}

export class ChecklistPermission_ResponseDTO {
  success: boolean;
  message: string;
  data: ChecklistPermission;
}
