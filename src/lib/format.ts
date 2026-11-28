const COUNT = new Intl.NumberFormat("en-US");
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function formatCount(value: number): string {
  return COUNT.format(Math.round(value));
}

export function formatCompact(value: number): string {
  const n = Math.round(value);
  if (n >= 1_000_000 && n % 1_000_000 === 0) return `${n / 1_000_000}M`;
  if (n >= 10_000 && n % 1_000 === 0) return `${n / 1_000}k`;
  return formatCount(n);
}

export type UiLocale = "en" | "zh-Hans";

export function formatLongDate(isoDate: string, locale: UiLocale = "en"): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (locale === "zh-Hans") return `${year}年${month}月${day}日`;
  const name = MONTHS[(month ?? 1) - 1] ?? "";
  return `${day} ${name} ${year}`;
}

export function densityLabel(count: number, locale: UiLocale = "en"): string {
  if (locale === "zh-Hans") {
    if (count === 10_000) return "1万";
    if (count === 100_000) return "10万";
    if (count === 1_000_000) return "100万";
  }
  return formatCompact(count);
}

export function formatTimes(numerator: number, denominator: number): string {
  if (!(denominator > 0) || !(numerator >= 0)) return "—";
  const ratio = numerator / denominator;
  if (ratio < 0.1) {
    const inverse = denominator / Math.max(numerator, Number.EPSILON);
    return `1/${formatCount(Math.round(inverse))}`;
  }
  if (ratio < 10) return `${ratio.toFixed(1)}×`;
  return `${Math.round(ratio)}×`;
}

export function comparedWithStarlink(count: number, starlink = 11_200, locale: UiLocale = "en"): string {
  if (count <= 0) return locale === "zh-Hans" ? "没有绘制任何卫星" : "nothing drawn";
  const ratio = count / starlink;
  if (locale === "zh-Hans") {
    if (ratio < 0.1) return `约为所报道 Starlink 快照的 ${formatTimes(count, starlink)}`;
    const figure = ratio >= 10 ? String(Math.round(ratio)) : ratio >= 1 ? ratio.toFixed(1) : ratio.toFixed(2);
    return `约为所报道 Starlink 快照的 ${figure} 倍`;
  }
  if (ratio >= 1) return `about ${formatTimes(count, starlink)} the reported Starlink snapshot`;
  if (starlink / count >= 10) {
    return `about ${formatTimes(count, starlink)} of the reported Starlink snapshot`;
  }
  return `about ${ratio.toFixed(2)}× the reported Starlink snapshot`;
}

export function linearShare(value: number, max: number): number {
  if (!(max > 0)) return 0;
  return Math.min(1, Math.max(0, value / max));
}

export function logShare(value: number, max: number): number {
  if (!(value > 1) || !(max > 1)) return 0;
  return Math.min(1, Math.log10(value) / Math.log10(max));
}

export function formatMinutes(seconds: number, locale: UiLocale = "en"): string {
  const value = (seconds / 60).toFixed(1);
  return locale === "zh-Hans" ? `${value} 分钟` : `${value} min`;
}
