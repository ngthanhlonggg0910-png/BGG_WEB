import {
  getJson,
  postJson,
  postFormData,
} from "../../../shared/api/httpClient";

export async function layThongTinGiayDeNghiTheoBarcodeMau(BarcodeMau) {
  return postJson("/api/technical-department/TEC_GetGiayDeNghi_ByBarcodeMau", {
    BarcodeMau: BarcodeMau,
  });
}

export async function layTrangThaiTheoBarcodeMau(BarcodeMau) {
  return postJson("/api/technical-department/TEC_GetTrangThai_ByBarCodeMau", {
    BarcodeMau: BarcodeMau,
  });
}

export async function layTenFileTrongFolder() {
  return getJson("/api/technical-department/files");
}

export async function layFileTheoTen(fileName) {
  return getJson(`/api/technical-department/files/${fileName}`);
}

export async function layDanhSachFileTaiLieuTheoBarcodeMau(BarcodeMau) {
  return postJson(
    "/api/technical-department/TEC_TaiLieuKyThuat_LayDanhSachFile_TheoBarcodeMau",
    {
      BarcodeMau: BarcodeMau,
    },
  );
}

export async function getTrangThai(BarcodeMau, Loai) {
  return postJson(
    "/api/technical-department/TEC_GetTrangThai_ByBarcodeMauAndLoai",
    {
      BarcodeMau: BarcodeMau,
      Loai: Loai,
    },
  );
}

export async function capNhatTrangThaiBarcodeMau(payload) {
  return postJson(
    "/api/technical-department/TEC_BarcodeMau_UpdateTrangThai_Mobile",
    payload,
  );
}

export async function layDanhSachLoi() {
  return getJson("/api/technical-department/TEC_KiemMau_DanhSachLoi");
}

export async function kiemTraTonTai(payload) {
  return postJson(
    "/api/technical-department/TEC_KiemMau_Master_KiemTraTonTai",
    payload,
  );
}

export async function themDongKiemMau(payload, image) {
  const formData = createDefectFormData(payload, image);
  return postFormData(
    "/api/technical-department/TEC_KiemMau_Detail_Insert",
    formData,
  );
}

export async function layDanhSachLoiKiemMau(BarcodeMau) {
  return postJson("/api/technical-department/TEC_KiemMau_Detail_Select", {
    BarcodeMau: BarcodeMau,
  });
}

export async function capNhatDongKiemMau(payload, image) {
  const formData = createDefectFormData(payload, image);

  return postFormData(
    "/api/technical-department/TEC_KiemMau_Detail_Update",
    formData,
  );
}

function createDefectFormData(payload, image) {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      formData.append(key, String(value));
    }
  });

  if (image instanceof File) {
    formData.append("file", image);
  }

  return formData;
}

export async function xoaDongKiemMau(IdDetail) {
  return postJson("/api/technical-department/TEC_KiemMau_Detail_Delete", {
    IdDetail: Number(IdDetail),
  });
}

export async function layThongTinKiemMau(BarcodeMau, LoaiKiem) {
  return postJson(
    "/api/technical-department/TEC_BarcodeMau_SelectThongTinKiemMau",
    {
      BarcodeMau: BarcodeMau,
      LoaiKiem: LoaiKiem,
    },
  );
}

export function layAnhKiemMau(imagePath) {
  const fileName = String(imagePath ?? "")
    .split(/[\\/]+/)
    .filter(Boolean)
    .pop();

  return fileName
    ? `/api/technical-department/sample-inspection-images/${encodeURIComponent(fileName)}`
    : "";
}

export function layDanhSachNguoiMayMau(BarcodeMau) {
  return postJson("/api/technical-department/TEC_KiemMau_LayDanhSachNVMM", {
    BarcodeMau: BarcodeMau,
  });
}

export function updateDanhSachNvMayMau(BarcodeMau, DanhSach) {
  return postJson(
    "/api/technical-department/TEC_KiemMau_UpdateDanhSachNguoiMayMau_ByApp",
    {
      BarcodeMau: BarcodeMau,
      DanhSach: DanhSach,
    },
  );
}

export async function themDongPhieuKiemMau(payload) {
  return postJson(
    "/api/technical-department/TEC_DanhSachPhieuKiemMau_Insert",
    payload,
  );
}

export async function layDanhSachCheckList(IdPKM) {
  return postJson(
    "/api/technical-department/TEC_DanhSachPhieuKiemMau_GetCheckListByPKM",
    {
      IdPKM: IdPKM,
    },
  );
}

export async function layPhieuKiemMauTheoBarcodeMau(BarcodeMau) {
  return postJson(
    "/api/technical-department/TEC_DanhSachPhieuKiemMau_GetByBarcodeMau",
    {
      BarcodeMau,
    },
  );
}

export async function layQuyenCheckList(TKId) {
  return postJson("/api/technical-department/layQuyenChecklist", {
    TKId: TKId,
  });
}

export async function capNhatQAvaDuyetMauNhieuDong(payload) {
  return postJson(
    "/api/technical-department/TEC_DanhSachPhieuKiemMau_ChiTiet_UpdateQA_DuyetMau",
    payload,
  );
}

export async function capNhatghiChu(payload) {
  return postJson(
    "/api/technical-department/TEC_DanhSachPhieuKiemMau_UpdateGhiChu",
    payload,
  );
}

//Đo thông số
export async function kiemTraDieuKienDoThongSo(BarcodeMau) {
  return postJson(
    "/api/technical-department/TEC_BangThongSo_KiemTraCoTheDoThongSo",
    {
      BarcodeMau: BarcodeMau,
    },
  );
}

export async function layDanhSachVersion(payload) {
  return postJson(
    "/api/technical-department/TEC_BangThongSo_LayDanhSachVersion",
    payload,
  );
}

export async function layDanhSachType(payload) {
  return postJson(
    "/api/technical-department/TEC_BangThongSo_LayDanhSachType",
    payload,
  );
}

export async function layHoacTaoBangThongSoQAAuto(payload) {
  return postJson(
    "/api/technical-department/TEC_BangThongSo_For_QA_Or_Auto_Web",
    payload,
  );
}

export async function capNhatGiaTriQa(payload) {
  return postJson(
    "/api/technical-department/TEC_BangThongSo_Update_MayMau_Details",
    payload,
  );
}

export async function capNhatKetQuaDo(payload) {
  return postJson(
    "/api/technical-department/TEC_BangThongSo_ViTri_Size_Details_UpdateKetQuaDo",
    payload,
  );
}

export async function banHanhPhieu(payload) {
  return postJson(
    "/api/technical-department/TEC_BangThongSo_Update_Lock_MayMau",
    payload,
  );
}

export async function checkIsLock(payload) {
  return postJson(
    "/api/technical-department/TEC_BangThongSo_Get_Lock_Or_Not",
    payload,
  );
}
