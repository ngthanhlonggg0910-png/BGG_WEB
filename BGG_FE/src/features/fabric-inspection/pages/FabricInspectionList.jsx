import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ClipboardList,
  ClipboardPlus,
  FilePlus2,
  FileText,
  Plus,
  RefreshCw,
  ScanBarcode,
  Search,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Modal } from "antd";
import CreateFabricInspectionForm from "../components/CreateFabricInspectionForm";
import { FabricInspectionCard } from "../components/FabricInspectionCard";
import FabricInspectionManagementPanel from "../components/FabricInspectionManagementPanel";
import FabricInspectionReportModal from "../components/FabricInspectionReportModal";
import { getFabricInspections } from "../api/fabric-inspections.api";
import MainLayout from "../../../layouts/MainLayout/MainLayout";
import { getCurrentUser } from "../../../shared/auth/session";

export default function FabricInspectionList() {
  const navigate = useNavigate();
  const TKId = getCurrentUser().data.TKId;
  const [keyword, setKeyword] = useState("");
  const [fabricInspections, setFabricInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("my"); // "my" | "manage"
  const [reportPkvIds, setReportPkvIds] = useState([]);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const handleOpenReportModal = useCallback((ids) => {
    const clean = (Array.isArray(ids) ? ids : [ids])
      .map(Number)
      .filter((id) => Number.isFinite(id) && id > 0);
    if (clean.length === 0) return;
    setReportPkvIds(clean);
    setReportModalOpen(true);
  }, []);

  const handleQuickScanRoll = useCallback(() => {
    navigate("/picking-order-scan?scanType=fabric-inspection", {
      state: { scanType: "fabric-inspection" },
    });
  }, [navigate]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      if (!TKId) {
        throw new Error("Không tìm thấy thông tin tài khoản.");
      }

      const response = await getFabricInspections(TKId);
      setFabricInspections(Array.isArray(response?.data) ? response.data : []);
    } catch (error) {
      console.error("Lỗi lấy danh sách phiếu kiểm vải:", error);

      setError(
        error.response?.data?.message ||
          error.message ||
          "Không thể tải danh sách phiếu kiểm vải.",
      );

      setFabricInspections([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [TKId]);

  const filteredInspections = useMemo(() => {
    const search = keyword.trim().toLocaleLowerCase("vi-VN");
    if (!search) return fabricInspections;

    return fabricInspections.filter((item) =>
      [
        item.SoPhieuKiem,
        item.TenNgan,
        item.NhaCungCap,
        item.MaHang,
        item.ChungLoai,
        item.Item,
        item.Art,
        item.LOT,
        item.Lot,
        item.MaMau,
        item.MauVai,
        item.ChungTu,
        item.NhanVienKiem,
      ].some((value) =>
        String(value ?? "")
          .toLocaleLowerCase("vi-VN")
          .includes(search),
      ),
    );
  }, [fabricInspections, keyword]);

  const handleOpenDetail = useCallback(
    (item) => {
      navigate("/fabric-inspection-detail", { state: { inspection: item } });
    },
    [navigate],
  );

  return (
    <MainLayout screenTitle="Kiểm vải">
      <div className="min-h-full bg-egmf-surface">
        <div className="mx-auto w-full max-w-[1300px] px-4 py-5 sm:px-6 sm:py-7 md:px-8">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <nav
              aria-label="Chế độ kiểm vải"
              className="grid w-full max-w-xl grid-cols-2 rounded-xl border border-egmf-primary-border-soft bg-white p-1.5 shadow-[0_3px_10px_rgba(37,99,235,0.07)]"
            >
              <button
                type="button"
                onClick={() => setActiveTab("my")}
                className={`flex min-h-10 items-center justify-center gap-2 rounded-lg px-2.5 text-center text-xs font-extrabold transition sm:text-sm ${
                  activeTab === "my"
                    ? "bg-gradient-to-r from-egmf-primary to-blue-500 text-white shadow-[0_4px_10px_rgba(37,99,235,0.22)]"
                    : "text-egmf-ink-soft hover:bg-egmf-primary-tint hover:text-egmf-primary-strong"
                }`}
              >
                <ClipboardList size={17} strokeWidth={2.3} />
                <span>Phiếu của tôi (Kiểm nhanh)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("manage")}
                className={`flex min-h-10 items-center justify-center gap-2 rounded-lg px-2.5 text-center text-xs font-extrabold transition sm:text-sm ${
                  activeTab === "manage"
                    ? "bg-gradient-to-r from-egmf-primary to-blue-500 text-white shadow-[0_4px_10px_rgba(37,99,235,0.22)]"
                    : "text-egmf-ink-soft hover:bg-egmf-primary-tint hover:text-egmf-primary-strong"
                }`}
              >
                <FileText size={17} strokeWidth={2.3} />
                <span>Quản lý phiếu &amp; Biên bản</span>
              </button>
            </nav>

            {activeTab === "manage" && (
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-egmf-primary px-4 text-sm font-extrabold text-white shadow-egmf-primary-compact hover:bg-egmf-primary-strong active:scale-95"
              >
                <Plus size={18} strokeWidth={2.5} />
                <span>Tạo phiếu mới</span>
              </button>
            )}
          </div>

          {activeTab === "manage" ? (
            <FabricInspectionManagementPanel
              onOpenReport={handleOpenReportModal}
            />
          ) : (
          <section aria-label="Danh sách phiếu kiểm vải" className="space-y-4">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="grid shrink-0 grid-cols-3 gap-2 sm:flex">
                <button
                  type="button"
                  onClick={handleQuickScanRoll}
                  disabled={loading}
                  className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-[14px] font-extrabold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-14 sm:px-4 sm:text-[15px]"
                >
                  <ScanBarcode size={19} strokeWidth={2.4} />
                  <span>Quét cây</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(true);
                  }}
                  disabled={loading}
                  className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-egmf-primary px-3 text-[14px] font-bold text-white shadow-egmf-primary-compact transition-all hover:bg-egmf-primary-strong active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-14 sm:px-5 sm:text-[15px]"
                >
                  <Plus size={19} strokeWidth={2.5} />
                  <span>Tạo mới</span>
                </button>
                <button
                  type="button"
                  onClick={fetchData}
                  disabled={loading}
                  className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-egmf-primary-border bg-white px-3 text-[14px] font-bold text-egmf-primary transition-colors hover:border-egmf-primary hover:bg-egmf-primary-hover-soft active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-14 sm:px-5 sm:text-[15px]"
                >
                  <RefreshCw
                    size={18}
                    className={loading ? "animate-spin" : ""}
                  />
                  <span>Làm mới</span>
                </button>
              </div>

              <div className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-xl border border-egmf-primary-border-soft bg-white px-4 transition-colors focus-within:border-egmf-primary focus-within:ring-[3px] focus-within:ring-egmf-primary/10">
                <Search size={22} className="shrink-0 text-egmf-primary" />
                <input
                  type="search"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="Tìm số phiếu, mã hàng, nhà cung cấp..."
                  aria-label="Tìm kiếm phiếu kiểm vải"
                  autoComplete="off"
                  className="
                        h-full min-w-0 flex-1 bg-transparent
                        text-[16px] font-medium text-egmf-ink
                        outline-none placeholder:text-egmf-placeholder
                        [&::-webkit-search-cancel-button]:hidden
                        [&::-webkit-search-decoration]:hidden
                    "
                />
                {keyword && (
                  <button
                    type="button"
                    onClick={() => setKeyword("")}
                    aria-label="Xóa tìm kiếm"
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-egmf-primary-soft text-egmf-primary transition-colors hover:bg-egmf-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-egmf-primary"
                  >
                    <X size={19} />
                  </button>
                )}
              </div>
            </div>

            {!loading && !error && fabricInspections.length > 0 && (
              <div className="flex items-center justify-between gap-3">
                <h2 className="m-0 text-[17px] font-bold text-egmf-ink">
                  Danh sách phiếu kiểm
                </h2>
                <span className="shrink-0 rounded-lg bg-egmf-primary-soft px-3 py-1.5 text-sm font-bold text-egmf-primary-strong">
                  {filteredInspections.length} phiếu
                </span>
              </div>
            )}

            {loading ? (
              <div className="grid gap-3 md:grid-cols-2">
                {[0, 1, 2, 3].map((item) => (
                  <InspectionSkeleton key={item} />
                ))}
              </div>
            ) : error ? (
              <StatusPanel
                icon={AlertCircle}
                title="Không thể tải danh sách phiếu kiểm"
                description={error}
                tone="error"
                action={<RetryButton onClick={fetchData} />}
              />
            ) : fabricInspections.length === 0 ? (
              <StatusPanel
                icon={FilePlus2}
                title="Bạn chưa có phiếu kiểm vải đang mở"
                description="Quét tem cây vải để tự động mở / tạo phiếu, hoặc chuyển sang tab Quản lý phiếu để xem toàn bộ phiếu."
                action={
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleQuickScanRoll}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700"
                    >
                      <ScanBarcode size={18} />
                      <span>Quét cây vải ngay</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("manage")}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-egmf-primary-border bg-white px-4 text-sm font-bold text-egmf-primary hover:bg-egmf-primary-tint"
                    >
                      <FileText size={17} />
                      <span>Xem tất cả phiếu</span>
                    </button>
                  </div>
                }
              />
            ) : filteredInspections.length === 0 ? (
              <StatusPanel
                icon={Search}
                title="Không tìm thấy phiếu kiểm"
                description={`Không có phiếu kiểm phù hợp với “${keyword}”.`}
                action={
                  <button
                    type="button"
                    onClick={() => setKeyword("")}
                    className="mt-4 min-h-11 rounded-xl bg-egmf-primary-soft px-5 text-[15px] font-bold text-egmf-primary-strong transition-colors hover:bg-egmf-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-egmf-primary/15"
                  >
                    Xóa tìm kiếm
                  </button>
                }
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {filteredInspections.map((item, index) => (
                  <FabricInspectionCard
                    key={item.Id ?? item.SoPhieuKiem ?? index}
                    item={item}
                    onClick={() => {
                      navigate(`/fabric-inspection/${item.PKVId}/rolls`, {
                        state: {
                          SoPhieuKiem: item.SoPhieuKiem,
                        },
                      });
                    }}
                    onOpenReport={() => handleOpenReportModal([item.PKVId])}
                    onDelete={() => {
                      setFabricInspections((prev) =>
                        prev.filter((phieu) => phieu.PKVId !== item.PKVId),
                      );
                    }}
                  />
                ))}
              </div>
            )}
          </section>
          )}
        </div>
      </div>

      <FabricInspectionReportModal
        open={reportModalOpen}
        pkvIds={reportPkvIds}
        onClose={() => setReportModalOpen(false)}
      />

      <Modal
        title={
          <div className="flex items-center gap-3 pr-11">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-egmf-primary-soft text-egmf-primary">
              <ClipboardPlus size={22} strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <h2 className="m-0 truncate text-[18px] font-extrabold text-egmf-ink">
                Tạo phiếu kiểm vải
              </h2>
              <p className="m-0 mt-0.5 truncate text-[13px] font-medium text-egmf-muted">
                Nhập thông tin phiếu kiểm mới
              </p>
            </div>
          </div>
        }
        open={open}
        onCancel={() => setOpen(false)}
        okText="Tạo phiếu kiểm"
        cancelText="Hủy"
        centered
        width={560}
        destroyOnHidden
        closeIcon={<X size={21} strokeWidth={2.4} />}
        styles={{
          content: {
            overflow: "hidden",
            padding: 0,
            borderRadius: 20,
          },
          header: {
            margin: 0,
            padding: "18px 20px",
            borderBottom: "1px solid var(--egmf-border-subtle)",
          },
          body: {
            height: "min(420px, calc(100dvh - 180px))",
            overflowY: "auto",
            padding: 0,
            background: "var(--egmf-surface-subtle)",
          },
          footer: {
            display: "flex",
            gap: 12,
            margin: 0,
            padding: "12px 20px 20px",
            borderTop: "1px solid var(--egmf-border-subtle)",
          },
          close: {
            alignItems: "center",
            background: "var(--egmf-primary-soft)",
            borderRadius: 12,
            color: "var(--egmf-primary)",
            display: "flex",
            height: 40,
            insetBlockStart: 18,
            insetInlineEnd: 16,
            justifyContent: "center",
            width: 40,
          },
        }}
        okButtonProps={{
          form: "create-fabric-inspection-form",
          htmlType: "submit",
          className:
            "!m-0 !h-12 !flex-1 !rounded-xl !bg-egmf-primary !px-4 !text-[15px] !font-bold hover:!bg-egmf-primary-strong",
        }}
        cancelButtonProps={{
          className:
            "!m-0 !h-12 !flex-1 !rounded-xl !border-egmf-border !px-4 !text-[15px] !font-bold !text-egmf-ink-secondary hover:!border-egmf-primary hover:!text-egmf-primary",
        }}
        style={{
          maxWidth: "calc(100vw - 32px)",
        }}
      >
        <CreateFabricInspectionForm onClose={() => setOpen(false)} />
      </Modal>
    </MainLayout>
  );
}

