import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  AccessoryInspectionManageListRequestDTO,
  AccessoryInspectionReportDataRequestDTO,
  CreateAccessoryDefectCatalogRequestDTO,
  UpdateAccessoryDefectCatalogRequestDTO,
  wh_chitietphieugiamdinh_capnhat_tilekiem_RequestDTO,
  wh_KiemPhuLieu_CapNhatHuongXuLy_Mobile_RequestDTO,
  wh_PhieuGiamDinh_CapNhatTrangThai_RequestDTO,
  wh_UpdateOrInsertKiemPhuLieu_KhaiBaoLoiPL_Mobile_RequestDTO,
} from '../dtos/material-inspection/material-inspection-request.dto.js';
import type {
  AccessoryDefectCatalogDeleteResponseDTO,
  AccessoryDefectCatalogMutationResponseDTO,
  AccessoryInspectionManageListResponseDTO,
  AccessoryInspectionReportDataResponseDTO,
  WH_ChiTietPhieuGiamDinh_KiemPhuLieu_Delete_ResponseDTO,
  WH_ChiTietPhieuGiamDinh_KiemPhuLieu_ResponseDTO,
  wh_chitietphieugiamdinh_capnhat_tilekiem_ResponseDTO,
  wh_KiemPhuLieu_CapNhatHuongXuLy_Mobile_ResponseDTO,
  wh_PhieuGiamDinh_CapNhatTrangThai_ResponseDTO,
  wh_UpdateOrInsertKiemPhuLieu_KhaiBaoLoiPL_Mobile_ResponseDTO,
  lib_DSLoi_PhuLieu_ResponseDTO,
} from '../dtos/material-inspection/material-inspection-response.dto.js';
import type { IMaterialInspectionService } from '../interfaces/material-inspection.service.interface.js';
import type { IMaterialInspectionRepository } from '../../domain/repositories/material-inspection.repository.interface.js';

@Injectable()
export class MaterialInspectionService implements IMaterialInspectionService {
  private readonly logger = new Logger(MaterialInspectionService.name);
  constructor(
    @Inject('IMaterialInspectionRepository')
    private readonly materialInspectionRepository: IMaterialInspectionRepository,
  ) {}

  async getAccessoryDefects(): Promise<lib_DSLoi_PhuLieu_ResponseDTO> {
    const data = await this.materialInspectionRepository.getAccessoryDefects();

    return {
      success: true,
      message: 'Lấy danh sách lỗi phụ liệu thành công',
      data,
    };
  }

  async getAllAccessoryDefectsCatalog(): Promise<lib_DSLoi_PhuLieu_ResponseDTO> {
    const data =
      await this.materialInspectionRepository.getAllAccessoryDefectsCatalog();

    return {
      success: true,
      message: 'Lấy toàn bộ danh mục lỗi phụ liệu thành công',
      data,
    };
  }

  private normalizeCatalogPayload(
    dto: CreateAccessoryDefectCatalogRequestDTO,
  ) {
    const maLoi = String(dto?.MaLoi ?? '').trim();
    const tenLoi = String(dto?.TenLoi ?? '').trim();
    const rawEn = dto?.TenLoiEN != null ? String(dto.TenLoiEN).trim() : '';

    if (!maLoi || maLoi.length > 50) {
      throw new BadRequestException(
        'Mã lỗi là bắt buộc và tối đa 50 ký tự.',
      );
    }
    if (!tenLoi || tenLoi.length > 500) {
      throw new BadRequestException(
        'Tên lỗi là bắt buộc và tối đa 500 ký tự.',
      );
    }
    if (rawEn.length > 500) {
      throw new BadRequestException(
        'Tên lỗi tiếng Anh tối đa 500 ký tự.',
      );
    }

    return {
      maLoi,
      tenLoi,
      tenLoiEN: rawEn ? rawEn : null,
      nhe: Boolean(dto?.Nhe),
      nang: Boolean(dto?.Nang),
      nghiemTrong: Boolean(dto?.NghiemTrong),
      isActive: dto?.IsActive === undefined ? true : Boolean(dto.IsActive),
    };
  }

  async createAccessoryDefectCatalog(
    dto: CreateAccessoryDefectCatalogRequestDTO,
  ): Promise<AccessoryDefectCatalogMutationResponseDTO> {
    const normalized = this.normalizeCatalogPayload(dto);
    const data =
      await this.materialInspectionRepository.createAccessoryDefectCatalog(
        normalized,
      );

    return {
      success: true,
      message: `Đã thêm mã lỗi [${data.MaLoi}] thành công`,
      data,
    };
  }

  async updateAccessoryDefectCatalog(
    dto: UpdateAccessoryDefectCatalogRequestDTO,
  ): Promise<AccessoryDefectCatalogMutationResponseDTO> {
    const id = Number(dto?.Id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new BadRequestException('Id danh mục lỗi không hợp lệ.');
    }

    const normalized = this.normalizeCatalogPayload(dto);
    const data =
      await this.materialInspectionRepository.updateAccessoryDefectCatalog({
        id,
        ...normalized,
      });

    return {
      success: true,
      message: `Đã cập nhật mã lỗi [${data.MaLoi}] thành công`,
      data,
    };
  }

