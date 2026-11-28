import { SHELLS, RING_PLANES, shellEnabled } from "../data/shells";
import type { ConstellationBuffers } from "../lib/constellation";
import { scenePosition } from "../lib/orbit";
import { cameraBasis, combine, dot, equirectUv, latLon, projectToView, type Basis, type Vec3 } from "../lib/project";
import { EARTH_VIEW_BIAS, SUN_DIR } from "./sun";

const PLATE_CAP = 8_000;

export type PlatePreset = "overview" | "equator" | "pole";

const PLATE_PRESETS: Record<PlatePreset, { yaw: number; pitch: number; zoom: number }> = {
  overview: { yaw: 0.5, pitch: 0.4, zoom: 1 },
  equator: { yaw: 0.65, pitch: 0.05, zoom: 1.12 },
  pole: { yaw: 0.2, pitch: 1.05, zoom: 1.05 },
};

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function sample(image: ImageData, u: number, v: number): [number, number, number] {
  const x = Math.min(image.width - 1, Math.max(0, Math.floor(((u % 1) + 1) % 1 * image.width)));
  const y = Math.min(image.height - 1, Math.max(0, Math.floor(v * image.height)));
  const index = (y * image.width + x) * 4;
  return [image.data[index] ?? 0, image.data[index + 1] ?? 0, image.data[index + 2] ?? 0];
}

