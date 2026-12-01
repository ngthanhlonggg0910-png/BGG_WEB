export function getThongSoBySize(item) {
  return item?.[`${item.Size}_ThongSo`];
}

export function getQaBySize(item) {
  return (
    item?.GiaTri ??
    item?.[`${item.Size}_qa`] ??
    item?.QaValue ??
    item?.GiaTriQa ??
    item?.GiaTriQA ??
    ""
  );
}

export function formatMeasurement(value, showThreeDecimals = true) {
  if (value === null || value === undefined || value === "") return "—";

  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return value;

  return showThreeDecimals ? numericValue.toFixed(3) : String(numericValue);
}

export function validateQaValue(item) {
  const qa = item?.QaValue;
  return qa == null || String(qa).trim() === "";
}

export function checkVuotDungSai(item) {
  const qaValue = Number(item?.QaValue);
  const thongSo = Number(item?.thongSoChuan);
  const dungSizeAm = Number(item?.DungSizeAm);
  const dungSizeDuong = Number(item?.DungSizeDuong);

  if (
    !Number.isFinite(qaValue) ||
    !Number.isFinite(thongSo) ||
    !Number.isFinite(dungSizeAm) ||
    !Number.isFinite(dungSizeDuong)
  ) {
    return false;
  }

  const canDuoi = thongSo - dungSizeAm;
  const canTren = thongSo + dungSizeDuong;

  return qaValue < canDuoi || qaValue > canTren;
}
