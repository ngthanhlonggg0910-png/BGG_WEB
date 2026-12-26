import type {
  AccessoryInspectionManageItem,
  AccessoryInspectionReportPayload,
  AccessoryInspectionStatusData,
} from '../../application/dtos/material-inspection/material-inspection-response.dto.js';
import type {
  MaterialAccessoryDefect,
  MaterialInspectionAccessoryDefect,
} from '../entities/material-inspection.entity.js';

export interface IMaterialInspectionRepository {
  getAccessoryDefects(): Promise<MaterialAccessoryDefect[]>;

  getAllAccessoryDefectsCatalog(): Promise<MaterialAccessoryDefect[]>;

  createAccessoryDefectCatalog(input: {
    maLoi: string;
    tenLoi: string;
    tenLoiEN: string | null;
    nhe: boolean;
    nang: boolean;
    nghiemTrong: boolean;
    isActive: boolean;
  }): Promise<MaterialAccessoryDefect>;

  updateAccessoryDefectCatalog(input: {
    id: number;
    maLoi: string;
    tenLoi: string;
    tenLoiEN: string | null;
    nhe: boolean;
    nang: boolean;
    nghiemTrong: boolean;
    isActive: boolean;
  }): Promise<MaterialAccessoryDefect>;

  deleteAccessoryDefectCatalog(
    id: number,
  ): Promise<{ deleted: boolean; deactivated: boolean }>;

  getDeclaredAccessoryDefects(
    ctpgdId?: number,
  ): Promise<MaterialInspectionAccessoryDefect[]>;

  deleteDeclaredAccessoryDefect(id: number): Promise<number>;

  updateInspectionRate(
    tiLe: number,
    loaiTiLe: string,
    ctpGdId: number,
  ): Promise<AccessoryInspectionStatusData | null>;

  getInspectionStatusByCtpgdId(
    ctpGdId: number,
  ): Promise<AccessoryInspectionStatusData | null>;

  updateHuongXuLy(Option: string, CTPGDId: number): Promise<{ KetQua: number }>;

  updateTrangThai(
    PGDId: number,
    TrangThai: string,
    NoiDung: string,
    NguoiThayDoi: string,
    TaiKhoanThayDoi: string,
    MacAddress: string,
    ComputerName: string,
  ): Promise<{ KetQua: number }>;

  khaiBaoLoiPhuLieu(
    CTPGDId: number,
    MaLoi: string,
    SoLuongLoi: number,
    TenNguoiTao: string,
  ): Promise<{ KetQua: number }>;

  getAccessoryManageList(filter: {
    tuNgay?: string;
    denNgay?: string;
    maPhieu?: string;
    maHang?: string;
    khachHang?: string;
    inspectionStatus?: 'ALL' | 'HAS_DEFECT' | 'PASS' | 'WAITING' | 'UNINSPECTED';
  }): Promise<{
    items: AccessoryInspectionManageItem[];
    tuNgay: string;
    denNgay: string;
  }>;

  getAccessoryReportData(
    pgdIds: number[],
  ): Promise<AccessoryInspectionReportPayload>;
}
