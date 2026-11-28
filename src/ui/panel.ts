import { DEBATE, SOURCES } from "../data/sources";
import { SHELLS, maskForFamily, shellEnabled, toggleShell } from "../data/shells";
import { fill, getCatalog, type Catalog, type Locale } from "../i18n";
import { comparedWithStarlink, densityLabel, formatCount, formatLongDate, formatMinutes, linearShare, logShare } from "../lib/format";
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

export type NoteKey = "" | "noWebgl" | "globeFailed" | "placing" | "steppedDown";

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
  note: NoteKey;
  sheetOpen: boolean;
  sourcesOpen: boolean;
  today: string;
  locale: Locale;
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
  onLocale: (locale: Locale) => void;
}

const DENSITIES = [10_000, 100_000, 1_000_000];
const SCALES = [1, 2.4, 4];
const CLOCKS = [0, 1, 60, 600];

let root: HTMLElement | null = null;
let activeLocale: Locale = "en";

export function renderShell(
  parent: HTMLElement,
  handlers: Handlers,
  locale: Locale,
): { viewport: HTMLElement; plate: HTMLCanvasElement } {
  parent.innerHTML = "";
  const app = document.createElement("div");
  app.id = "shell";
  app.innerHTML = template();
  parent.appendChild(app);
  root = app;
  fillShells();
  fillTrack();
  wire(handlers);
  applyLocale(locale);
  return {
    viewport: app.querySelector("#viewport") as HTMLElement,
    plate: app.querySelector("#plate") as HTMLCanvasElement,
  };
}

export function applyLocale(locale: Locale): void {
  activeLocale = locale;
  const copy = getCatalog(locale);
  writeCopy(copy);
  fillDebate(copy);
  fillSources(copy);
}

