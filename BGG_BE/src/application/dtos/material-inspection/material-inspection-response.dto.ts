import type {
  MaterialAccessoryDefect,
  MaterialInspectionAccessoryDefect,
} from '../../../domain/entities/material-inspection.entity.js';

export class AccessoryInspectionStatusData {
  CTPGDId: number;
  LoaiTiLe: string | null;
  TiLe: number | null;
  SLKiem: number | null;
  ChoXuLy: boolean | null;
}

export class wh_chitietphieugiamdinh_capnhat_tilekiem_ResponseDTO {
  success: boolean;
  message: string;
  data?: AccessoryInspectionStatusData | null;
}

export class lib_DSLoi_PhuLieu_ResponseDTO {
  success: boolean;
  message: string;
  data: MaterialAccessoryDefect[];
}

export class WH_ChiTietPhieuGiamDinh_KiemPhuLieu_ResponseDTO {
  success: boolean;
  message: string;
  data: MaterialInspectionAccessoryDefect[];
}

export class WH_ChiTietPhieuGiamDinh_KiemPhuLieu_Delete_ResponseDTO {
  success: boolean;
  message: string;
  rowsAffected: number;
}

export class wh_KiemPhuLieu_CapNhatHuongXuLy_Mobile_ResponseDTO {
  success: boolean;
  message: string;
  data: { KetQua: number } | null;
}

export class wh_PhieuGiamDinh_CapNhatTrangThai_ResponseDTO {
  success: boolean;
  message: string;
  data: { KetQua: number } | null;
}

export class wh_UpdateOrInsertKiemPhuLieu_KhaiBaoLoiPL_Mobile_ResponseDTO {
  success: boolean;
  message: string;
  data: { KetQua: number } | null;
}

export class AccessoryDefectCatalogMutationResponseDTO {
  success: boolean;
  message: string;
  data: MaterialAccessoryDefect | null;
}

export class AccessoryDefectCatalogDeleteResponseDTO {
  success: boolean;
  message: string;
  deactivated?: boolean;
}

export interface AccessoryInspectionManageItem {
  PGDId: number;
  MaPhieu: string;
  TrangThai: string;
  NgayGiamDinh: Date | null;
  NgayXacNhan: Date | null;
  MaHang: string;
  DanhSachPO: string;
  TenKhachHang: string;
  TenNganKH: string;
  TenNguoiTao: string;
  TenNguoiGiamDinh: string;
  TenNguoiXacNhan: string;
  SoKien: number;
  SoVatTu: number;
  SoVatTuPass: number;
  SoVatTuChoXuLy: number;
  SoVatTuChuaKiem: number;
  SoDongLoi: number;
  TongSoLuongLoi: number;
  TongSLKiem: number;
}

export class AccessoryInspectionManageListResponseDTO {
  success: boolean;
  message: string;
  data: AccessoryInspectionManageItem[];
  meta?: {
    tuNgay: string;
    denNgay: string;
  };
}

export interface AccessoryReportDefectItem {
  maLoi: string;
  tenLoi: string;
  soLuongLoi: number;
}

export interface AccessoryReportRowItem {
  stt: number;
  ctpgdId: number;
  pgdId: number;
  maPhieu: string;
  maHang: string;
  tenVatTu: string;
  item: string;
  dienGiai: string;
  dvt: string;
  soCT: string;
  mau: string;
  coQuyCach: string;
  listQty: number;
  actualQty: number;
  checkingQty: number;
  defectQty: number;
  defectPercent: number;
  result: '' | 'PASS' | 'FAIL';
  loaiTiLe: string;
  tiLe: number | null;
  defectNote: string;
  defects: AccessoryReportDefectItem[];
}

export interface AccessoryInspectionReportPayload {
  pgdIds: number[];
  soPhieuGD: string;
  khachHang: string;
  maHang: string;
  billNo: string;
  nhaCungCap: string;
  ngayVeKho: string | null;
  soKien: number;
  danhSachPO: string;
  tieuChuanAQL: string;
  nguoiLap: string;
  ngayLap: string | null;
  rows: AccessoryReportRowItem[];
  summary: {
    totalRows: number;
    totalListQty: number;
    totalCheckingQty: number;
    totalDefectQty: number;
    passCount: number;
    failCount: number;
    uninspectedCount: number;
  };
}

export class AccessoryInspectionReportDataResponseDTO {
  success: boolean;
  message: string;
  data: AccessoryInspectionReportPayload | null;
}
