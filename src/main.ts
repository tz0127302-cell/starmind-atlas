import "@fontsource-variable/fraunces/wght.css";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/outfit/wght.css";
import "./style.css";
import { maskForFamily } from "./data/shells";
import { getCatalog, LOCALE_STORAGE_KEY, persistLocale, resolveInitialLocale, type Locale } from "./i18n";
import { chooseDefaultCount, prefersReducedMotion, readDeviceProfile } from "./lib/device";
import { fillElements } from "./lib/constellation";
import { earthSpinAngle } from "./lib/orbit";
import { todayIso } from "./lib/milestones";
import { GlobeView, supportsWebGL2, type CameraPreset } from "./viz/globe";
import { PlateView } from "./viz/plate";
import { applyLocale, renderShell, sourcesCloseButton, syncView, type Handlers, type NoteKey, type StageView, type ViewState } from "./ui/panel";

const reduced = prefersReducedMotion();
const webgl = supportsWebGL2();
const locale = resolveInitialLocale(safeStoredLocale(), navigator.languages?.length ? navigator.languages : [navigator.language]);
const state: ViewState = {
  count: chooseDefaultCount(readDeviceProfile()),
  mask: maskForFamily("all"),
  exaggeration: 2.4,
  timeScale: reduced ? 0 : 600,
  spinEarth: !reduced,
  view: webgl ? "globe" : "plate",
  story: null,
  webgl,
  fps: 0,
  note: webgl ? "" : "noWebgl",
  sheetOpen: false,
  sourcesOpen: false,
  today: todayIso(),
  locale,
};

function safeStoredLocale(): string | null {
  try {
    return localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch {
    return null;
  }
}

const app = document.querySelector("#app");
if (!app) throw new Error("Missing #app");

let lastFocus: HTMLElement | null = null;
const handlers: Handlers = {
  onCount: (count, story) => {
    void applyCount(count, story);
  },
  onMask: (mask) => {
    state.mask = mask;
    globe?.setMask(mask);
    plate.setMask(mask);
    syncView(state);
  },
  onExaggeration: (value) => {
    state.exaggeration = value;
    globe?.setExaggeration(value);
    plate.setExaggeration(value);
    syncView(state);
  },
  onTimeScale: (value) => {
    state.timeScale = value;
    syncView(state);
  },
  onSpin: (on) => {
    state.spinEarth = on;
    syncView(state);
  },
  onView: (view) => setView(view),
  onPreset: (preset) => {
    if (state.view === "globe") globe?.setPreset(preset);
    else plate.setPreset(preset);
  },
  onSheet: (open) => {
    state.sheetOpen = open;
    syncView(state);
  },
  onSources: (open) => setSources(open),
  onStory: (story) => {
    state.story = story;
    syncView(state);
  },
  onLocale: (next) => setLocale(next),
};

const { viewport, plate: plateCanvas } = renderShell(app as HTMLElement, handlers, state.locale);
const plate = new PlateView(plateCanvas);
let globe: GlobeView | null = null;
if (state.view === "globe") {
  try {
    globe = new GlobeView(viewport);
  } catch {
    state.view = "plate";
    state.webgl = false;
    state.note = "globeFailed";
  }
}

plate.setMask(state.mask);
plate.setExaggeration(state.exaggeration);
globe?.setMask(state.mask);
globe?.setExaggeration(state.exaggeration);
applyVisibility();
applyDocumentLocale(state.locale);
syncView(state);

let job = 0;
let simSeconds = 0;
let spinSeconds = 0;
let suppressUntil = 0;
let lowSince = 0;

function setLocale(next: Locale): void {
  state.locale = next;
  try {
    persistLocale(localStorage, next);
  } catch {
    // Private mode can reject storage; the choice still applies for this visit.
  }
  applyLocale(next);
  applyDocumentLocale(next);
  syncView(state);
}

function applyDocumentLocale(next: Locale): void {
  const copy = getCatalog(next);
  document.documentElement.lang = copy.meta.lang;
  document.title = copy.meta.title;
  document.querySelector('meta[name="description"]')?.setAttribute("content", copy.meta.description);
  plateCanvas.setAttribute("aria-label", copy.aria.plate);
  globe?.canvas.setAttribute("aria-label", copy.aria.globe);
}

async function applyCount(count: number, story: string | null, note?: NoteKey): Promise<void> {
  const id = ++job;
  state.count = count;
  state.story = story;
  const resting = note ?? "";
  state.note = count >= 500_000 ? "placing" : resting;
  syncView(state);
  await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  if (id !== job) return;
  const buffers = fillElements(count);
  if (id !== job) return;
  globe?.setBuffers(buffers);
  globe?.setDensity(count);
  plate.setBuffers(buffers);
  state.note = resting;
  suppressUntil = performance.now() + 4000;
  lowSince = 0;
  syncView(state);
}

function setView(view: StageView): void {
  if (view === "globe" && !state.webgl) return;
  state.view = view;
  applyVisibility();
  globe?.resize();
  syncView(state);
}

function applyVisibility(): void {
  plateCanvas.hidden = state.view !== "plate";
  if (globe) globe.canvas.hidden = state.view !== "globe";
}

function setSources(open: boolean): void {
  state.sourcesOpen = open;
  syncView(state);
  if (open) {
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    sourcesCloseButton()?.focus();
  } else lastFocus?.focus();
}

function stepDown(now: number): void {
  if (state.view !== "globe" || state.count <= 10_000 || now < suppressUntil) {
    lowSince = 0;
    return;
  }
  if (state.fps > 0 && state.fps < 22) {
    if (lowSince === 0) lowSince = now;
    if (now - lowSince > 2500) {
      const next = state.count > 100_000 ? 100_000 : 10_000;
      lowSince = 0;
      suppressUntil = now + 20_000;
      void applyCount(next, null, "steppedDown");
    }
  } else lowSince = 0;
}

void applyCount(state.count, null, state.note);

const observer = new ResizeObserver(() => globe?.resize());
observer.observe(viewport);

let last = performance.now();
let frames = 0;
let fpsStamp = last;

function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!document.hidden && state.timeScale > 0) {
    const simulated = dt * state.timeScale;
    simSeconds += simulated;
    if (state.spinEarth) spinSeconds += simulated;
  }
  frames += 1;
  if (now - fpsStamp >= 500) {
    state.fps = Math.round((frames * 1000) / (now - fpsStamp));
    frames = 0;
    fpsStamp = now;
    stepDown(now);
    syncView(state);
  }
  const spin = earthSpinAngle(spinSeconds);
  if (state.view === "globe" && globe) {
    globe.setSimulatedSeconds(simSeconds);
    globe.setEarthAngle(spin);
    globe.render(dt);
  } else {
    plate.setSimulatedSeconds(simSeconds);
    plate.setEarthAngle(spin);
    plate.render();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (state.sourcesOpen) setSources(false);
    else if (state.sheetOpen) {
      state.sheetOpen = false;
      syncView(state);
    }
  }
  if ((event.key === "r" || event.key === "R") && !event.metaKey && !event.ctrlKey && !event.altKey) {
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    handlers.onPreset("overview" satisfies CameraPreset);
  }
});
