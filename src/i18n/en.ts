import { DEBATE, SOURCES } from "../data/sources";
import { MILESTONES, REPORTED_AIM } from "../lib/milestones";
import type { Catalog } from "./types";

const byId = Object.fromEntries(SOURCES.map((source) => [source.id, source]));

export const en: Catalog = {
  meta: {
    lang: "en",
    title: "Starmind Atlas",
    description:
      "Unofficial educational atlas of the FCC's 25 November 2026 authorization for SpaceX's Starmind orbital data-center constellation.",
  },
  chrome: {
    eyebrow: "Unofficial educational atlas",
    atlasWord: "Atlas",
    banner:
      "A grant is not a launch. The million is a ceiling, and reporters have noted it may be higher than the number SpaceX flies.",
    fps: "fps",
    sources: "Sources",
    controls: "Controls",
    close: "Close",
    langGroup: "Language",
  },
  stamp: { title: "Granted in part", date: "25 Nov 2026", callSign: "Call sign S00798" },
  lede: "On 25 November 2026 the FCC authorized Space Exploration Holdings LLC to deploy up to 1,000,000 non-geostationary satellites. That authorizes radios and a schedule. It does not put the satellites in orbit. BBC reported it is unclear whether a million will be launched, or whether SpaceX sought a higher number than it will use.",
  view: {
    heading: "View",
    group: "View",
    globe: "Globe",
    plate: "Plate",
    webglTitle: "WebGL2 is unavailable, so the plate is the view.",
  },
  density: { heading: "How many to draw", group: "Density", milestones: "Milestone counts" },
  shells: {
    heading: "Shells",
    group: "Inclination family",
    all: "All six",
    low: "About 30°",
    sso: "Sun-synchronous",
    lowTag: "low inclination",
    ssoTag: "sun-synchronous",
    hint: "Even split across the six nominal bands on the grant stamp. Each band also draws six sample orbit lines so the inclination is readable. The order does not publish planes per shell, or how many satellites sit in each band. Overlapping altitudes are different inclinations.",
  },
  scale: {
    heading: "Altitude scale",
    group: "Altitude exaggeration",
    true: "True",
    hint: "Exaggeration stretches only the height above Earth so the shells separate. The kilometre labels stay real. A 550 km orbit in this model takes about {period}.",
  },
  clock: {
    heading: "Clock",
    group: "Time scale",
    pause: "Pause",
    real: "Real",
    spin: "Rotate the Earth on the same clock",
    hint: "600× turns a 96-minute orbit into about ten seconds. Real time will look almost still. Pause follows a reduced-motion setting.",
  },
  camera: {
    heading: "Camera",
    group: "Camera",
    overview: "Overview",
    equator: "Equator",
    pole: "Pole",
    hint: "Drag to look around. Scroll or pinch to zoom. The buttons ease back to a framed view.",
  },
  grant: {
    heading: "What the order grants",
    items: [
      "Backup and emergency TT&C only, in 18.8–19.3 GHz down and 28.6–29.1 GHz up, unprotected and non-interference. Primary links are optical, including with Starlink, as SpaceX described and the order restates.",
      "Shells spanning 50 km from 500 to 1,002 km, near 30° and sun-synchronous. The February application had said 500–2,000 km. This atlas follows the November grant stamp. BBC’s wider range matches the application.",
      "One satellite operating by 25 November 2033, 10% by 2035, 50% by 2038, the rest by 2040. Miss the schedule and the authorization becomes null and void.",
      "Above 600 km, a modification with a final debris plan is required before deployment. The request to skip atmospheric re-entry, including heliocentric disposal, is deferred.",
      "Spaceflight Now, citing SpaceX, described a deployed satellite about 75 m across and 30 m tall. That size is not in the grant stamp.",
    ],
  },
  debate: {
    heading: "Debate",
    group: "Debate",
    hint: "Public criticism reported in coverage. Short, attributed, and linked. This is not a SpaceX or FCC comment.",
    orderLink: "Order",
  },
  timeline: {
    heading: "License clock",
    next: "Next deadline {date} · {days} days",
    past: "Every milestone date on this clock is in the past.",
    aimDetailLabel: "reported aim",
    aimBody: REPORTED_AIM.detail,
    defaultStory:
      "The first license deadline, 25 November 2033, sits halfway on the calendar between the grant and the 2040 completion date. These are conditions, not a forecast. The hollow mark is a reported hope of a 2027 launch, centered in that quarter for drawing only.",
    requirements: {
      first: MILESTONES[0].requirement,
      ten: MILESTONES[1].requirement,
      half: MILESTONES[2].requirement,
      full: MILESTONES[3].requirement,
    },
  },
  compare: {
    heading: "Against a reported Starlink snapshot",
    lead: "Showing {count}, {comparison}. Ceiling remains {ceiling}.",
    linear: "Linear",
    log: "Log",
    shown: "Shown",
    starlink: "Starlink",
    ceiling: "Ceiling",
    nearly: "nearly {count}",
    fine: "Linear bars use the 1,000,000 ceiling as the full width. A non-zero bar is at least a sliver so it stays visible. “Nearly 11,200” is Spaceflight Now on 26 November 2026, citing Jonathan McDowell. BBC wrote “more than 10,000.” Neither number is a live census.",
  },
  sources: {
    kicker: "Record",
    title: "Sources",
    intro:
      "Paraphrases are ours and labeled. Quotations keep the wording of the cited piece. The November order PDF linked here is the text circulated with coverage of the grant; the adoption date, file number, and call sign identify it. DA 26-113 is the Commission’s own acceptance notice.",
    dates: {
      "fcc-order": byId["fcc-order"]?.date ?? "",
      "da-26-113": byId["da-26-113"]?.date ?? "",
      bbc: byId.bbc?.date ?? "",
      cnbc: byId.cnbc?.date ?? "",
      sfn: byId.sfn?.date ?? "",
    },
    excerpts: {
      "fcc-order": byId["fcc-order"]?.excerpt ?? "",
      "da-26-113": byId["da-26-113"]?.excerpt ?? "",
      bbc: byId.bbc?.excerpt ?? "",
      cnbc: byId.cnbc?.excerpt ?? "",
      sfn: byId.sfn?.excerpt ?? "",
    },
  },
  debatePoints: {
    environment: { title: DEBATE[0].title, paragraphs: [DEBATE[0].paragraphs[0] ?? "", DEBATE[0].paragraphs[1] ?? ""] },
    sky: { title: DEBATE[1].title, paragraphs: [DEBATE[1].paragraphs[0] ?? "", DEBATE[1].paragraphs[1] ?? ""] },
    million: {
      title: DEBATE[2].title,
      paragraphs: [DEBATE[2].paragraphs[0] ?? "", DEBATE[2].paragraphs[1] ?? "", DEBATE[2].paragraphs[2] ?? ""],
    },
  },
  aria: {
    globe: "Schematic globe of Earth with the six nominal Starmind shells drawn as points and sample orbit lines.",
    plate: "Flat plate of Earth and the nominal shells. Drag to rotate, scroll to zoom.",
  },
  caption: {
    globe: "Inertial globe.",
    plate: "Plate, same elements as the globe.",
    trueScale: "True radial scale.",
    exaggerated: "Altitude exaggerated ×{scale} so the shells separate.",
    tail: "Sample orbits, not an official ephemeris.",
  },
  perf: {
    globe: "{count} points · one draw call",
    plate: "{count} in the model · plate draws {shown} dots",
    fps: " · {fps} fps",
    hidden: " Every shell is hidden.",
  },
  notes: {
    noWebgl: "No WebGL2 here. The plate is the atlas.",
    globeFailed: "The globe could not start. The plate is the atlas.",
    placing: "Placing satellites…",
    steppedDown: "Frame rate stayed under 22 fps, so the sample stepped down. You can turn it back up.",
  },
};
