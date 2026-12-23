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
} from '../dtos/picking-order/picking-order-request.dto.js';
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
} from '../dtos/picking-order/picking-order-response.dto.js';

export interface IPickingOrderService {
  //Lấy danh sách phiếu soạn hàng theo tình trạng,...
  getDanhSachPhieuSoanHangTheoNgayVaTinhTrang(
    dto: wh_DanhSachPhieuSoanHangNgayVaTinhTrang_RequestDTO,
  ): Promise<wh_DanhSachPhieuSoanHang_TuNgayDenNgay_ResponseDTO>;

  //Lấy ra chi tiết phiếu soạn hàng theo ID
  getDanhSachChiTietPhieuSoanHangTheoPhieuSoanHangId(
    dto: wh_DanhSachChiTietPhieuSoanHang_TheoPhieuSoanHangId_RequestDTO,
  ): Promise<wh_DanhSachChiTietPhieuSoanHang_TheoPhieuSoanHangId_ResponseDTO>;

  //Lấy ra danh sách vật tư theo mã rọ + psh
  getDanhSachVatTuTheoMaRoVaPhieuSoanHang(
    dto: wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHang_RequestDTO,
  ): Promise<wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHang_ResponseDTO>;

  getDanhSachVatTuTheoMaRoVaPhieuSoanHangVaQrTrang(
    dto: wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHangVaQrTrang_RequestDTO,
  ): Promise<wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHangVaQrTrang_ResponseDTO>;

  wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android(
    dto: wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android_RequestDTO,
  ): Promise<wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android_ResponseDTO>;

  // Kiểm tra tiến độ soạn hàng
  kiemTraTienDoSoanHang(
    dto: wh_KiemTraTienDoSoanHang_RequestDTO,
  ): Promise<wh_KiemTraTienDoSoanHang_ResponseDTO>;

  // Xác nhận xuất kho
  xacNhanXuatKho(
    dto: wh_XacNhanXuatKho_RequestDTO,
  ): Promise<wh_XacNhanXuatKho_ResponseDTO>;

  // Lấy danh sách cây / tem đã quét soạn trong phiếu soạn hàng
  getDanhSachCayDaQuetTheoPhieuSoanHang(
    dto: wh_DanhSachCayDaQuet_TheoPhieuSoanHangId_RequestDTO,
  ): Promise<wh_DanhSachCayDaQuet_TheoPhieuSoanHangId_ResponseDTO>;

  // Xóa 1 cây / tem đã quét nhầm khỏi phiếu soạn hàng
  xoaCayDaQuetPhieuSoanHang(
    dto: wh_ChiTietPhieuSoanHang_ChiTietCay_Xoa_RequestDTO,
    tkId: number,
  ): Promise<wh_ChiTietPhieuSoanHang_ChiTietCay_Xoa_ResponseDTO>;
}
