export interface SourceLink {
  label: string;
  url: string;
}

export interface Source {
  id: string;
  publisher: string;
  title: string;
  date: string;
  url: string;
  excerpt: string;
}

export interface DebatePoint {
  title: string;
  paragraphs: string[];
  links: SourceLink[];
}

export const ORDER_PDF =
  "https://eu-assets.contentstack.com/v3/assets/blt23eb5bbc4124baa6/bltf4cdf2af47159e12/6b071c5f5506bb38bca5b0ec/FCC_report_and_order_on_SpaceX_Starmind_AI_constellation_11-25-2026.pdf";

export const SOURCES: readonly Source[] = [
  {
    id: "fcc-order",
    publisher: "FCC Space Bureau",
    title: "Memorandum Opinion and Order and Authorization",
    date: "25 November 2026",
    url: ORDER_PDF,
    excerpt:
      "Granted in part and deferred in part, with conditions. ICFS File No. SAT-LOA-20260108-00016, call sign S00798, licensee Space Exploration Holdings, LLC. The grant stamp describes an NGSO constellation of 1,000,000 satellites in shells spanning 50 km from 500 to 1,002 km, and lists six nominal altitude and inclination bands. Scope of the grant: “Authority for radiofrequency communications for backup and emergency telemetry, tracking, & command (TT&C) for a constellation of 1,000,000 NGSO satellites to operate as data centers in space.”",
  },
  {
    id: "da-26-113",
    publisher: "FCC Space Bureau",
    title: "Public Notice DA 26-113, application accepted for filing",
    date: "4 February 2026",
    url: "https://docs.fcc.gov/public/attachments/DA-26-113A1.txt",
    excerpt:
      "The notice accepts SpaceX’s 30 January 2026 application for a system of up to one million satellites. It describes the application — not the later grant — as altitudes from 500 km to 2,000 km, in 30-degree and sun-synchronous inclinations, shells spanning up to 50 km, relying primarily on optical inter-satellite links. The November grant stamp narrows the altitude range to 500–1,002 km.",
  },
  {
    id: "bbc",
    publisher: "BBC News",
    title: "Musk's plan to send a million SpaceX data satellites into space approved",
    date: "November 2026",
    url: "https://www.bbc.com/news/articles/cwp836l8n1jgo",
    excerpt:
      "Max Matza. “It is unclear whether a million satellites will indeed be launched or whether SpaceX has sought approval for a higher number than it will use.” The piece also describes Starlink as “more than 10,000 satellites,” quotes Amazon calling the plan a “lofty ambition rather than a real plan,” and reports astronomers saying the constellation would “significantly undermine” the public’s ability to study the night sky.",
  },
  {
    id: "cnbc",
    publisher: "CNBC",
    title: "SpaceX wins FCC approval to deploy 1 million orbital data center satellites",
    date: "25 November 2026",
    url: "https://www.cnbc.com/2026/11/25/spacex-fcc-satellite-approval.html",
    excerpt:
      "Lora Kolodny and Annie Palmer. Reports that Jan Hasselman, a senior attorney at Earthjustice, criticized the FCC for deciding on a holiday week and approving the proposal without environmental review, which he said the National Environmental Policy Act required. Also reports Amazon’s petition language, including “lofty ambition rather than a real plan” and a claim that delivery would take “centuries.”",
  },
  {
    id: "sfn",
    publisher: "Spaceflight Now",
    title: "FCC green lights SpaceX’s plan to launch 1 million ‘Starmind’ data center satellites",
    date: "26 November 2026",
    url: "https://spaceflightnow.com/2026/11/26/fcc-green-lights-spacexs-plan-to-launch-1-million-starmind-data-center-satellites/",
    excerpt:
      "Will Robinson-Smith. Reports the 25 November 2033 / 2038 / 2040 milestones, Musk’s Q3 2027 remark at a Baron Capital talk (“We’ll start off slow, but then it will ramp to significant volume probably in ’28 and then very large volume in ’29”), and a Starlink census of “nearly 11,200” spacecraft citing Jonathan McDowell. Also reports the deferred request to dispose of satellites above 600 km without atmospheric re-entry.",
  },
];

export const DEBATE: readonly DebatePoint[] = [
  {
    title: "Environmental review",
    paragraphs: [
      "CNBC reported that Jan Hasselman, a senior attorney at Earthjustice, criticized the FCC for issuing the decision on a holiday week and for approving the proposal without the environmental review he said NEPA required.",
      "The order says the Bureau will not require further NEPA review. It treats Commission-licensed space operations as extraterritorial, dismisses environmental comments as outside the Commission’s authority, and points to the FAA for the environmental effects of launches.",
    ],
    links: [
      { label: "CNBC", url: "https://www.cnbc.com/2026/11/25/spacex-fcc-satellite-approval.html" },
      { label: "Order", url: ORDER_PDF },
    ],
  },
  {
    title: "The night sky",
    paragraphs: [
      "BBC reported that the American Astronomical Society was “disheartened and dismayed,” and that the constellation would “significantly undermine” decades of public investment and the ability of astronomers and the public to study the night sky.",
      "The order denies the AAS petition. It says effects on optical astronomy sit outside the Commission’s radiofrequency rules, and it treats a SpaceX commitment to coordinate with the National Science Foundation as sufficient. Spaceflight Now quoted the AAS saying the license still does not impose a formal coordination requirement.",
    ],
    links: [
      { label: "BBC", url: "https://www.bbc.com/news/articles/cwp836l8n1jgo" },
      { label: "Spaceflight Now", url: "https://spaceflightnow.com/2026/11/26/fcc-green-lights-spacexs-plan-to-launch-1-million-starmind-data-center-satellites/" },
    ],
  },
  {
    title: "Whether a million will fly",
    paragraphs: [
      "BBC: “It is unclear whether a million satellites will indeed be launched or whether SpaceX has sought approval for a higher number than it will use.”",
      "CNBC reported that Amazon’s petition called Starmind a “lofty ambition rather than a real plan” and said it would take “centuries” to build. The FCC denied the petition.",
      "Spaceflight Now reported a separate, earlier hope: Musk, at a Baron Capital talk, anticipated a first launch in the third quarter of 2027. That is not a condition of the license. The license’s first deadline is 25 November 2033.",
    ],
    links: [
      { label: "BBC", url: "https://www.bbc.com/news/articles/cwp836l8n1jgo" },
      { label: "CNBC", url: "https://www.cnbc.com/2026/11/25/spacex-fcc-satellite-approval.html" },
      { label: "Spaceflight Now", url: "https://spaceflightnow.com/2026/11/26/fcc-green-lights-spacexs-plan-to-launch-1-million-starmind-data-center-satellites/" },
    ],
  },
];
