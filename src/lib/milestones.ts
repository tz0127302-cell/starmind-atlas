export const AUTHORIZED_TOTAL = 1_000_000;

export interface Milestone {
  id: "first" | "ten" | "half" | "full";
  date: string;
  short: string;
  count: number;
  fractionLabel: string;
  requirement: string;
}

export const MILESTONES: readonly Milestone[] = [
  {
    id: "first",
    date: "2033-11-25",
    short: "First satellite",
    count: 1,
    fractionLabel: "1",
    requirement:
      "Deploy one authorized space station, place it into its assigned orbit, and operate it under the authorization, no later than 25 November 2033.",
  },
  {
    id: "ten",
    date: "2035-11-25",
    short: "10 percent",
    count: 100_000,
    fractionLabel: "10%",
    requirement:
      "Deploy and operate 10% of the maximum authorized number by 25 November 2035. Ten percent of 1,000,000 is 100,000 — that product is arithmetic, not a separate figure in the order.",
  },
  {
    id: "half",
    date: "2038-11-25",
    short: "50 percent",
    count: 500_000,
    fractionLabel: "50%",
    requirement:
      "Deploy and operate 50% of the maximum authorized number by 25 November 2038. Half of 1,000,000 is 500,000.",
  },
  {
    id: "full",
    date: "2040-11-25",
    short: "Complete",
    count: 1_000_000,
    fractionLabel: "100%",
    requirement:
      "Launch the remaining stations, place them in their assigned orbits, and operate them by 25 November 2040.",
  },
];

export const TRACK_START = "2026-11-25";
export const TRACK_END = "2040-11-25";

/** Midpoint of the quarter, used only to place a marker. Not a published launch day. */
export const REPORTED_AIM = {
  id: "aim-2027",
  label: "Q3 2027",
  markerDate: "2027-08-15",
  detail:
    "Spaceflight Now reported that Elon Musk, at a Baron Capital talk, anticipated a first launch in the third quarter of 2027, with volume ramping in 2028 and 2029. The dot is centered in that quarter so it has a place on the line. It is not a license date.",
} as const;

/**
 * Rounded snapshot, not a live census.
 * Spaceflight Now, 26 November 2026, citing Jonathan McDowell: "nearly 11,200".
 * BBC the same week: "more than 10,000".
 */
export const STARLINK_SNAPSHOT = {
  count: 11_200,
  qualifier: "nearly",
  asOf: "2026-11-26",
} as const;

const MS_PER_DAY = 86_400_000;

export function utcDayNumber(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  return Math.floor(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1) / MS_PER_DAY);
}

export function daysBetween(fromIso: string, toIso: string): number {
  return utcDayNumber(toIso) - utcDayNumber(fromIso);
}

export function trackFraction(isoDate: string, start = TRACK_START, end = TRACK_END): number {
  const span = daysBetween(start, end);
  if (span === 0) return 0;
  return daysBetween(start, isoDate) / span;
}

export function nextMilestone(todayIso: string, milestones: readonly Milestone[] = MILESTONES): Milestone | null {
  return milestones.find((milestone) => milestone.date >= todayIso) ?? null;
}

export function milestoneById(id: string | null): Milestone | null {
  return MILESTONES.find((milestone) => milestone.id === id) ?? null;
}

export function todayIso(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function percentCount(percent: number, total = AUTHORIZED_TOTAL): number {
  return Math.round((total * percent) / 100);
}
