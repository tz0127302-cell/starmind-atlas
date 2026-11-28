import { DEBATE, SOURCES } from "../data/sources";
import { SHELLS, maskForFamily, shellEnabled, toggleShell } from "../data/shells";
import { formatCompact, formatCount, formatLongDate, formatMinutes, linearShare, logShare, comparedWithStarlink } from "../lib/format";
import { orbitalPeriodSeconds } from "../lib/orbit";
import {
  MILESTONES,
  REPORTED_AIM,
  STARLINK_SNAPSHOT,
  TRACK_END,
  TRACK_START,
  daysBetween,
  milestoneById,
  nextMilestone,
  trackFraction,
} from "../lib/milestones";

export type StageView = "globe" | "plate";
export type CameraPreset = "overview" | "equator" | "pole";

export interface ViewState {
  count: number;
  mask: number;
  exaggeration: number;
  timeScale: number;
  spinEarth: boolean;
  view: StageView;
  story: string | null;
  webgl: boolean;
  fps: number;
  note: string;
  sheetOpen: boolean;
  sourcesOpen: boolean;
  today: string;
}

export interface Handlers {
  onCount: (count: number, story: string | null) => void;
  onMask: (mask: number) => void;
  onExaggeration: (value: number) => void;
  onTimeScale: (value: number) => void;
  onSpin: (on: boolean) => void;
  onView: (view: StageView) => void;
  onPreset: (preset: CameraPreset) => void;
  onSheet: (open: boolean) => void;
  onSources: (open: boolean) => void;
  onStory: (story: string) => void;
}

const DENSITIES = [10_000, 100_000, 1_000_000];
const SCALES = [1, 2.4, 4];
const CLOCKS = [
  { scale: 0, label: "Pause" },
  { scale: 1, label: "Real" },
  { scale: 60, label: "60×" },
  { scale: 600, label: "600×" },
];

let root: HTMLElement | null = null;

export function renderShell(parent: HTMLElement, handlers: Handlers): { viewport: HTMLElement; plate: HTMLCanvasElement } {
  parent.innerHTML = "";
  const app = document.createElement("div");
  app.id = "shell";
  app.innerHTML = template();
  parent.appendChild(app);
  root = app;
  fillShells();
  fillDebate();
  fillSources();
  fillTrack();
  wire(handlers);
  return {
    viewport: app.querySelector("#viewport") as HTMLElement,
    plate: app.querySelector("#plate") as HTMLCanvasElement,
  };
}

