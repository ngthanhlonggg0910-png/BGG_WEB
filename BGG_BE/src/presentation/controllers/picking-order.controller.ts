import { Body, Controller, Inject, Post, Req } from '@nestjs/common';
import type { AuthenticatedRequest } from '../guards/auth.guard.js';
import type { IPickingOrderService } from '../../application/interfaces/picking-order-service.interface.js';
import {
  wh_DanhSachPhieuSoanHangNgayVaTinhTrang_RequestDTO,
  wh_DanhSachChiTietPhieuSoanHang_TheoPhieuSoanHangId_RequestDTO,
  wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHang_RequestDTO,
  wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHangVaQrTrang_RequestDTO,
  wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android_RequestDTO,
  wh_KiemTraTienDoSoanHang_RequestDTO,
  wh_XacNhanXuatKho_RequestDTO,
  wh_DanhSachCayDaQuet_TheoPhieuSoanHangId_RequestDTO,
  wh_ChiTietPhieuSoanHang_ChiTietCay_Xoa_RequestDTO,
} from '../../application/dtos/picking-order/picking-order-request.dto.js';
import {
  wh_DanhSachPhieuSoanHang_TuNgayDenNgay_ResponseDTO,
  wh_DanhSachChiTietPhieuSoanHang_TheoPhieuSoanHangId_ResponseDTO,
  wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHang_ResponseDTO,
  wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHangVaQrTrang_ResponseDTO,
  wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android_ResponseDTO,
  wh_KiemTraTienDoSoanHang_ResponseDTO,
  wh_XacNhanXuatKho_ResponseDTO,
  wh_DanhSachCayDaQuet_TheoPhieuSoanHangId_ResponseDTO,
  wh_ChiTietPhieuSoanHang_ChiTietCay_Xoa_ResponseDTO,
} from '../../application/dtos/picking-order/picking-order-response.dto.js';

@Controller('picking-order')
export class PickingOrderController {
  constructor(
    @Inject('IPickingOrderService')
    public readonly pickingOrderService: IPickingOrderService,
  ) {}

  // Lấy danh sách phiếu soạn hàng theo ngày và tình trạng
  @Post('wh_DanhSachPhieuSoanHangNgayVaTinhTrang')
  async getDanhSachPhieuSoanHangTheoNgayVaTinhTrang(
    @Body() dto: wh_DanhSachPhieuSoanHangNgayVaTinhTrang_RequestDTO,
  ): Promise<wh_DanhSachPhieuSoanHang_TuNgayDenNgay_ResponseDTO> {
    return await this.pickingOrderService.getDanhSachPhieuSoanHangTheoNgayVaTinhTrang(
      dto,
    );
  }

  // Lấy danh sách chi tiết psh theo PhieuSoanHangId
  @Post('wh_DanhSachChiTietPhieuSoanHang_TheoPhieuSoanHangId')
  async getDanhSachChiTietPhieuSoanHangTheoPhieuSoanHangId(
    @Body() dto: wh_DanhSachChiTietPhieuSoanHang_TheoPhieuSoanHangId_RequestDTO,
  ): Promise<wh_DanhSachChiTietPhieuSoanHang_TheoPhieuSoanHangId_ResponseDTO> {
    return this.pickingOrderService.getDanhSachChiTietPhieuSoanHangTheoPhieuSoanHangId(
      dto,
    );
  }

  // Lấy danh sách vật tư theo mã rọ + psh
  @Post('wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHang')
  async getDanhSachVatTuTheoMaRoVaPhieuSoanHang(
    @Body() dto: wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHang_RequestDTO,
  ): Promise<wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHang_ResponseDTO> {
    return this.pickingOrderService.getDanhSachVatTuTheoMaRoVaPhieuSoanHang(
      dto,
    );
  }

  @Post('wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHangVaQrTrang')
  async getDanhSachVatTuTheoMaRoVaPhieuSoanHangVaQrTrang(
    @Body()
    dto: wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHangVaQrTrang_RequestDTO,
  ): Promise<wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHangVaQrTrang_ResponseDTO> {
    return this.pickingOrderService.getDanhSachVatTuTheoMaRoVaPhieuSoanHangVaQrTrang(
      dto,
    );
  }

  // Soạn hàng
  @Post('wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android')
  async wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android(
    @Body()
    dto: wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android_RequestDTO,
  ): Promise<wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android_ResponseDTO> {
    return this.pickingOrderService.wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android(
      dto,
    );
  }

  // Kiểm tra tiến độ soạn hàng và đợt xuất
  @Post('wh_KiemTraTienDoSoanHang')
  async kiemTraTienDoSoanHang(
    @Body() dto: wh_KiemTraTienDoSoanHang_RequestDTO,
  ): Promise<wh_KiemTraTienDoSoanHang_ResponseDTO> {
    return this.pickingOrderService.kiemTraTienDoSoanHang(dto);
  }

  // Xác nhận xuất kho (xuất đợt hoặc hoàn tất xuất kho)
  @Post('wh_XacNhanXuatKho')
  async xacNhanXuatKho(
    @Body() dto: wh_XacNhanXuatKho_RequestDTO,
  ): Promise<wh_XacNhanXuatKho_ResponseDTO> {
    return this.pickingOrderService.xacNhanXuatKho(dto);
  }

  // Lấy danh sách cây / tem đã quét soạn trong phiếu soạn hàng
  @Post('wh_DanhSachCayDaQuet_TheoPhieuSoanHangId')
  async getDanhSachCayDaQuetTheoPhieuSoanHang(
    @Body() dto: wh_DanhSachCayDaQuet_TheoPhieuSoanHangId_RequestDTO,
  ): Promise<wh_DanhSachCayDaQuet_TheoPhieuSoanHangId_ResponseDTO> {
    return this.pickingOrderService.getDanhSachCayDaQuetTheoPhieuSoanHang(dto);
  }

  // Xóa cây / tem đã quét nhầm khỏi phiếu soạn hàng (hoàn trả tồn kho)
  @Post('wh_ChiTietPhieuSoanHang_ChiTietCay_Xoa')
  async xoaCayDaQuetPhieuSoanHang(
    @Body() dto: wh_ChiTietPhieuSoanHang_ChiTietCay_Xoa_RequestDTO,
    @Req() req: AuthenticatedRequest,
  ): Promise<wh_ChiTietPhieuSoanHang_ChiTietCay_Xoa_ResponseDTO> {
    return this.pickingOrderService.xoaCayDaQuetPhieuSoanHang(
      dto,
      req.user!.tkId,
    );
  }
}