function template(): string {
  return `
    <header class="top">
      <div class="brand">
        <p class="eyebrow" data-copy="eyebrow"></p>
        <h1><em>Starmind</em> <span data-copy="atlasWord"></span></h1>
      </div>
      <p class="banner" data-copy="banner"></p>
      <div class="top-tools">
        <div class="lang-switch" role="group" data-aria="langGroup">
          <button type="button" data-locale="en" lang="en">English</button>
          <button type="button" data-locale="zh-Hans" lang="zh-Hans">中文</button>
        </div>
        <p class="readout" id="fps" aria-live="polite"><span data-copy="fps"></span><strong>—</strong></p>
        <button type="button" class="text-button" data-action="sources" data-copy="sources"></button>
        <button type="button" class="text-button sheet-toggle" data-action="sheet" data-copy="controls"></button>
      </div>
    </header>
    <div id="scrim" hidden></div>
    <div id="stage">
      <aside class="dock" id="dock">
        <div class="stamp" aria-hidden="true">
          <strong data-copy="stampTitle"></strong>
          <span data-copy="stampDate"></span>
          <span>SAT-LOA-20260108-00016</span>
          <span data-copy="stampCall"></span>
        </div>
        <p class="lede" data-copy="lede"></p>
        <section>
          <h2 data-copy="viewHeading"></h2>
          <div class="segmented" role="group" data-aria="viewGroup">
            <button type="button" data-view="globe" data-copy="globe" aria-pressed="true"></button>
            <button type="button" data-view="plate" data-copy="plate" aria-pressed="false"></button>
          </div>
        </section>
        <section>
          <h2 data-copy="densityHeading"></h2>
          <div class="segmented" role="group" data-aria="densityGroup">
            ${DENSITIES.map((count) => `<button type="button" data-count="${count}" aria-pressed="false">${count}</button>`).join("")}
          </div>
          <div class="segmented milestones" role="group" data-aria="milestoneGroup">
            ${MILESTONES.map((milestone) => `<button type="button" data-milestone="${milestone.id}" aria-pressed="false">${milestone.fractionLabel}</button>`).join("")}
          </div>
          <p class="hint" id="perf"></p>
        </section>
        <section>
          <h2 data-copy="shellHeading"></h2>
          <div class="segmented" role="group" data-aria="familyGroup">
            <button type="button" data-family="all" data-copy="familyAll"></button>
            <button type="button" data-family="low" data-copy="familyLow"></button>
            <button type="button" data-family="sso" data-copy="familySso"></button>
          </div>
          <div id="shell-list"></div>
          <p class="hint" data-copy="shellHint"></p>
        </section>
        <section>
          <h2 data-copy="scaleHeading"></h2>
          <div class="segmented" role="group" data-aria="scaleGroup">
            ${SCALES.map((scale) => `<button type="button" data-scale="${scale}" aria-pressed="${scale === 2.4}">${scale === 1 ? "" : `×${scale}`}</button>`).join("")}
          </div>
          <p class="hint" data-copy="scaleHint"></p>
        </section>
        <section>
          <h2 data-copy="clockHeading"></h2>
          <div class="segmented" role="group" data-aria="clockGroup">
            ${CLOCKS.map((scale) => `<button type="button" data-clock="${scale}" aria-pressed="false"></button>`).join("")}
          </div>
          <label class="check"><input id="spin" type="checkbox" checked /> <span data-copy="spin"></span></label>
          <p class="hint" data-copy="clockHint"></p>
        </section>
        <section>
          <h2 data-copy="cameraHeading"></h2>
          <div class="segmented" role="group" data-aria="cameraGroup">
            <button type="button" data-camera="overview" data-copy="camOverview"></button>
            <button type="button" data-camera="equator" data-copy="camEquator"></button>
            <button type="button" data-camera="pole" data-copy="camPole"></button>
          </div>
          <p class="hint" data-copy="cameraHint"></p>
        </section>
        <section class="prose">
          <h2 data-copy="grantHeading"></h2>
          <ul id="grant-list">
            <li></li><li></li><li></li><li></li><li></li>
          </ul>
        </section>
        <section class="debate" data-aria="debateGroup">
          <h2 data-copy="debateHeading"></h2>
          <p class="hint" data-copy="debateHint"></p>
          <div id="debate-list"></div>
        </section>
      </aside>
      <div id="viewport">
        <canvas id="plate" hidden></canvas>
        <p id="caption" class="caption"></p>
      </div>
    </div>
    <footer class="foot">
      <div class="clock-col">
        <div class="foot-head">
          <h2 data-copy="timelineHeading"></h2>
          <p id="next-deadline"></p>
        </div>
        <div class="track-scroll">
          <div class="track" id="track"><div class="track-line"></div></div>
        </div>
        <p class="story" id="story"></p>
      </div>
      <div class="compare">
        <h2 data-copy="compareHeading"></h2>
        <p id="compare-lead"></p>
        <div class="scale-key"><span data-copy="linear"></span><span data-copy="log"></span></div>
        <div id="bars"></div>
        <p class="fine" data-copy="compareFine"></p>
      </div>
    </footer>
    <aside id="sources" class="drawer" hidden role="dialog" aria-modal="true" aria-labelledby="sources-title">
      <div class="drawer-head">
        <div>
          <p class="eyebrow" data-copy="sourcesKicker"></p>
          <h2 id="sources-title" data-copy="sourcesTitle"></h2>
        </div>
        <button type="button" id="sources-close" data-action="close-sources" data-copy="close"></button>
      </div>
      <p class="lede" data-copy="sourcesIntro"></p>
      <div id="source-list"></div>
    </aside>
  `;
}

