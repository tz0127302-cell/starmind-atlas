import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import { SHELLS, RING_PLANES, hexToLinearRgb, shellEnabled } from "../data/shells";
import type { ConstellationBuffers } from "../lib/constellation";
import { maxSceneRadius, shellRingPositions } from "../lib/orbit";
import { pointAlphaFor, pointSizeFor } from "../lib/device";
import { EARTH_VIEW_BIAS, SUN_DIR } from "./sun";

const PRESETS = {
  overview: new THREE.Vector3(0.78, 0.7, 2.72),
  equator: new THREE.Vector3(3.05, 0.16, 0.62),
  pole: new THREE.Vector3(0.28, 3.15, 0.4),
} as const;

export type CameraPreset = keyof typeof PRESETS;

function shellColorFn(): string {
  const lines = SHELLS.map((shell, index) => {
    const [r, g, b] = hexToLinearRgb(shell.color);
    const ret = `return vec3(${r.toFixed(5)}, ${g.toFixed(5)}, ${b.toFixed(5)});`;
    return index === SHELLS.length - 1 ? ret : `if (id < ${index}.5) ${ret}`;
  });
  return `vec3 shellColor(float id) {\n${lines.join("\n")}\n}\n`;
}

const SAT_VERT = /* glsl */ `
attribute float aAltKm;
attribute float aInc;
attribute float aRaan;
attribute float aM0;
attribute float aN;
attribute float aShell;
uniform float uTime;
uniform float uExag;
uniform float uSize;
uniform float uPixelRatio;
uniform int uMask;
varying vec3 vColor;
${shellColorFn()}
void main() {
  int shell = int(aShell + 0.5);
  if ((uMask & (1 << shell)) == 0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  float radial = 1.0 + (aAltKm / 6371.0) * uExag;
  float u = aM0 + aN * uTime;
  float cu = cos(u);
  float su = sin(u);
  float ci = cos(aInc);
  float si = sin(aInc);
  float cO = cos(aRaan);
  float sO = sin(aRaan);
  vec3 pos = radial * vec3(
    cO * cu - sO * su * ci,
    sO * cu + cO * su * ci,
    su * si
  );
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(0.35, length(mv.xyz));
  gl_PointSize = clamp(uSize * uPixelRatio * (7.2 / dist), 0.7, 7.5);
  vColor = shellColor(aShell);
}
`;

const SAT_FRAG = /* glsl */ `
varying vec3 vColor;
uniform float uAlpha;
void main() {
  vec2 p = gl_PointCoord - vec2(0.5);
  float d = length(p);
  if (d > 0.5) discard;
  float alpha = smoothstep(0.5, 0.02, d) * uAlpha;
  gl_FragColor = vec4(vColor, alpha);
  #include <colorspace_fragment>
}
`;

const EARTH_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNormalW;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const EARTH_FRAG = /* glsl */ `
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform vec3 uSun;
uniform float uHasTex;
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNormalW;
void main() {
  vec3 n = normalize(vNormalW);
  vec3 sun = normalize(uSun);
  float ndl = dot(n, sun);
  float dayMix = smoothstep(-0.14, 0.32, ndl);
  vec3 ocean = vec3(0.035, 0.11, 0.2);
  vec3 land = vec3(0.09, 0.13, 0.08);
  vec3 base = mix(ocean, land, smoothstep(0.2, 0.8, n.y * 0.0 + 0.15));
  vec3 dayC = uHasTex > 0.5 ? pow(texture2D(uDay, vUv).rgb, vec3(2.2)) : base;
  vec3 nightC = uHasTex > 0.5 ? pow(texture2D(uNight, vUv).rgb, vec3(2.2)) : vec3(0.0);
  nightC *= vec3(2.4, 1.7, 1.05);
  vec3 color = mix(nightC * 1.65, dayC, dayMix);
  vec3 viewDir = normalize(cameraPosition - vWorld);
  vec3 refl = reflect(-sun, n);
  float oceanMask = smoothstep(0.0, 0.08, dayC.b - max(dayC.r, dayC.g));
  float spec = pow(max(dot(refl, viewDir), 0.0), 42.0) * oceanMask * dayMix;
  color += spec * 0.55;
  float fres = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
  color += vec3(0.22, 0.42, 0.68) * fres * 0.7;
  float term = exp(-8.0 * ndl * ndl);
  color += vec3(0.45, 0.22, 0.06) * term * dayMix * 0.18;
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}
`;