export class PlateView {
  private readonly ctx: CanvasRenderingContext2D;
  private buffers: ConstellationBuffers | null = null;
  private mask = (1 << SHELLS.length) - 1;
  private exaggeration = 2.4;
  private seconds = 0;
  private earthAngle = 0;
  private yaw = PLATE_PRESETS.overview.yaw;
  private pitch = PLATE_PRESETS.overview.pitch;
  private zoom = 1;
  private pointers = new Map<number, { x: number; y: number }>();
  private pinch: number | null = null;
  private day: ImageData | null = null;
  private night: ImageData | null = null;
  private readonly earthCache = document.createElement("canvas");
  private readonly starCache = document.createElement("canvas");
  private earthKey = "";
  private starKey = "";

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("2D canvas unavailable");
    this.ctx = ctx;
    this.bind();
    void this.loadTextures();
  }

  private async loadTextures(): Promise<void> {
    const base = import.meta.env.BASE_URL;
    try {
      const [day, night] = await Promise.all([
        loadImageData(`${base}textures/earth-day.jpg`),
        loadImageData(`${base}textures/earth-night.jpg`),
      ]);
      this.day = day;
      this.night = night;
      this.earthKey = "";
    } catch {
      this.day = null;
      this.night = null;
    }
  }

  private bind(): void {
    this.canvas.addEventListener("pointerdown", (event) => {
      this.canvas.setPointerCapture(event.pointerId);
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      this.pinch = this.pointerDistance();
    });
    this.canvas.addEventListener("pointermove", (event) => {
      const previous = this.pointers.get(event.pointerId);
      if (!previous) return;
      const next = { x: event.clientX, y: event.clientY };
      if (this.pointers.size === 1) {
        this.yaw -= (next.x - previous.x) * 0.0055;
        this.pitch = clamp(this.pitch + (next.y - previous.y) * 0.0045, -1.15, 1.2);
      }
      this.pointers.set(event.pointerId, next);
      if (this.pointers.size >= 2) {
        const distance = this.pointerDistance();
        if (distance && this.pinch) this.zoom = clamp(this.zoom * (distance / this.pinch), 0.75, 3.3);
        this.pinch = distance;
      }
    });
    const end = (event: PointerEvent) => {
      this.pointers.delete(event.pointerId);
      this.pinch = this.pointerDistance();
    };
    this.canvas.addEventListener("pointerup", end);
    this.canvas.addEventListener("pointercancel", end);
    this.canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        this.zoom = clamp(this.zoom * (event.deltaY > 0 ? 0.94 : 1.06), 0.75, 3.3);
      },
      { passive: false },
    );
  }

  private pointerDistance(): number | null {
    const points = [...this.pointers.values()];
    if (points.length < 2) return null;
    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
  }

  setBuffers(buffers: ConstellationBuffers): void {
    this.buffers = buffers;
  }

  setMask(mask: number): void {
    this.mask = mask;
  }

  setExaggeration(value: number): void {
    this.exaggeration = value;
  }

  setSimulatedSeconds(seconds: number): void {
    this.seconds = seconds;
  }

  setEarthAngle(spinAngle: number): void {
    this.earthAngle = EARTH_VIEW_BIAS + spinAngle;
  }

  setPreset(preset: PlatePreset): void {
    const next = PLATE_PRESETS[preset];
    this.yaw = next.yaw;
    this.pitch = next.pitch;
    this.zoom = next.zoom;
  }

  resize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.max(1, Math.floor(parent.clientWidth * dpr));
    const height = Math.max(1, Math.floor(parent.clientHeight * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.earthKey = "";
      this.starKey = "";
    }
  }

  render(): void {
    this.resize();
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;
    const basis = cameraBasis(this.yaw, this.pitch);
    const radius = Math.min(width, height) * 0.34 * this.zoom;
    const cx = width * 0.5;
    const cy = height * 0.5;
    this.ensureStars(width, height);
    ctx.drawImage(this.starCache, 0, 0);
    this.ensureEarth(width, height, radius, cx, cy, basis);
    ctx.drawImage(this.earthCache, 0, 0);
    ctx.save();
    ctx.strokeStyle = "rgba(226, 176, 106, 0.35)";
    ctx.lineWidth = Math.max(1, width / 900);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    this.drawRings(ctx, basis, radius, cx, cy);
    this.drawPoints(ctx, basis, radius, cx, cy);
  }

  private ensureStars(width: number, height: number): void {
    const key = `${width}x${height}`;
    if (key === this.starKey) return;
    this.starKey = key;
    this.starCache.width = width;
    this.starCache.height = height;
    const ctx = this.starCache.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#07080d";
    ctx.fillRect(0, 0, width, height);
    let seed = 20261125;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 180; i += 1) {
      const x = rand() * width;
      const y = rand() * height;
      const bright = rand();
      ctx.fillStyle = bright > 0.92 ? "rgba(242, 193, 78, 0.85)" : `rgba(230, 224, 214, ${0.25 + bright * 0.5})`;
      ctx.fillRect(x, y, bright > 0.8 ? 2 : 1, bright > 0.8 ? 2 : 1);
    }
  }

  private ensureEarth(width: number, height: number, radius: number, cx: number, cy: number, basis: Basis): void {
    const q = (value: number) => Math.round(value * 40) / 40;
    const key = `${width}x${height}|${q(this.yaw)}|${q(this.pitch)}|${q(this.zoom)}|${q(this.earthAngle)}|${this.day ? 1 : 0}`;
    if (key === this.earthKey) return;
    this.earthKey = key;
    this.earthCache.width = width;
    this.earthCache.height = height;
    const ctx = this.earthCache.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    if (!this.day) {
      const shade = ctx.createRadialGradient(cx - radius * 0.28, cy - radius * 0.32, radius * 0.1, cx, cy, radius);
      shade.addColorStop(0, "#6e97b0");
      shade.addColorStop(0.55, "#1c4660");
      shade.addColorStop(1, "#071018");
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const image = ctx.createImageData(width, height);
    const out = image.data;
    const step = 3;
    const day = this.day;
    const night = this.night;
    for (let y = 0; y < height; y += step) {
      const py = (cy - (y + step / 2)) / radius;
      for (let x = 0; x < width; x += step) {
        const px = (x + step / 2 - cx) / radius;
        const rr = px * px + py * py;
        if (rr > 1) continue;
        const pz = Math.sqrt(1 - rr);
        const world = combine(basis, px, py, pz);
        const geo = latLon(world);
        const uv = equirectUv(geo.lat, geo.lon - this.earthAngle);
        const dayPx = sample(day, uv.u, uv.v);
        const nightPx = night ? sample(night, uv.u, uv.v) : [0, 0, 0];
        const ndl = dot(world, SUN_DIR);
        const mix = smoothstep(-0.12, 0.32, ndl);
        const limb = 0.55 + 0.45 * pz;
        const r = (nightPx[0] * (1 - mix) * 1.35 + dayPx[0] * mix) * limb;
        const g = (nightPx[1] * (1 - mix) * 1.15 + dayPx[1] * mix) * limb;
        const b = (nightPx[2] * (1 - mix) * 0.75 + dayPx[2] * mix) * limb;
        for (let oy = 0; oy < step && y + oy < height; oy += 1) {
          for (let ox = 0; ox < step && x + ox < width; ox += 1) {
            const index = ((y + oy) * width + (x + ox)) * 4;
            out[index] = r;
            out[index + 1] = g;
            out[index + 2] = b;
            out[index + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  private drawRings(
    ctx: CanvasRenderingContext2D,
    basis: Basis,
    radius: number,
    cx: number,
    cy: number,
  ): void {
    const width = this.canvas.width;
    ctx.lineWidth = Math.max(1, width / 1400);
    SHELLS.forEach((shell, index) => {
      if (!shellEnabled(this.mask, index)) return;
      const altitude = (shell.altMinKm + shell.altMaxKm) / 2;
      const inclination = ((shell.incMinDeg + shell.incMaxDeg) / 2) * (Math.PI / 180);
      ctx.strokeStyle = shell.color;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      for (let plane = 0; plane < RING_PLANES; plane += 1) {
        const raan = (plane / RING_PLANES) * Math.PI * 2;
        let open = false;
        for (let step = 0; step <= 72; step += 1) {
          const u = (step / 72) * Math.PI * 2;
          const world = scenePosition(altitude, inclination, raan, u, this.exaggeration);
          const projected = this.project(world, basis, radius, cx, cy);
          if (!projected) {
            open = false;
            continue;
          }
          if (!open) {
            ctx.moveTo(projected[0], projected[1]);
            open = true;
          } else ctx.lineTo(projected[0], projected[1]);
        }
      }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  private drawPoints(
    ctx: CanvasRenderingContext2D,
    basis: Basis,
    radius: number,
    cx: number,
    cy: number,
  ): void {
    const buffers = this.buffers;
    if (!buffers || buffers.count === 0) return;
    const stride = Math.max(1, Math.ceil(buffers.count / PLATE_CAP));
    const size = buffers.count <= 1 ? 4 : buffers.count <= 10_000 ? 2.2 : 1.6;
    for (let index = 0; index < buffers.count; index += stride) {
      const shell = buffers.shellIndex[index] ?? 0;
      if (!shellEnabled(this.mask, shell)) continue;
      const u = (buffers.meanAnomalyRad[index] ?? 0) + (buffers.meanMotion[index] ?? 0) * this.seconds;
      const world = scenePosition(
        buffers.altitudeKm[index] ?? 0,
        buffers.inclinationRad[index] ?? 0,
        buffers.raanRad[index] ?? 0,
        u,
        this.exaggeration,
      );
      const projected = this.project(world, basis, radius, cx, cy);
      if (!projected) continue;
      ctx.fillStyle = SHELLS[shell]?.color ?? "#ffffff";
      ctx.fillRect(projected[0], projected[1], size, size);
    }
  }

  private project(
    world: Vec3,
    basis: Basis,
    radius: number,
    cx: number,
    cy: number,
  ): [number, number] | null {
    const view = projectToView(world, basis);
    const silhouette = view.x * view.x + view.y * view.y;
    if (silhouette < 1) {
      const front = Math.sqrt(1 - silhouette);
      if (view.depth < front) return null;
    }
    return [cx + view.x * radius, cy - view.y * radius];
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function loadImageData(url: string): Promise<ImageData> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("image"));
        return;
      }
      ctx.drawImage(image, 0, 0);
      resolve(ctx.getImageData(0, 0, image.width, image.height));
    };
    image.onerror = () => reject(new Error(url));
    image.src = url;
  });
}
