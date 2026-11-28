export type ShellFamily = "low" | "sso";

export interface Shell {
  id: string;
  altMinKm: number;
  altMaxKm: number;
  incMinDeg: number;
  incMaxDeg: number;
  family: ShellFamily;
  color: string;
  label: string;
  inclination: string;
}

/**
 * Nominal operational bands printed on the 25 November 2026 grant stamp.
 * The same stamp also describes shells spanning 50 km from 500 to 1,002 km.
 * These six rows are the narrower nominal bands. Plane counts are not part of this list.
 */
export const SHELLS: readonly Shell[] = [
  {
    id: "low-550",
    altMinKm: 550,
    altMaxKm: 568,
    incMinDeg: 26,
    incMaxDeg: 32,
    family: "low",
    color: "#f2c14e",
    label: "550–568 km",
    inclination: "26–32°",
  },
  {
    id: "sso-565",
    altMinKm: 565,
    altMaxKm: 585,
    incMinDeg: 97.7,
    incMaxDeg: 97.7,
    family: "sso",
    color: "#5fd0e0",
    label: "565–585 km",
    inclination: "97.7°",
  },
  {
    id: "low-686",
    altMinKm: 686,
    altMaxKm: 718,
    incMinDeg: 30,
    incMaxDeg: 30,
    family: "low",
    color: "#ff8a5b",
    label: "686–718 km",
    inclination: "30°",
  },
  {
    id: "sso-707",
    altMinKm: 707,
    altMaxKm: 744,
    incMinDeg: 97.2,
    incMaxDeg: 97.2,
    family: "sso",
    color: "#c6a4ff",
    label: "707–744 km",
    inclination: "97.2°",
  },
  {
    id: "low-946",
    altMinKm: 946,
    altMaxKm: 978,
    incMinDeg: 30,
    incMaxDeg: 30,
    family: "low",
    color: "#9ccc6a",
    label: "946–978 km",
    inclination: "30°",
  },
  {
    id: "sso-967",
    altMinKm: 967,
    altMaxKm: 1002,
    incMinDeg: 99.4,
    incMaxDeg: 99.4,
    family: "sso",
    color: "#f4f0e6",
    label: "967–1,002 km",
    inclination: "99.4°",
  },
];

export const GRANT_ALT_MIN_KM = 500;
export const GRANT_ALT_MAX_KM = 1002;

export const RING_PLANES = 6;

export function maskForFamily(family: "all" | ShellFamily, shells: readonly Shell[] = SHELLS): number {
  if (family === "all") return (1 << shells.length) - 1;
  return shells.reduce((mask, shell, index) => (shell.family === family ? mask | (1 << index) : mask), 0);
}

export function toggleShell(mask: number, index: number): number {
  return mask ^ (1 << index);
}

export function shellEnabled(mask: number, index: number): boolean {
  return (mask & (1 << index)) !== 0;
}

export function hexToLinearRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  const channels = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  return channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [
    number,
    number,
    number,
  ];
}
