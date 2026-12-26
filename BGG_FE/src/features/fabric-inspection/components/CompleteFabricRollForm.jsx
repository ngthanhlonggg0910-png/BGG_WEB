import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  FileText,
  MessageSquareText,
  PlusCircle,
  Ruler,
  Weight,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

const YARD_TO_METER = 0.9144;

const sectionClass =
  "rounded-xl border border-egmf-border-subtle bg-egmf-surface-subtle p-3";

const inputClass =
  "h-11 w-full rounded-lg border border-egmf-border bg-white px-3 text-[15px] font-semibold text-egmf-ink outline-none transition placeholder:font-normal placeholder:text-egmf-placeholder focus:border-egmf-primary focus:ring-4 focus:ring-egmf-primary/10";

const readonlyClass = "cursor-not-allowed bg-slate-100 text-slate-700";

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function formatNum(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "";
  return round2(num).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
}

function detectUnitFromDvt(dvt) {
  const text = String(dvt ?? "")
    .trim()
    .toUpperCase();
  if (text === "Y" || text === "YD" || text === "YDS" || text.includes("YARD")) {
    return "yard";
  }
  return "meter";
}

function getMinWidth(raw) {
  if (raw == null || String(raw).trim() === "") {
    return null;
  }

  const widths = String(raw)
    .split(/\s*[-/,]\s*/)
    .map((value) =>
      Number(
        String(value)
          .toUpperCase()
          .replaceAll("CM", "")
          .replaceAll("INCH", "")
          .replaceAll("IN", "")
          .trim(),
      ),
    );

  if (
    widths.length === 0 ||
    widths.some((value) => !Number.isFinite(value) || value <= 0)
  ) {
    return null;
  }

  return Math.min(...widths);
}

function Field({ label, htmlFor, rightSlot, children }) {
  return (
    <div className="min-w-0 space-y-1">
      <div className="flex items-center justify-between gap-1.5">
        <label
          htmlFor={htmlFor}
          className="block truncate text-[12px] font-bold text-egmf-ink-secondary"
        >
          {label}
        </label>
        {rightSlot}
      </div>
      {children}
    </div>
  );
}

