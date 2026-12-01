import {
  layThongTinGiayDeNghiTheoBarcodeMau_RequestDTO,
  layTrangThaiTheoBarcodeMau_RequestDTO,
  layDanhSachFileTaiLieuTheoBarcodeMau_RequestDTO,
  capNhatTrangThai_TEC_BarcodeMau_RequestDTO,
  TEC_BarcodeMau_SelectThongTinKiemMau_RequestDTO,
  TEC_KiemMau_Master_KiemTraTonTai_RequestDTO,
  TEC_KiemMau_Detail_Insert_RequestDTO,
  TEC_KiemMau_Detail_Select_RequestDTO,
  TEC_KiemMau_Detail_Delete_RequestDTO,
  TEC_KiemMau_Detail_Update_RequestDTO,
  TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp_RequestDTO,
  TEC_DanhSachPhieuKiemMau_Insert_RequestDTO,
  TEC_DanhSachPhieuKiemMau_GetByBarcodeMau_RequestDTO,
  TEC_DanhSachPhieuKiemMau_GetCheckListByPKM_RequestDTO,
  TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau_RequestDTO,
  TEC_DanhSachPhieuKiemMau_UpdateGhiChu_RequestDTO,
  TEC_BangThongSo_KiemTraCoTheDoThongSo_RequestDTO,
  TEC_BangThongSo_LayDanhSachVersion_RequestDTO,
  TEC_BangThongSo_LayDanhSachType_RequestDTO,
  TEC_BangThongSo_For_QA_Or_Auto_RequestDTO,
  TEC_BangThongSo_Update_MayMau_Details_RequestDTO,
  TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo_RequestDTO,
  TEC_BangThongSo_Update_Lock_MayMau_RequestDTO,
  TEC_BangThongSo_Get_Lock_Or_Not_RequestDTO,
  CapNhatNhieuDongChecklist_RequestDTO,
} from '../dtos/technical-department/technical-department-request.dto.js';
import {
  layThongTinGiayDeNghiTheoBarcodeMau_ResponseDTO,
  layTrangThaiTheoBarcodeMau_ResponseDTO,
  layDanhSachFileTaiLieuTheoBarcodeMau_ResponseDTO,
  layTrangThaiTheoLoaiVaBarcodeMau_ResponseDTO,
  capNhatTrangThai_TEC_BarcodeMau_ResponseDTO,
  TEC_BarcodeMau_SelectThongTinKiemMau_ResponseDTO,
  layDanhSachLoi_ResponseDTO,
  TEC_KiemMau_Master_KiemTraTonTai_ResponseDTO,
  TEC_KiemMau_Detail_Insert_ResponseDTO,
  TEC_KiemMau_Detail_Select_ResponseDTO,
  TEC_KiemMau_Detail_Delete_ResponseDTO,
  TEC_KiemMau_Detail_Update_ResponseDTO,
  TEC_KiemMau_LayDanhSachNVMM_ResponseDTO,
  TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp_ResponseDTO,
  TEC_DanhSachPhieuKiemMau_Insert_ResponseDTO,
  TEC_DanhSachPhieuKiemMau_GetByBarcodeMau_ResponseDTO,
  TEC_DanhSachPhieuKiemMau_GetCheckListByPKM_ResponseDTO,
  CapNhatNhieuDongChecklist_ResponseDTO,
  TEC_DanhSachPhieuKiemMau_UpdateGhiChu_ResponseDTO,
  TEC_BangThongSo_KiemTraCoTheDoThongSo_ResponseDTO,
  TEC_BangThongSo_LayDanhSachVersion_ResponseDTO,
  TEC_BangThongSo_LayDanhSachType_ResponseDTO,
  TEC_BangThongSo_For_QA_Or_Auto_ResponseDTO,
  TEC_BangThongSo_Update_MayMau_Details_ResponseDTO,
  TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo_ResponseDTO,
  TEC_BangThongSo_Update_Lock_MayMau_ResponseDTO,
  TEC_BangThongSo_Get_Lock_Or_Not_ResponseDTO,
  ChecklistPermission_ResponseDTO,
} from '../dtos/technical-department/technical-department-response.dto.js';
export interface ITechnicalDepartmentService {
  layThongTinGiayDeNghiTheoBarcodeMau(
    dto: layThongTinGiayDeNghiTheoBarcodeMau_RequestDTO,
  ): Promise<layThongTinGiayDeNghiTheoBarcodeMau_ResponseDTO>;

  layTrangThaiTheoBarcodeMau(
    dto: layTrangThaiTheoBarcodeMau_RequestDTO,
  ): Promise<layTrangThaiTheoBarcodeMau_ResponseDTO>;

  layDanhSachFileTaiLieuTheoBarcodeMau(
    BarcodeMau: string,
  ): Promise<layDanhSachFileTaiLieuTheoBarcodeMau_ResponseDTO>;

  layTrangThaiTheoLoaiVaBarcodeMau(
    dto: layDanhSachFileTaiLieuTheoBarcodeMau_RequestDTO,
  ): Promise<layTrangThaiTheoLoaiVaBarcodeMau_ResponseDTO>;

  capNhatTrangThai_TEC_BarcodeMau(
    dto: capNhatTrangThai_TEC_BarcodeMau_RequestDTO,
  ): Promise<capNhatTrangThai_TEC_BarcodeMau_ResponseDTO>;

