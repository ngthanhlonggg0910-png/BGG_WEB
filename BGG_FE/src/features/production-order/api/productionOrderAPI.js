import { getJson, postJson } from "../../../shared/api/httpClient";

// Lấy danh sách Lệnh sản xuất (LSX)
export async function getListProductionOrders(filters = {}) {
  return postJson("/api/production-order/list", {
    tuNgay: filters.tuNgay || undefined,
    denNgay: filters.denNgay || undefined,
    trangThai: filters.trangThai || undefined,
    search: filters.search || undefined,
  });
}

// Lấy chi tiết 1 Lệnh sản xuất (header + chi tiết PO/Màu/Size + lịch sử đơn đặt)
export async function getProductionOrderDetail(lsxId) {
  return getJson(`/api/production-order/detail/${lsxId}`);
}

// Theo dõi vật tư của 1 LSX: đơn đã đặt, đã nhận, còn lại theo từng vật tư
export async function getProductionOrderMaterialTracking(lsxId) {
  return getJson(`/api/production-order/material-tracking/${lsxId}`);
}

// Tính nhu cầu vật tư theo BOM (OMM_PO_BangDinhMuc)
export async function calculateBomMaterial(payload) {
  return postJson("/api/production-order/calculate-bom", payload);
}

// Tạo đơn đặt hàng vật tư từ LSX (TrangThai = 'ChoSoanHang')
export async function createMaterialOrderFromLsx(payload) {
  return postJson("/api/production-order/create-material-order", payload);
}

// Quyền đặt / hủy đơn của tài khoản đang đăng nhập:
// - DEVELOPER: cả Nhà Cắt (Nguyên liệu) và Nhà May (Phụ liệu)
// - XÍ NGHIỆP MAY 1 / 2: tách theo Lib_TaiKhoan_Module (MId=4 Khâu cắt -> Nguyên liệu, MId=5 Khâu may -> Phụ liệu)
export const NO_MATERIAL_ORDER_PERMISSION = {
  datHang: false,
  huyDon: false,
  datNguyenLieu: false,
  datPhuLieu: false,
  huyNguyenLieu: false,
  huyPhuLieu: false,
};

export function toMaterialOrderPermissions(data) {
  const datNguyenLieu =
    data?.datNguyenLieu !== undefined
      ? Boolean(data.datNguyenLieu)
      : Boolean(data?.datHang);
  const datPhuLieu =
    data?.datPhuLieu !== undefined
      ? Boolean(data.datPhuLieu)
      : Boolean(data?.datHang);
  const huyNguyenLieu =
    data?.huyNguyenLieu !== undefined
      ? Boolean(data.huyNguyenLieu)
      : Boolean(data?.huyDon);
  const huyPhuLieu =
    data?.huyPhuLieu !== undefined
      ? Boolean(data.huyPhuLieu)
      : Boolean(data?.huyDon);
  return {
    datHang: Boolean(data?.datHang ?? (datNguyenLieu || datPhuLieu)),
    huyDon: Boolean(data?.huyDon ?? (huyNguyenLieu || huyPhuLieu)),
    datNguyenLieu,
    datPhuLieu,
    huyNguyenLieu,
    huyPhuLieu,
  };
}

export function canOrderTypeByPermission(quyen, loaiDatHang) {
  if (!quyen) return false;
  if (loaiDatHang === "NguyenLieu") return Boolean(quyen.datNguyenLieu);
  if (loaiDatHang === "PhuLieu") return Boolean(quyen.datPhuLieu);
  if (loaiDatHang === "ALL") {
    return Boolean(quyen.datNguyenLieu && quyen.datPhuLieu);
  }
  return Boolean(quyen.datHang);
}

export function canCancelOrderByPermission(quyen, loaiDatHang) {
  if (!quyen) return false;
  if (loaiDatHang === "NguyenLieu") return Boolean(quyen.huyNguyenLieu);
  if (loaiDatHang === "PhuLieu") return Boolean(quyen.huyPhuLieu);
  return Boolean(quyen.huyDon);
}

export function resolveAllowedLoaiDatHang(requestedLoai, quyen) {
  if (!quyen) return requestedLoai;
  const canCat = Boolean(quyen.datNguyenLieu);
  const canMay = Boolean(quyen.datPhuLieu);
  if (canCat && !canMay) return "NguyenLieu";
  if (canMay && !canCat) return "PhuLieu";
  return requestedLoai;
}

export async function getMaterialOrderPermissions() {
  return getJson("/api/production-order/permissions");
}

// Hủy đơn đặt hàng vật tư từ LSX (chỉ khi Kho chưa quét/xuất).
// Người hủy do server lấy từ token đăng nhập.
export async function cancelMaterialOrderFromLsx(donDatHangId) {
  return postJson(
    `/api/production-order/cancel-material-order/${donDatHangId}`,
    {},
  );
}

// Thủ kho duyệt đơn và Tạo Phiếu Soạn Hàng (WH_PhieuSoanHang) trực tiếp từ Đơn đặt hàng LSX
export async function createPickingOrderFromMaterialOrder(
  donDatHangId,
  payload = {},
) {
  return postJson(
    `/api/production-order/create-picking-order/${donDatHangId}`,
    payload,
  );
}

// Lấy danh sách đơn đặt hàng LSX đã tạo
export async function getMaterialOrders(params = {}) {
  const query = new URLSearchParams();
  if (params.lsxId) query.set("lsxId", String(params.lsxId));
  if (params.loaiDatHang) query.set("loaiDatHang", params.loaiDatHang);
  if (params.trangThai) query.set("trangThai", params.trangThai);
  if (params.search) query.set("search", params.search);
  if (params.tuNgay) query.set("tuNgay", params.tuNgay);
  if (params.denNgay) query.set("denNgay", params.denNgay);
  const qs = query.toString();
  return getJson(`/api/production-order/material-orders${qs ? `?${qs}` : ""}`);
}

// Lấy chi tiết vật tư của 1 đơn đặt hàng LSX
export async function getMaterialOrderDetail(donDatHangId) {
  return getJson(`/api/production-order/material-order-detail/${donDatHangId}`);
}
