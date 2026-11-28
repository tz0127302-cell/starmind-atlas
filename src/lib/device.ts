export interface DeviceProfile {
  coarse: boolean;
  narrow: boolean;
  memoryGb: number;
  cores: number;
}

export function chooseDefaultCount(profile: DeviceProfile): number {
  if (profile.coarse || profile.narrow || profile.memoryGb <= 4 || profile.cores <= 4) return 10_000;
  return 100_000;
}

export function readDeviceProfile(): DeviceProfile {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    coarse: window.matchMedia("(pointer: coarse)").matches,
    narrow: window.matchMedia("(max-width: 800px)").matches,
    memoryGb: nav.deviceMemory ?? 8,
    cores: navigator.hardwareConcurrency ?? 8,
  };
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function pointSizeFor(count: number): number {
  if (count <= 1) return 5;
  if (count <= 10_000) return 2.15;
  if (count <= 100_000) return 1.28;
  if (count <= 500_000) return 0.86;
  return 0.58;
}

export function pointAlphaFor(count: number): number {
  if (count <= 10_000) return 0.92;
  if (count <= 100_000) return 0.72;
  if (count <= 500_000) return 0.5;
  return 0.38;
}