  async deleteAccessoryDefectCatalog(
    id: number,
  ): Promise<AccessoryDefectCatalogDeleteResponseDTO> {
    const parsedId = Number(id);
    if (!Number.isSafeInteger(parsedId) || parsedId <= 0) {
      throw new BadRequestException('Id danh mục lỗi không hợp lệ.');
    }

    const result =
      await this.materialInspectionRepository.deleteAccessoryDefectCatalog(
        parsedId,
      );

    if (result.deactivated) {
      return {
        success: true,
        deactivated: true,
        message:
          'Mã lỗi đã có dữ liệu kiểm thực tế nên được chuyển sang trạng thái Ngừng sử dụng.',
      };
    }

    return {
      success: true,
      deactivated: false,
      message: 'Đã xóa mã lỗi khỏi danh mục thành công',
    };
  }

  async getDeclaredAccessoryDefects(
    ctpgdId?: number,
  ): Promise<WH_ChiTietPhieuGiamDinh_KiemPhuLieu_ResponseDTO> {
    if (
      ctpgdId !== undefined &&
      (!Number.isSafeInteger(ctpgdId) || ctpgdId <= 0)
    ) {
      throw new BadRequestException('CTPGDId phải là số nguyên dương hợp lệ');
    }

    const data =
      await this.materialInspectionRepository.getDeclaredAccessoryDefects(
        ctpgdId,
      );

    return {
      success: true,
      message: 'Lấy danh sách lỗi phụ liệu đã khai báo thành công',
      data,
    };
  }

  async deleteDeclaredAccessoryDefect(
    id: number,
  ): Promise<WH_ChiTietPhieuGiamDinh_KiemPhuLieu_Delete_ResponseDTO> {
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new BadRequestException('Id phải là số nguyên dương hợp lệ');
    }

    const rowsAffected =
      await this.materialInspectionRepository.deleteDeclaredAccessoryDefect(id);

    if (rowsAffected === 0) {
      throw new NotFoundException(`Không tìm thấy lỗi phụ liệu có Id ${id}`);
    }

