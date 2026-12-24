import { Body, Controller, Inject, ParseIntPipe, Post } from '@nestjs/common';
import type { IFabricInspectionService } from '../../application/interfaces/fabric-inspection.service.interface.js';
import {
  QM_PhieuKiemVai_TheoTKId_RequestDTO,
  QM_PhieuKiemVai_CayVai_TheoPKVId_RequestDTO,
  QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi_RequestDTO,
  QM_PhieuKiemVai_Cay_ChiTiet_ThemMoi_RequestDTO,
  QM_DoKhoVai_ThemMoi_RequestDTO,
  QM_PhieuKiemVai_CayVai_CapNhatGhiChu_RequestDTO,
  QM_PhieuKiemVai_CayVai_Delete_RequestDTO,
  QM_PhieuKiemVai_CayVai_XongCay_Android_RequestDTO,
  QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile_RequestDTO,
  QM_PhieuKiemVai_ThemCayVaoPhieu_RequestDTO,
  QM_PhieuKiemVai_XoaPhieu_RequestDTO,
  QM_PhieuKiemVai_TaoPhieuKiem_RequestDTO,
  layMaMau_RequestDTO,
  layArt_RequestDTO,
  layLot_RequestDTO,
  FabricInspectionMasterFilterRequestDTO,
  FabricInspectionQaEvaluateRequestDTO,
  FabricInspectionHandlingStatusRequestDTO,
  FabricInspectionReportDataRequestDTO,
} from '../../application/dtos/fabric-inspection/fabric-inspection-request.dto.js';
import {
  QM_PhieuKiemVai_TheoTKId_ResponseDTO,
  QM_PhieuKiemVai_CayVai_TheoPKVId_ResponseDTO,
  QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi_ResponseDTO,
  QM_PhieuKiemVai_Cay_ChiTiet_ThemMoi_ResponseDTO,
  QM_DoKhoVai_ThemMoi_ResponseDTO,
  QM_DoKhoVai_ResponseDTO,
  QM_PhieuKiemVai_CayVai_CapNhatGhiChu_ResponseDTO,
  QM_PhieuKiemVai_CayVai_Delete_ResponseDTO,
  QM_PhieuKiemVai_CayVai_XongCay_Android_ResponseDTO,
  QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile_ResponseDTO,
  QM_PhieuKiemVai_ThemCayVaoPhieu_ResponseDTO,
  QM_PhieuKiemVai_XoaPhieu_ResponseDTO,
  QM_PhieuKiemVai_TaoPhieuKiem_ResponseDTO,
  QM_PhieuKiemVai_LayDanhSachMaHang_Web_ResponseDTO,
  layDanhSachChungLoaiCoItem_ResponseDTO,
  layDanhSachChungLoaiKoItem_ResponseDTO,
  layDanhSachItem_ResponseDTO,
  layMaMau_ResponseDTO,
  layArt_ResponseDTO,
  layLot_ResponseDTO,
  layNCC_ResponseDTO,
  FabricInspectionMasterListResponseDTO,
  FabricInspectionMutationResponseDTO,
  FabricInspectionReportDataResponseDTO,
} from '../../application/dtos/fabric-inspection/fabric-inspection-response.dto.js';

@Controller('fabric-inspection')
export class FabricInspectionController {
  constructor(
    @Inject('IFabricInspectionService')
    private readonly fabricInspectionService: IFabricInspectionService,
  ) {}

  @Post('QM_PhieuKiemVai_TheoTKId')
  loadPhieuTheoTKId(
    @Body() dto: QM_PhieuKiemVai_TheoTKId_RequestDTO,
  ): Promise<QM_PhieuKiemVai_TheoTKId_ResponseDTO> {
    return this.fabricInspectionService.loadPhieuTheoTKId(dto);
  }

