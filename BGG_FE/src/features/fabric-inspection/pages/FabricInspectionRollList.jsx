import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  FileText,
  PackageSearch,
  ScanBarcode,
  Search,
  X,
} from "lucide-react";

import { getCayVaiTheoPhieuKiem } from "../api/fabric-inspections.api";

import { FabricRollCard } from "../components/FabricRollCard";
import FabricInspectionReportModal from "../components/FabricInspectionReportModal";
import MainLayout from "../../../layouts/MainLayout/MainLayout";
import { getCurrentUser } from "../../../shared/auth/session";

const STATUS_TABS = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chưa xong" },
  { key: "PASS", label: "Đạt" },
  { key: "FAIL", label: "K.Đạt" },
];

export default function FabricInspectionRollList({ onRollAction }) {
  const { pkvId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const user = getCurrentUser();
  const TKId = user?.data?.TKId;

  const scannedMaCay = String(location.state?.scannedMaCay || "").trim();

  const [rolls, setRolls] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (!pkvId) throw new Error("Không tìm thấy PKVId");
      const response = await getCayVaiTheoPhieuKiem(Number(pkvId));
      setRolls(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      console.error("Lỗi lấy danh sách cây: ", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Không thể tải danh sách cây",
      );
      setRolls([]);
    } finally {
      setLoading(false);
    }
  }, [pkvId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleScanNextRoll = useCallback(() => {
    navigate("/picking-order-scan?scanType=ADD_ROLL_TO_INSPECTION", {
      state: {
        scanType: "ADD_ROLL_TO_INSPECTION",
        TKId: TKId,
        PKVId: pkvId,
      },
    });
  }, [navigate, TKId, pkvId]);

  const statusCounts = useMemo(() => {
    let pending = 0;
    let pass = 0;
    let fail = 0;
    for (const r of rolls) {
      if (r.KetQuaKiem === null || r.KetQuaKiem === undefined) pending++;
      else if (r.KetQuaKiem === true || r.KetQuaKiem === 1) pass++;
      else fail++;
    }
    return { ALL: rolls.length, PENDING: pending, PASS: pass, FAIL: fail };
  }, [rolls]);

  const filteredRolls = useMemo(() => {
    const search = keyword.trim().toLocaleLowerCase("vi-VN");
    const matched = rolls.filter((item) => {
      if (statusFilter === "PENDING") {
        if (item.KetQuaKiem !== null && item.KetQuaKiem !== undefined)
          return false;
      } else if (statusFilter === "PASS") {
        if (!(item.KetQuaKiem === true || item.KetQuaKiem === 1)) return false;
      } else if (statusFilter === "FAIL") {
        if (
          item.KetQuaKiem === null ||
          item.KetQuaKiem === undefined ||
          item.KetQuaKiem === true ||
          item.KetQuaKiem === 1
        ) {
          return false;
        }
      }

      if (!search) return true;
      return [
        item.MaCayVai,
        item.MaHang,
        item.Mua,
        item.SoRoll,
        item.Lot,
        item.TenNPL,
        item.SoLuongChungTu,
        item.KhoVaiTenTem,
        item.KhoVaiThucTe,
        item.SoLuongThucTe,
        item.DiemTrungBinh,
        item.GhiChu,
        item.HuongXuLy,
        item.TenNguoiTao,
        item.SoCay,
      ].some((value) =>
        String(value ?? "")
          .toLocaleLowerCase("vi-VN")
          .includes(search),
      );
    });

    // Đưa cây vừa quét lên đầu danh sách để kiểm lỗi / đo khổ / xong cây ngay
    if (!scannedMaCay) return matched;
    const targetLower = scannedMaCay.toLowerCase();
    return [...matched].sort((a, b) => {
      const aMatch =
        String(a?.MaCayVai || "").trim().toLowerCase() === targetLower ? 0 : 1;
      const bMatch =
        String(b?.MaCayVai || "").trim().toLowerCase() === targetLower ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [keyword, rolls, scannedMaCay, statusFilter]);

  return (
    <MainLayout screenTitle={`Chi tiết phiếu kiểm vải ${pkvId}`}>
      <main className="mx-auto w-full max-w-[1300px] px-3 py-3 sm:px-6 sm:py-5 md:px-8">
        <section aria-label="Danh sách cây vải" className="space-y-3.5">
          {/* Thanh điều khiển ghim nhẹ trên đầu để quét nhanh / lọc nhanh trên mobile & tablet */}
          <div className="sticky top-0 z-20 -mx-3 border-b border-slate-200/80 bg-white/95 px-3 py-2.5 backdrop-blur sm:static sm:mx-0 sm:rounded-2xl sm:border sm:p-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-egmf-primary-border-soft bg-egmf-surface-subtle px-3 transition-colors focus-within:border-egmf-primary focus-within:ring-[3px] focus-within:ring-egmf-primary/10 sm:h-12">
                <Search size={18} className="shrink-0 text-egmf-primary" />
                <input
                  type="search"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="Tìm mã cây, mã hàng, LOT..."
                  aria-label="Tìm kiếm cây vải"
                  autoComplete="off"
                  className="h-full min-w-0 flex-1 bg-transparent text-[15px] font-medium text-egmf-ink outline-none placeholder:text-egmf-placeholder [&::-webkit-search-cancel-button]:hidden"
                />
                {keyword && (
                  <button
                    type="button"
                    onClick={() => setKeyword("")}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="grid size-7 shrink-0 place-items-center rounded-full bg-egmf-primary-soft text-egmf-primary"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  className="inline-flex min-h-11 shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-xl border border-egmf-primary-border bg-white px-3.5 text-sm font-extrabold text-egmf-primary shadow-2xs transition hover:bg-egmf-primary-tint active:scale-[0.98] sm:min-h-12"
                >
                  <FileText size={17} strokeWidth={2.3} />
                  <span>Biên bản</span>
                </button>

                <button
                  type="button"
                  onClick={handleScanNextRoll}
                  className="inline-flex min-h-11 shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] sm:min-h-12"
                >
                  <ScanBarcode size={18} strokeWidth={2.3} />
                  <span>Quét thêm cây</span>
                </button>
              </div>
            </div>

            {/* Bộ lọc trạng thái 1 chạm */}
            <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {STATUS_TABS.map((tab) => {
                const active = statusFilter === tab.key;
                const count = statusCounts[tab.key] ?? 0;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`inline-flex shrink-0 touch-manipulation items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition ${
                      active
                        ? "border-egmf-primary bg-egmf-primary text-white shadow-2xs"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[11px] font-black tabular-nums ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-white text-slate-700"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid gap-3 md:grid-cols-2">
              <RollSkeleton />
              <RollSkeleton />
            </div>
          ) : filteredRolls.length === 0 ? (
            <EmptyState
              hasSearch={Boolean(keyword) || statusFilter !== "ALL"}
              onReset={() => {
                setKeyword("");
                setStatusFilter("ALL");
              }}
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredRolls.map((item, index) => {
                const isRecentlyScanned =
                  Boolean(scannedMaCay) &&
                  String(item?.MaCayVai || "").trim().toLowerCase() ===
                    scannedMaCay.toLowerCase();
                return (
                  <FabricRollCard
                    key={item?.CTId ?? item?.MaCayVai ?? index}
                    item={item}
                    index={index}
                    defaultExpanded={false}
                    isRecentlyScanned={isRecentlyScanned}
                    onAction={(action, roll) => onRollAction?.(action, roll)}
                    onReload={fetchData}
                    onScanNextRoll={handleScanNextRoll}
                  />
                );
              })}
            </div>
          )}
        </section>
      </main>

      <FabricInspectionReportModal
        open={reportModalOpen}
        pkvIds={pkvId ? [Number(pkvId)] : []}
        onClose={() => setReportModalOpen(false)}
      />
    </MainLayout>
  );
}

function RollSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-egmf-border bg-white p-3.5 shadow-egmf-card">
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-xl bg-egmf-primary-soft" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-24 rounded bg-egmf-surface-tint" />
          <div className="h-5 w-2/3 rounded bg-egmf-surface-tint" />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div className="h-11 rounded-xl bg-egmf-surface-soft" />
        <div className="h-11 rounded-xl bg-egmf-surface-soft" />
        <div className="h-11 rounded-xl bg-egmf-surface-soft" />
      </div>
    </div>
  );
}

function EmptyState({ hasSearch, onReset }) {
  return (
    <div className="rounded-2xl border border-egmf-border bg-white px-5 py-12 text-center shadow-egmf-card">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-egmf-primary-soft text-egmf-primary">
        <PackageSearch size={27} />
      </span>
      <h3 className="m-0 mt-4 text-[18px] font-bold text-egmf-ink">
        {hasSearch ? "Không tìm thấy cây vải phù hợp" : "Chưa có cây vải"}
      </h3>
      <p className="m-0 mt-2 text-[15px] leading-6 text-egmf-muted">
        {hasSearch
          ? "Thử đổi bộ lọc hoặc tìm theo mã cây, mã hàng khác."
          : "Các cây vải thuộc phiếu kiểm sẽ hiển thị tại đây."}
      </p>
      {hasSearch && onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-4 rounded-xl bg-egmf-primary-soft px-4 py-2 text-sm font-extrabold text-egmf-primary"
        >
          Hiển thị tất cả cây
        </button>
      )}
    </div>
  );
}