function template(): string {
  return `
    <header class="top">
      <div class="brand">
        <p class="eyebrow">Unofficial educational atlas</p>
        <h1><em>Starmind</em> <span>Atlas</span></h1>
      </div>
      <p class="banner">A grant is not a launch. The million is a ceiling, and reporters have noted it may be higher than the number SpaceX flies.</p>
      <div class="top-tools">
        <p class="readout" id="fps" aria-live="polite"><span>fps</span><strong>—</strong></p>
        <button type="button" class="text-button" data-action="sources">Sources</button>
        <button type="button" class="text-button sheet-toggle" data-action="sheet">Controls</button>
      </div>
    </header>
    <div id="scrim" hidden></div>
    <div id="stage">
      <aside class="dock" id="dock">
        <div class="stamp" aria-hidden="true">
          <strong>Granted in part</strong>
          <span>25 Nov 2026</span>
          <span>SAT-LOA-20260108-00016</span>
          <span>Call sign S00798</span>
        </div>
        <p class="lede">On 25 November 2026 the FCC authorized Space Exploration Holdings LLC to deploy up to 1,000,000 non-geostationary satellites. That authorizes radios and a schedule. It does not put the satellites in orbit. BBC reported it is unclear whether a million will be launched, or whether SpaceX sought a higher number than it will use.</p>
        <section>
          <h2>View</h2>
          <div class="segmented" role="group" aria-label="View">
            <button type="button" data-view="globe" aria-pressed="true">Globe</button>
            <button type="button" data-view="plate" aria-pressed="false">Plate</button>
          </div>
        </section>
        <section>
          <h2>How many to draw</h2>
          <div class="segmented" role="group" aria-label="Density">
            ${DENSITIES.map((count) => `<button type="button" data-count="${count}" aria-pressed="false">${formatCompact(count)}</button>`).join("")}
          </div>
          <div class="segmented milestones" role="group" aria-label="Milestone counts">
            ${MILESTONES.map((milestone) => `<button type="button" data-milestone="${milestone.id}" aria-pressed="false">${milestone.fractionLabel}</button>`).join("")}
          </div>
          <p class="hint" id="perf"></p>
        </section>
        <section>
          <h2>Shells</h2>
          <div class="segmented" role="group" aria-label="Inclination family">
            <button type="button" data-family="all">All six</button>
            <button type="button" data-family="low">About 30°</button>
            <button type="button" data-family="sso">Sun-synchronous</button>
          </div>
          <div id="shell-list"></div>
          <p class="hint">Even split across the six nominal bands on the grant stamp. Each band also draws six sample orbit lines so the inclination is readable. The order does not publish planes per shell, or how many satellites sit in each band. Overlapping altitudes are different inclinations.</p>
        </section>
        <section>
          <h2>Altitude scale</h2>
          <div class="segmented" role="group" aria-label="Altitude exaggeration">
            ${SCALES.map((scale) => `<button type="button" data-scale="${scale}" aria-pressed="${scale === 2.4}">${scale === 1 ? "True" : `×${scale}`}</button>`).join("")}
          </div>
          <p class="hint">Exaggeration stretches only the height above Earth so the shells separate. The kilometre labels stay real. A 550 km orbit in this model takes about ${formatMinutes(orbitalPeriodSeconds(550))}.</p>
        </section>
        <section>
          <h2>Clock</h2>
          <div class="segmented" role="group" aria-label="Time scale">
            ${CLOCKS.map((clock) => `<button type="button" data-clock="${clock.scale}" aria-pressed="false">${clock.label}</button>`).join("")}
          </div>
          <label class="check"><input id="spin" type="checkbox" checked /> Rotate the Earth on the same clock</label>
          <p class="hint">600× turns a 96-minute orbit into about ten seconds. Real time will look almost still. Pause follows a reduced-motion setting.</p>
        </section>
        <section>
          <h2>Camera</h2>
          <div class="segmented" role="group" aria-label="Camera">
            <button type="button" data-camera="overview">Overview</button>
            <button type="button" data-camera="equator">Equator</button>
            <button type="button" data-camera="pole">Pole</button>
          </div>
          <p class="hint">Drag to look around. Scroll or pinch to zoom. The buttons ease back to a framed view.</p>
        </section>
        <section class="prose">
          <h2>What the order grants</h2>
          <ul>
            <li>Backup and emergency TT&amp;C only, in 18.8–19.3 GHz down and 28.6–29.1 GHz up, unprotected and non-interference. Primary links are optical, including with Starlink, as SpaceX described and the order restates.</li>
            <li>Shells spanning 50 km from 500 to 1,002 km, near 30° and sun-synchronous. The February application had said 500–2,000 km. This atlas follows the November grant stamp. BBC’s wider range matches the application.</li>
            <li>One satellite operating by 25 November 2033, 10% by 2035, 50% by 2038, the rest by 2040. Miss the schedule and the authorization becomes null and void.</li>
            <li>Above 600 km, a modification with a final debris plan is required before deployment. The request to skip atmospheric re-entry, including heliocentric disposal, is deferred.</li>
            <li>Spaceflight Now, citing SpaceX, described a deployed satellite about 75 m across and 30 m tall. That size is not in the grant stamp.</li>
          </ul>
        </section>
        <section class="debate" aria-label="Debate">
          <h2>Debate</h2>
          <p class="hint">Public criticism reported in coverage. Short, attributed, and linked. This is not a SpaceX or FCC comment.</p>
          <div id="debate-list"></div>
        </section>
      </aside>
      <div id="viewport">
        <canvas id="plate" hidden aria-label="Flat plate of Earth and the nominal shells. Drag to rotate, scroll to zoom."></canvas>
        <p id="caption" class="caption"></p>
      </div>
    </div>
    <footer class="foot">
      <div class="clock-col">
        <div class="foot-head">
          <h2>License clock</h2>
          <p id="next-deadline"></p>
        </div>
        <div class="track-scroll">
          <div class="track" id="track"><div class="track-line"></div></div>
        </div>
        <p class="story" id="story"></p>
      </div>
      <div class="compare">
        <h2>Against a reported Starlink snapshot</h2>
        <p id="compare-lead"></p>
        <div class="scale-key"><span>Linear</span><span>Log</span></div>
        <div id="bars"></div>
        <p class="fine">Linear bars use the 1,000,000 ceiling as the full width. A non-zero bar is at least a sliver so it stays visible. “Nearly 11,200” is Spaceflight Now on 26 November 2026, citing Jonathan McDowell. BBC wrote “more than 10,000.” Neither number is a live census.</p>
      </div>
    </footer>
    <aside id="sources" class="drawer" hidden role="dialog" aria-modal="true" aria-labelledby="sources-title">
      <div class="drawer-head">
        <div>
          <p class="eyebrow">Record</p>
          <h2 id="sources-title">Sources</h2>
        </div>
        <button type="button" id="sources-close" data-action="close-sources">Close</button>
      </div>
      <p class="lede">Paraphrases are ours and labeled. Quotations keep the wording of the cited piece. The November order PDF linked here is the text circulated with coverage of the grant; the adoption date, file number, and call sign identify it. DA 26-113 is the Commission’s own acceptance notice.</p>
      <div id="source-list"></div>
    </aside>
  `;
}

