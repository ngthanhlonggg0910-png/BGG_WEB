import {
  QM_PhieuKiemVai_TheoTKId,
  QM_PhieuKiemVai_CayVai_TheoPKVId,
  QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi,
  QM_DoKhoVai,
  QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile,
  QM_PhieuKiemVai_ThemCayVaoPhieu,
  QM_PhieuKiemVai_XoaPhieu,
  type FabricInspectionMasterItem,
} from '../../../domain/entities/fbabric-inspection.js';
import type { FabricInspectionReportPayload } from '../../../domain/fabric-inspection/fabric-report-builder.js';

export class QM_PhieuKiemVai_TheoTKId_ResponseDTO {
  success: boolean;
  message: string;
  data: QM_PhieuKiemVai_TheoTKId[];
}

export class QM_PhieuKiemVai_CayVai_TheoPKVId_ResponseDTO {
  success: boolean;
  message: string;
  data: QM_PhieuKiemVai_CayVai_TheoPKVId[];
}

export class QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi_ResponseDTO {
  success: boolean;
  message: string;
  data: QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi[];
}

export class QM_PhieuKiemVai_Cay_ChiTiet_ThemMoi_ResponseDTO {
  success: boolean;
  message: string;
}

export class QM_DoKhoVai_ThemMoi_ResponseDTO {
  success: boolean;
  message: string;
}

//Lấy kết quả đo
export class QM_DoKhoVai_ResponseDTO {
  success: boolean;
  message: string;
  data: QM_DoKhoVai[];
}

export class QM_PhieuKiemVai_CayVai_CapNhatGhiChu_ResponseDTO {
  success: boolean;
  message: string;
}

export class QM_PhieuKiemVai_CayVai_Delete_ResponseDTO {
  success: boolean;
  message: string;
}

export class QM_PhieuKiemVai_CayVai_XongCay_Android_ResponseDTO {
  success: boolean;
  message: string;
}

export class QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile_ResponseDTO {
  success: boolean;
  message: string;
  data: QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile;
}

export class QM_PhieuKiemVai_ThemCayVaoPhieu_ResponseDTO {
  success: boolean;
  message: string;
  data: QM_PhieuKiemVai_ThemCayVaoPhieu;
}

export class QM_PhieuKiemVai_XoaPhieu_ResponseDTO {
  success: boolean;
  message: string;
  data: QM_PhieuKiemVai_XoaPhieu;
}

export class QM_PhieuKiemVai_TaoPhieuKiem_ResponseDTO {
  success: boolean;
  message: string;
  data: { SoPhieuKiem: string };
}

export class QM_PhieuKiemVai_LayDanhSachMaHang_Web_ResponseDTO {
  success: boolean;
  message: string;
  data: { MaHang: string }[];
}

export class layDanhSachChungLoaiCoItem_ResponseDTO {
  success: boolean;
  message: string;
  data: { TenChungLoai: string }[];
}

export class layDanhSachChungLoaiKoItem_ResponseDTO {
  success: boolean;
  message: string;
  data: { TenChungLoai: string }[];
}

export class layDanhSachItem_ResponseDTO {
  success: boolean;
  message: string;
  data: { Item: string }[];
}

export class layMaMau_ResponseDTO {
  success: boolean;
  message: string;
  data: { MaMau: string }[];
}

export class layArt_ResponseDTO {
  success: boolean;
  message: string;
  data: { QuyCach: string }[];
}

export class layLot_ResponseDTO {
  success: boolean;
  message: string;
  data: { Lot: string }[];
}

export class layNCC_ResponseDTO {
  success: boolean;
  message: string;
  data: { TenNgan: string; NCCId: number }[];
}

export class FabricInspectionMasterListResponseDTO {
  success: boolean;
  message: string;
  data: FabricInspectionMasterItem[];
  meta?: {
    tuNgay: string;
    denNgay: string;
  };
}

export class FabricInspectionMutationResponseDTO {
  success: boolean;
  message: string;
  updatedCount?: number;
}

export class FabricInspectionReportDataResponseDTO {
  success: boolean;
  message: string;
  data: FabricInspectionReportPayload | null;
}
