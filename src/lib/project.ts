export type Vec3 = readonly [number, number, number];

export function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross(a: Vec3, b: Vec3): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function norm(a: Vec3): [number, number, number] {
  const length = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
}

export interface Basis {
  right: [number, number, number];
  up: [number, number, number];
  eye: [number, number, number];
}

/** Camera sits on `eye`, looking at the origin. `pitch` is elevation, `yaw` is longitude. */
export function cameraBasis(yaw: number, pitch: number): Basis {
  const cp = Math.cos(pitch);
  const eye = norm([cp * Math.sin(yaw), Math.sin(pitch), cp * Math.cos(yaw)]);
  let right = cross([0, 1, 0], eye);
  if (Math.hypot(right[0], right[1], right[2]) < 1e-6) right = cross([0, 0, 1], eye);
  const rightN = norm(right);
  const up = norm(cross(eye, rightN));
  return { right: rightN, up, eye };
}

export function combine(basis: Basis, px: number, py: number, pz: number): [number, number, number] {
  return [
    basis.right[0] * px + basis.up[0] * py + basis.eye[0] * pz,
    basis.right[1] * px + basis.up[1] * py + basis.eye[1] * pz,
    basis.right[2] * px + basis.up[2] * py + basis.eye[2] * pz,
  ];
}

export function latLon(world: Vec3): { lat: number; lon: number } {
  const lat = Math.asin(Math.max(-1, Math.min(1, world[1])));
  const lon = Math.atan2(world[0], world[2]);
  return { lat, lon };
}

/** Image coordinates: v = 0 is north, the top of an equirectangular map. */
export function equirectUv(lat: number, lon: number): { u: number; v: number } {
  const wrapped = ((lon + Math.PI) / (Math.PI * 2) + 1) % 1;
  return { u: wrapped, v: 0.5 - lat / Math.PI };
}

export function projectToView(world: Vec3, basis: Basis): { x: number; y: number; depth: number } {
  return {
    x: dot(world, basis.right),
    y: dot(world, basis.up),
    depth: dot(world, basis.eye),
  };
}
