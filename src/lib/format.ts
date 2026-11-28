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

export function formatLongDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const name = MONTHS[(month ?? 1) - 1] ?? "";
  return `${day} ${name} ${year}`;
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

export function comparedWithStarlink(count: number, starlink = 11_200): string {
  if (count <= 0) return "nothing drawn";
  const ratio = count / starlink;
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

export function formatMinutes(seconds: number): string {
  return `${(seconds / 60).toFixed(1)} min`;
}
