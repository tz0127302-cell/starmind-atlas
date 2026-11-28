import { describe, expect, it } from "vitest";
import { SHELLS, maskForFamily, shellEnabled } from "../data/shells";
import { allocateCounts, fillElements } from "./constellation";

describe("shell allocation", () => {
  it("splits a million with the remainder on the lower shells", () => {
    const counts = allocateCounts(1_000_000, 6);
    expect(counts.reduce((sum, value) => sum + value, 0)).toBe(1_000_000);
    expect(counts).toEqual([166_667, 166_667, 166_667, 166_667, 166_666, 166_666]);
  });

  it("puts a single satellite on the first shell", () => {
    expect(allocateCounts(1, 6)).toEqual([1, 0, 0, 0, 0, 0]);
  });

  it("returns zeros for an empty draw", () => {
    expect(allocateCounts(0, 6)).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

describe("schematic elements", () => {
  it("stays inside each reported band and is stable when the sample grows", () => {
    const small = fillElements(12, 20261125, SHELLS);
    const large = fillElements(60, 20261125, SHELLS);
    expect(small.shellCounts).toEqual([2, 2, 2, 2, 2, 2]);
    expect(small.altitudeKm[0]).toBe(large.altitudeKm[0]);
    expect(small.raanRad[1]).toBe(large.raanRad[1]);
    expect(small.meanAnomalyRad[0]).toBe(large.meanAnomalyRad[0]);

    let cursor = 0;
    SHELLS.forEach((shell, shellId) => {
      const n = small.shellCounts[shellId] ?? 0;
      for (let i = 0; i < n; i += 1) {
        expect(small.altitudeKm[cursor]).toBeGreaterThanOrEqual(shell.altMinKm);
        expect(small.altitudeKm[cursor]).toBeLessThanOrEqual(shell.altMaxKm);
        const inc = (small.inclinationRad[cursor] * 180) / Math.PI;
        expect(inc).toBeGreaterThanOrEqual(shell.incMinDeg - 1e-4);
        expect(inc).toBeLessThanOrEqual(shell.incMaxDeg + 1e-4);
        expect(small.shellIndex[cursor]).toBe(shellId);
        expect(small.meanMotion[cursor]).toBeGreaterThan(0);
        cursor += 1;
      }
    });
  });

  it("repeats exactly for the same seed", () => {
    const a = fillElements(30, 7);
    const b = fillElements(30, 7);
    expect(Array.from(a.altitudeKm)).toEqual(Array.from(b.altitudeKm));
    expect(Array.from(a.raanRad)).toEqual(Array.from(b.raanRad));
  });
});

describe("shell masks", () => {
  it("selects families without dropping a shell of that family", () => {
    for (const family of ["all", "low", "sso"] as const) {
      const mask = maskForFamily(family);
      SHELLS.forEach((shell, index) => {
        const enabled = shellEnabled(mask, index);
        expect(enabled).toBe(family === "all" || shell.family === family);
      });
    }
  });
});