function writeCopy(copy: Catalog): void {
  const period = formatMinutes(orbitalPeriodSeconds(550), activeLocale);
  const text: Record<string, string> = {
    eyebrow: copy.chrome.eyebrow,
    atlasWord: copy.chrome.atlasWord,
    banner: copy.chrome.banner,
    fps: copy.chrome.fps,
    sources: copy.chrome.sources,
    controls: copy.chrome.controls,
    stampTitle: copy.stamp.title,
    stampDate: copy.stamp.date,
    stampCall: copy.stamp.callSign,
    lede: copy.lede,
    viewHeading: copy.view.heading,
    globe: copy.view.globe,
    plate: copy.view.plate,
    densityHeading: copy.density.heading,
    shellHeading: copy.shells.heading,
    familyAll: copy.shells.all,
    familyLow: copy.shells.low,
    familySso: copy.shells.sso,
    shellHint: copy.shells.hint,
    scaleHeading: copy.scale.heading,
    scaleHint: fill(copy.scale.hint, { period }),
    clockHeading: copy.clock.heading,
    spin: copy.clock.spin,
    clockHint: copy.clock.hint,
    cameraHeading: copy.camera.heading,
    camOverview: copy.camera.overview,
    camEquator: copy.camera.equator,
    camPole: copy.camera.pole,
    cameraHint: copy.camera.hint,
    grantHeading: copy.grant.heading,
    debateHeading: copy.debate.heading,
    debateHint: copy.debate.hint,
    timelineHeading: copy.timeline.heading,
    compareHeading: copy.compare.heading,
    linear: copy.compare.linear,
    log: copy.compare.log,
    compareFine: copy.compare.fine,
    sourcesKicker: copy.sources.kicker,
    sourcesTitle: copy.sources.title,
    sourcesIntro: copy.sources.intro,
    close: copy.chrome.close,
  };
  const aria: Record<string, string> = {
    langGroup: copy.chrome.langGroup,
    viewGroup: copy.view.group,
    densityGroup: copy.density.group,
    milestoneGroup: copy.density.milestones,
    familyGroup: copy.shells.group,
    scaleGroup: copy.scale.group,
    clockGroup: copy.clock.group,
    cameraGroup: copy.camera.group,
    debateGroup: copy.debate.group,
  };
  root?.querySelectorAll<HTMLElement>("[data-copy]").forEach((el) => {
    const key = el.dataset.copy;
    if (key && text[key] !== undefined) el.textContent = text[key];
  });
  root?.querySelectorAll<HTMLElement>("[data-aria]").forEach((el) => {
    const key = el.dataset.aria;
    if (key && aria[key] !== undefined) el.setAttribute("aria-label", aria[key]);
  });
  const clocks: Record<string, string> = {
    "0": copy.clock.pause,
    "1": copy.clock.real,
    "60": "60×",
    "600": "600×",
  };
  root?.querySelectorAll<HTMLButtonElement>("[data-clock]").forEach((button) => {
    button.textContent = clocks[button.dataset.clock ?? ""] ?? "";
  });
  root?.querySelectorAll<HTMLButtonElement>("[data-count]").forEach((button) => {
    button.textContent = densityLabel(Number(button.dataset.count), activeLocale);
  });
  const trueButton = root?.querySelector<HTMLButtonElement>('[data-scale="1"]');
  if (trueButton) trueButton.textContent = copy.scale.true;
  root?.querySelectorAll("#grant-list li").forEach((item, index) => {
    item.textContent = copy.grant.items[index] ?? "";
  });
  root?.querySelectorAll<HTMLElement>(".shell small").forEach((small) => {
    const input = small.closest("label")?.querySelector<HTMLInputElement>("[data-shell]");
    const shell = SHELLS[Number(input?.dataset.shell)];
    if (!shell) return;
    const tag = shell.family === "sso" ? copy.shells.ssoTag : copy.shells.lowTag;
    small.textContent = `${shell.inclination} · ${tag}`;
  });
  const aim = root?.querySelector('[data-marker="aim-2027"] small');
  if (aim) aim.textContent = copy.timeline.aimDetailLabel;
  const plate = root?.querySelector("#plate");
  plate?.setAttribute("aria-label", copy.aria.plate);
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

function fillDebate(copy: Catalog): void {
  const list = root?.querySelector("#debate-list");
  if (!list) return;
  list.replaceChildren();
  const points = [copy.debatePoints.environment, copy.debatePoints.sky, copy.debatePoints.million];
  points.forEach((point, index) => {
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
    DEBATE[index]?.links.forEach((link, linkIndex) => {
      if (linkIndex > 0) links.append(document.createTextNode(" · "));
      const a = document.createElement("a");
      a.href = link.url;
      a.target = "_blank";
      a.rel = "noreferrer noopener";
      a.textContent = link.label === "Order" ? copy.debate.orderLink : link.label;
      links.append(a);
    });
    article.append(links);
    list.append(article);
  });
}

function fillSources(copy: Catalog): void {
  const list = root?.querySelector("#source-list");
  if (!list) return;
  list.replaceChildren();
  for (const source of SOURCES) {
    const id = source.id as keyof Catalog["sources"]["excerpts"];
    const article = document.createElement("article");
    const kicker = document.createElement("p");
    kicker.className = "eyebrow";
    kicker.textContent = `${source.publisher} · ${copy.sources.dates[id] || source.date}`;
    const title = document.createElement("h3");
    const a = document.createElement("a");
    a.href = source.url;
    a.target = "_blank";
    a.rel = "noreferrer noopener";
    a.textContent = source.title;
    title.append(a);
    const excerpt = document.createElement("p");
    excerpt.textContent = copy.sources.excerpts[id] || source.excerpt;
    article.append(kicker, title, excerpt);
    list.append(article);
  }
}

function fillTrack(): void {
  const track = root?.querySelector("#track");
  if (!track) return;
  const markers = [
    { id: REPORTED_AIM.id, label: REPORTED_AIM.label, detail: "", date: REPORTED_AIM.markerDate, story: true },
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
    } else if (target.dataset.locale === "en" || target.dataset.locale === "zh-Hans") {
      handlers.onLocale(target.dataset.locale);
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
  const copy = getCatalog(state.locale);
  press("[data-view]", (button) => button.dataset.view === state.view);
  press("[data-count]", (button) => Number(button.dataset.count) === state.count && state.story === null);
  press("[data-milestone]", (button) => button.dataset.milestone === state.story);
  press("[data-scale]", (button) => Number(button.dataset.scale) === state.exaggeration);
  press("[data-clock]", (button) => Number(button.dataset.clock) === state.timeScale);
  press("[data-locale]", (button) => button.dataset.locale === state.locale);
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
    globeButton.title = state.webgl ? "" : copy.view.webglTitle;
  }
  const fps = root.querySelector("#fps strong");
  const readout = root.querySelector("#fps");
  if (fps) fps.textContent = state.fps > 0 ? String(state.fps) : "—";
  readout?.classList.toggle("low", state.fps > 0 && state.fps < 30);
  const perf = root.querySelector("#perf");
  if (perf) {
    const draw =
      state.view === "globe"
        ? fill(copy.perf.globe, { count: formatCount(state.count) })
        : fill(copy.perf.plate, { count: formatCount(state.count), shown: formatCount(Math.min(state.count, 8000)) });
    const rate = state.fps > 0 ? fill(copy.perf.fps, { fps: state.fps }) : "";
    const hidden = state.mask === 0 ? copy.perf.hidden : "";
    const extra = state.note ? ` ${copy.notes[state.note]}` : "";
    perf.textContent = `${draw}${rate}.${hidden}${extra}`;
  }
  const caption = root.querySelector("#caption");
  if (caption) {
    const scale =
      state.exaggeration === 1 ? copy.caption.trueScale : fill(copy.caption.exaggerated, { scale: state.exaggeration });
    const mode = state.view === "plate" ? copy.caption.plate : copy.caption.globe;
    caption.textContent = `${mode} ${scale} ${copy.caption.tail}`;
  }
  const next = nextMilestone(state.today);
  const nextEl = root.querySelector("#next-deadline");
  if (nextEl) {
    nextEl.textContent = next
      ? fill(copy.timeline.next, {
          date: formatLongDate(next.date, state.locale),
          days: formatCount(daysBetween(state.today, next.date)),
        })
      : copy.timeline.past;
  }
  const story = root.querySelector("#story");
  if (story) story.textContent = storyText(state.story, copy);
  root.querySelectorAll<HTMLButtonElement>(".marker").forEach((marker) => {
    marker.classList.toggle("is-on", marker.dataset.marker === state.story || (marker.dataset.marker === "now" && state.story === null));
    marker.setAttribute("aria-pressed", marker.dataset.story === state.story ? "true" : "false");
  });
  const lead = root.querySelector("#compare-lead");
  if (lead) {
    lead.textContent = fill(copy.compare.lead, {
      count: formatCount(state.count),
      comparison: comparedWithStarlink(state.count, STARLINK_SNAPSHOT.count, state.locale),
      ceiling: formatCount(1_000_000),
    });
  }
  drawBars(state.count, copy);
  root.querySelector(".dock")?.classList.toggle("is-open", state.sheetOpen);
  const scrim = root.querySelector("#scrim") as HTMLElement | null;
  if (scrim) scrim.hidden = !state.sheetOpen;
  const sheet = root.querySelector("[data-action='sheet']");
  if (sheet) sheet.textContent = state.sheetOpen ? copy.chrome.close : copy.chrome.controls;
  const drawer = root.querySelector("#sources") as HTMLElement | null;
  if (drawer) drawer.hidden = !state.sourcesOpen;
}

function storyText(story: string | null, copy: Catalog): string {
  if (story === REPORTED_AIM.id) return copy.timeline.aimBody;
  if (story === "first" || story === "ten" || story === "half" || story === "full") return copy.timeline.requirements[story];
  return copy.timeline.defaultStory;
}

function drawBars(count: number, copy: Catalog): void {
  const host = root?.querySelector("#bars");
  if (!host) return;
  const rows = [
    { name: copy.compare.shown, value: count, color: "#e2b06a", nearly: false },
    { name: copy.compare.starlink, value: STARLINK_SNAPSHOT.count, color: "#8fd0c8", nearly: true },
    { name: copy.compare.ceiling, value: 1_000_000, color: "#efeae2", nearly: false },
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
    value.textContent = row.nearly ? fill(copy.compare.nearly, { count: formatCount(row.value) }) : formatCount(row.value);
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
