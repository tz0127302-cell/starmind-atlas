/**
 * Visualization constants. They are not figures from the FCC order.
 * 6,371 km is the conventional mean Earth radius.
 * 398,600.4418 km³/s² is the standard gravitational parameter μ.
 */
export const EARTH_RADIUS_KM = 6371;
export const MU_KM3_S2 = 398_600.4418;
export const SIDEREAL_DAY_SECONDS = 86_164;
export const TAU = Math.PI * 2;

export function orbitalRadiusKm(altitudeKm: number): number {
  return EARTH_RADIUS_KM + altitudeKm;
}

export function meanMotionRadPerSec(altitudeKm: number): number {
  const a = orbitalRadiusKm(altitudeKm);
  return Math.sqrt(MU_KM3_S2 / (a * a * a));
}

export function orbitalPeriodSeconds(altitudeKm: number): number {
  return TAU / meanMotionRadPerSec(altitudeKm);
}

export function sceneRadius(altitudeKm: number, exaggeration: number): number {
  return 1 + (altitudeKm / EARTH_RADIUS_KM) * exaggeration;
}

/** Circular orbit, argument of perigee = 0. Position in kilometres, inertial. */
export function eciKm(
  altitudeKm: number,
  inclinationRad: number,
  raanRad: number,
  argumentRad: number,
): [number, number, number] {
  const radial = orbitalRadiusKm(altitudeKm);
  const cu = Math.cos(argumentRad);
  const su = Math.sin(argumentRad);
  const ci = Math.cos(inclinationRad);
  const si = Math.sin(inclinationRad);
  const cO = Math.cos(raanRad);
  const sO = Math.sin(raanRad);
  return [
    radial * (cO * cu - sO * su * ci),
    radial * (sO * cu + cO * su * ci),
    radial * (su * si),
  ];
}

/**
 * Scene position with Earth radius = 1.
 * Exaggeration multiplies only the altitude above the surface, so shells can be told apart.
 * Exaggeration 1 is true radial scale.
 */
export function scenePosition(
  altitudeKm: number,
  inclinationRad: number,
  raanRad: number,
  argumentRad: number,
  exaggeration: number,
): [number, number, number] {
  const [x, y, z] = eciKm(altitudeKm, inclinationRad, raanRad, argumentRad);
  const radialKm = Math.hypot(x, y, z) || 1;
  const scale = sceneRadius(altitudeKm, exaggeration) / radialKm;
  return [x * scale, y * scale, z * scale];
}

export function argumentAt(meanAnomalyRad: number, meanMotion: number, simulatedSeconds: number): number {
  return meanAnomalyRad + meanMotion * simulatedSeconds;
}

export function earthSpinAngle(simulatedSeconds: number): number {
  return (simulatedSeconds / SIDEREAL_DAY_SECONDS) * TAU;
}

export function shellRingPositions(
  altitudeKm: number,
  inclinationRad: number,
  planes: number,
  exaggeration: number,
  segments = 96,
): Float32Array {
  const data = new Float32Array(planes * segments * 2 * 3);
  let offset = 0;
  for (let plane = 0; plane < planes; plane += 1) {
    const raan = (plane / planes) * TAU;
    for (let step = 0; step < segments; step += 1) {
      const u0 = (step / segments) * TAU;
      const u1 = ((step + 1) / segments) * TAU;
      const a = scenePosition(altitudeKm, inclinationRad, raan, u0, exaggeration);
      const b = scenePosition(altitudeKm, inclinationRad, raan, u1, exaggeration);
      data[offset++] = a[0];
      data[offset++] = a[1];
      data[offset++] = a[2];
      data[offset++] = b[0];
      data[offset++] = b[1];
      data[offset++] = b[2];
    }
  }
  return data;
}

export function maxSceneRadius(exaggeration: number, altitudeKm = 1002): number {
  return sceneRadius(altitudeKm, exaggeration) + 0.05;
}