  @Post('QM_PhieuKiemVai_CayVai_TheoPKVId')
  loadCayVaiTheoPhieuKiem(
    @Body() dto: QM_PhieuKiemVai_CayVai_TheoPKVId_RequestDTO,
  ): Promise<QM_PhieuKiemVai_CayVai_TheoPKVId_ResponseDTO> {
    return this.fabricInspectionService.loadCayVaiTheoPhieuKiem(dto);
  }

  @Post('QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi')
  loadDanhSachLoi(
    @Body() dto: QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi_RequestDTO,
  ): Promise<QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi_ResponseDTO> {
    return this.fabricInspectionService.loadDanhSachLoi(dto);
  }

  //Lấy chi tiết lỗi cây vải
  @Post('QM_PhieuKiemVai_Cay_ChiTiet')
  layChiTietCayVai(
    @Body('CTId', ParseIntPipe) CTId: number,
  ): Promise<QM_PhieuKiemVai_Cay_ChiTiet_LayDanhSachLoi_ResponseDTO> {
    return this.fabricInspectionService.layChiTietCayVai(CTId);
  }

  @Post('QM_PhieuKiemVai_Cay_ChiTiet_ThemMoi')
  themLoiCayVai(
    @Body() dto: QM_PhieuKiemVai_Cay_ChiTiet_ThemMoi_RequestDTO,
  ): Promise<QM_PhieuKiemVai_Cay_ChiTiet_ThemMoi_ResponseDTO> {
    return this.fabricInspectionService.themLoiCayVai(dto);
  }

  @Post('QM_DoKhoVai_ThemMoi')
  doKho(
    @Body() dto: QM_DoKhoVai_ThemMoi_RequestDTO,
  ): Promise<QM_DoKhoVai_ThemMoi_ResponseDTO> {
    return this.fabricInspectionService.doKho(dto);
  }

  @Post('QM_DoKhoVai')
  layKetQuaDo(
    @Body('CTId', ParseIntPipe) CTId: number,
  ): Promise<QM_DoKhoVai_ResponseDTO> {
    return this.fabricInspectionService.layKetQuaDo(CTId);
  }

  @Post('QM_PhieuKiemVai_CayVai_CapNhatGhiChu')
  capNhatGhiChuHuongXuLyCayVai(
    @Body() dto: QM_PhieuKiemVai_CayVai_CapNhatGhiChu_RequestDTO,
  ): Promise<QM_PhieuKiemVai_CayVai_CapNhatGhiChu_ResponseDTO> {
    return this.fabricInspectionService.capNhatGhiChuHuongXuLyCayVai(dto);
  }

  @Post('QM_PhieuKiemVai_CayVai_Delete')
  xoaCayVai(
    @Body() dto: QM_PhieuKiemVai_CayVai_Delete_RequestDTO,
  ): Promise<QM_PhieuKiemVai_CayVai_Delete_ResponseDTO> {
    return this.fabricInspectionService.xoaCayVai(dto);
  }

  @Post('QM_PhieuKiemVai_CayVai_XongCay_Android')
  xongCayVai(
    @Body() dto: QM_PhieuKiemVai_CayVai_XongCay_Android_RequestDTO,
  ): Promise<QM_PhieuKiemVai_CayVai_XongCay_Android_ResponseDTO> {
    return this.fabricInspectionService.xongCayVai(dto);
  }

  @Post('QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile')
  taoPhieuKiemVaiAuto(
    @Body() dto: QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile_RequestDTO,
  ): Promise<QM_PhieuKiemVai_TaoPhieuKiem_Auto_Mobile_ResponseDTO> {
    return this.fabricInspectionService.taoPhieuKiemVaiAuto(dto);
  }

  @Post('QM_PhieuKiemVai_ThemCayVaoPhieu')
  themCayVaoPhieu(
    @Body() dto: QM_PhieuKiemVai_ThemCayVaoPhieu_RequestDTO,
  ): Promise<QM_PhieuKiemVai_ThemCayVaoPhieu_ResponseDTO> {
    return this.fabricInspectionService.themCayVaoPhieu(dto);
  }