const AURA_VERT = /* glsl */ `
varying vec3 vNormal;
void main() {
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const AURA_FRAG = /* glsl */ `
varying vec3 vNormal;
uniform vec3 uColor;
uniform float uPower;
void main() {
  float intensity = pow(0.64 - dot(vNormal, vec3(0.0, 0.0, 1.0)), uPower);
  gl_FragColor = vec4(uColor, 1.0) * intensity;
  #include <colorspace_fragment>
}
`;

function graticule(): THREE.BufferGeometry {
  const positions: number[] = [];
  const radius = 1.003;
  const segments = 96;
  for (let lat = -60; lat <= 60; lat += 30) {
    const phi = (lat * Math.PI) / 180;
    const ring = Math.cos(phi) * radius;
    const y = Math.sin(phi) * radius;
    for (let i = 0; i < segments; i += 1) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      positions.push(Math.cos(a0) * ring, y, Math.sin(a0) * ring, Math.cos(a1) * ring, y, Math.sin(a1) * ring);
    }
  }
  for (let lon = 0; lon < 180; lon += 30) {
    const a = (lon * Math.PI) / 180;
    for (let i = 0; i < segments; i += 1) {
      const t0 = (i / segments) * Math.PI * 2;
      const t1 = ((i + 1) / segments) * Math.PI * 2;
      positions.push(
        Math.cos(t0) * Math.cos(a) * radius,
        Math.sin(t0) * radius,
        Math.cos(t0) * Math.sin(a) * radius,
        Math.cos(t1) * Math.cos(a) * radius,
        Math.sin(t1) * radius,
        Math.cos(t1) * Math.sin(a) * radius,
      );
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function starField(count: number, radius: number, seed: number): THREE.BufferGeometry {
  const positions = new Float32Array(count * 3);
  let s = seed >>> 0;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i += 1) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const r = radius * (0.85 + rand() * 0.3);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return geometry;
}

export class GlobeView {
  readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly earthGroup = new THREE.Group();
  private readonly ringGroup = new THREE.Group();
  private readonly points: THREE.Points;
  private readonly satUniforms: {
    uTime: { value: number };
    uExag: { value: number };
    uSize: { value: number };
    uPixelRatio: { value: number };
    uMask: { value: number };
    uAlpha: { value: number };
  };
  private readonly rings: THREE.LineSegments[] = [];
  private tween: {
    from: THREE.Vector3;
    to: THREE.Vector3;
    elapsed: number;
    duration: number;
  } | null = null;
  private exaggeration = 2.4;
  private running = true;

  constructor(container: HTMLElement) {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    if (!renderer.capabilities.isWebGL2) {
      renderer.dispose();
      throw new Error("WebGL2 unavailable");
    }
    renderer.setClearColor(0x07080d, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    container.appendChild(renderer.domElement);
    this.renderer = renderer;
    this.canvas = renderer.domElement;
    this.canvas.setAttribute("role", "img");
    this.canvas.setAttribute(
      "aria-label",
      "Schematic globe of Earth with the six nominal Starmind shells drawn as points and sample orbit lines.",
    );

    const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 200);
    camera.position.copy(PRESETS.overview);
    this.camera = camera;
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.rotateSpeed = 0.55;
    controls.zoomSpeed = 0.7;
    controls.minDistance = 1.22;
    controls.maxDistance = 8.5;
    controls.target.set(0, 0, 0);
    controls.addEventListener("start", () => {
      this.tween = null;
    });
    controls.update();
    this.controls = controls;

    this.scene.add(this.makeStars(1500, 0xe6e0d6, 1.15, 1));
    this.scene.add(this.makeStars(90, 0xf2c14e, 2.1, 2));

    this.earthGroup.rotation.y = EARTH_VIEW_BIAS;
    this.scene.add(this.earthGroup);
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), this.earthMaterial());
    this.earthGroup.add(earth);
    const grid = new THREE.LineSegments(
      graticule(),
      new THREE.LineBasicMaterial({ color: 0xd9cbb6, transparent: true, opacity: 0.1, depthWrite: false }),
    );
    this.earthGroup.add(grid);
    this.scene.add(this.aura(1.028, new THREE.Color("#8fb7d8"), 2.2));
    this.scene.add(this.aura(1.065, new THREE.Color("#6ea0c8"), 3.1));

    this.satUniforms = {
      uTime: { value: 0 },
      uExag: { value: this.exaggeration },
      uSize: { value: pointSizeFor(100_000) },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uMask: { value: (1 << SHELLS.length) - 1 },
      uAlpha: { value: pointAlphaFor(100_000) },
    };
    this.scene.add(this.ringGroup);
    this.rebuildRings();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3));
    const material = new THREE.ShaderMaterial({
      uniforms: this.satUniforms,
      vertexShader: SAT_VERT,
      fragmentShader: SAT_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
    this.resize();
  }

  private makeStars(count: number, color: number, size: number, seed: number): THREE.Points {
    const material = new THREE.PointsMaterial({
      color,
      size,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      toneMapped: false,
    });
    return new THREE.Points(starField(count, 48, seed), material);
  }

  private earthMaterial(): THREE.ShaderMaterial {
    const loader = new THREE.TextureLoader();
    const base = import.meta.env.BASE_URL;
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uDay: { value: new THREE.Texture() },
        uNight: { value: new THREE.Texture() },
        uSun: { value: new THREE.Vector3(...SUN_DIR) },
        uHasTex: { value: 0 },
      },
      vertexShader: EARTH_VERT,
      fragmentShader: EARTH_FRAG,
      toneMapped: false,
    });
    const prepare = (texture: THREE.Texture) => {
      texture.colorSpace = THREE.NoColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.offset.x = 0.25;
      texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      return texture;
    };
    let ready = 0;
    const done = (which: "uDay" | "uNight", texture: THREE.Texture) => {
      material.uniforms[which].value = prepare(texture);
      ready += 1;
      if (ready === 2) material.uniforms.uHasTex.value = 1;
    };
    loader.load(`${base}textures/earth-day.jpg`, (texture) => done("uDay", texture));
    loader.load(`${base}textures/earth-night.jpg`, (texture) => done("uNight", texture));
    return material;
  }

  private aura(scale: number, color: THREE.Color, power: number): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(scale, 64, 48),
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: color },
          uPower: { value: power },
        },
        vertexShader: AURA_VERT,
        fragmentShader: AURA_FRAG,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    return mesh;
  }

  private rebuildRings(): void {
    for (const ring of this.rings) {
      ring.geometry.dispose();
      this.ringGroup.remove(ring);
    }
    this.rings.length = 0;
    SHELLS.forEach((shell, index) => {
      const altitude = (shell.altMinKm + shell.altMaxKm) / 2;
      const inclination = ((shell.incMinDeg + shell.incMaxDeg) / 2) * (Math.PI / 180);
      const positions = shellRingPositions(altitude, inclination, RING_PLANES, this.exaggeration);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const line = new THREE.LineSegments(
        geometry,
        new THREE.LineBasicMaterial({
          color: shell.color,
          transparent: true,
          opacity: 0.38,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      line.visible = shellEnabled(this.satUniforms.uMask.value, index);
      line.frustumCulled = false;
      this.ringGroup.add(line);
      this.rings.push(line);
    });
  }

  setBuffers(buffers: ConstellationBuffers): void {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(buffers.count * 3), 3));
    geometry.setAttribute("aAltKm", new THREE.BufferAttribute(buffers.altitudeKm, 1));
    geometry.setAttribute("aInc", new THREE.BufferAttribute(buffers.inclinationRad, 1));
    geometry.setAttribute("aRaan", new THREE.BufferAttribute(buffers.raanRad, 1));
    geometry.setAttribute("aM0", new THREE.BufferAttribute(buffers.meanAnomalyRad, 1));
    geometry.setAttribute("aN", new THREE.BufferAttribute(buffers.meanMotion, 1));
    geometry.setAttribute("aShell", new THREE.BufferAttribute(buffers.shellIndex, 1));
    this.points.geometry.dispose();
    this.points.geometry = geometry;
  }

  setDensity(count: number): void {
    const ratio = Math.min(window.devicePixelRatio || 1, count >= 500_000 ? 1 : 1.35);
    this.renderer.setPixelRatio(ratio);
    this.satUniforms.uPixelRatio.value = ratio;
    this.satUniforms.uSize.value = pointSizeFor(count);
    this.satUniforms.uAlpha.value = pointAlphaFor(count);
    this.resize();
  }

  setMask(mask: number): void {
    this.satUniforms.uMask.value = mask;
    this.rings.forEach((ring, index) => {
      ring.visible = shellEnabled(mask, index);
    });
  }

  setExaggeration(value: number): void {
    this.exaggeration = value;
    this.satUniforms.uExag.value = value;
    this.points.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), maxSceneRadius(value));
    this.rebuildRings();
  }

  setSimulatedSeconds(seconds: number): void {
    this.satUniforms.uTime.value = seconds;
  }

  setEarthAngle(spinAngle: number): void {
    this.earthGroup.rotation.y = EARTH_VIEW_BIAS + spinAngle;
  }

  setPreset(preset: CameraPreset): void {
    this.tween = {
      from: this.camera.position.clone(),
      to: PRESETS[preset].clone(),
      elapsed: 0,
      duration: 0.7,
    };
    this.controls.target.set(0, 0, 0);
  }

  resize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  render(dt: number): void {
    if (!this.running) return;
    if (this.tween) {
      this.tween.elapsed += dt;
      const t = Math.min(1, this.tween.elapsed / this.tween.duration);
      const k = 1 - (1 - t) ** 3;
      this.camera.position.lerpVectors(this.tween.from, this.tween.to, k);
      if (t >= 1) this.tween = null;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  setRunning(running: boolean): void {
    this.running = running;
  }

  dispose(): void {
    this.controls.dispose();
    this.renderer.dispose();
    this.canvas.remove();
  }
}

export function supportsWebGL2(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
