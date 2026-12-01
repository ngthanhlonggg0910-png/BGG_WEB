import {
  Body,
  Controller,
  Get,
  Inject,
  UploadedFile,
  UseInterceptors,
  NotFoundException,
  Param,
  Post,
  Res,
} from '@nestjs/common';

import type { ITechnicalDepartmentService } from '../../application/interfaces/technical-department.service.interface.js';
import { Public } from '../../presentation/guards/public.decorator.js';

import {
  layThongTinGiayDeNghiTheoBarcodeMau_RequestDTO,
  layTrangThaiTheoBarcodeMau_RequestDTO,
  layTrangThaiTheoLoaiVaBarcodeMau_RequestDTO,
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
} from '../../application/dtos/technical-department/technical-department-request.dto.js';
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
} from '../../application/dtos/technical-department/technical-department-response.dto.js';

import type { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  getSampleInspectionImageFolder,
  SAMPLE_INSPECTION_IMAGE_MAX_BYTES,
} from '../../shared/utils/save-image.util.js';

/** Thư mục dùng chung trên máy chủ file, nơi phần mềm Phiếu điều tiết lưu tài liệu kỹ thuật. */
const DEFAULT_TECHNICAL_DOCUMENT_FOLDER = String.raw`\\192.168.1.5\uploads\PhieuDieuTiet\Uploads\TaiLieuKyThuat`;
/**
 * Thư mục tài liệu kỹ thuật: mặc định là thư mục dùng chung ở trên; có thể đổi
 * theo từng máy bằng TECHNICAL_DOCUMENT_FOLDER_PATH trong BGG_BE/.env.
 */
function technicalDocumentFolder(): string {
  return (
    process.env.TECHNICAL_DOCUMENT_FOLDER_PATH?.trim() ||
    DEFAULT_TECHNICAL_DOCUMENT_FOLDER
  );
}

@Controller('technical-department')
export class TechnicalDepartmentController {
  constructor(
    @Inject('ITechnicalDepartmentService')
    private readonly technicalDepartmentService: ITechnicalDepartmentService,
  ) {}

  @Post('TEC_GetGiayDeNghi_ByBarcodeMau')
  layThongTinGiayDeNghiTheoBarcodeMau(
    @Body() dto: layThongTinGiayDeNghiTheoBarcodeMau_RequestDTO,
  ): Promise<layThongTinGiayDeNghiTheoBarcodeMau_ResponseDTO> {
    return this.technicalDepartmentService.layThongTinGiayDeNghiTheoBarcodeMau(
      dto,
    );
  }

  @Post('TEC_GetTrangThai_ByBarCodeMau')
  layTrangThaiTheoBarcodeMau(
    @Body() dto: layTrangThaiTheoBarcodeMau_RequestDTO,
  ): Promise<layTrangThaiTheoBarcodeMau_ResponseDTO> {
    return this.technicalDepartmentService.layTrangThaiTheoBarcodeMau(dto);
  }

  @Get('files')
  getFiles() {
    const files = fs.readdirSync(technicalDocumentFolder());

    return {
      success: true,
      data: files,
    };
  }

  @Get('files/:fileName')
  getFile(@Param('fileName') fileName: string, @Res() res: Response) {
    const folderPath = technicalDocumentFolder();
    if (
      !fileName ||
      fileName === '.' ||
      fileName === '..' ||
      path.win32.basename(fileName) !== fileName
    ) {
      throw new NotFoundException('Tên file không hợp lệ');
    }

    const filePath = path.win32.join(folderPath, fileName);

    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      throw new NotFoundException('Không tìm thấy file');
    }

    res.setHeader('Content-Disposition', 'inline');