  @Post('QM_PhieuKiemVai_XoaPhieu')
  xoaPhieu(
    @Body() dto: QM_PhieuKiemVai_XoaPhieu_RequestDTO,
  ): Promise<QM_PhieuKiemVai_XoaPhieu_ResponseDTO> {
    return this.fabricInspectionService.xoaPhieu(dto);
  }

  @Post('QM_PhieuKiemVai_TaoPhieuKiem')
  taoPhieuKiemThuCong(
    @Body() dto: QM_PhieuKiemVai_TaoPhieuKiem_RequestDTO,
  ): Promise<QM_PhieuKiemVai_TaoPhieuKiem_ResponseDTO> {
    return this.fabricInspectionService.taoPhieuKiemThuCong(dto);
  }

  @Post('DanhSachMaHang')
  layDanhSachMaHang(): Promise<QM_PhieuKiemVai_LayDanhSachMaHang_Web_ResponseDTO> {
    return this.fabricInspectionService.layDanhSachMaHang();
  }

  @Post('layDanhSachChungLoaiCoItem')
  layDanhSachChungLoaiCoItem(
    @Body('MaHang') MaHang: string,
    @Body('Item') Item: string,
  ): Promise<layDanhSachChungLoaiCoItem_ResponseDTO> {
    return this.fabricInspectionService.layDanhSachChungLoaiCoItem(
      MaHang,
      Item,
    );
  }

  @Post('layDanhSachChungLoaiKoItem')
  layDanhSachChungLoaiKoItem(
    @Body('MaHang') MaHang: string,
  ): Promise<layDanhSachChungLoaiKoItem_ResponseDTO> {
    return this.fabricInspectionService.layDanhSachChungLoaiKoItem(MaHang);
  }

  @Post('layDanhSachItem')
  layDanhSachItem(
    @Body('MaHang') MaHang: string,
  ): Promise<layDanhSachItem_ResponseDTO> {
    return this.fabricInspectionService.layDanhSachItem(MaHang);
  }

  @Post('layMaMau')
  layMaMau(@Body() dto: layMaMau_RequestDTO): Promise<layMaMau_ResponseDTO> {
    return this.fabricInspectionService.layMaMau(dto);
  }

  @Post('layArt')
  layArt(@Body() dto: layArt_RequestDTO): Promise<layArt_ResponseDTO> {
    return this.fabricInspectionService.layArt(dto);
  }

  @Post('layLot')
  layLot(@Body() dto: layLot_RequestDTO): Promise<layLot_ResponseDTO> {
    return this.fabricInspectionService.layLot(dto);
  }

  @Post('layNCC')
  layNCC(): Promise<layNCC_ResponseDTO> {
    return this.fabricInspectionService.layNCC();
  }

  @Post('manage/list')
  getMasterList(
    @Body() dto: FabricInspectionMasterFilterRequestDTO,
  ): Promise<FabricInspectionMasterListResponseDTO> {
    return this.fabricInspectionService.getMasterList(dto);
  }

  @Post('manage/qa-evaluate')
  qaEvaluateInspections(
    @Body() dto: FabricInspectionQaEvaluateRequestDTO,
  ): Promise<FabricInspectionMutationResponseDTO> {
    return this.fabricInspectionService.qaEvaluateInspections(dto);
  }

  @Post('manage/handling-status')
  updateHandlingStatus(
    @Body() dto: FabricInspectionHandlingStatusRequestDTO,
  ): Promise<FabricInspectionMutationResponseDTO> {
    return this.fabricInspectionService.updateHandlingStatus(dto);
  }

  @Post('report-data')
  getReportData(
    @Body() dto: FabricInspectionReportDataRequestDTO,
  ): Promise<FabricInspectionReportDataResponseDTO> {
    return this.fabricInspectionService.getReportData(dto);
  }
}
