import { SHELLS, type Shell } from "../data/shells";
import { meanMotionRadPerSec } from "./orbit";

/** Fixed seed so a density change does not reshuffle satellites that were already drawn. */
export const DISTRIBUTION_SEED = 20_261_125;

export interface ConstellationBuffers {
  count: number;
  shellCounts: number[];
  altitudeKm: Float32Array;
  inclinationRad: Float32Array;
  raanRad: Float32Array;
  meanAnomalyRad: Float32Array;
  meanMotion: Float32Array;
  shellIndex: Float32Array;
}

export function allocateCounts(total: number, bins: number): number[] {
  if (bins <= 0) return [];
  const safe = Math.max(0, Math.floor(total));
  const base = Math.floor(safe / bins);
  const remainder = safe % bins;
  return Array.from({ length: bins }, (_, index) => base + (index < remainder ? 1 : 0));
}

function hashUnit(shell: number, index: number, channel: number, seed: number): number {
  let h =
    (Math.imul(shell + 1, 0x9e3779b1) ^
      Math.imul(index + 1, 0x85ebca6b) ^
      Math.imul(channel + 1, 0xc2b2ae35) ^
      seed) >>>
    0;
  h = (h + 0x6d2b79f5) | 0;
  let t = Math.imul(h ^ (h >>> 15), 1 | h);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/**
 * Even split across the nominal shells. Within a shell, altitude is uniform across the
 * reported band and inclination is uniform across the reported range (a point value if
 * the grant lists one). RAAN and mean anomaly are hashed, not a published Walker design.
 * Satellite (shell, local index) stays put when the total count grows.
 */
export function fillElements(
  count: number,
  seed = DISTRIBUTION_SEED,
  shells: readonly Shell[] = SHELLS,
): ConstellationBuffers {
  const shellCounts = allocateCounts(count, shells.length);
  const total = shellCounts.reduce((sum, value) => sum + value, 0);
  const altitudeKm = new Float32Array(total);
  const inclinationRad = new Float32Array(total);
  const raanRad = new Float32Array(total);
  const meanAnomalyRad = new Float32Array(total);
  const meanMotion = new Float32Array(total);
  const shellIndex = new Float32Array(total);
  const deg = Math.PI / 180;
  let cursor = 0;

  for (let shellId = 0; shellId < shells.length; shellId += 1) {
    const shell = shells[shellId];
    const n = shellCounts[shellId] ?? 0;
    const altSpan = shell.altMaxKm - shell.altMinKm;
    const incSpan = (shell.incMaxDeg - shell.incMinDeg) * deg;
    const incBase = shell.incMinDeg * deg;
    for (let local = 0; local < n; local += 1) {
      const alt = shell.altMinKm + hashUnit(shellId, local, 0, seed) * altSpan;
      altitudeKm[cursor] = alt;
      inclinationRad[cursor] = incBase + hashUnit(shellId, local, 1, seed) * incSpan;
      raanRad[cursor] = hashUnit(shellId, local, 2, seed) * Math.PI * 2;
      meanAnomalyRad[cursor] = hashUnit(shellId, local, 3, seed) * Math.PI * 2;
      meanMotion[cursor] = meanMotionRadPerSec(alt);
      shellIndex[cursor] = shellId;
      cursor += 1;
    }
  }

  return {
    count: total,
    shellCounts,
    altitudeKm,
    inclinationRad,
    raanRad,
    meanAnomalyRad,
    meanMotion,
    shellIndex,
  };
}