    return res.sendFile(filePath);
  }

  @Post('TEC_TaiLieuKyThuat_LayDanhSachFile_TheoBarcodeMau')
  layDanhSachFileTaiLieuTheoBarcodeMau(
    @Body('BarcodeMau') BarcodeMau: string,
  ): Promise<layDanhSachFileTaiLieuTheoBarcodeMau_ResponseDTO> {
    return this.technicalDepartmentService.layDanhSachFileTaiLieuTheoBarcodeMau(
      BarcodeMau,
    );
  }

  @Post('TEC_GetTrangThai_ByBarcodeMauAndLoai')
  layTrangThaiTheoLoaiVaBarcodeMau(
    @Body() dto: layTrangThaiTheoLoaiVaBarcodeMau_RequestDTO,
  ): Promise<layTrangThaiTheoLoaiVaBarcodeMau_ResponseDTO> {
    return this.technicalDepartmentService.layTrangThaiTheoLoaiVaBarcodeMau(
      dto,
    );
  }

  @Post('TEC_BarcodeMau_UpdateTrangThai_Mobile')
  capNhatTrangThai_TEC_BarcodeMau(
    @Body() dto: capNhatTrangThai_TEC_BarcodeMau_RequestDTO,
  ): Promise<capNhatTrangThai_TEC_BarcodeMau_ResponseDTO> {
    return this.technicalDepartmentService.capNhatTrangThai_TEC_BarcodeMau(dto);
  }

  @Post('TEC_BarcodeMau_SelectThongTinKiemMau')
  TEC_BarcodeMau_SelectThongTinKiemMau(
    @Body() dto: TEC_BarcodeMau_SelectThongTinKiemMau_RequestDTO,
  ): Promise<TEC_BarcodeMau_SelectThongTinKiemMau_ResponseDTO> {
    return this.technicalDepartmentService.TEC_BarcodeMau_SelectThongTinKiemMau(
      dto,
    );
  }

  @Get('TEC_KiemMau_DanhSachLoi')
  layDanhSachLoi(): Promise<layDanhSachLoi_ResponseDTO> {
    return this.technicalDepartmentService.layDanhSachLoi();
  }

  @Post('TEC_KiemMau_Master_KiemTraTonTai')
  TEC_KiemMau_Master_KiemTraTonTai(
    @Body() dto: TEC_KiemMau_Master_KiemTraTonTai_RequestDTO,
  ): Promise<TEC_KiemMau_Master_KiemTraTonTai_ResponseDTO> {
    return this.technicalDepartmentService.TEC_KiemMau_Master_KiemTraTonTai(
      dto,
    );
  }

  @Public()
  @Get('sample-inspection-images/:fileName')
  getSampleInspectionImage(
    @Param('fileName') fileName: string,
    @Res() res: Response,
  ) {
    if (
      !fileName ||
      fileName === '.' ||
      fileName === '..' ||
      path.win32.basename(fileName) !== fileName
    ) {
      throw new NotFoundException('Tên file không hợp lệ');
    }

    const filePath = path.win32.join(
      getSampleInspectionImageFolder(),
      fileName,
    );

    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      throw new NotFoundException('Không tìm thấy ảnh kiểm mẫu');
    }

    res.setHeader('Content-Disposition', 'inline');
    return res.sendFile(filePath);
  }

  @Post('TEC_KiemMau_Detail_Insert')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: SAMPLE_INSPECTION_IMAGE_MAX_BYTES },
    }),
  )
  TEC_KiemMau_Detail_Insert(
    @Body() dto: TEC_KiemMau_Detail_Insert_RequestDTO,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<TEC_KiemMau_Detail_Insert_ResponseDTO> {
    return this.technicalDepartmentService.TEC_KiemMau_Detail_Insert(dto, file);
  }

  @Post('TEC_KiemMau_Detail_Select')
  TEC_KiemMau_Detail_Select(
    @Body() dto: TEC_KiemMau_Detail_Select_RequestDTO,
  ): Promise<TEC_KiemMau_Detail_Select_ResponseDTO> {
    return this.technicalDepartmentService.TEC_KiemMau_Detail_Select(dto);
  }

  @Post('TEC_KiemMau_Detail_Delete')
  TEC_KiemMau_Detail_Delete(
    @Body() dto: TEC_KiemMau_Detail_Delete_RequestDTO,
  ): Promise<TEC_KiemMau_Detail_Delete_ResponseDTO> {
    return this.technicalDepartmentService.TEC_KiemMau_Detail_Delete(dto);
  }

  @Post('TEC_KiemMau_Detail_Update')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: SAMPLE_INSPECTION_IMAGE_MAX_BYTES },
    }),
  )
  TEC_KiemMau_Detail_Update(
    @Body() dto: TEC_KiemMau_Detail_Update_RequestDTO,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<TEC_KiemMau_Detail_Update_ResponseDTO> {
    return this.technicalDepartmentService.TEC_KiemMau_Detail_Update(dto, file);
  }

  @Post('TEC_KiemMau_LayDanhSachNVMM')
  TEC_KiemMau_LayDanhSachNVMM(
    @Body('BarcodeMau') BarcodeMau: string,
  ): Promise<TEC_KiemMau_LayDanhSachNVMM_ResponseDTO> {
    return this.technicalDepartmentService.TEC_KiemMau_LayDanhSachNVMM(
      BarcodeMau,
    );
  }

  @Post('TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp')
  TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp(
    @Body() dto: TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp_RequestDTO,
  ): Promise<TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp_ResponseDTO> {
    return this.technicalDepartmentService.TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp(
      dto,
    );
  }

  @Post('TEC_DanhSachPhieuKiemMau_Insert')
  TEC_DanhSachPhieuKiemMau_Insert(
    @Body() dto: TEC_DanhSachPhieuKiemMau_Insert_RequestDTO,
  ): Promise<TEC_DanhSachPhieuKiemMau_Insert_ResponseDTO> {
    return this.technicalDepartmentService.TEC_DanhSachPhieuKiemMau_Insert(dto);
  }

  @Post('TEC_DanhSachPhieuKiemMau_GetByBarcodeMau')
  TEC_DanhSachPhieuKiemMau_GetByBarcodeMau(
    @Body() dto: TEC_DanhSachPhieuKiemMau_GetByBarcodeMau_RequestDTO,
  ): Promise<TEC_DanhSachPhieuKiemMau_GetByBarcodeMau_ResponseDTO> {
    return this.technicalDepartmentService.TEC_DanhSachPhieuKiemMau_GetByBarcodeMau(
      dto,
    );
  }

  @Post('TEC_DanhSachPhieuKiemMau_GetCheckListByPKM')
  TEC_DanhSachPhieuKiemMau_GetCheckListByPKM(
    @Body() dto: TEC_DanhSachPhieuKiemMau_GetCheckListByPKM_RequestDTO,
  ): Promise<TEC_DanhSachPhieuKiemMau_GetCheckListByPKM_ResponseDTO> {
    return this.technicalDepartmentService.TEC_DanhSachPhieuKiemMau_GetCheckListByPKM(
      dto,
    );
  }

  @Post('TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau')
  capNhatQAVaDuyetMauNhieuDong(
    @Body()
    dto: CapNhatNhieuDongChecklist_RequestDTO,
  ): Promise<CapNhatNhieuDongChecklist_ResponseDTO> {
    return this.technicalDepartmentService.capNhatQAVaDuyetMauNhieuDong(dto);
  }

  @Post('TEC_DanhSachPhieuKiemMau_UpdateGhiChu')
  TEC_DanhSachPhieuKiemMau_UpdateGhiChu(
    @Body() dto: TEC_DanhSachPhieuKiemMau_UpdateGhiChu_RequestDTO,
  ): Promise<TEC_DanhSachPhieuKiemMau_UpdateGhiChu_ResponseDTO> {
    return this.technicalDepartmentService.TEC_DanhSachPhieuKiemMau_UpdateGhiChu(
      dto,
    );
  }

  @Post('TEC_BangThongSo_KiemTraCoTheDoThongSo')
  TEC_BangThongSo_KiemTraCoTheDoThongSo(
    @Body() dto: TEC_BangThongSo_KiemTraCoTheDoThongSo_RequestDTO,
  ): Promise<TEC_BangThongSo_KiemTraCoTheDoThongSo_ResponseDTO> {
    return this.technicalDepartmentService.TEC_BangThongSo_KiemTraCoTheDoThongSo(
      dto,
    );
  }

  @Post('TEC_BangThongSo_LayDanhSachVersion')
  TEC_BangThongSo_LayDanhSachVersion(
    @Body() dto: TEC_BangThongSo_LayDanhSachVersion_RequestDTO,
  ): Promise<TEC_BangThongSo_LayDanhSachVersion_ResponseDTO> {
    return this.technicalDepartmentService.TEC_BangThongSo_LayDanhSachVersion(
      dto,
    );
  }

  @Post('TEC_BangThongSo_LayDanhSachType')
  TEC_BangThongSo_LayDanhSachType(
    @Body() dto: TEC_BangThongSo_LayDanhSachType_RequestDTO,
  ): Promise<TEC_BangThongSo_LayDanhSachType_ResponseDTO> {
    return this.technicalDepartmentService.TEC_BangThongSo_LayDanhSachType(dto);
  }

  @Post('TEC_BangThongSo_For_QA_Or_Auto_Web')
  TEC_BangThongSo_For_QA_Or_Auto(
    @Body() dto: TEC_BangThongSo_For_QA_Or_Auto_RequestDTO,
  ): Promise<TEC_BangThongSo_For_QA_Or_Auto_ResponseDTO> {
    return this.technicalDepartmentService.TEC_BangThongSo_For_QA_Or_Auto(dto);
  }

  @Post('TEC_BangThongSo_Update_MayMau_Details')
  TEC_BangThongSo_Update_MayMau_Details(
    @Body() dto: TEC_BangThongSo_Update_MayMau_Details_RequestDTO,
  ): Promise<TEC_BangThongSo_Update_MayMau_Details_ResponseDTO> {
    return this.technicalDepartmentService.TEC_BangThongSo_Update_MayMau_Details(
      dto,
    );
  }

  @Post('TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo')
  TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo(
    @Body()
    dto: TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo_RequestDTO,
  ): Promise<TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo_ResponseDTO> {
    return this.technicalDepartmentService.TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo(
      dto,
    );
  }

  @Post('TEC_BangThongSo_Update_Lock_MayMau')
  TEC_BangThongSo_Update_Lock_MayMau(
    @Body() dto: TEC_BangThongSo_Update_Lock_MayMau_RequestDTO,
  ): Promise<TEC_BangThongSo_Update_Lock_MayMau_ResponseDTO> {
    return this.technicalDepartmentService.TEC_BangThongSo_Update_Lock_MayMau(
      dto,
    );
  }

  @Post('TEC_BangThongSo_Get_Lock_Or_Not')
  TEC_BangThongSo_Get_Lock_Or_Not(
    @Body() dto: TEC_BangThongSo_Get_Lock_Or_Not_RequestDTO,
  ): Promise<TEC_BangThongSo_Get_Lock_Or_Not_ResponseDTO> {
    return this.technicalDepartmentService.TEC_BangThongSo_Get_Lock_Or_Not(
      dto,
    );
  }

  @Post('layQuyenChecklist')
  layQuyenChecklist(
    @Body('TKId') TKId: number,
  ): Promise<ChecklistPermission_ResponseDTO> {
    return this.technicalDepartmentService.layQuyenChecklist(TKId);
  }
}
