import {
  wh_DanhSachPhieuSoanHangNgayVaTinhTrang,
  wh_DanhSachChiTietPhieuSoanHang_TheoPhieuSoanHangId,
  wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHang,
  wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android,
} from '../entities/picking-order.entity.js';
import {
  CayDaQuetPhieuSoanHangDTO,
  TienDoSoanHangData,
  XacNhanXuatKhoData,
} from '../../application/dtos/picking-order/picking-order-response.dto.js';
import { wh_XacNhanXuatKho_RequestDTO } from '../../application/dtos/picking-order/picking-order-request.dto.js';

export interface IPickingOrderRepository {
  getDanhSachPhieuSoanHangTheoNgayVaTinhTrang(
    maKho: string,
    tkId: number,
    ngaySoan: Date,
    tinhTrang: string,
  ): Promise<wh_DanhSachPhieuSoanHangNgayVaTinhTrang[]>;

  getDanhSachChiTietPhieuSoanHangTheoPhieuSoanHangId(
    PhieuSoanHangId: number,
  ): Promise<wh_DanhSachChiTietPhieuSoanHang_TheoPhieuSoanHangId[]>;

  //Lấy danh sách vật tư theo mã rọ + phiếu sh
  getDanhSachVatTuTheoMaRoVaPhieuSoanHang(
    PhieuSoanHangId: number,
    SoRo: string,
  ): Promise<wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHang[]>;

  getDanhSachVatTuTheoMaRoVaPhieuSoanHangVaQrTrang(
    PhieuSoanHangId: number,
    SoRo: string,
    MaCay: string,
  ): Promise<wh_LayDanhSachVatTuTheoMaRoVaPhieuSoanHang[]>;

  wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android(
    PhieuSoanHangId: number,
    MaCay: string,
    SoLuongThucSoan: number,
    TKQuet: number,
    TenNguoiQuyetXuat: string,
  ): Promise<wh_ChiTietPhieuSoanHang_ThemMoi_KhongMaRo_NhieuDong_Android[]>;

  // Kiểm tra tiến độ soạn hàng và lịch sử đợt xuất
  getTienDoSoanHang(phieuSoanHangId: number): Promise<TienDoSoanHangData>;

  // Xác nhận xuất kho (xuất đợt hoặc hoàn tất xuất kho)
  xacNhanXuatKho(
    dto: wh_XacNhanXuatKho_RequestDTO,
  ): Promise<XacNhanXuatKhoData>;

  // Lấy danh sách cây / tem đã quét soạn trong phiếu soạn hàng
  getDanhSachCayDaQuetTheoPhieuSoanHang(
    phieuSoanHangId: number,
    chiTietPhieuSoanHangId?: number,
  ): Promise<CayDaQuetPhieuSoanHangDTO[]>;

  // Xóa 1 cây / tem đã quét nhầm khỏi phiếu soạn hàng (gọi SP hoàn tồn)
  xoaCayDaQuetPhieuSoanHang(params: {
    phieuSoanHangId: number;
    chiTietPhieuSoanHangId: number;
    maCay: string;
    tkId: number;
  }): Promise<{
    PhieuSoanHangId: number;
    ChiTietPhieuSoanHangId: number;
    MaCay: string;
    SoLuongHoanTra: number;
  }>;
}