    return {
      success: true,
      message: 'Xóa lỗi phụ liệu đã khai báo thành công',
      rowsAffected,
    };
  }

  async updateInspectionRate(
    dto: wh_chitietphieugiamdinh_capnhat_tilekiem_RequestDTO,
  ): Promise<wh_chitietphieugiamdinh_capnhat_tilekiem_ResponseDTO> {
    const tiLe = Number(dto?.TiLe);
    const ctpGdId = Number(dto?.CTPGDId);

    if (!Number.isFinite(tiLe)) {
      throw new BadRequestException('TiLe phải là một số hợp lệ');
    }

    if (
      typeof dto?.LoaiTiLe !== 'string' ||
      dto.LoaiTiLe.trim().length === 0 ||
      dto.LoaiTiLe.length > 250
    ) {
      throw new BadRequestException(
        'LoaiTiLe là chuỗi bắt buộc, tối đa 250 ký tự',
      );
    }

    if (!Number.isSafeInteger(ctpGdId) || ctpGdId <= 0) {
      throw new BadRequestException('CTPGDId phải là số nguyên dương hợp lệ');
    }

    const data = await this.materialInspectionRepository.updateInspectionRate(
      tiLe,
      dto.LoaiTiLe.trim(),
      ctpGdId,
    );

    return {
      success: true,
      message: 'Cập nhật tỉ lệ kiểm thành công',
      data,
    };
  }

  async getInspectionStatusByCtpgdId(
    ctpGdId: number,
  ): Promise<wh_chitietphieugiamdinh_capnhat_tilekiem_ResponseDTO> {
    const parsedId = Number(ctpGdId);
    if (!Number.isSafeInteger(parsedId) || parsedId <= 0) {
      throw new BadRequestException('CTPGDId phải là số nguyên dương hợp lệ');
    }

    const data =
      await this.materialInspectionRepository.getInspectionStatusByCtpgdId(
        parsedId,
      );

    return {
      success: true,
      message: 'Lấy trạng thái kiểm phụ liệu thành công',
      data,
    };
  }

  async updateHuongXuLy(
    dto: wh_KiemPhuLieu_CapNhatHuongXuLy_Mobile_RequestDTO,
  ): Promise<wh_KiemPhuLieu_CapNhatHuongXuLy_Mobile_ResponseDTO> {
    try {
      const result = await this.materialInspectionRepository.updateHuongXuLy(
        dto.Option,
        dto.CTPGDId,
      );

      return {
        success: result.KetQua === 1,
        message: 'Cập nhật hướng xử lý thành công',
        data: result,
      };
    } catch (error) {
      this.logger.error(
        'Lỗi cập nhật hướng xử lý',
        error instanceof Error ? error.stack : String(error),
      );

      return {
        success: false,
        message: 'Cập nhật hướng xử lý thất bại',
        data: null,
      };
    }
  }

  async updateTrangThai(
    dto: wh_PhieuGiamDinh_CapNhatTrangThai_RequestDTO,
  ): Promise<wh_PhieuGiamDinh_CapNhatTrangThai_ResponseDTO> {
    // Kiểm tra dữ liệu đầu vào
    if (
      !Number.isSafeInteger(dto.PGDId) ||
      dto.PGDId <= 0 ||
      typeof dto.TrangThai !== 'string' ||
      !dto.TrangThai.trim() ||
      typeof dto.NoiDung !== 'string' ||
      typeof dto.NguoiThayDoi !== 'string' ||
      typeof dto.TaiKhoanThayDoi !== 'string' ||
      typeof dto.MACAddress !== 'string' ||
      typeof dto.ComputerName !== 'string'
    ) {
      return {
        success: false,
        message: 'Dữ liệu đầu vào không hợp lệ hoặc thiếu tham số',
        data: null,
      };
    }
    // Confirming / un-confirming / cancelling must go through the checked flow
    // (permissions, document-quantity checks, phiếu nhập kho) in
    // /api/phieu-giam-dinh/xac-nhan and /huy-xac-nhan.
    if (
      ['DAXACNHAN', 'HUYXACNHAN', 'HUY'].includes(
        dto.TrangThai.trim().toUpperCase(),
      )
    ) {
      return {
        success: false,
        message:
          'Vui lòng dùng chức năng Xác nhận / Hủy xác nhận phiếu giám định để đổi trạng thái này',
        data: null,
      };
    }
    try {
      const result = await this.materialInspectionRepository.updateTrangThai(
        dto.PGDId,
        dto.TrangThai,
        dto.NoiDung,
        dto.NguoiThayDoi,
        dto.TaiKhoanThayDoi,
        dto.MACAddress,
        dto.ComputerName,
      );

      return {
        success: result?.KetQua === 1,
        message:
          result?.KetQua === 1
            ? 'Xác nhận phiếu giám định thành công'
            : 'Xác nhận phiếu giám định thất bại',
        data: result,
      };
    } catch (error) {
      this.logger.error(
        'Xác nhận phiếu giám định thất bại',
        error instanceof Error ? error.stack : String(error),
      );

      return {
        success: false,
        message: 'Xác nhận phiếu giám định thất bại',
        data: null,
      };
    }
  }

  async khaiBaoLoiPhuLieu(
    dto: wh_UpdateOrInsertKiemPhuLieu_KhaiBaoLoiPL_Mobile_RequestDTO,
  ): Promise<wh_UpdateOrInsertKiemPhuLieu_KhaiBaoLoiPL_Mobile_ResponseDTO> {
    if (
      !Number.isSafeInteger(dto.CTPGDId) ||
      dto.CTPGDId <= 0 ||
      !Number.isFinite(dto.SoLuongLoi) ||
      dto.SoLuongLoi <= 0 ||
      typeof dto.MaLoi !== 'string' ||
      typeof dto.TenNguoiTao !== 'string'
    ) {
      return {
        success: false,
        message: 'Dữ liệu đầu vào không hợp lệ hoặc thiếu tham số',
        data: null,
      };
    }

    try {
      const result = await this.materialInspectionRepository.khaiBaoLoiPhuLieu(
        dto.CTPGDId,
        dto.MaLoi,
        dto.SoLuongLoi,
        dto.TenNguoiTao,
      );

      return {
        success: result?.KetQua === 1,
        message:
          result?.KetQua === 1
            ? 'Khai báo lỗi phụ liệu thành công'
            : 'Khai báo lỗi phụ liệu thất bại',
        data: result,
      };
    } catch (error) {
      this.logger.error(
        'Khai báo lỗi thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      return {
        success: false,
        message: 'Khai báo lỗi không thành công',
        data: null,
      };
    }
  }

  async getAccessoryManageList(
    dto: AccessoryInspectionManageListRequestDTO,
  ): Promise<AccessoryInspectionManageListResponseDTO> {
    const result =
      await this.materialInspectionRepository.getAccessoryManageList({
        tuNgay: dto?.tuNgay,
        denNgay: dto?.denNgay,
        maPhieu: dto?.maPhieu,
        maHang: dto?.maHang,
        khachHang: dto?.khachHang,
        inspectionStatus: dto?.inspectionStatus,
      });

    return {
      success: true,
      message: 'Lấy danh sách phiếu kiểm phụ liệu thành công',
      data: result.items,
      meta: {
        tuNgay: result.tuNgay,
        denNgay: result.denNgay,
      },
    };
  }

  async getAccessoryReportData(
    dto: AccessoryInspectionReportDataRequestDTO,
  ): Promise<AccessoryInspectionReportDataResponseDTO> {
    const data =
      await this.materialInspectionRepository.getAccessoryReportData(
        dto?.pgdIds || [],
      );

    return {
      success: true,
      message: 'Lấy dữ liệu biên bản kiểm phụ liệu thành công',
      data,
    };
  }
}