function InspectionSkeleton() {
  return (
    <div className="animate-pulse rounded-egmf-large border border-egmf-border bg-white p-4 shadow-egmf-card">
      <div className="flex items-center gap-3">
        <div className="size-12 rounded-xl bg-egmf-primary-soft" />
        <div className="flex-1 space-y-2.5">
          <div className="h-3 w-24 rounded bg-slate-100" />
          <div className="h-5 w-2/3 rounded bg-slate-100" />
        </div>
      </div>
      <div className="my-4 h-px bg-egmf-border-subtle" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-12 rounded-lg bg-egmf-surface-soft" />
        <div className="h-12 rounded-lg bg-egmf-surface-soft" />
      </div>
    </div>
  );
}

function StatusPanel({
  icon: Icon,
  title,
  description,
  tone = "default",
  action,
}) {
  return (
    <div className="rounded-egmf-large border border-egmf-border bg-white px-5 py-10 text-center shadow-egmf-card sm:py-12">
      <div
        className={`mx-auto grid size-14 place-items-center rounded-2xl ${tone === "error" ? "bg-red-50 text-red-600" : "bg-egmf-primary-soft text-egmf-primary"}`}
      >
        <Icon size={27} strokeWidth={1.9} />
      </div>
      <h3 className="m-0 mt-4 text-[18px] font-bold text-egmf-ink">{title}</h3>
      <p className="mx-auto mb-0 mt-2 max-w-sm text-[15px] leading-6 text-egmf-muted">
        {description}
      </p>
      {action}
    </div>
  );
}

function RetryButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-egmf-primary px-5 text-[15px] font-semibold text-white transition-colors hover:bg-egmf-primary-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-egmf-primary/20"
    >
      <RefreshCw size={18} /> Thử lại
    </button>
  );
}