function fillShells(): void {
  const list = root?.querySelector("#shell-list");
  if (!list) return;
  SHELLS.forEach((shell, index) => {
    const label = document.createElement("label");
    label.className = "shell";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = true;
    input.dataset.shell = String(index);
    const swatch = document.createElement("i");
    swatch.style.background = shell.color;
    const text = document.createElement("span");
    const strong = document.createElement("strong");
    strong.textContent = shell.label;
    const small = document.createElement("small");
    small.textContent = `${shell.inclination} · ${shell.family === "sso" ? "sun-synchronous" : "low inclination"}`;
    text.append(strong, small);
    label.append(input, swatch, text);
    list.append(label);
  });
}

function fillDebate(): void {
  const list = root?.querySelector("#debate-list");
  if (!list) return;
  for (const point of DEBATE) {
    const article = document.createElement("article");
    const title = document.createElement("h3");
    title.textContent = point.title;
    article.append(title);
    for (const paragraph of point.paragraphs) {
      const p = document.createElement("p");
      p.textContent = paragraph;
      article.append(p);
    }
    const links = document.createElement("p");
    links.className = "links";
    point.links.forEach((link, index) => {
      if (index > 0) links.append(document.createTextNode(" · "));
      const a = document.createElement("a");
      a.href = link.url;
      a.target = "_blank";
      a.rel = "noreferrer noopener";
      a.textContent = link.label;
      links.append(a);
    });
    article.append(links);
    list.append(article);
  }
}

function fillSources(): void {
  const list = root?.querySelector("#source-list");
  if (!list) return;
  for (const source of SOURCES) {
    const article = document.createElement("article");
    const kicker = document.createElement("p");
    kicker.className = "eyebrow";
    kicker.textContent = `${source.publisher} · ${source.date}`;
    const title = document.createElement("h3");
    const a = document.createElement("a");
    a.href = source.url;
    a.target = "_blank";
    a.rel = "noreferrer noopener";
    a.textContent = source.title;
    title.append(a);
    const excerpt = document.createElement("p");
    excerpt.textContent = source.excerpt;
    article.append(kicker, title, excerpt);
    list.append(article);
  }
}

function fillTrack(): void {
  const track = root?.querySelector("#track");
  if (!track) return;
  const markers = [
    { id: REPORTED_AIM.id, label: REPORTED_AIM.label, detail: "reported aim", date: REPORTED_AIM.markerDate, story: true },
    ...MILESTONES.map((milestone) => ({
      id: milestone.id,
      label: milestone.date.slice(0, 4),
      detail: milestone.fractionLabel,
      date: milestone.date,
      story: true,
    })),
  ];
  for (const marker of markers) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "marker";
    button.dataset.story = marker.story ? marker.id : "";
    button.dataset.marker = marker.id;
    const fraction = trackFraction(marker.date, TRACK_START, TRACK_END);
    button.style.left = `${fraction * 100}%`;
    button.dataset.align = fraction < 0.08 ? "start" : fraction > 0.92 ? "end" : "mid";
    button.classList.toggle("ghost", marker.id === REPORTED_AIM.id);
    const dot = document.createElement("i");
    const name = document.createElement("b");
    name.textContent = marker.label;
    const small = document.createElement("small");
    small.textContent = marker.detail;
    button.append(dot, name, small);
    if (!marker.story) button.disabled = true;
    track.append(button);
  }
}