  TEC_BarcodeMau_SelectThongTinKiemMau(
    dto: TEC_BarcodeMau_SelectThongTinKiemMau_RequestDTO,
  ): Promise<TEC_BarcodeMau_SelectThongTinKiemMau_ResponseDTO>;

  layDanhSachLoi(): Promise<layDanhSachLoi_ResponseDTO>;

  TEC_KiemMau_Master_KiemTraTonTai(
    dto: TEC_KiemMau_Master_KiemTraTonTai_RequestDTO,
  ): Promise<TEC_KiemMau_Master_KiemTraTonTai_ResponseDTO>;

  TEC_KiemMau_Detail_Insert(
    dto: TEC_KiemMau_Detail_Insert_RequestDTO,
    file?: Express.Multer.File,
  ): Promise<TEC_KiemMau_Detail_Insert_ResponseDTO>;

  TEC_KiemMau_Detail_Select(
    dto: TEC_KiemMau_Detail_Select_RequestDTO,
  ): Promise<TEC_KiemMau_Detail_Select_ResponseDTO>;

  TEC_KiemMau_Detail_Delete(
    dto: TEC_KiemMau_Detail_Delete_RequestDTO,
  ): Promise<TEC_KiemMau_Detail_Delete_ResponseDTO>;

  TEC_KiemMau_Detail_Update(
    dto: TEC_KiemMau_Detail_Update_RequestDTO,
    file?: Express.Multer.File,
  ): Promise<TEC_KiemMau_Detail_Update_ResponseDTO>;

  TEC_KiemMau_LayDanhSachNVMM(
    BarcodeMau: string,
  ): Promise<TEC_KiemMau_LayDanhSachNVMM_ResponseDTO>;

  TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp(
    dto: TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp_RequestDTO,
  ): Promise<TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp_ResponseDTO>;

  TEC_DanhSachPhieuKiemMau_Insert(
    dto: TEC_DanhSachPhieuKiemMau_Insert_RequestDTO,
  ): Promise<TEC_DanhSachPhieuKiemMau_Insert_ResponseDTO>;

  TEC_DanhSachPhieuKiemMau_GetByBarcodeMau(
    dto: TEC_DanhSachPhieuKiemMau_GetByBarcodeMau_RequestDTO,
  ): Promise<TEC_DanhSachPhieuKiemMau_GetByBarcodeMau_ResponseDTO>;

  TEC_DanhSachPhieuKiemMau_GetCheckListByPKM(
    dto: TEC_DanhSachPhieuKiemMau_GetCheckListByPKM_RequestDTO,
  ): Promise<TEC_DanhSachPhieuKiemMau_GetCheckListByPKM_ResponseDTO>;

  capNhatQAVaDuyetMauNhieuDong(
    dto: CapNhatNhieuDongChecklist_RequestDTO,
  ): Promise<CapNhatNhieuDongChecklist_ResponseDTO>;

  TEC_DanhSachPhieuKiemMau_UpdateGhiChu(
    dto: TEC_DanhSachPhieuKiemMau_UpdateGhiChu_RequestDTO,
  ): Promise<TEC_DanhSachPhieuKiemMau_UpdateGhiChu_ResponseDTO>;

  TEC_BangThongSo_KiemTraCoTheDoThongSo(
    dto: TEC_BangThongSo_KiemTraCoTheDoThongSo_RequestDTO,
  ): Promise<TEC_BangThongSo_KiemTraCoTheDoThongSo_ResponseDTO>;

  TEC_BangThongSo_LayDanhSachVersion(
    dto: TEC_BangThongSo_LayDanhSachVersion_RequestDTO,
  ): Promise<TEC_BangThongSo_LayDanhSachVersion_ResponseDTO>;

  TEC_BangThongSo_LayDanhSachType(
    dto: TEC_BangThongSo_LayDanhSachType_RequestDTO,
  ): Promise<TEC_BangThongSo_LayDanhSachType_ResponseDTO>;

  TEC_BangThongSo_For_QA_Or_Auto(
    dto: TEC_BangThongSo_For_QA_Or_Auto_RequestDTO,
  ): Promise<TEC_BangThongSo_For_QA_Or_Auto_ResponseDTO>;

  TEC_BangThongSo_Update_MayMau_Details(
    dto: TEC_BangThongSo_Update_MayMau_Details_RequestDTO,
  ): Promise<TEC_BangThongSo_Update_MayMau_Details_ResponseDTO>;

  TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo(
    dto: TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo_RequestDTO,
  ): Promise<TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo_ResponseDTO>;

  TEC_BangThongSo_Update_Lock_MayMau(
    dto: TEC_BangThongSo_Update_Lock_MayMau_RequestDTO,
  ): Promise<TEC_BangThongSo_Update_Lock_MayMau_ResponseDTO>;

  TEC_BangThongSo_Get_Lock_Or_Not(
    dto: TEC_BangThongSo_Get_Lock_Or_Not_RequestDTO,
  ): Promise<TEC_BangThongSo_Get_Lock_Or_Not_ResponseDTO>;

  layQuyenChecklist(TKId: number): Promise<ChecklistPermission_ResponseDTO>;
}
