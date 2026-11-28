export type Locale = "en" | "zh-Hans";

export interface Catalog {
  meta: { lang: string; title: string; description: string };
  chrome: {
    eyebrow: string;
    atlasWord: string;
    banner: string;
    fps: string;
    sources: string;
    controls: string;
    close: string;
    langGroup: string;
  };
  stamp: { title: string; date: string; callSign: string };
  lede: string;
  view: { heading: string; group: string; globe: string; plate: string; webglTitle: string };
  density: { heading: string; group: string; milestones: string };
  shells: { heading: string; group: string; all: string; low: string; sso: string; lowTag: string; ssoTag: string; hint: string };
  scale: { heading: string; group: string; true: string; hint: string };
  clock: {
    heading: string;
    group: string;
    pause: string;
    real: string;
    spin: string;
    hint: string;
  };
  camera: { heading: string; group: string; overview: string; equator: string; pole: string; hint: string };
  grant: { heading: string; items: [string, string, string, string, string] };
  debate: { heading: string; group: string; hint: string; orderLink: string };
  timeline: {
    heading: string;
    next: string;
    past: string;
    aimDetailLabel: string;
    aimBody: string;
    defaultStory: string;
    requirements: { first: string; ten: string; half: string; full: string };
  };
  compare: {
    heading: string;
    lead: string;
    linear: string;
    log: string;
    shown: string;
    starlink: string;
    ceiling: string;
    nearly: string;
    fine: string;
  };
  sources: {
    kicker: string;
    title: string;
    intro: string;
    dates: { "fcc-order": string; "da-26-113": string; bbc: string; cnbc: string; sfn: string };
    excerpts: { "fcc-order": string; "da-26-113": string; bbc: string; cnbc: string; sfn: string };
  };
  debatePoints: {
    environment: { title: string; paragraphs: [string, string] };
    sky: { title: string; paragraphs: [string, string] };
    million: { title: string; paragraphs: [string, string, string] };
  };
  aria: { globe: string; plate: string };
  caption: { globe: string; plate: string; trueScale: string; exaggerated: string; tail: string };
  perf: { globe: string; plate: string; fps: string; hidden: string };
  notes: { noWebgl: string; globeFailed: string; placing: string; steppedDown: string };
}
