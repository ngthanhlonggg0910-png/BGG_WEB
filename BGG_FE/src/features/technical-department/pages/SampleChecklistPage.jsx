import {
  CalendarDays,
  ClipboardCheck,
  FileText,
  NotebookPen,
  Save,
  Shirt,
  UserRound,
} from "lucide-react";

import { Checkbox, Input, Modal } from "antd";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";

import {
  layDanhSachCheckList,
  layPhieuKiemMauTheoBarcodeMau,
  layQuyenCheckList,
  capNhatQAvaDuyetMauNhieuDong,
  capNhatghiChu,
} from "../api/technical-department.api";

import MainLayout from "../../../layouts/MainLayout/MainLayout";
import { formatDateTime } from "../../../shared/utils/formatDateTime";
import {
  showErrorToast,
  showSuccessToast,
} from "../../../shared/components/ui/CustomToast";
import DocumentPreviewModal from "../components/DocumentPreviewModal";
import { useTechnicalDocuments } from "../hook/useTechnicalDocuments";
import { getCurrentUser } from "../../../shared/auth/session";

export default function SampleChecklistPage() {
  const user = getCurrentUser();
  const TKId = Number(user?.data?.TKId);
  const location = useLocation();
  const barcodeMau = location.state?.BarcodeMau ?? location.state?.barcodeMau;
  const IdPKM = Number(location.state?.idPKM ?? location.state?.IdPKM);

  const [dsCheckList, setDsCheckList] = useState([]);
  const [phieuKiemMau, setPhieuKiemMau] = useState(null);
  const [quyen, setQuyen] = useState({
    canCheckQA: false,
    canApproveSample: false,
  });
  const [ghiChu, setGhiChu] = useState("");
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);

  const {
    isDocumentModalOpen,
    setIsDocumentModalOpen,
    handleViewDocuments,
    dsFile,
    dsFileName,
    loadingFile,
    selectedDocumentIndex,
    setSelectedDocumentIndex,
  } = useTechnicalDocuments(barcodeMau);

  useEffect(() => {
    if (!barcodeMau) return;

    let isCancelled = false;

    async function fetchPhieuKiemMau() {
      try {
        const response = await layPhieuKiemMauTheoBarcodeMau(barcodeMau);
        if (!response.success) {
          showErrorToast(response.message || "Lấy phiếu kiểm mẫu thất bại");
          return;
        }

        if (!isCancelled) setPhieuKiemMau(response.data ?? null);
      } catch (error) {
        if (!isCancelled) {
          showErrorToast(error.message || "Lấy phiếu kiểm mẫu thất bại");
        }
      }
    }

    fetchPhieuKiemMau();
    return () => {
      isCancelled = true;
    };
  }, [barcodeMau]);

  useEffect(() => {
    if (!Number.isSafeInteger(IdPKM) || IdPKM <= 0) {
      return;
    }

    let isCancelled = false;

    async function fetchData() {
      try {
        const [resChecklist, resQuyen] = await Promise.all([
          layDanhSachCheckList(IdPKM),
          layQuyenCheckList(TKId),
        ]);

        if (isCancelled) return;

        //Xử lý checklist
        if (resChecklist.success) {
          setDsCheckList(resChecklist?.data ?? []);
        } else {
          showErrorToast(
            resChecklist.message || "Lấy danh sách checklist thất bại",
          );
        }

        if (resQuyen.success) {
          setQuyen(resQuyen?.data ?? {});
        } else {
          showErrorToast(resQuyen.message || "Lấy quyền Checklist thất bại");
        }
      } catch (error) {
        if (!isCancelled) {
          showErrorToast(error.message || "Lấy dữ liệu thất bại");
        }
      }
    }

    fetchData();
    return () => {
      isCancelled = true;
    };
  }, [IdPKM, TKId]);

  //Group checklist
  const groupedChecklist = useMemo(() => {
    const groups = new Map();

    dsCheckList.forEach((item) => {
      const TypeIndex = item.TypeIndex ?? 1;
      const Type = item.Type ?? "Thông tin mẫu";
      const groupKey = `${TypeIndex}-${Type}`;

      if (!groups.has(groupKey)) {
        groups.set(groupKey, { TypeIndex, Type, children: [] });
      }

      groups.get(groupKey).children.push({
        ...item,
        IdChiTiet: item.IdChiTiet ?? item.Id,
        Content: item.Content ?? item.TenNoiDung,
      });
    });

    return [...groups.values()].sort(
      (first, second) => Number(first.TypeIndex) - Number(second.TypeIndex),
    );
  }, [dsCheckList]);

  const handleCheckChange = (id, field, checked) => {
    setDsCheckList((previous) =>
      previous.map((item) =>
        (item.IdChiTiet ?? item.Id) === id
          ? { ...item, [field]: checked }
          : item,
      ),
    );
  };

  useEffect(() => {
    console.log("dsCheckList mới:", dsCheckList);
  }, [dsCheckList]);

  const handleSave = async () => {
    try {
      const payload = {
        items: dsCheckList.map((item) => ({
          IdChiTiet: Number(item.IdChiTiet),
          QA: Boolean(item.QA),
          DuyetMau: Boolean(item.DuyetMau),
        })),
      };

      console.log(payload);

      const response = await capNhatQAvaDuyetMauNhieuDong(payload);
      if (!response.success) {
        showErrorToast(response.message);
        return;
      }
      showSuccessToast(response.message);
    } catch (error) {
      console.error("error: ", error);
      showErrorToast(error.message || "Cập nhật checklist thất bại");
    }
  };

  console.log(IdPKM);

  const totalChecked = dsCheckList.reduce(
    (total, item) => total + Number(item.QA) + Number(item.DuyetMau),
    0,
  );
  const totalChecks = dsCheckList.length * 2;

  const sampleInfo = [
    { label: "Mã hàng", value: phieuKiemMau?.MaHang, icon: Shirt },
    { label: "Mùa", value: phieuKiemMau?.Mua },
    { label: "Loại mẫu", value: phieuKiemMau?.LoaiMau },
    {
      label: "Người tạo",
      value: phieuKiemMau?.TenNguoiTao,
      icon: UserRound,
    },
    {
      label: "Ngày tạo",
      value: formatDate(phieuKiemMau?.ThoiGianTao),
      icon: CalendarDays,
    },
    { label: "Ghi chú", value: phieuKiemMau?.GhiChu || "—" },
  ];

  const handleCapNhatGhiChu = async () => {
    try {
      const payload = {
        MaTemSP: barcodeMau,
        GhiChu: ghiChu,
      };
      const response = await capNhatghiChu(payload);
      if (!response.success || response.data?.RowsAffected <= 0) {
        showErrorToast(response.message);
        return;
      }
      setPhieuKiemMau((prev) => ({
        ...prev,
        GhiChu: ghiChu,
      }));
      setIsNoteModalOpen(false);
      showSuccessToast(response.message || "Cập nhật ghi chú thành công");
    } catch (error) {
      console.error("error", error);
      showErrorToast(error.message || "Cập nhật ghi chú thất bại");
    }
  };

  return (
    <MainLayout screenTitle={`Checklist mẫu - ${barcodeMau}`}>
      <main className="flex min-h-full flex-1 flex-col bg-egmf-surface px-3 py-4 text-egmf-ink sm:px-5 sm:py-5 lg:px-7 lg:py-6">
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-3 sm:gap-4">
          <section className="overflow-hidden rounded-2xl border border-egmf-border bg-egmf-surface-raised shadow-egmf-card">
            <div className="p-3 sm:p-4">
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-3 sm:gap-x-4">
                {sampleInfo.map(({ label, value, icon }) => (
                  <SampleInfoItem
                    key={label}
                    label={label}
                    value={value}
                    icon={icon}
                  />
                ))}
              </dl>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-egmf-border bg-egmf-surface-raised shadow-egmf-card">
            <header className="flex min-h-14 items-center gap-2.5 border-b border-egmf-border-subtle px-3.5 py-3 sm:px-4">
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-egmf-primary-soft text-egmf-primary">
                <ClipboardCheck size={17} strokeWidth={2.25} />
              </span>
              <h2 className="m-0 text-[15px] font-extrabold text-egmf-ink">
                Thao tác
              </h2>
            </header>
            <div className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-3 sm:p-4">
              <ActionButton
                icon={Save}
                label="Lưu checklist"
                onClick={handleSave}
              />
              <ActionButton
                icon={FileText}
                label="Xem tài liệu"
                onClick={handleViewDocuments}
              />
              <ActionButton
                icon={NotebookPen}
                label={ghiChu ? "Cập nhật ghi chú" : "Thêm Ghi chú"}
                onClick={() => setIsNoteModalOpen(true)}
                className="col-span-2 sm:col-span-1"
              />
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-egmf-border bg-egmf-surface-raised shadow-egmf-card">
            <header className="flex min-h-14 items-center justify-between gap-3 border-b border-egmf-border-subtle bg-egmf-surface-subtle px-3.5 py-3 sm:px-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-egmf-primary-soft text-egmf-primary">
                  <ClipboardCheck size={17} strokeWidth={2.25} />
                </span>
                <div className="min-w-0">
                  <h2 className="m-0 text-[15px] font-extrabold text-egmf-ink">
                    Danh sách kiểm tra
                  </h2>
                  <p className="m-0 mt-0.5 text-xs font-medium text-egmf-muted">
                    Đánh dấu QA và Duyệt mẫu cho từng nội dung.
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-egmf-primary-soft px-2.5 py-1 text-xs font-extrabold text-egmf-primary">
                {totalChecked}/{totalChecks}
              </span>
            </header>

            <div className="space-y-3 bg-egmf-surface-subtle/60 p-3 sm:p-4">
              {groupedChecklist.length > 0 ? (
                groupedChecklist.map((group) => (
                  <section
                    key={`${group.TypeIndex}-${group.Type}`}
                    className="overflow-hidden rounded-xl border border-egmf-border bg-white"
                  >
                    <header className="flex items-center gap-2 border-b border-egmf-border-subtle bg-egmf-surface-subtle px-3 py-2.5 sm:px-4">
                      <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-white text-[10px] font-extrabold text-egmf-primary shadow-sm ring-1 ring-egmf-primary/10">
                        {group.TypeIndex}
                      </span>
                      <h3 className="m-0 text-sm font-extrabold text-egmf-ink">
                        {group.Type}
                      </h3>
                    </header>

                    <div className="grid grid-cols-[minmax(0,1fr)_45px_80px] items-center gap-2 border-b border-egmf-border-subtle bg-white px-3 py-2 text-[10px] font-extrabold uppercase tracking-wide text-egmf-muted sm:px-4 sm:text-xs">
                      <span>Nội dung kiểm</span>
                      <span className="text-center">QA</span>
                      <span className="text-center">Duyệt mẫu</span>
                    </div>

                    {group.children.map((item) => {
                      const isComplete = item.QA && item.DuyetMau;
                      return (
                        <div
                          key={item.IdChiTiet}
                          className={`grid min-h-[4.25rem] grid-cols-[minmax(0,1fr)_45px_80px] items-center gap-2 border-b border-egmf-border-subtle px-3 py-3 last:border-b-0 sm:px-4 ${
                            isComplete ? "bg-emerald-50/60" : "bg-white"
                          }`}
                        >
                          <span className="text-sm font-medium leading-5 text-egmf-ink sm:text-base">
                            {item.Content}
                          </span>
                          <div className="flex justify-center">
                            {quyen.canCheckQA && (
                              <Checkbox
                                checked={Boolean(item.QA)}
                                aria-label={`QA: ${item.Content}`}
                                onChange={(event) =>
                                  handleCheckChange(
                                    item.IdChiTiet,
                                    "QA",
                                    event.target.checked,
                                  )
                                }
                                className="scale-110"
                              />
                            )}
                          </div>
                          <div className="flex justify-center">
                            {quyen.canApproveSample && (
                              <Checkbox
                                checked={Boolean(item.DuyetMau)}
                                aria-label={`Duyệt mẫu: ${item.Content}`}
                                onChange={(event) =>
                                  handleCheckChange(
                                    item.IdChiTiet,
                                    "DuyetMau",
                                    event.target.checked,
                                  )
                                }
                                className="scale-110"
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </section>
                ))
              ) : (
                <div className="flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-egmf-primary-border-soft bg-white p-4 text-center">
                  <ClipboardCheck size={25} className="text-egmf-primary" />
                  <p className="m-0 mt-2 text-sm font-bold text-egmf-ink">
                    Chưa có nội dung checklist
                  </p>
                  <p className="m-0 mt-1 text-xs text-egmf-muted">
                    Nội dung sẽ hiển thị sau khi phiếu được khởi tạo.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      <Modal
        title={
          <span className="flex items-center gap-2 text-egmf-ink">
            <NotebookPen size={18} className="text-egmf-primary" />
            Ghi chú kiểm mẫu
          </span>
        }
        open={isNoteModalOpen}
        onCancel={() => setIsNoteModalOpen(false)}
        onOk={handleCapNhatGhiChu}
        okText="Xác nhận"
        cancelText="Đóng"
        centered
        styles={{ body: { paddingTop: 8 } }}
      >
        <Input.TextArea
          value={ghiChu}
          onChange={(event) => setGhiChu(event.target.value)}
          placeholder="Nhập nội dung ghi chú..."
          rows={5}
          className="!text-base"
        />
      </Modal>

      <DocumentPreviewModal
        isOpen={isDocumentModalOpen}
        onClose={() => setIsDocumentModalOpen(false)}
        fileNames={dsFileName}
        hasDocuments={Boolean(dsFile.length)}
        isLoadingFiles={loadingFile}
        selectedIndex={selectedDocumentIndex}
        onSelectedIndexChange={setSelectedDocumentIndex}
      />
    </MainLayout>
  );
}

function ActionButton({ icon: Icon, label, onClick, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex min-h-14 min-w-0 items-center gap-3 rounded-xl border border-egmf-primary-border bg-egmf-primary-soft px-3.5 text-left text-sm font-extrabold text-egmf-primary shadow-sm transition hover:bg-egmf-primary-tint focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-egmf-primary/15 ${className}`}
    >
      <Icon size={20} strokeWidth={2.25} className="text-egmf-primary" />
      <span className="min-w-0 leading-4">{label}</span>
    </button>
  );
}

function SampleInfoItem({ icon: Icon, label, value }) {
  const displayValue = value || "—";

  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-egmf-muted">
        {Icon && <Icon size={11} className="shrink-0" />}
        {label}
      </dt>
      <dd
        className="m-0 truncate text-xs font-bold leading-5 text-egmf-ink-secondary"
        title={displayValue}
      >
        {displayValue}
      </dd>
    </div>
  );
}

function formatDate(value) {
  if (!value) return "";

  try {
    return formatDateTime(value);
  } catch {
    return String(value);
  }
}
