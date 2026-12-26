/**
 * Trích xuất tên lỗi tiếng Việt sạch để hiển thị trên giao diện chọn lỗi.
 * VD: "Misdraw/Mispick (Lỗi sợi)\r\n" -> "Lỗi sợi"
 *     "Stain, Dirt, Oil (Vết bẩn, bẩn dầu)" -> "Vết bẩn, bẩn dầu"
 *     "Chấm bẩn" -> "Chấm bẩn"
 */
export function getVietnameseDefectName(rawName, fallback = "") {
  const cleaned = String(rawName ?? "")
    .replace(/\r\n|\r|\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return String(fallback ?? "").trim();

  // Trường hợp phổ biến trong Lib_DSLoi_KiemVai: "English name (Tên tiếng Việt)"
  const parenMatch = cleaned.match(/\(([^()]+)\)\s*$/);
  if (parenMatch && parenMatch[1]) {
    const inside = parenMatch[1].trim();
    const before = cleaned.slice(0, parenMatch.index).trim();
    // Nếu phần trong ngoặc có ký tự tiếng Việt hoặc phần ngoài là tiếng Anh không dấu
    const hasViInside = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
      inside,
    );
    const hasViBefore = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
      before,
    );
    if (inside && (hasViInside || !hasViBefore)) {
      return inside;
    }
    if (before && hasViBefore && !hasViInside) {
      return before;
    }
  }

  return cleaned;
}
