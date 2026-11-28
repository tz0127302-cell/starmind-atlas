import { describe, expect, it } from "vitest";
import { cameraBasis, combine, equirectUv, latLon } from "./project";

describe("plate projection", () => {
  it("looks at the equator from +Z when yaw and pitch are zero", () => {
    const basis = cameraBasis(0, 0);
    expect(basis.eye[0]).toBeCloseTo(0, 6);
    expect(basis.eye[1]).toBeCloseTo(0, 6);
    expect(basis.eye[2]).toBeCloseTo(1, 6);
    expect(basis.up[1]).toBeCloseTo(1, 6);
    const center = combine(basis, 0, 0, 1);
    const { lat, lon } = latLon(center);
    expect(lat).toBeCloseTo(0, 6);
    expect(lon).toBeCloseTo(0, 6);
    expect(equirectUv(lat, lon).u).toBeCloseTo(0.5, 6);
    expect(equirectUv(lat, lon).v).toBeCloseTo(0.5, 6);
  });

  it("puts the north pole at the top of the texture", () => {
    const basis = cameraBasis(0, 0);
    const north = combine(basis, 0, 1, 0);
    const { lat, lon } = latLon(north);
    expect(lat).toBeCloseTo(Math.PI / 2, 6);
    expect(lon).toBeCloseTo(0, 6);
    expect(equirectUv(lat, lon).v).toBeCloseTo(0, 6);
  });
});
