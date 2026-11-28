import { describe, expect, it } from "vitest";
import { GRANT_ALT_MAX_KM, GRANT_ALT_MIN_KM, SHELLS } from "../data/shells";
import {
  EARTH_RADIUS_KM,
  SIDEREAL_DAY_SECONDS,
  eciKm,
  earthSpinAngle,
  meanMotionRadPerSec,
  orbitalPeriodSeconds,
  scenePosition,
  sceneRadius,
} from "./orbit";

describe("orbital elements used for the drawing", () => {
  it("places a circular equatorial satellite on the axes", () => {
    const r = EARTH_RADIUS_KM + 550;
    expect(eciKm(550, 0, 0, 0)).toEqual([r, 0, 0]);
    const quarter = eciKm(550, 0, 0, Math.PI / 2);
    expect(quarter[0]).toBeCloseTo(0, 6);
    expect(quarter[1]).toBeCloseTo(r, 6);
    expect(quarter[2]).toBeCloseTo(0, 6);
  });

  it("reaches the pole at 90° inclination and a quarter orbit", () => {
    const r = EARTH_RADIUS_KM + 550;
    const pole = eciKm(550, Math.PI / 2, 0, Math.PI / 2);
    expect(pole[0]).toBeCloseTo(0, 6);
    expect(pole[1]).toBeCloseTo(0, 6);
    expect(pole[2]).toBeCloseTo(r, 4);
  });

  it("matches a 30° ascending pass", () => {
    const positioned = eciKm(550, (30 * Math.PI) / 180, 0, Math.PI / 2);
    const r = EARTH_RADIUS_KM + 550;
    expect(positioned[0]).toBeCloseTo(0, 6);
    expect(positioned[1]).toBeCloseTo(r * Math.cos((30 * Math.PI) / 180), 4);
    expect(positioned[2]).toBeCloseTo(r * Math.sin((30 * Math.PI) / 180), 4);
  });

  it("slows down as altitude increases and stays in the low-Earth period band", () => {
    expect(meanMotionRadPerSec(550)).toBeGreaterThan(meanMotionRadPerSec(1002));
    expect(orbitalPeriodSeconds(550)).toBeCloseTo(5730.13, 1);
    expect(orbitalPeriodSeconds(1002)).toBeCloseTo(6300.53, 1);
    expect(orbitalPeriodSeconds(550) / 60).toBeGreaterThan(90);
    expect(orbitalPeriodSeconds(1002) / 60).toBeLessThan(110);
  });

  it("keeps true scale on the physical radius and exaggeration above the surface only", () => {
    const alt = 550;
    const expected = (EARTH_RADIUS_KM + alt) / EARTH_RADIUS_KM;
    const [x, y, z] = scenePosition(alt, 0, 0, 0, 1);
    expect(Math.hypot(x, y, z)).toBeCloseTo(expected, 6);
    expect(sceneRadius(alt, 1)).toBeCloseTo(expected, 6);
    expect(sceneRadius(alt, 2.4)).toBeCloseTo(1 + (alt / EARTH_RADIUS_KM) * 2.4, 6);
    expect(sceneRadius(alt, 2.4)).toBeGreaterThan(sceneRadius(alt, 1));
  });

  it("turns a quarter sidereal day into a right angle", () => {
    expect(earthSpinAngle(SIDEREAL_DAY_SECONDS / 4)).toBeCloseTo(Math.PI / 2, 8);
  });
});

describe("nominal shells stay inside the grant envelope", () => {
  it("uses the six bands from the grant stamp", () => {
    expect(SHELLS).toHaveLength(6);
    for (const shell of SHELLS) {
      expect(shell.altMinKm).toBeGreaterThanOrEqual(GRANT_ALT_MIN_KM);
      expect(shell.altMaxKm).toBeLessThanOrEqual(GRANT_ALT_MAX_KM);
      expect(shell.altMaxKm).toBeGreaterThan(shell.altMinKm);
      expect(shell.altMaxKm - shell.altMinKm).toBeLessThanOrEqual(50);
      if (shell.family === "low") expect(shell.incMaxDeg).toBeLessThanOrEqual(32);
      if (shell.family === "sso") expect(shell.incMinDeg).toBeGreaterThan(90);
    }
  });
});
