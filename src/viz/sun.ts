export const SUN_DIR: readonly [number, number, number] = normalize(1.45, 0.18, 0.08);

/** Starting yaw. Positive Y rotation moves the surface west-to-east under a fixed sun. */
export const EARTH_VIEW_BIAS = 1.15;

function normalize(x: number, y: number, z: number): [number, number, number] {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}
