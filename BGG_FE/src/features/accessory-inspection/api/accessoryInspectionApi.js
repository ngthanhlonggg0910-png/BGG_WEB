import { getJson, postJson } from "../../../shared/api/httpClient";

const defectSubmissionRequests = new Map();

export async function getAccessoryDefects() {
  return postJson("/api/material-inspection/lib_DSLoi_PhuLieu", {});
}

export async function getAllAccessoryDefectsCatalog() {
  return getJson("/api/material-inspection/lib_DSLoi_PhuLieu_All");
}

export async function createAccessoryDefectCatalog(payload) {
  return postJson("/api/material-inspection/lib_DSLoi_PhuLieu_Create", {
    MaLoi: payload.MaLoi,
    TenLoi: payload.TenLoi,
    TenLoiEN: payload.TenLoiEN ?? null,
    Nhe: Boolean(payload.Nhe),
    Nang: Boolean(payload.Nang),
    NghiemTrong: Boolean(payload.NghiemTrong),
    IsActive: payload.IsActive === undefined ? true : Boolean(payload.IsActive),
  });
}

export async function updateAccessoryDefectCatalog(payload) {
  return postJson("/api/material-inspection/lib_DSLoi_PhuLieu_Update", {
    Id: Number(payload.Id),
    MaLoi: payload.MaLoi,
    TenLoi: payload.TenLoi,
    TenLoiEN: payload.TenLoiEN ?? null,
    Nhe: Boolean(payload.Nhe),
    Nang: Boolean(payload.Nang),
    NghiemTrong: Boolean(payload.NghiemTrong),
    IsActive: payload.IsActive === undefined ? true : Boolean(payload.IsActive),
  });
}

export async function deleteAccessoryDefectCatalog(Id) {
  return postJson("/api/material-inspection/lib_DSLoi_PhuLieu_Delete", {
    Id: Number(Id),
  });
}

export async function saveAccessoryInspectionRate(payload) {
  return postJson(
    "/api/material-inspection/wh_chitietphieugiamdinh_capnhat_tilekiem",
    {
      CTPGDId: payload.CTPGDId,
      TiLe: payload.TiLe,
      LoaiTiLe: payload.LoaiTiLe,
    },
  );
}

export async function getAccessoryInspectionStatus(ctpgdId) {
  const id = Number(ctpgdId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return { success: false, data: null };
  }
  return getJson(
    `/api/material-inspection/status?ctpgdId=${encodeURIComponent(id)}`,
  );
}

export async function updateHuongXuLy(Option, CTPGDId) {
  return postJson(
    "/api/material-inspection/wh_KiemPhuLieu_CapNhatHuongXuLy_Mobile",
    {
      Option: Option,
      CTPGDId: CTPGDId,
    },
  );
}

export async function updateTrangThai(payload) {
  return postJson(
    "/api/material-inspection/wh_PhieuGiamDinh_CapNhatTrangThai",
    {
      PGDId: payload.PGDId,
      TrangThai: payload.TrangThai,
      NoiDung: payload.NoiDung,
      NguoiThayDoi: payload.NguoiThayDoi,
      TaiKhoanThayDoi: payload.TaiKhoanThayDoi,
      MACAddress: payload.MACAddress,
      ComputerName: payload.ComputerName,
    },
  );
}

export async function khaiBaoLoiPhuLieu(payload) {
  const requestKey = JSON.stringify({
    CTPGDId: payload.CTPGDId,
    MaLoi: payload.MaLoi,
    SoLuongLoi: payload.SoLuongLoi,
    TenNguoiTao: payload.TenNguoiTao,
  });
  const activeRequest = defectSubmissionRequests.get(requestKey);

  if (activeRequest) return activeRequest;

  const request = postJson(
    "/api/material-inspection/wh_UpdateOrInsertKiemPhuLieu_KhaiBaoLoiPL_Mobile",
    {
      CTPGDId: payload.CTPGDId,
      MaLoi: payload.MaLoi,
      SoLuongLoi: payload.SoLuongLoi,
      TenNguoiTao: payload.TenNguoiTao,
    },
  ).finally(() => defectSubmissionRequests.delete(requestKey));

  defectSubmissionRequests.set(requestKey, request);

  return request;
}

export async function layDanhSachLoiKhaiBao(ctpgdId) {
  const id = Number(ctpgdId);
  const query =
    Number.isSafeInteger(id) && id > 0
      ? `?ctpgdId=${encodeURIComponent(id)}`
      : "";
  return getJson(
    `/api/material-inspection/WH_ChiTietPhieuGiamDinh_KiemPhuLieu${query}`,
  );
}

export async function xoaLoiKhaiBao(Id) {
  return postJson(
    `/api/material-inspection/WH_ChiTietPhieuGiamDinh_KiemPhuLieu_Delete`,
    {
      Id: Id,
    },
  );
}

export async function getAccessoryManageList(filters = {}) {
  return postJson("/api/material-inspection/manage/list", {
    tuNgay: filters.tuNgay || "",
    denNgay: filters.denNgay || "",
    maPhieu: filters.maPhieu || "",
    maHang: filters.maHang || "",
    khachHang: filters.khachHang || "",
    inspectionStatus: filters.inspectionStatus || "ALL",
  });
}

export async function getAccessoryReportData(pgdIds) {
  const ids = (Array.isArray(pgdIds) ? pgdIds : [pgdIds])
    .map(Number)
    .filter((id) => Number.isFinite(id) && id > 0);
  return postJson("/api/material-inspection/report-data", {
    pgdIds: ids,
  });
}