function wire(handlers: Handlers): void {
  root?.addEventListener("click", (event) => {
    const target = (event.target as HTMLElement).closest("button");
    if (!target || !root?.contains(target)) return;
    if (target.dataset.view === "globe" || target.dataset.view === "plate") {
      handlers.onView(target.dataset.view);
    } else if (target.dataset.count) {
      handlers.onCount(Number(target.dataset.count), null);
    } else if (target.dataset.milestone) {
      const milestone = milestoneById(target.dataset.milestone);
      if (milestone) handlers.onCount(milestone.count, milestone.id);
    } else if (target.dataset.family === "all" || target.dataset.family === "low" || target.dataset.family === "sso") {
      handlers.onMask(maskForFamily(target.dataset.family));
    } else if (target.dataset.scale) {
      handlers.onExaggeration(Number(target.dataset.scale));
    } else if (target.dataset.clock) {
      handlers.onTimeScale(Number(target.dataset.clock));
    } else if (target.dataset.camera === "overview" || target.dataset.camera === "equator" || target.dataset.camera === "pole") {
      handlers.onPreset(target.dataset.camera);
    } else if (target.dataset.story) {
      const milestone = milestoneById(target.dataset.story);
      if (milestone) handlers.onCount(milestone.count, milestone.id);
      else handlers.onStory(target.dataset.story);
    } else if (target.dataset.action === "sources") {
      handlers.onSources(true);
    } else if (target.dataset.action === "close-sources") {
      handlers.onSources(false);
    } else if (target.dataset.action === "sheet") {
      const open = !root?.querySelector(".dock")?.classList.contains("is-open");
      handlers.onSheet(open);
    }
  });
  root?.querySelector("#shell-list")?.addEventListener("change", (event) => {
    const input = event.target as HTMLInputElement;
    if (!input.dataset.shell) return;
    const current = currentMask();
    handlers.onMask(toggleShell(current, Number(input.dataset.shell)));
  });
  root?.querySelector("#spin")?.addEventListener("change", (event) => {
    handlers.onSpin((event.target as HTMLInputElement).checked);
  });
  root?.querySelector("#scrim")?.addEventListener("click", () => handlers.onSheet(false));
}

function currentMask(): number {
  let mask = 0;
  root?.querySelectorAll<HTMLInputElement>("[data-shell]").forEach((input) => {
    if (input.checked) mask |= 1 << Number(input.dataset.shell);
  });
  return mask;
}

