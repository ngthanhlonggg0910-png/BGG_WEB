import { Modal } from "antd";
import { Check, LoaderCircle, Search, UserRound, Users, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  layDanhSachNguoiMayMau,
  updateDanhSachNvMayMau,
} from "../../api/technical-department.api";
import {
  showErrorToast,
  showSuccessToast,
} from "../../../../shared/components/ui/CustomToast";

export default function SampleSewingStaffModal({
  BarcodeMau,
  isOpen,
  onClose,
  onReload,
}) {
  const [dsNv, setDsNv] = useState([]);
  const [selectedStaffs, setSelectedStaffs] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingNv, setLoadingNv] = useState(false);

  useEffect(() => {
    if (!isOpen || !BarcodeMau) return;

    let isCancelled = false;

    async function fetchDsNhanvienMayMau() {
      setLoadingNv(true);
      try {
        const response = await layDanhSachNguoiMayMau(BarcodeMau);
        if (!response.success) {
          showErrorToast(
            response.message || "Lấy danh sách người may mẫu thất bại",
          );
          if (!isCancelled) setDsNv([]);
          return;
        }

        if (!isCancelled) setDsNv(response.data ?? []);
      } catch (error) {
        console.error("Lỗi lấy danh sách nhân viên may mẫu:", error);
        if (!isCancelled) {
          showErrorToast(
            error.message || "Lấy danh sách nhân viên may mẫu thất bại",
          );
          setDsNv([]);
        }
      } finally {
        if (!isCancelled) setLoadingNv(false);
      }
    }

    fetchDsNhanvienMayMau();
    return () => {
      isCancelled = true;
    };
  }, [BarcodeMau, isOpen]);

  const handleClose = () => {
    setSearchTerm("");
    setSelectedStaffs([]);
    onClose();
  };

  const toggleStaff = (name) => {
    setSelectedStaffs((previous) =>
      previous.includes(name)
        ? previous.filter((staffName) => staffName !== name)
        : [...previous, name],
    );
  };

  const handleConfirm = async () => {
    try {
      if (!selectedStaffs.length) {
        showErrorToast("Vui lòng chọn nhân viên may mẫu");
        return;
      }

      const danhSach = selectedStaffs.join(", ");

      const response = await updateDanhSachNvMayMau(BarcodeMau, danhSach);

      if (!response.success) {
        showErrorToast(response.message || "Cập nhật thất bại");
        return;
      }

      showSuccessToast(
        response.message || "Cập nhật nhân viên may mẫu thành công",
      );
      onClose?.();
      onReload?.();
    } catch (error) {
      showErrorToast(
        error.response?.data?.message ||
          error.message ||
          "Cập nhật nhân viên may mẫu thất bại",
      );
    }
  };

  const staff = useMemo(() => {
    const seen = new Set();
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase("vi");

    return dsNv.filter((item) => {
      const name = String(item?.TenNhanVienMayMau ?? "").trim();
      const matchesSearch = name
        .toLocaleLowerCase("vi")
        .includes(normalizedSearch);

      if (!name || seen.has(name)) return false;
      seen.add(name);
      return matchesSearch;
    });
  }, [dsNv, searchTerm]);

  return (
    <Modal
      open={isOpen}
      onCancel={handleClose}
      onOk={handleConfirm}
      footer={null}
      closable={false}
      centered
      maskClosable
      width={560}
      className="!max-w-[calc(100%-1rem)] sm:!max-w-[calc(100%-2rem)]"
      styles={{
        body: { padding: 0 },
        content: { overflow: "hidden", padding: 0, borderRadius: 24 },
      }}
    >
      <section className="flex h-[calc(100dvh-1rem)] max-h-[46rem] w-full flex-col overflow-hidden bg-white sm:h-[min(42rem,calc(100dvh-2rem))]">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-egmf-border-subtle bg-gradient-to-r from-egmf-primary-soft via-white to-white px-4 pb-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white text-egmf-primary shadow-sm ring-1 ring-egmf-primary/10">
              <Users size={20} strokeWidth={2.25} />
            </span>
            <div className="min-w-0">
              <h2
                id="sample-sewing-staff-title"
                className="m-0 text-base font-extrabold text-egmf-ink"
              >
                Người may mẫu
              </h2>
              <p className="m-0 mt-0.5 text-xs leading-5 text-egmf-muted">
                Chọn một hoặc nhiều nhân viên thực hiện may mẫu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Đóng danh sách người may mẫu"
            className="grid size-10 shrink-0 place-items-center rounded-xl text-egmf-muted transition hover:bg-white hover:text-egmf-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-egmf-primary/15"
          >
            <X size={20} strokeWidth={2.25} />
          </button>
        </header>

        <div className="shrink-0 border-b border-egmf-border-subtle bg-white px-4 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <p className="m-0 text-sm font-bold text-egmf-ink">
              Danh sách nhân sự
            </p>
            {!loadingNv && (
              <span className="rounded-full bg-egmf-primary-soft px-2.5 py-1 text-xs font-extrabold text-egmf-primary">
                {selectedStaffs.length > 0
                  ? `Đã chọn ${selectedStaffs.length}`
                  : `${dsNv.length} người`}
              </span>
            )}
          </div>
          {dsNv.length > 4 && (
            <label className="relative mt-3 block">
              <span className="sr-only">Tìm kiếm nhân viên</span>
              <Search
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-egmf-muted"
              />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Tìm theo tên nhân viên"
                className="h-11 w-full rounded-xl border border-egmf-border bg-egmf-surface-subtle py-2 pl-10 pr-3 text-sm font-medium text-egmf-ink outline-none transition placeholder:text-egmf-muted focus:border-egmf-primary focus:bg-white focus:ring-4 focus:ring-egmf-primary/10"
              />
            </label>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-egmf-surface-subtle/65 p-3 sm:p-4">
          {loadingNv ? (
            <LoadingState />
          ) : staff.length > 0 ? (
            <div className="space-y-2">
              {staff.map((item, index) => {
                const name = String(item.TenNhanVienMayMau).trim();
                const isSelected = selectedStaffs.includes(name);

                return (
                  <label
                    key={`${name}-${index}`}
                    className={`group flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.99] focus-within:outline-none focus-within:ring-4 focus-within:ring-egmf-primary/15 ${
                      isSelected
                        ? "border-egmf-primary bg-egmf-primary-soft shadow-sm"
                        : "border-egmf-border bg-white hover:border-egmf-primary-border hover:bg-egmf-primary-tint/40"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleStaff(name)}
                      className="sr-only"
                    />
                    <span
                      className={`grid size-10 shrink-0 place-items-center rounded-xl transition ${
                        isSelected
                          ? "bg-egmf-primary text-white"
                          : "bg-egmf-surface-subtle text-egmf-primary group-hover:bg-egmf-primary-soft"
                      }`}
                    >
                      <UserRound size={19} strokeWidth={2.25} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-extrabold text-egmf-ink">
                      {name}
                    </span>
                    <span
                      className={`grid size-6 shrink-0 place-items-center rounded-md border transition ${
                        isSelected
                          ? "border-egmf-primary bg-egmf-primary text-white"
                          : "border-egmf-border bg-white text-transparent"
                      }`}
                      aria-hidden="true"
                    >
                      <Check size={15} strokeWidth={3} />
                    </span>
                  </label>
                );
              })}
            </div>
          ) : (
            <EmptyState hasSearch={Boolean(searchTerm)} />
          )}
        </div>

        <footer className="shrink-0 border-t border-egmf-border-subtle bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
          <button
            type="button"
            onClick={handleClose}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-egmf-primary px-5 text-sm font-extrabold text-white shadow-egmf-primary-compact transition hover:bg-egmf-primary-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-egmf-primary/20"
          >
            <Check size={17} strokeWidth={2.5} />
            Đã hiểu
          </button>
        </footer>
      </section>
    </Modal>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center rounded-2xl border border-egmf-border bg-white p-5 text-center">
      <span className="grid size-11 place-items-center rounded-2xl bg-egmf-primary-soft text-egmf-primary">
        <LoaderCircle size={22} className="animate-spin" />
      </span>
      <p className="m-0 mt-3 text-sm font-bold text-egmf-ink">
        Đang tải nhân viên may mẫu
      </p>
      <p className="m-0 mt-1 text-xs leading-5 text-egmf-muted">
        Vui lòng chờ trong giây lát.
      </p>
    </div>
  );
}

function EmptyState({ hasSearch }) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-egmf-primary-border-soft bg-white p-5 text-center">
      <span className="grid size-11 place-items-center rounded-2xl bg-egmf-primary-soft text-egmf-primary">
        <Users size={22} strokeWidth={2.1} />
      </span>
      <p className="m-0 mt-3 text-sm font-bold text-egmf-ink">
        {hasSearch
          ? "Không tìm thấy nhân viên phù hợp"
          : "Chưa có người may mẫu"}
      </p>
      <p className="m-0 mt-1 max-w-xs text-xs leading-5 text-egmf-muted">
        {hasSearch
          ? "Hãy thử tìm với từ khóa khác."
          : "Danh sách sẽ hiển thị khi có dữ liệu được phân công."}
      </p>
    </div>
  );
}
