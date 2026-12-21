// JS: format tanggal dalam WIB (fungsi murni)
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function format_updated(ms, offset_hours = 7, label = "WIB") {
  if (!Number.isFinite(ms)) return null;
  const d = new Date(ms + offset_hours * 3600000);
  if (Number.isNaN(d.getTime())) return null;
  const p2 = (n) => String(n).padStart(2, "0");
  return `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())} ${label}`;
}