export function syncView(state: ViewState): void {
  if (!root) return;
  press("[data-view]", (button) => button.dataset.view === state.view);
  press("[data-count]", (button) => Number(button.dataset.count) === state.count && state.story === null);
  press("[data-milestone]", (button) => button.dataset.milestone === state.story);
  press("[data-scale]", (button) => Number(button.dataset.scale) === state.exaggeration);
  press("[data-clock]", (button) => Number(button.dataset.clock) === state.timeScale);
  press("[data-family]", (button) => {
    const family = button.dataset.family;
    if (family !== "all" && family !== "low" && family !== "sso") return false;
    return maskForFamily(family) === state.mask;
  });
  root.querySelectorAll<HTMLInputElement>("[data-shell]").forEach((input) => {
    input.checked = shellEnabled(state.mask, Number(input.dataset.shell));
  });
  const spin = root.querySelector("#spin") as HTMLInputElement | null;
  if (spin) spin.checked = state.spinEarth;
  const globeButton = root.querySelector('[data-view="globe"]') as HTMLButtonElement | null;
  if (globeButton) {
    globeButton.disabled = !state.webgl;
    globeButton.title = state.webgl ? "" : "WebGL2 is unavailable, so the plate is the view.";
  }
  const fps = root.querySelector("#fps strong");
  const readout = root.querySelector("#fps");
  if (fps) fps.textContent = state.fps > 0 ? String(state.fps) : "—";
  readout?.classList.toggle("low", state.fps > 0 && state.fps < 30);
  const perf = root.querySelector("#perf");
  if (perf) {
    const draw =
      state.view === "globe"
        ? `${formatCount(state.count)} points · one draw call`
        : `${formatCount(state.count)} in the model · plate draws ${formatCount(Math.min(state.count, 8000))} dots`;
    const rate = state.fps > 0 ? ` · ${state.fps} fps` : "";
    const hidden = state.mask === 0 ? " Every shell is hidden." : "";
    const extra = state.note ? ` ${state.note}` : "";
    perf.textContent = `${draw}${rate}.${hidden}${extra}`;
  }
  const caption = root.querySelector("#caption");
  if (caption) {
    const scale =
      state.exaggeration === 1
        ? "True radial scale."
        : `Altitude exaggerated ×${state.exaggeration} so the shells separate.`;
    const mode = state.view === "plate" ? "Plate, same elements as the globe." : "Inertial globe.";
    caption.textContent = `${mode} ${scale} Sample orbits, not an official ephemeris.`;
  }
  const next = nextMilestone(state.today);
  const nextEl = root.querySelector("#next-deadline");
  if (nextEl) {
    nextEl.textContent = next
      ? `Next deadline ${formatLongDate(next.date)} · ${formatCount(daysBetween(state.today, next.date))} days`
      : "Every milestone date on this clock is in the past.";
  }
  const story = root.querySelector("#story");
  if (story) story.textContent = storyText(state.story);
  root.querySelectorAll<HTMLButtonElement>(".marker").forEach((marker) => {
    marker.classList.toggle("is-on", marker.dataset.marker === state.story || (marker.dataset.marker === "now" && state.story === null));
    marker.setAttribute("aria-pressed", marker.dataset.story === state.story ? "true" : "false");
  });
  const lead = root.querySelector("#compare-lead");
  if (lead) {
    lead.textContent = `Showing ${formatCount(state.count)}, ${comparedWithStarlink(state.count, STARLINK_SNAPSHOT.count)}. Ceiling remains ${formatCount(1_000_000)}.`;
  }
  drawBars(state.count);
  root.querySelector(".dock")?.classList.toggle("is-open", state.sheetOpen);
  const scrim = root.querySelector("#scrim") as HTMLElement | null;
  if (scrim) scrim.hidden = !state.sheetOpen;
  const sheet = root.querySelector("[data-action='sheet']");
  if (sheet) sheet.textContent = state.sheetOpen ? "Close" : "Controls";
  const drawer = root.querySelector("#sources") as HTMLElement | null;
  if (drawer) drawer.hidden = !state.sourcesOpen;
}

function storyText(story: string | null): string {
  if (story === REPORTED_AIM.id) return REPORTED_AIM.detail;
  const milestone = milestoneById(story);
  if (milestone) return milestone.requirement;
  return "The first license deadline, 25 November 2033, sits halfway on the calendar between the grant and the 2040 completion date. These are conditions, not a forecast. The hollow mark is a reported hope of a 2027 launch, centered in that quarter for drawing only.";
}

function drawBars(count: number): void {
  const host = root?.querySelector("#bars");
  if (!host) return;
  const rows = [
    { name: "Shown", value: count, color: "#e2b06a" },
    { name: "Starlink", value: STARLINK_SNAPSHOT.count, color: "#8fd0c8" },
    { name: "Ceiling", value: 1_000_000, color: "#efeae2" },
  ];
  host.replaceChildren();
  for (const row of rows) {
    const line = document.createElement("div");
    line.className = "bar-row";
    const name = document.createElement("span");
    name.textContent = row.name;
    const linear = track(linearShare(row.value, 1_000_000), row.color);
    const log = track(logShare(Math.max(row.value, 1), 1_000_000), row.color);
    const value = document.createElement("span");
    value.className = "bar-value";
    value.textContent = row.name === "Starlink" ? `nearly ${formatCount(row.value)}` : formatCount(row.value);
    line.append(name, linear, log, value);
    host.append(line);
  }
}

function track(share: number, color: string): HTMLElement {
  const wrap = document.createElement("span");
  wrap.className = "bar-track";
  const fill = document.createElement("i");
  const width = share <= 0 ? 0 : Math.max(share * 100, 0.9);
  fill.style.width = `${width}%`;
  fill.style.background = color;
  wrap.append(fill);
  return wrap;
}

function press(selector: string, active: (button: HTMLButtonElement) => boolean): void {
  root?.querySelectorAll<HTMLButtonElement>(selector).forEach((button) => {
    button.setAttribute("aria-pressed", active(button) ? "true" : "false");
  });
}

export function sourcesCloseButton(): HTMLElement | null {
  return root?.querySelector("#sources-close") ?? null;
}
