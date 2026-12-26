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

function round3(value) {
  return Math.round((Number(value) + Number.EPSILON) * 1000) / 1000;
}

function extractBuLoiAddon(storedBuLoi, soLuongChungTu) {
  if (storedBuLoi === null || storedBuLoi === undefined || String(storedBuLoi).trim() === "") {
    return "";
  }
  const stored = Number(storedBuLoi);
  if (!Number.isFinite(stored) || stored < 0) return "";
  const docQty = Number(soLuongChungTu);
  if (Number.isFinite(docQty) && docQty > 0 && stored >= docQty) {
    return String(round3(stored - docQty));
  }
  return String(round3(stored));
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

function parseWeightParts(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return ["", "", ""];
  const segments = text.split("/").map((seg) =>
    seg
      .replace(/gsm/gi, "")
      .replace(/g\/m2/gi, "")
      .replace(/,/g, ".")
      .replace(/[^0-9.]/g, "")
      .trim(),
  );
  return [segments[0] ?? "", segments[1] ?? "", segments[2] ?? ""];
}

function joinWeightParts(parts) {
  const cleaned = parts.map((p) => String(p ?? "").trim());
  if (cleaned.every((p) => p === "")) return "";
  // Nếu cả 3 ô hoặc có ô ở giữa/cuối thì giữ đúng cấu trúc a/b/c; nếu chỉ có các ô đầu liên tiếp thì bỏ phần rỗng phía sau
  let lastNonEmpty = -1;
  for (let i = cleaned.length - 1; i >= 0; i--) {
    if (cleaned[i] !== "") {
      lastNonEmpty = i;
      break;
    }
  }
  return cleaned.slice(0, lastNonEmpty + 1).join("/");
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
  // Trọng lượng vải 3 vị trí (dạng 123/123/123)
  const [weightParts, setWeightParts] = useState(() =>
    parseWeightParts(formData?.TrongLuongVai),
  );
  // Phần bù lỗi người dùng nhập (VD: nhập 3 -> cột BuLoi lưu = SL Chứng từ + 3)
  const [buLoiAddonText, setBuLoiAddonText] = useState(() =>
    extractBuLoiAddon(formData?.BuLoi, item?.SoLuongChungTu),
  );
  const weightInputRefs = [useRef(null), useRef(null), useRef(null)];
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
    setWeightParts(parseWeightParts(formData?.TrongLuongVai));
    setBuLoiAddonText(extractBuLoiAddon(formData?.BuLoi, item?.SoLuongChungTu));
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

  const handleBuLoiAddonChange = (raw) => {
    const cleaned = String(raw ?? "").replace(/,/g, ".");
    if (cleaned !== "" && !/^\d*\.?\d*$/.test(cleaned)) return;
    setBuLoiAddonText(cleaned);

    if (cleaned === "") {
      updateForm("BuLoi", "");
      return;
    }

    const addon = Number(cleaned);
    if (!Number.isFinite(addon) || addon < 0) return;

    const baseDocQty = Number(item?.SoLuongChungTu);
    const totalBuLoi =
      Number.isFinite(baseDocQty) && baseDocQty > 0
        ? round3(baseDocQty + addon)
        : round3(addon);
    updateForm("BuLoi", totalBuLoi);
  };

  const buLoiPreview = useMemo(() => {
    if (buLoiAddonText === "") return null;
    const addon = Number(buLoiAddonText);
    if (!Number.isFinite(addon) || addon < 0) return null;
    const baseDocQty = Number(item?.SoLuongChungTu);
    const hasDoc = Number.isFinite(baseDocQty) && baseDocQty > 0;
    return {
      addon,
      baseDocQty: hasDoc ? round3(baseDocQty) : 0,
      total: hasDoc ? round3(baseDocQty + addon) : round3(addon),
      hasDoc,
    };
  }, [buLoiAddonText, item?.SoLuongChungTu]);

  const handleWeightPartChange = (index, rawValue) => {
    const rawStr = String(rawValue ?? "");
    // Nếu người dùng gõ dấu "/" -> tự nhảy sang ô kế tiếp
    if (rawStr.includes("/") && index < 2) {
      const [beforeSlash, afterSlash] = rawStr.split("/");
      const next = [...weightParts];
      next[index] = beforeSlash.replace(/,/g, ".").replace(/[^0-9.]/g, "");
      if (afterSlash != null && afterSlash.trim() !== "") {
        next[index + 1] = afterSlash.replace(/,/g, ".").replace(/[^0-9.]/g, "");
      }
      setWeightParts(next);
      updateForm("TrongLuongVai", joinWeightParts(next));
      weightInputRefs[index + 1]?.current?.focus();
      return;
    }

    const cleaned = rawStr.replace(/,/g, ".").replace(/[^0-9.]/g, "");
    // Không cho quá 1 dấu chấm thập phân trong 1 ô
    if ((cleaned.match(/\./g) || []).length > 1) return;

    const next = [...weightParts];
    next[index] = cleaned;
    setWeightParts(next);
    updateForm("TrongLuongVai", joinWeightParts(next));
  };

  const handleCopyFirstWeightToAll = () => {
    const first = String(weightParts[0] ?? "").trim();
    if (!first) return;
    const next = [first, first, first];
    setWeightParts(next);
    updateForm("TrongLuongVai", joinWeightParts(next));
  };

  const weightSummary = useMemo(() => {
    const nums = weightParts
      .map((p) => Number(p))
      .filter((n, idx) => weightParts[idx] !== "" && Number.isFinite(n) && n > 0);
    if (nums.length === 0) return null;
    const avg = round2(nums.reduce((s, n) => s + n, 0) / nums.length);
    return {
      formatted: joinWeightParts(weightParts),
      avg,
      count: nums.length,
    };
  }, [weightParts]);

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

      {/* 3. BÙ LỖI & ĐỘ ẨM & TRỌNG LƯỢNG (123/123/123) */}
      <section className={`${sectionClass} space-y-2.5`}>
        <div className="flex items-center gap-1.5 text-[13px] font-bold text-egmf-ink">
          <FileText size={16} className="text-egmf-primary" />
          <span>Bù lỗi, Độ ẩm &amp; Trọng lượng</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Field
            label="Bù lỗi (+ SL chứng từ)"
            htmlFor="buLoi"
            rightSlot={
              <PlusCircle size={13} className="shrink-0 text-egmf-primary" />
            }
          >
            <input
              id="buLoi"
              type="text"
              inputMode="decimal"
              placeholder="VD: 3"
              className={inputClass}
              value={buLoiAddonText}
              onChange={(e) => handleBuLoiAddonChange(e.target.value)}
            />
            {buLoiPreview && (
              <p className="m-0 mt-1 text-[11px] font-bold tabular-nums text-egmf-primary">
                Lưu:{" "}
                <strong className="font-black">
                  {formatNum(buLoiPreview.total)}
                </strong>
                {buLoiPreview.hasDoc
                  ? ` (${formatNum(buLoiPreview.baseDocQty)} + ${formatNum(buLoiPreview.addon)})`
                  : ""}
              </p>
            )}
          </Field>

          <Field
            label="Độ ẩm (≤ 5% Đạt)"
            htmlFor="doAm"
            rightSlot={
              hasDoAm ? (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                    ketQuaDoAm
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {ketQuaDoAm ? "Đạt" : "K.Đạt"}
                </span>
              ) : (
                <Droplets size={13} className="shrink-0 text-sky-500" />
              )
            }
          >
            <input
              id="doAm"
              type="text"
              inputMode="decimal"
              placeholder="VD: 3.5"
              className={inputClass}
              value={formData?.DoAm ?? ""}
              onChange={(e) =>
                updateForm("DoAm", String(e.target.value).replace(",", "."))
              }
            />
          </Field>
        </div>

        {/* Trọng lượng vải 3 vị trí: 123/123/123 */}
        <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="trongLuongVai0"
              className="flex items-center gap-1.5 text-[12px] font-bold text-egmf-ink-secondary"
            >
              <Weight size={14} className="shrink-0 text-egmf-primary" />
              <span>Trọng lượng vải (3 lần cân)</span>
            </label>

            {weightParts[0] && (
              <button
                type="button"
                onClick={handleCopyFirstWeightToAll}
                className="rounded-lg border border-egmf-primary-border bg-egmf-primary-tint px-2 py-0.5 text-[11px] font-extrabold text-egmf-primary transition hover:bg-egmf-primary hover:text-white active:scale-95"
              >
                Điền giống nhau
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {["Đầu", "Giữa", "Cuối"].map((posLabel, idx) => (
              <div key={posLabel} className="flex min-w-0 flex-1 items-center gap-1.5">
                <div className="min-w-0 flex-1">
                  <span className="mb-0.5 block text-center text-[10px] font-bold text-slate-400">
                    {posLabel}
                  </span>
                  <input
                    ref={weightInputRefs[idx]}
                    id={`trongLuongVai${idx}`}
                    type="text"
                    inputMode="decimal"
                    placeholder="123"
                    aria-label={`Trọng lượng vải ${posLabel}`}
                    value={weightParts[idx]}
                    onChange={(e) =>
                      handleWeightPartChange(idx, e.target.value)
                    }
                    className="h-11 w-full rounded-lg border border-egmf-border bg-egmf-surface-subtle px-2 text-center text-[15px] font-extrabold tabular-nums text-egmf-ink outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-egmf-primary focus:bg-white focus:ring-4 focus:ring-egmf-primary/10"
                  />
                </div>
                {idx < 2 && (
                  <span className="mt-4 shrink-0 text-base font-black text-slate-400">
                    /
                  </span>
                )}
              </div>
            ))}
          </div>

          {weightSummary && (
            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5 text-[11px]">
              <span className="font-bold text-slate-500">
                Lưu:{" "}
                <strong className="font-mono text-slate-800">
                  {weightSummary.formatted}
                </strong>
              </span>
              {weightSummary.count > 1 && (
                <span className="rounded-md bg-blue-50 px-1.5 py-0.5 font-extrabold tabular-nums text-blue-700">
                  TB: {formatNum(weightSummary.avg)}
                </span>
              )}
            </div>
          )}
        </div>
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
