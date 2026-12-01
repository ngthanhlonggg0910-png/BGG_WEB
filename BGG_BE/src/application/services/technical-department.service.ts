import {
  BadRequestException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';

import sql from 'mssql';

import {
  capNhatTrangThai_TEC_BarcodeMau_RequestDTO,
  TEC_BarcodeMau_SelectThongTinKiemMau_RequestDTO,
  layDanhSachFileTaiLieuTheoBarcodeMau_RequestDTO,
  layThongTinGiayDeNghiTheoBarcodeMau_RequestDTO,
  layTrangThaiTheoBarcodeMau_RequestDTO,
  layTrangThaiTheoLoaiVaBarcodeMau_RequestDTO,
  TEC_KiemMau_Detail_Insert_RequestDTO,
  TEC_KiemMau_Detail_Select_RequestDTO,
  TEC_KiemMau_Detail_Delete_RequestDTO,
  TEC_KiemMau_Detail_Update_RequestDTO,
  TEC_KiemMau_Master_KiemTraTonTai_RequestDTO,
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
  capNhatTrangThai_TEC_BarcodeMau_ResponseDTO,
  TEC_BarcodeMau_SelectThongTinKiemMau_ResponseDTO,
  layDanhSachFileTaiLieuTheoBarcodeMau_ResponseDTO,
  layDanhSachLoi_ResponseDTO,
  layThongTinGiayDeNghiTheoBarcodeMau_ResponseDTO,
  layTrangThaiTheoBarcodeMau_ResponseDTO,
  layTrangThaiTheoLoaiVaBarcodeMau_ResponseDTO,
  TEC_KiemMau_Detail_Insert_ResponseDTO,
  TEC_KiemMau_Detail_Select_ResponseDTO,
  TEC_KiemMau_Detail_Delete_ResponseDTO,
  TEC_KiemMau_Detail_Update_ResponseDTO,
  TEC_KiemMau_Master_KiemTraTonTai_ResponseDTO,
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

import type { ITechnicalDepartmentRepository } from '../../domain/repositories/technical-department.repository.interface.js';
import { ITechnicalDepartmentService } from '../interfaces/technical-department.service.interface.js';
import {
  deleteImageIfSafe,
  saveImage,
} from '../../shared/utils/save-image.util.js';
import { DatabaseService } from '../../infrastructure/database/database.service.js';

@Injectable()
export class TechnicalDepartmentService implements ITechnicalDepartmentService {
  private readonly logger = new Logger(TechnicalDepartmentService.name);

  constructor(
    @Inject('ITechnicalDepartmentRepository')
    private readonly technicalDepartmentRepository: ITechnicalDepartmentRepository,
    private readonly databaseService: DatabaseService,
  ) {}

  async layThongTinGiayDeNghiTheoBarcodeMau(
    dto: layThongTinGiayDeNghiTheoBarcodeMau_RequestDTO,
  ): Promise<layThongTinGiayDeNghiTheoBarcodeMau_ResponseDTO> {
    try {
      if (typeof dto.BarcodeMau !== 'string' || !dto.BarcodeMau.trim()) {
        throw new BadRequestException('Barcode mau không hợp lệ');
      }
      const result =
        await this.technicalDepartmentRepository.layThongTinGiayDeNghiTheoBarcodeMau(
          dto.BarcodeMau,
        );
      return {
        success: true,
        message: 'Lấy thông tin giấy đề nghị thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Lấy thông tin giấy đề nghị thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy thông tin phiếu đề nghị',
      );
    }
  }

  async layTrangThaiTheoBarcodeMau(
    dto: layTrangThaiTheoBarcodeMau_RequestDTO,
  ): Promise<layTrangThaiTheoBarcodeMau_ResponseDTO> {
    try {
      if (typeof dto.BarcodeMau !== 'string' || !dto.BarcodeMau.trim()) {
        throw new BadRequestException('Barcode mau khong hop le');
      }

      const result =
        await this.technicalDepartmentRepository.layTrangThaiTheoBarcodeMau(
          dto.BarcodeMau,
        );

      return {
        success: true,
        message: 'Lấy trạng thái barcode thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Lấy trạng thái BarcodeMau thành công',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy trạng thái BarcodeMau',
      );
    }
  }

  async layDanhSachFileTaiLieuTheoBarcodeMau(
    BarcodeMau: string,
  ): Promise<layDanhSachFileTaiLieuTheoBarcodeMau_ResponseDTO> {
    try {
      if (typeof BarcodeMau !== 'string' || !BarcodeMau.trim()) {
        throw new BadRequestException('BarcodeMau không hợp lệ');
      }
      const result =
        await this.technicalDepartmentRepository.layDanhSachFileTaiLieuTheoBarcodeMau(
          BarcodeMau,
        );
      return {
        success: true,
        message: 'Lấy danh sách file tài liệu thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(
        'Lấy danh sách file tài liệu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy danh sách tài liệu',
      );
    }
  }

  async layTrangThaiTheoLoaiVaBarcodeMau(
    dto: layTrangThaiTheoLoaiVaBarcodeMau_RequestDTO,
  ): Promise<layTrangThaiTheoLoaiVaBarcodeMau_ResponseDTO> {
    try {
      if (typeof dto.BarcodeMau !== 'string' || !dto.BarcodeMau.trim())
        throw new BadRequestException('BarcodeMau không hợp lệ');
      if (typeof dto.Loai !== 'string' || !dto.Loai.trim())
        throw new BadRequestException('Loại không hợp lệ');
      const result =
        await this.technicalDepartmentRepository.layTrangThaiTheoLoaiVaBarcodeMau(
          dto.BarcodeMau,
          dto.Loai,
        );
      return {
        success: true,
        message: 'Lấy trạng thái thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof Error) throw error;
      this.logger.error(
        'Lấy trạng thái thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống ko thể lấy trạng thái',
      );
    }
  }

  async capNhatTrangThai_TEC_BarcodeMau(
    dto: capNhatTrangThai_TEC_BarcodeMau_RequestDTO,
  ): Promise<capNhatTrangThai_TEC_BarcodeMau_ResponseDTO> {
    try {
      if (typeof dto.TrangThai !== 'string' || !dto.TrangThai.trim()) {
        throw new BadRequestException('Trạng thái không hợp lệ');
      }
      if (dto.isSua !== undefined && typeof dto.isSua !== 'boolean') {
        throw new BadRequestException('isSua không hợp lệ');
      }
      if (typeof dto.BarcodeMau !== 'string' || !dto.BarcodeMau.trim()) {
        throw new BadRequestException('BarcodeMau không hợp lệ');
      }
      if (typeof dto.LoaiKiemMau !== 'string' || !dto.LoaiKiemMau.trim()) {
        throw new BadRequestException('Loại kiểm không hợp lệ');
      }
      const result =
        await this.technicalDepartmentRepository.capNhatTrangThai_TEC_BarcodeMau(
          dto.TrangThai,
          dto.isSua,
          dto.BarcodeMau,
          dto.LoaiKiemMau,
        );
      return {
        success: true,
        message: 'Cập nhật trạng thái thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Cập nhật trạng thái không thành công',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống không thể cập nhật trạng thái',
      );
    }
  }

  async TEC_BarcodeMau_SelectThongTinKiemMau(
    dto: TEC_BarcodeMau_SelectThongTinKiemMau_RequestDTO,
  ): Promise<TEC_BarcodeMau_SelectThongTinKiemMau_ResponseDTO> {
    try {
      if (typeof dto.BarcodeMau !== 'string' || !dto.BarcodeMau.trim()) {
        throw new BadRequestException('BarcodeMau không hợp lệ');
      }
      if (typeof dto.LoaiKiem !== 'string' || !dto.LoaiKiem.trim()) {
        throw new BadRequestException('Loại kiểm không hợp lệ');
      }
      const result =
        await this.technicalDepartmentRepository.TEC_BarcodeMau_SelectThongTinKiemMau(
          dto.BarcodeMau,
          dto.LoaiKiem,
        );
      return {
        success: true,
        message: 'Lấy thông tin kiểm mẫu thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Lấy thông tin kiểm mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy thông tin kiểm mẫu',
      );
    }
  }

  async layDanhSachLoi(): Promise<layDanhSachLoi_ResponseDTO> {
    try {
      const result = await this.technicalDepartmentRepository.layDanhSachLoi();
      return {
        success: true,
        message: 'Lấy danh sách lỗi thành công',
        data: result,
      };
    } catch (error) {
      this.logger.error(
        'Lấy danh sách lỗi thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy danh sách lỗi',
      );
    }
  }

  async TEC_KiemMau_Master_KiemTraTonTai(
    dto: TEC_KiemMau_Master_KiemTraTonTai_RequestDTO,
  ): Promise<TEC_KiemMau_Master_KiemTraTonTai_ResponseDTO> {
    console.log('DTO: ', dto);
    console.log('BarcodeMau:', dto?.BarcodeMau);
    console.log('Type:', typeof dto?.BarcodeMau);
    try {
      if (typeof dto.BarcodeMau !== 'string' || !dto.BarcodeMau.trim())
        throw new BadRequestException('BarcodeMau không hợp lệ');
      if (typeof dto.LoaiKiem !== 'string' || !dto.LoaiKiem.trim())
        throw new BadRequestException('Loại kiểm không hợp lệ');
      if (typeof dto.NguoiKiemMau !== 'string' || !dto.NguoiKiemMau.trim())
        throw new BadRequestException('Người kiểm mẫu không hợp lệ');
      if (!Number.isSafeInteger(Number(dto.TKId)) || Number(dto.TKId) <= 0)
        throw new BadRequestException('TKId không hợp lệ');
      const result =
        await this.technicalDepartmentRepository.TEC_KiemMau_Master_KiemTraTonTai(
          dto.BarcodeMau,
          dto.LoaiKiem,
          dto.NguoiKiemMau,
          dto.TKId,
        );
      return {
        success: true,
        message: 'Kiểm tra và khởi tạo phiếu kiểm mẫu thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Kiểm tra và khởi tạo phiếu kiểm mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống: Kiểm tra và khởi tạo phiếu kiểm mẫu thất bại',
      );
    }
  }

  async TEC_KiemMau_Detail_Insert(
    dto: TEC_KiemMau_Detail_Insert_RequestDTO,
    file?: Express.Multer.File,
  ): Promise<TEC_KiemMau_Detail_Insert_ResponseDTO> {
    let Image: string | null = null;

    try {
      dto.IdKiemMauMaster = Number(dto.IdKiemMauMaster);
      dto.CumLoiId = Number(dto.CumLoiId);
      dto.SL = Number(dto.SL);
      if (
        !Number.isSafeInteger(dto.IdKiemMauMaster) ||
        Number(dto.IdKiemMauMaster) <= 0
      )
        throw new BadRequestException('IdKiemMauMaster không hợp lệ');
      if (typeof dto.BarcodeMau !== 'string' || !dto.BarcodeMau.trim())
        throw new BadRequestException('BarcodeMau không hợp lệ');
      if (typeof dto.ViTriLoi !== 'string' || !dto.ViTriLoi.trim())
        throw new BadRequestException('ViTriLoi không hợp lệ');
      if (typeof dto.NguoiKhaiBao !== 'string' || !dto.NguoiKhaiBao.trim())
        throw new BadRequestException('NguoiKhaiBao không hợp lệ');
      if (
        typeof dto.MucDoNghiemTrong !== 'string' ||
        !dto.MucDoNghiemTrong.trim()
      )
        throw new BadRequestException('MucDoNghiemTrong không hợp lệ');
      if (typeof dto.MaLoi !== 'string' || !dto.MaLoi.trim())
        throw new BadRequestException('MaLoi không hợp lệ');
      if (typeof dto.TenLoi !== 'string' || !dto.TenLoi.trim())
        throw new BadRequestException('TenLoi không hợp lệ');
      if (!Number.isSafeInteger(dto.CumLoiId) || Number(dto.CumLoiId) <= 0)
        throw new BadRequestException('CumLoiId không hợp lệ');
      if (!Number.isSafeInteger(dto.SL) || Number(dto.SL) <= 0)
        throw new BadRequestException('SL không hợp lệ');
      if (typeof dto.BienPhapXuLy !== 'string' || !dto.BienPhapXuLy.trim())
        throw new BadRequestException('BienPhapXuLy không hợp lệ');
      if (typeof dto.GhiChu !== 'string' || !dto.GhiChu.trim())
        throw new BadRequestException('GhiChu không hợp lệ');
      if (typeof dto.LoaiKiem !== 'string' || !dto.LoaiKiem.trim())
        throw new BadRequestException('LoaiKiem không hợp lệ');

      if (file) {
        Image = await saveImage(file);
      }

      const result =
        await this.technicalDepartmentRepository.TEC_KiemMau_Detail_Insert(
          dto.IdKiemMauMaster,
          dto.BarcodeMau,
          dto.ViTriLoi,
          dto.NguoiKhaiBao,
          dto.MucDoNghiemTrong,
          dto.MaLoi,
          dto.TenLoi,
          dto.CumLoiId,
          dto.SL,
          dto.BienPhapXuLy,
          dto.GhiChu,
          dto.LoaiKiem,
          Image,
        );
      return {
        success: true,
        message: 'Thêm chi tiết lỗi kiểm mẫu thành công',
        data: result,
      };
    } catch (error) {
      // Dọn dẹp ảnh nếu quá trình lưu thất bại
      if (Image) {
        try {
          await deleteImageIfSafe(Image);
        } catch (deleteError) {
          this.logger.error(
            'Không thể xóa ảnh kiểm mẫu',
            deleteError instanceof Error
              ? deleteError.stack
              : String(deleteError),
          );
        }
      }
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Thêm chi tiết lỗi kiểm mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi thêm chi tiết lỗi kiểm mẫu',
      );
    }
  }

  async TEC_KiemMau_Detail_Select(
    dto: TEC_KiemMau_Detail_Select_RequestDTO,
  ): Promise<TEC_KiemMau_Detail_Select_ResponseDTO> {
    try {
      if (typeof dto.BarcodeMau !== 'string' || !dto.BarcodeMau.trim())
        throw new BadRequestException('BarcodeMau không hợp lệ');
      const result =
        await this.technicalDepartmentRepository.TEC_KiemMau_Detail_Select(
          dto.BarcodeMau,
        );
      return {
        success: true,
        message: 'Lấy danh sách lỗi thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Lấy danh sách lỗi thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy danh sách lỗi',
      );
    }
  }

  async TEC_KiemMau_Detail_Delete(
    dto: TEC_KiemMau_Detail_Delete_RequestDTO,
  ): Promise<TEC_KiemMau_Detail_Delete_ResponseDTO> {
    try {
      const idDetail = Number(dto.IdDetail);
      if (!Number.isSafeInteger(idDetail) || idDetail <= 0) {
        throw new BadRequestException('IdDetail không hợp lệ');
      }

      const rowsAffected =
        await this.technicalDepartmentRepository.TEC_KiemMau_Detail_Delete(
          idDetail,
        );

      if (rowsAffected === 0) {
        throw new BadRequestException(
          'Không tìm thấy chi tiết kiểm mẫu cần xóa',
        );
      }

      return {
        success: true,
        message: 'Xóa chi tiết kiểm mẫu thành công',
        rowsAffected,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Xóa chi tiết kiểm mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi xóa chi tiết kiểm mẫu',
      );
    }
  }

  async TEC_KiemMau_Detail_Update(
    dto: TEC_KiemMau_Detail_Update_RequestDTO,
    file?: Express.Multer.File,
  ): Promise<TEC_KiemMau_Detail_Update_ResponseDTO> {
    let uploadedImagePath: string | null = null;
    let oldImagePath: string | null | undefined;

    try {
      dto.IdDetail = Number(dto.IdDetail);
      dto.IdKiemMauMaster = Number(dto.IdKiemMauMaster);
      dto.CumLoiId = Number(dto.CumLoiId);
      dto.SL = Number(dto.SL);
      const removeImage = parseFormBoolean(dto.RemoveImage);

      if (!Number.isSafeInteger(dto.IdDetail) || Number(dto.IdDetail) <= 0)
        throw new BadRequestException('IdDetail không hợp lệ');
      if (
        !Number.isSafeInteger(dto.IdKiemMauMaster) ||
        Number(dto.IdKiemMauMaster) <= 0
      )
        throw new BadRequestException('IdKiemMauMaster không hợp lệ');
      if (typeof dto.BarcodeMau !== 'string' || !dto.BarcodeMau.trim())
        throw new BadRequestException('BarcodeMau không hợp lệ');
      if (typeof dto.ViTriLoi !== 'string' || !dto.ViTriLoi.trim())
        throw new BadRequestException('ViTriLoi không hợp lệ');
      if (typeof dto.NguoiKhaiBao !== 'string' || !dto.NguoiKhaiBao.trim())
        throw new BadRequestException('NguoiKhaiBao không hợp lệ');
      if (
        typeof dto.MucDoNghiemTrong !== 'string' ||
        !dto.MucDoNghiemTrong.trim()
      )
        throw new BadRequestException('MucDoNghiemTrong không hợp lệ');
      if (typeof dto.MaLoi !== 'string' || !dto.MaLoi.trim())
        throw new BadRequestException('MaLoi không hợp lệ');
      if (typeof dto.TenLoi !== 'string' || !dto.TenLoi.trim())
        throw new BadRequestException('TenLoi không hợp lệ');
      if (!Number.isSafeInteger(dto.CumLoiId) || Number(dto.CumLoiId) <= 0)
        throw new BadRequestException('CumLoiId không hợp lệ');
      if (!Number.isSafeInteger(dto.SL) || Number(dto.SL) <= 0)
        throw new BadRequestException('SL không hợp lệ');
      if (typeof dto.BienPhapXuLy !== 'string' || !dto.BienPhapXuLy.trim())
        throw new BadRequestException('BienPhapXuLy không hợp lệ');
      if (typeof dto.GhiChu !== 'string' || !dto.GhiChu.trim())
        throw new BadRequestException('GhiChu không hợp lệ');
      if (typeof dto.LoaiKiem !== 'string' || !dto.LoaiKiem.trim())
        throw new BadRequestException('LoaiKiem không hợp lệ');
      oldImagePath =
        await this.technicalDepartmentRepository.TEC_KiemMau_Detail_LayImagePath(
          dto.IdDetail,
        );
      if (oldImagePath === undefined) {
        throw new BadRequestException(
          'Không tìm thấy chi tiết kiểm mẫu cần cập nhật',
        );
      }
      if (file) {
        uploadedImagePath = await saveImage(file);
      }

      const result =
        await this.technicalDepartmentRepository.TEC_KiemMau_Detail_Update(
          dto.IdDetail,
          dto.IdKiemMauMaster,
          dto.BarcodeMau,
          dto.ViTriLoi,
          dto.NguoiKhaiBao,
          dto.MucDoNghiemTrong,
          dto.MaLoi,
          dto.TenLoi,
          dto.CumLoiId,
          dto.SL,
          dto.BienPhapXuLy,
          dto.GhiChu,
          dto.LoaiKiem,
          uploadedImagePath,
          removeImage,
        );

      if (
        !Number.isSafeInteger(Number(result?.UpdatedId)) ||
        result.UpdatedId <= 0
      ) {
        throw new InternalServerErrorException(
          'Cập nhật ảnh lỗi kiểm mẫu không thành công',
        );
      }

      if (oldImagePath && (uploadedImagePath || removeImage)) {
        await this.deleteOldImageWhenUnused(oldImagePath);
      }
      return {
        success: true,
        message: 'Cập nhật lỗi kiểm mẫu thành công',
        data: result,
      };
    } catch (error) {
      if (uploadedImagePath) {
        try {
          await deleteImageIfSafe(uploadedImagePath);
        } catch (deleteError) {
          this.logger.error(
            'Không thể xóa ảnh kiểm mẫu mới tải lên',
            deleteError instanceof Error
              ? deleteError.stack
              : String(deleteError),
          );
        }
      }
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Cập nhật lỗi kiểm mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi cập nhật lỗi kiểm mẫu',
      );
    }
  }

  private async deleteOldImageWhenUnused(imagePath: string): Promise<void> {
    try {
      const referenceCount =
        await this.technicalDepartmentRepository.TEC_KiemMau_Detail_DemSuDungImagePath(
          imagePath,
        );

      if (referenceCount === 0) {
        await deleteImageIfSafe(imagePath);
      }
    } catch (error) {
      this.logger.warn(
        `Không thể dọn ảnh kiểm mẫu cũ sau cập nhật: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  async TEC_KiemMau_LayDanhSachNVMM(
    BarcodeMau: string,
  ): Promise<TEC_KiemMau_LayDanhSachNVMM_ResponseDTO> {
    try {
      if (typeof BarcodeMau !== 'string' || !BarcodeMau.trim())
        throw new BadRequestException('BarcodeMau không hợp lệ');
      const result =
        await this.technicalDepartmentRepository.TEC_KiemMau_LayDanhSachNVMM(
          BarcodeMau,
        );
      return {
        success: true,
        message: 'Lấy danh sách nhân viên may mẫu thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Lấy danh sách nhân viên may mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy ds nhân viên người may mẫu',
      );
    }
  }

  async TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp(
    dto: TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp_RequestDTO,
  ): Promise<TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp_ResponseDTO> {
    try {
      if (typeof dto.BarcodeMau !== 'string' || !dto.BarcodeMau.trim()) {
        throw new BadRequestException('BarcodeMau không hợp lệ');
      }
      if (typeof dto.DanhSach !== 'string') {
        throw new BadRequestException('DanhSach không hợp lệ');
      }

      await this.technicalDepartmentRepository.TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp(
        dto.BarcodeMau,
        dto.DanhSach,
      );

      return {
        success: true,
        message: 'Cập nhật danh sách người may mẫu thành công',
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Cập nhật danh sách người may mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi cập nhật danh sách người may mẫu',
      );
    }
  }

  async TEC_DanhSachPhieuKiemMau_Insert(
    dto: TEC_DanhSachPhieuKiemMau_Insert_RequestDTO,
  ): Promise<TEC_DanhSachPhieuKiemMau_Insert_ResponseDTO> {
    try {
      const requiredTextFields: Array<[string, unknown]> = [
        ['MaHang', dto.MaHang],
        ['Mua', dto.Mua],
        ['LoaiMau', dto.LoaiMau],
        ['MaTemSP', dto.MaTemSP],
        ['TenNguoiTao', dto.TenNguoiTao],
      ];

      for (const [fieldName, value] of requiredTextFields) {
        if (typeof value !== 'string' || !value.trim()) {
          throw new BadRequestException(`${fieldName} không hợp lệ`);
        }
      }

      const TKId = Number(dto.TKId);
      if (!Number.isSafeInteger(TKId) || TKId <= 0) {
        throw new BadRequestException('TKId không hợp lệ');
      }

      const result =
        await this.technicalDepartmentRepository.TEC_DanhSachPhieuKiemMau_Insert(
          dto.MaHang,
          dto.Mua,
          dto.LoaiMau,
          dto.MaTemSP,
          dto.TenNguoiTao,
          TKId,
        );

      if (!Number.isSafeInteger(Number(result?.Id)) || Number(result.Id) <= 0) {
        throw new InternalServerErrorException(
          'Tạo phiếu kiểm mẫu không thành công',
        );
      }

      return {
        success: true,
        message: 'Tạo phiếu kiểm mẫu thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Tạo phiếu kiểm mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi tạo phiếu kiểm mẫu',
      );
    }
  }

  async TEC_DanhSachPhieuKiemMau_GetByBarcodeMau(
    dto: TEC_DanhSachPhieuKiemMau_GetByBarcodeMau_RequestDTO,
  ): Promise<TEC_DanhSachPhieuKiemMau_GetByBarcodeMau_ResponseDTO> {
    try {
      if (typeof dto.BarcodeMau !== 'string' || !dto.BarcodeMau.trim()) {
        throw new BadRequestException('BarcodeMau không hợp lệ');
      }

      const result =
        await this.technicalDepartmentRepository.TEC_DanhSachPhieuKiemMau_GetByBarcodeMau(
          dto.BarcodeMau,
        );

      return {
        success: true,
        message: 'Lấy phiếu kiểm mẫu thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Lấy phiếu kiểm mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy phiếu kiểm mẫu',
      );
    }
  }

  async TEC_DanhSachPhieuKiemMau_GetCheckListByPKM(
    dto: TEC_DanhSachPhieuKiemMau_GetCheckListByPKM_RequestDTO,
  ): Promise<TEC_DanhSachPhieuKiemMau_GetCheckListByPKM_ResponseDTO> {
    try {
      const IdPKM = Number(dto.IdPKM);
      if (!Number.isSafeInteger(IdPKM) || IdPKM <= 0) {
        throw new BadRequestException('IdPKM không hợp lệ');
      }

      const result =
        await this.technicalDepartmentRepository.TEC_DanhSachPhieuKiemMau_GetCheckListByPKM(
          IdPKM,
        );

      return {
        success: true,
        message: 'Lấy checklist thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Lấy checklist phiếu kiểm mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy checklist phiếu kiểm mẫu',
      );
    }
  }

  async capNhatQAVaDuyetMauNhieuDong(
    dto: CapNhatNhieuDongChecklist_RequestDTO,
  ): Promise<CapNhatNhieuDongChecklist_ResponseDTO> {
    const pool = await this.databaseService.getPool();
    const transaction = new sql.Transaction(pool);
    let daBatDauTransaction = false;
    if (
      dto.items.some(
        (item) => !Number.isSafeInteger(item.IdChiTiet) || item.IdChiTiet <= 0,
      )
    )
      throw new BadRequestException('IdChiTiet không hợp lệ');
    if (dto.items.some((item) => typeof item.QA !== 'boolean'))
      throw new BadRequestException('Dữ liệu QA không hợp lệ');
    if (dto.items.some((item) => typeof item.DuyetMau !== 'boolean'))
      throw new BadRequestException('Dữ liệu Duyệt mẫu không hợp lệ');
    try {
      await transaction.begin();
      daBatDauTransaction = true;
      let soDongCapNhat = 0;
      for (const item of dto.items) {
        const result =
          await this.technicalDepartmentRepository.TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau(
            item.IdChiTiet,
            item.QA,
            item.DuyetMau,
            transaction,
          );
        if (result.RowsAffected <= 0) {
          return {
            success: false,
            message: `Cập nhật dòng checklist ${item.IdChiTiet} thất bại.`,
            data: {
              RowsAffected: soDongCapNhat,
            },
          };
        }
        soDongCapNhat += result.RowsAffected;
      }
      await transaction.commit();
      daBatDauTransaction = false;
      return {
        success: true,
        message: 'Cập nhật checklist thành công',
        data: {
          RowsAffected: soDongCapNhat,
        },
      };
    } catch (error) {
      if (daBatDauTransaction) {
        await transaction.rollback();
      }
      return {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : 'Cập nhật checklist thất bại',
        data: {
          RowsAffected: 0,
        },
      };
    }
  }

  async TEC_DanhSachPhieuKiemMau_UpdateGhiChu(
    dto: TEC_DanhSachPhieuKiemMau_UpdateGhiChu_RequestDTO,
  ): Promise<TEC_DanhSachPhieuKiemMau_UpdateGhiChu_ResponseDTO> {
    try {
      if (typeof dto.MaTemSP !== 'string' || !dto.MaTemSP.trim()) {
        throw new BadRequestException('MaTemSP không hợp lệ');
      }

      const GhiChu = dto.GhiChu ?? null;
      if (typeof GhiChu !== 'string' && GhiChu !== null) {
        throw new BadRequestException('GhiChu không hợp lệ');
      }

      const result =
        await this.technicalDepartmentRepository.TEC_DanhSachPhieuKiemMau_UpdateGhiChu(
          dto.MaTemSP,
          GhiChu,
        );

      return {
        success: true,
        message: 'Cập nhật ghi chú thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Cập nhật ghi chú thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi cập nhật ghi chú',
      );
    }
  }

  async TEC_BangThongSo_KiemTraCoTheDoThongSo(
    dto: TEC_BangThongSo_KiemTraCoTheDoThongSo_RequestDTO,
  ): Promise<TEC_BangThongSo_KiemTraCoTheDoThongSo_ResponseDTO> {
    try {
      if (typeof dto.BarcodeMau !== 'string' || !dto.BarcodeMau.trim()) {
        throw new BadRequestException('BarcodeMau không hợp lệ');
      }

      const result =
        await this.technicalDepartmentRepository.TEC_BangThongSo_KiemTraCoTheDoThongSo(
          dto.BarcodeMau,
        );

      return {
        success: true,
        message: 'Kiểm tra điều kiện đo thông số thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Kiểm tra điều kiện đo thông số thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi kiểm tra điều kiện đo thông số',
      );
    }
  }

  async TEC_BangThongSo_LayDanhSachVersion(
    dto: TEC_BangThongSo_LayDanhSachVersion_RequestDTO,
  ): Promise<TEC_BangThongSo_LayDanhSachVersion_ResponseDTO> {
    try {
      if (typeof dto.MaHang !== 'string' || !dto.MaHang.trim()) {
        throw new BadRequestException('MaHang không hợp lệ');
      }

      if (typeof dto.Mua !== 'string' || !dto.Mua.trim()) {
        throw new BadRequestException('Mua không hợp lệ');
      }

      const result =
        await this.technicalDepartmentRepository.TEC_BangThongSo_LayDanhSachVersion(
          dto.MaHang,
          dto.Mua,
        );

      return {
        success: true,
        message: 'Lấy danh sách version thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Lấy danh sách version thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy danh sách version',
      );
    }
  }

  async TEC_BangThongSo_LayDanhSachType(
    dto: TEC_BangThongSo_LayDanhSachType_RequestDTO,
  ): Promise<TEC_BangThongSo_LayDanhSachType_ResponseDTO> {
    try {
      if (typeof dto.MaHang !== 'string' || !dto.MaHang.trim()) {
        throw new BadRequestException('MaHang không hợp lệ');
      }

      if (typeof dto.Mua !== 'string' || !dto.Mua.trim()) {
        throw new BadRequestException('Mua không hợp lệ');
      }

      if (!Number.isSafeInteger(dto.Version)) {
        throw new BadRequestException('Version không hợp lệ');
      }

      if (typeof dto.isBanHanh !== 'boolean') {
        throw new BadRequestException('isBanHanh không hợp lệ');
      }

      const result =
        await this.technicalDepartmentRepository.TEC_BangThongSo_LayDanhSachType(
          dto.MaHang,
          dto.Mua,
          dto.Version,
          dto.isBanHanh,
        );

      return {
        success: true,
        message: 'Lấy danh sách type thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Lấy danh sách type thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy danh sách type',
      );
    }
  }

  async TEC_BangThongSo_For_QA_Or_Auto(
    dto: TEC_BangThongSo_For_QA_Or_Auto_RequestDTO,
  ): Promise<TEC_BangThongSo_For_QA_Or_Auto_ResponseDTO> {
    try {
      const result =
        await this.technicalDepartmentRepository.TEC_BangThongSo_For_QA_Or_Auto(
          dto.BarcodeMau,
          dto.Loai,
          dto.NguoiTao,
          dto.Type,
          dto.TkId,
          dto.Version,
          dto.LoaiAoQuan ?? null,
        );

      return {
        success: true,
        message: 'Lấy bảng thông số thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Lấy bảng thông số thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy bảng thông số',
      );
    }
  }

  async TEC_BangThongSo_Update_MayMau_Details(
    dto: TEC_BangThongSo_Update_MayMau_Details_RequestDTO,
  ): Promise<TEC_BangThongSo_Update_MayMau_Details_ResponseDTO> {
    try {
      const GiaTri = parseOptionalDecimal(dto.GiaTri, 'GiaTri');
      const TkUpdateId = parseOptionalBigInt(dto.TkUpdateId, 'TkUpdateId');
      const ThoiGianUpdate = parseOptionalDate(
        dto.ThoiGianUpdate,
        'ThoiGianUpdate',
      );
      const ViTriId = parseOptionalBigInt(dto.ViTriId, 'ViTriId');

      await this.technicalDepartmentRepository.TEC_BangThongSo_Update_MayMau_Details(
        GiaTri,
        TkUpdateId,
        parseOptionalText(dto.NguoiUpdate, 'NguoiUpdate'),
        ThoiGianUpdate,
        parseOptionalText(dto.BarcodeMau, 'BarcodeMau'),
        ViTriId,
        parseOptionalText(dto.MaViTri, 'MaViTri'),
        parseOptionalText(dto.Size, 'Size'),
        parseOptionalText(dto.Loai, 'Loai'),
        parseOptionalText(dto.MaMayMau, 'MaMayMau'),
        parseOptionalText(dto.MacAddress, 'MacAddress'),
      );

      return {
        success: true,
        message: 'Cập nhật thông số máy mẫu thành công',
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Cập nhật thông số máy mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi cập nhật thông số máy mẫu',
      );
    }
  }

  async TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo(
    dto: TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo_RequestDTO,
  ): Promise<TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo_ResponseDTO> {
    try {
      const BangThongSoMayMauId = Number(dto.BangThongSoMayMauId);
      if (
        !Number.isSafeInteger(BangThongSoMayMauId) ||
        BangThongSoMayMauId <= 0
      ) {
        throw new BadRequestException('BangThongSoMayMauId không hợp lệ');
      }
      if (
        typeof dto.Loai !== 'string' ||
        !dto.Loai.trim() ||
        dto.Loai.length > 255
      ) {
        throw new BadRequestException('Loai không hợp lệ');
      }
      if (
        dto.KetQuaDo !== null &&
        (typeof dto.KetQuaDo !== 'string' || dto.KetQuaDo.length > 255)
      ) {
        throw new BadRequestException('KetQuaDo không hợp lệ');
      }

      await this.technicalDepartmentRepository.TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo(
        dto.KetQuaDo,
        BangThongSoMayMauId,
        dto.Loai,
      );

      return {
        success: true,
        message: 'Cập nhật kết quả đo thành công',
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Cập nhật kết quả đo thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi cập nhật kết quả đo',
      );
    }
  }

  async TEC_BangThongSo_Update_Lock_MayMau(
    dto: TEC_BangThongSo_Update_Lock_MayMau_RequestDTO,
  ): Promise<TEC_BangThongSo_Update_Lock_MayMau_ResponseDTO> {
    try {
      const TkIdLock = Number(dto.TkIdLock);
      if (!Number.isSafeInteger(TkIdLock) || TkIdLock <= 0) {
        throw new BadRequestException('TkIdLock không hợp lệ');
      }

      const requiredTextFields: Array<[string, unknown]> = [
        ['NguoiLock', dto.NguoiLock],
        ['BarcodeMau', dto.BarcodeMau],
        ['Size', dto.Size],
        ['Loai', dto.Loai],
        ['MaMayMau', dto.MaMayMau],
      ];
      for (const [fieldName, value] of requiredTextFields) {
        if (
          typeof value !== 'string' ||
          !value.trim() ||
          value.length > 255
        ) {
          throw new BadRequestException(`${fieldName} không hợp lệ`);
        }
      }

      const IsLock = parseLockValue(dto.IsLock);
      await this.technicalDepartmentRepository.TEC_BangThongSo_Update_Lock_MayMau(
        IsLock,
        TkIdLock,
        dto.NguoiLock,
        dto.BarcodeMau,
        dto.Size,
        dto.Loai,
        dto.MaMayMau,
      );

      return {
        success: true,
        message: 'Cập nhật khóa thông số máy mẫu thành công',
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Cập nhật khóa thông số máy mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi cập nhật khóa thông số máy mẫu',
      );
    }
  }

  async TEC_BangThongSo_Get_Lock_Or_Not(
    dto: TEC_BangThongSo_Get_Lock_Or_Not_RequestDTO,
  ): Promise<TEC_BangThongSo_Get_Lock_Or_Not_ResponseDTO> {
    try {
      const requiredTextFields: Array<[string, unknown]> = [
        ['BarcodeMau', dto.BarcodeMau],
        ['Size', dto.Size],
        ['Loai', dto.Loai],
        ['MaMayMau', dto.MaMayMau],
      ];
      for (const [fieldName, value] of requiredTextFields) {
        if (
          typeof value !== 'string' ||
          !value.trim() ||
          value.length > 255
        ) {
          throw new BadRequestException(`${fieldName} không hợp lệ`);
        }
      }
      if (
        dto.Type !== undefined &&
        dto.Type !== null &&
        (typeof dto.Type !== 'string' || dto.Type.length > 255)
      ) {
        throw new BadRequestException('Type không hợp lệ');
      }

      const result =
        await this.technicalDepartmentRepository.TEC_BangThongSo_Get_Lock_Or_Not(
          dto.BarcodeMau,
          dto.Size,
          dto.Loai,
          dto.MaMayMau,
          dto.Type ?? null,
        );

      return {
        success: true,
        message: 'Lấy trạng thái khóa thông số máy mẫu thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error(
        'Lấy trạng thái khóa thông số máy mẫu thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy trạng thái khóa thông số máy mẫu',
      );
    }
  }

  async layQuyenChecklist(
    TKId: number,
  ): Promise<ChecklistPermission_ResponseDTO> {
    try {
      if (!Number.isSafeInteger(TKId) || TKId <= 0)
        throw new BadRequestException('TKId không hợp lệ');
      const result =
        await this.technicalDepartmentRepository.layQuyenChecklist(TKId);
      return {
        success: true,
        message: 'Lấy quyền checklist thành công',
        data: result,
      };
    } catch (error) {
      if (error instanceof Error) throw error;
      this.logger.error(
        'Lấy quyền checklist thất bại',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'Lỗi hệ thống khi lấy quyền checklist',
      );
    }
  }
}

function parseOptionalDecimal(value: unknown, fieldName: string): number | null {
  if (value === undefined || value === null || value === '') return null;

  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed) || Math.abs(parsed) >= 10 ** 16) {
    throw new BadRequestException(`${fieldName} không hợp lệ`);
  }

  return parsed;
}

function parseOptionalBigInt(value: unknown, fieldName: string): number | null {
  if (value === undefined || value === null || value === '') return null;

  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isSafeInteger(parsed)) {
    throw new BadRequestException(`${fieldName} không hợp lệ`);
  }

  return parsed;
}

function parseOptionalDate(value: unknown, fieldName: string): Date | null {
  if (value === undefined || value === null || value === '') return null;

  const parsed = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException(`${fieldName} không hợp lệ`);
  }

  return parsed;
}

function parseOptionalText(value: unknown, fieldName: string): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || value.length > 255) {
    throw new BadRequestException(`${fieldName} không hợp lệ`);
  }

  return value;
}

function parseLockValue(value: unknown): boolean {
  if (value === true || value === 1) return true;
  if (value === false || value === 0) return false;

  throw new BadRequestException('IsLock không hợp lệ');
}

function parseFormBoolean(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return false;
  if (value === true || value === 1 || value === '1' || value === 'true') {
    return true;
  }
  if (value === false || value === 0 || value === '0' || value === 'false') {
    return false;
  }

  throw new BadRequestException('RemoveImage không hợp lệ');
}