function UnitSwitch({ value, onChange, size = "sm" }) {
  const btnCls =
    size === "xs"
      ? "px-2 py-0.5 text-[11px]"
      : "px-2.5 py-1 text-[11px]";
  return (
    <div className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-white p-0.5">
      <button
        type="button"
        onClick={() => onChange("meter")}
        className={`rounded-md font-extrabold transition ${btnCls} ${
          value === "meter"
            ? "bg-egmf-primary text-white shadow-2xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        Mét
      </button>
      <button
        type="button"
        onClick={() => onChange("yard")}
        className={`rounded-md font-extrabold transition ${btnCls} ${
          value === "yard"
            ? "bg-indigo-600 text-white shadow-2xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        Yard
      </button>
    </div>
  );
}

export default function CompleteFabricRollForm({
  formData,
  setFormData,
  item,
}) {
  // Đơn vị in trên tem chứng từ (mặc định nhận diện từ DVT; cho phép bấm chuyển 1 chạm)
  const [docUnit, setDocUnit] = useState(() => detectUnitFromDvt(item?.DVT));
  // Đơn vị người kiểm đang nhập số lượng thực tế (mặc định Mét khi kiểm trên máy đo mét)
  const [actualInputUnit, setActualInputUnit] = useState("meter");
  // Giá trị chuỗi người dùng đang gõ ở ô SL thực tế (theo actualInputUnit)
  const [actualInputText, setActualInputText] = useState(() =>
    formData?.SoLuongThucTe != null && String(formData.SoLuongThucTe) !== ""
      ? String(formData.SoLuongThucTe)
      : "",
  );
  // Cho phép người kiểm ghi đè Đạt / Không đạt thủ công giống Desktop (frmXongCay)
  const [manualResult, setManualResult] = useState(null);
  const lastAutoScoreRef = useRef(undefined);

  useEffect(() => {
    setDocUnit(detectUnitFromDvt(item?.DVT));
    setActualInputUnit("meter");
    setActualInputText(
      formData?.SoLuongThucTe != null && String(formData.SoLuongThucTe) !== ""
        ? String(formData.SoLuongThucTe)
        : "",
    );
    setManualResult(null);
    lastAutoScoreRef.current = undefined;
    // Chỉ reset khi đổi cây vải (CTId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.CTId]);

  const updateForm = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  // Quy đổi Số lượng chứng từ sang cả Mét và Yard
  const docQtyRaw = useMemo(() => {
    const num = Number(item?.SoLuongChungTu);
    return item?.SoLuongChungTu != null && Number.isFinite(num) && num > 0
      ? num
      : null;
  }, [item?.SoLuongChungTu]);

  const docQtyMeters = useMemo(() => {
    if (docQtyRaw === null) return null;
    return docUnit === "yard"
      ? round2(docQtyRaw * YARD_TO_METER)
      : round2(docQtyRaw);
  }, [docQtyRaw, docUnit]);

  const docQtyYards = useMemo(() => {
    if (docQtyRaw === null) return null;
    return docUnit === "yard"
      ? round2(docQtyRaw)
      : round2(docQtyRaw / YARD_TO_METER);
  }, [docQtyRaw, docUnit]);

  // Quy đổi Số lượng thực tế đang nhập sang Mét (chuẩn lưu DB & công thức kiểm vải) và Yard
  const actualQtyMeters = useMemo(() => {
    if (actualInputText === "" || actualInputText == null) return null;
    const parsed = Number(String(actualInputText).replace(",", "."));
    if (!Number.isFinite(parsed) || parsed <= 0) return null;
    return actualInputUnit === "yard"
      ? round2(parsed * YARD_TO_METER)
      : round2(parsed);
  }, [actualInputText, actualInputUnit]);

  const actualQtyYards = useMemo(() => {
    if (actualInputText === "" || actualInputText == null) return null;
    const parsed = Number(String(actualInputText).replace(",", "."));
    if (!Number.isFinite(parsed) || parsed <= 0) return null;
    return actualInputUnit === "yard"
      ? round2(parsed)
      : round2(parsed / YARD_TO_METER);
  }, [actualInputText, actualInputUnit]);

  // Chênh lệch (Thực tế - Chứng từ) tính cùng đơn vị Mét và Yard
  const diffMeters =
    actualQtyMeters !== null && docQtyMeters !== null
      ? round2(actualQtyMeters - docQtyMeters)
      : null;

  const handleActualInputChange = (raw) => {
    const cleaned = String(raw).replace(",", ".");
    setActualInputText(cleaned);

    if (cleaned === "") {
      updateForm("SoLuongThucTe", "");
      return;
    }
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed >= 0) {
      const metersValue =
        actualInputUnit === "yard" ? round2(parsed * YARD_TO_METER) : parsed;
      updateForm("SoLuongThucTe", metersValue);
    }
  };

  const handleSwitchActualUnit = (nextUnit) => {
    if (nextUnit === actualInputUnit) return;
    if (actualInputText !== "") {
      const parsed = Number(String(actualInputText).replace(",", "."));
      if (Number.isFinite(parsed) && parsed > 0) {
        const converted =
          nextUnit === "yard"
            ? round2(parsed / YARD_TO_METER)
            : round2(parsed * YARD_TO_METER);
        setActualInputText(String(converted));
      }
    }
    setActualInputUnit(nextUnit);
  };

  const handleFillActualFromDoc = () => {
    if (docQtyMeters === null || docQtyYards === null) return;
    const nextVal = actualInputUnit === "yard" ? docQtyYards : docQtyMeters;
    setActualInputText(String(nextVal));
    updateForm("SoLuongThucTe", docQtyMeters);
  };

  // 1. Lấy khổ vải thực tế nhỏ nhất (cm)
  const minWidth = useMemo(
    () => getMinWidth(item?.KhoVaiThucTe),
    [item?.KhoVaiThucTe],
  );

  const labelWidthCm = useMemo(
    () => getMinWidth(item?.KhoVaiTenTem),
    [item?.KhoVaiTenTem],
  );

  // 2. Tính điểm trung bình (đồng bộ công thức Desktop frmXongCay.cs & Biểu mẫu 4 điểm)
  const tongDiem = Number(item?.TongDiem ?? 0) || 0;

  const diemTrungBinh = useMemo(() => {
    if (tongDiem === 0) {
      return 0;
    }

    if (
      minWidth === null ||
      actualQtyMeters === null ||
      actualQtyMeters <= 0
    ) {
      return null;
    }

    return round2(
      (tongDiem * 36 * 100) /
        ((actualQtyMeters / YARD_TO_METER) * (minWidth / 2.54)),
    );
  }, [tongDiem, actualQtyMeters, minWidth]);

  // 3. Tự động xác định kết quả kiểm ĐỒNG BỘ 100% với Desktop & Báo cáo:
  //    Điểm TB <= 25 => ĐẠT (true); Điểm TB > 25 => KHÔNG ĐẠT (false).
  const autoKetQuaKiem = useMemo(() => {
    if (diemTrungBinh === null) return null;
    return diemTrungBinh <= 25;
  }, [diemTrungBinh]);

  // Khi điểm TB thay đổi do nhập lại số lượng thực tế -> reset override nếu trước đó chưa cố tình đổi
  useEffect(() => {
    if (lastAutoScoreRef.current !== diemTrungBinh) {
      lastAutoScoreRef.current = diemTrungBinh;
      setManualResult(null);
    }
  }, [diemTrungBinh]);

  const ketQuaKiem =
    manualResult !== null
      ? manualResult
      : autoKetQuaKiem !== null
        ? autoKetQuaKiem
        : true;

  // Lưu ý tham khảo (không ép Fail tự động để tránh mọi cây đều Không đạt)
  const advisoryWarnings = useMemo(() => {
    const list = [];
    if (tongDiem > 0 && minWidth === null) {
      list.push(
        "Chưa đo khổ vải thực tế nên chưa tính được Điểm TB — vui lòng bấm 'Đo khổ' trước.",
      );
    }
    if (diffMeters !== null && diffMeters < 0) {
      list.push(
        `Thực tế thiếu ${formatNum(Math.abs(diffMeters))} m so với chứng từ.`,
      );
    }
    if (minWidth !== null && labelWidthCm !== null) {
      const group = String(item?.NhomKhachHang ?? item?.nhomKhachHang ?? "")
        .trim()
        .toUpperCase();
      const allowedMin =
        group === "DECATHLON" ? labelWidthCm : labelWidthCm - 2;
      if (minWidth < allowedMin) {
        list.push(
          `Khổ thực tế (${minWidth} cm) nhỏ hơn chuẩn (${allowedMin} cm).`,
        );
      }
    }
    if (diemTrungBinh !== null && diemTrungBinh > 25 && ketQuaKiem === true) {
      list.push(
        `Điểm TB = ${diemTrungBinh.toFixed(2)} (> 25) nhưng bạn đang chọn ĐẠT.`,
      );
    }
    return list;
  }, [
    tongDiem,
    minWidth,
    diffMeters,
    labelWidthCm,
    item?.NhomKhachHang,
    item?.nhomKhachHang,
    diemTrungBinh,
    ketQuaKiem,
  ]);

  // 4. Tự động xác định kết quả độ ẩm (đồng bộ Desktop: <= 5 là Đạt)
  const hasDoAm =
    formData?.DoAm !== "" &&
    formData?.DoAm !== null &&
    formData?.DoAm !== undefined;

  const ketQuaDoAm = useMemo(() => {
    if (!hasDoAm) return false;
    const moisture = Number(formData.DoAm);
    return Number.isFinite(moisture) && moisture >= 0 && moisture <= 5;
  }, [hasDoAm, formData?.DoAm]);

  // 5. Đồng bộ kết quả tính toán vào formData
  useEffect(() => {
    setFormData((prev) => {
      const nextScore = diemTrungBinh === null ? 0 : diemTrungBinh;
      if (
        prev.DiemTrungBinh === nextScore &&
        prev.KetQuaKiem === ketQuaKiem &&
        prev.KetQuaDoAm === ketQuaDoAm
      ) {
        return prev;
      }

      return {
        ...prev,
        DiemTrungBinh: nextScore,
        KetQuaKiem: ketQuaKiem,
        KetQuaDoAm: ketQuaDoAm,
      };
    });
  }, [diemTrungBinh, ketQuaKiem, ketQuaDoAm, setFormData]);

  return (
    <div className="space-y-3 py-0.5">
      {/* 1. KẾT QUẢ KIỂM (ĐỒNG BỘ DESKTOP: ĐIỂM TB <= 25 ĐẠT, CHO CHỌN TAY KHI CẦN) */}
      <section className={`${sectionClass} space-y-2.5`}>
        <div className="flex items-center justify-between gap-2">
          <p className="m-0 flex items-center gap-1.5 text-[13px] font-bold text-egmf-ink">
            <ClipboardCheck size={16} className="text-egmf-primary" />
            Kết quả kiểm cây
          </p>
          <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200">
            Chuẩn 4 điểm: ≤ 25 Đạt
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setManualResult(true)}
            className={`flex min-h-11 touch-manipulation items-center justify-center gap-1.5 rounded-xl border-2 px-3 text-sm font-extrabold transition active:scale-[0.98] ${
              ketQuaKiem === true
                ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
            }`}
          >
            <CheckCircle2 size={17} />
            <span>ĐẠT</span>
          </button>

          <button
            type="button"
            onClick={() => setManualResult(false)}
            className={`flex min-h-11 touch-manipulation items-center justify-center gap-1.5 rounded-xl border-2 px-3 text-sm font-extrabold transition active:scale-[0.98] ${
              ketQuaKiem === false
                ? "border-rose-600 bg-rose-600 text-white shadow-xs"
                : "border-slate-200 bg-white text-slate-600 hover:border-rose-300"
            }`}
          >
            <XCircle size={17} />
            <span>KHÔNG ĐẠT</span>
          </button>
        </div>

        {/* Tóm tắt điểm TB & Tổng điểm */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-egmf-primary-border-soft bg-egmf-primary-tint px-3 py-2">
            <span className="block text-[11px] font-bold text-slate-500">
              Điểm trung bình / 100Y²
            </span>
            <span
              className={`mt-0.5 block text-lg font-black tabular-nums ${
                diemTrungBinh !== null && diemTrungBinh > 25
                  ? "text-rose-600"
                  : "text-egmf-primary"
              }`}
            >
              {diemTrungBinh === null ? "Chưa đủ số đo" : diemTrungBinh.toFixed(2)}
            </span>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <span className="block text-[11px] font-bold text-slate-500">
              Tổng điểm lỗi
            </span>
            <span className="mt-0.5 block text-lg font-black tabular-nums text-slate-900">
              {tongDiem} điểm
            </span>
          </div>
        </div>

        {advisoryWarnings.length > 0 && (
          <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[12px] font-semibold text-amber-800">
            {advisoryWarnings.map((msg, idx) => (
              <div key={idx} className="flex items-start gap-1.5">
                <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600" />
                <span>{msg}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. SỐ LƯỢNG & QUY ĐỔI YARD ⇄ MÉT */}
      <section className={`${sectionClass} space-y-2.5`} aria-label="Số lượng và quy đổi Yard Mét">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[13px] font-bold text-egmf-ink">
            <ArrowLeftRight size={16} className="text-egmf-primary" />
            <span>Số lượng &amp; Quy đổi Yard ⇄ Mét</span>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            1 yd = 0.9144 m
          </span>
        </div>

        {/* Số lượng chứng từ (trên tem) */}
        <div className="rounded-xl border border-slate-200 bg-white p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-bold text-slate-600">
              SL chứng từ (trên tem)
            </span>
            <UnitSwitch value={docUnit} onChange={setDocUnit} size="xs" />
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-base font-black tabular-nums text-slate-900">
                {docQtyRaw !== null
                  ? `${formatNum(docQtyRaw)} ${docUnit === "yard" ? "yd" : "m"}`
                  : "—"}
              </span>
              {docQtyRaw !== null && (
                <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-extrabold tabular-nums text-blue-700">
                  ≈{" "}
                  {docUnit === "yard"
                    ? `${formatNum(docQtyMeters)} m`
                    : `${formatNum(docQtyYards)} yd`}
                </span>
              )}
            </div>

            {docQtyMeters !== null && (
              <button
                type="button"
                onClick={handleFillActualFromDoc}
                className="rounded-lg border border-egmf-primary-border bg-egmf-primary-tint px-2.5 py-1 text-[11px] font-extrabold text-egmf-primary transition hover:bg-egmf-primary hover:text-white active:scale-95"
              >
                Lấy = SL thực tế
              </button>
            )}
          </div>
        </div>

        {/* Số lượng thực tế kiểm */}
        <Field
          label={`Số lượng thực tế (${actualInputUnit === "yard" ? "Yard" : "Mét"})`}
          htmlFor="soLuongThucTe"
          rightSlot={
            <UnitSwitch
              value={actualInputUnit}
              onChange={handleSwitchActualUnit}
              size="xs"
            />
          }
        >
          <input
            id="soLuongThucTe"
            type="text"
            inputMode="decimal"
            placeholder={
              actualInputUnit === "yard"
                ? "Nhập số lượng thực tế (yard)..."
                : "Nhập số lượng thực tế (mét)..."
            }
            className={inputClass}
            value={actualInputText}
            onChange={(e) => handleActualInputChange(e.target.value)}
          />
          {actualQtyMeters !== null && (
            <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5 px-0.5 text-[12px]">
              <span className="font-bold tabular-nums text-egmf-primary">
                {actualInputUnit === "yard"
                  ? `Quy đổi lưu: ${formatNum(actualQtyMeters)} m`
                  : `Quy đổi: ${formatNum(actualQtyYards)} yd`}
              </span>
              {diffMeters !== null && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                    diffMeters >= 0
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  Chênh: {diffMeters > 0 ? "+" : ""}
                  {formatNum(diffMeters)} m
                </span>
              )}
            </div>
          )}
        </Field>
      </section>

      {/* 3. BÙ LỖI & TRỌNG LƯỢNG & ĐỘ ẨM */}
      <section className={`${sectionClass} space-y-2.5`}>
        <div className="flex items-center gap-1.5 text-[13px] font-bold text-egmf-ink">
          <FileText size={16} className="text-egmf-primary" />
          <span>Bù lỗi, Độ ẩm &amp; Trọng lượng</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Field
            label="Bù lỗi"
            htmlFor="buLoi"
            rightSlot={
              <PlusCircle size={13} className="shrink-0 text-egmf-primary" />
            }
          >
            <input
              id="buLoi"
              type="text"
              inputMode="decimal"
              placeholder="VD: 0.5"
              className={inputClass}
              value={formData?.BuLoi ?? ""}
              onChange={(e) =>
                updateForm("BuLoi", String(e.target.value).replace(",", "."))
              }
            />
          </Field>

          <Field
            label="Trọng lượng vải"
            htmlFor="trongLuongVai"
            rightSlot={
              <Weight size={13} className="shrink-0 text-slate-400" />
            }
          >
            <input
              id="trongLuongVai"
              type="text"
              placeholder="VD: 180 GSM"
              className={inputClass}
              value={formData?.TrongLuongVai ?? ""}
              onChange={(e) => updateForm("TrongLuongVai", e.target.value)}
            />
          </Field>
        </div>

        <Field
          label="Độ ẩm (≤ 5% là Đạt)"
          htmlFor="doAm"
          rightSlot={
            hasDoAm ? (
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                  ketQuaDoAm
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-rose-100 text-rose-700"
                }`}
              >
                {ketQuaDoAm ? "Độ ẩm Đạt" : "Độ ẩm K.Đạt"}
              </span>
            ) : (
              <Droplets size={14} className="text-sky-500" />
            )
          }
        >
          <input
            id="doAm"
            type="text"
            inputMode="decimal"
            placeholder="Nhập độ ẩm (tùy chọn)..."
            className={inputClass}
            value={formData?.DoAm ?? ""}
            onChange={(e) =>
              updateForm("DoAm", String(e.target.value).replace(",", "."))
            }
          />
        </Field>
      </section>

      {/* 4. KHỔ VẢI */}
      <section className={sectionClass}>
        <div className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-egmf-ink">
          <Ruler size={16} className="text-egmf-primary" />
          <span>Thông số khổ vải</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Khổ thực tế" htmlFor="khoVaiThucTe">
            <input
              id="khoVaiThucTe"
              type="text"
              readOnly
              value={item?.KhoVaiThucTe || "Chưa đo"}
              className={`${inputClass} ${readonlyClass} font-bold ${
                item?.KhoVaiThucTe ? "text-egmf-primary" : "text-amber-600"
              }`}
            />
          </Field>

          <Field label="Khổ chứng từ" htmlFor="khoVaiTenTem">
            <input
              id="khoVaiTenTem"
              type="text"
              readOnly
              value={item?.KhoVaiTenTem || "—"}
              className={`${inputClass} ${readonlyClass}`}
            />
          </Field>
        </div>
      </section>

      {/* 5. GHI CHÚ */}
      <section className={sectionClass}>
        <div className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-egmf-ink">
          <MessageSquareText size={16} className="text-egmf-primary" />
          <span>Ghi chú</span>
        </div>

        <textarea
          id="ghiChu"
          rows={2}
          placeholder="Nhập ghi chú..."
          value={formData?.GhiChu ?? ""}
          onChange={(e) => updateForm("GhiChu", e.target.value)}
          className="w-full resize-y rounded-lg border border-egmf-border bg-white p-2.5 text-[14px] font-medium text-egmf-ink outline-none transition placeholder:font-normal placeholder:text-egmf-placeholder focus:border-egmf-primary focus:ring-4 focus:ring-egmf-primary/10"
        />
      </section>
    </div>
  );
}
