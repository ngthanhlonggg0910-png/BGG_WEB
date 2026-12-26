import {
  Body,
  Controller,
  Get,
  Inject,
  ParseIntPipe,
  Post,
  Query,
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
} from '../../application/dtos/material-inspection/material-inspection-request.dto.js';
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
} from '../../application/dtos/material-inspection/material-inspection-response.dto.js';
import type { lib_DSLoi_PhuLieu_ResponseDTO } from '../../application/dtos/material-inspection/material-inspection-response.dto.js';
import type { IMaterialInspectionService } from '../../application/interfaces/material-inspection.service.interface.js';

@Controller('material-inspection')
export class MaterialInspectionController {
  constructor(
    @Inject('IMaterialInspectionService')
    private readonly materialInspectionService: IMaterialInspectionService,
  ) {}

  @Post('lib_DSLoi_PhuLieu')
  getAccessoryDefects(): Promise<lib_DSLoi_PhuLieu_ResponseDTO> {
    return this.materialInspectionService.getAccessoryDefects();
  }

  @Get('lib_DSLoi_PhuLieu_All')
  getAllAccessoryDefectsCatalog(): Promise<lib_DSLoi_PhuLieu_ResponseDTO> {
    return this.materialInspectionService.getAllAccessoryDefectsCatalog();
  }

  @Post('lib_DSLoi_PhuLieu_Create')
  createAccessoryDefectCatalog(
    @Body() dto: CreateAccessoryDefectCatalogRequestDTO,
  ): Promise<AccessoryDefectCatalogMutationResponseDTO> {
    return this.materialInspectionService.createAccessoryDefectCatalog(dto);
  }

  @Post('lib_DSLoi_PhuLieu_Update')
  updateAccessoryDefectCatalog(
    @Body() dto: UpdateAccessoryDefectCatalogRequestDTO,
  ): Promise<AccessoryDefectCatalogMutationResponseDTO> {
    return this.materialInspectionService.updateAccessoryDefectCatalog(dto);
  }

  @Post('lib_DSLoi_PhuLieu_Delete')
  deleteAccessoryDefectCatalog(
    @Body('Id', ParseIntPipe) id: number,
  ): Promise<AccessoryDefectCatalogDeleteResponseDTO> {
    return this.materialInspectionService.deleteAccessoryDefectCatalog(id);
  }

  @Get('WH_ChiTietPhieuGiamDinh_KiemPhuLieu')
  getDeclaredAccessoryDefects(
    @Query('ctpgdId') ctpgdId?: string,
  ): Promise<WH_ChiTietPhieuGiamDinh_KiemPhuLieu_ResponseDTO> {
    const parsedCtpgdId =
      ctpgdId !== undefined && ctpgdId.trim() !== ''
        ? Number(ctpgdId)
        : undefined;
    return this.materialInspectionService.getDeclaredAccessoryDefects(
      parsedCtpgdId,
    );
  }

  @Post('WH_ChiTietPhieuGiamDinh_KiemPhuLieu_Delete')
  deleteDeclaredAccessoryDefect(
    @Body('Id', ParseIntPipe) id: number,
  ): Promise<WH_ChiTietPhieuGiamDinh_KiemPhuLieu_Delete_ResponseDTO> {
    return this.materialInspectionService.deleteDeclaredAccessoryDefect(id);
  }

  @Post('wh_chitietphieugiamdinh_capnhat_tilekiem')
  updateInspectionRate(
    @Body() dto: wh_chitietphieugiamdinh_capnhat_tilekiem_RequestDTO,
  ): Promise<wh_chitietphieugiamdinh_capnhat_tilekiem_ResponseDTO> {
    return this.materialInspectionService.updateInspectionRate(dto);
  }

  @Get('status')
  getInspectionStatusByCtpgdId(
    @Query('ctpgdId', ParseIntPipe) ctpgdId: number,
  ): Promise<wh_chitietphieugiamdinh_capnhat_tilekiem_ResponseDTO> {
    return this.materialInspectionService.getInspectionStatusByCtpgdId(ctpgdId);
  }

  @Post('wh_KiemPhuLieu_CapNhatHuongXuLy_Mobile')
  updateHuongXuLy(
    @Body() dto: wh_KiemPhuLieu_CapNhatHuongXuLy_Mobile_RequestDTO,
  ): Promise<wh_KiemPhuLieu_CapNhatHuongXuLy_Mobile_ResponseDTO> {
    return this.materialInspectionService.updateHuongXuLy(dto);
  }

  @Post('wh_PhieuGiamDinh_CapNhatTrangThai')
  updateTrangThai(
    @Body() dto: wh_PhieuGiamDinh_CapNhatTrangThai_RequestDTO,
  ): Promise<wh_PhieuGiamDinh_CapNhatTrangThai_ResponseDTO> {
    return this.materialInspectionService.updateTrangThai(dto);
  }

  @Post('wh_UpdateOrInsertKiemPhuLieu_KhaiBaoLoiPL_Mobile')
  khaiBaoLoiPhuLieu(
    @Body() dto: wh_UpdateOrInsertKiemPhuLieu_KhaiBaoLoiPL_Mobile_RequestDTO,
  ): Promise<wh_UpdateOrInsertKiemPhuLieu_KhaiBaoLoiPL_Mobile_ResponseDTO> {
    return this.materialInspectionService.khaiBaoLoiPhuLieu(dto);
  }

  @Post('manage/list')
  getAccessoryManageList(
    @Body() dto: AccessoryInspectionManageListRequestDTO,
  ): Promise<AccessoryInspectionManageListResponseDTO> {
    return this.materialInspectionService.getAccessoryManageList(dto);
  }

  @Post('report-data')
  getAccessoryReportData(
    @Body() dto: AccessoryInspectionReportDataRequestDTO,
  ): Promise<AccessoryInspectionReportDataResponseDTO> {
    return this.materialInspectionService.getAccessoryReportData(dto);
  }
}
