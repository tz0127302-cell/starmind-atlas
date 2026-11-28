# Starmind Atlas

An unofficial educational atlas of the orbit the U.S. FCC authorized for SpaceX’s Starmind plan: up to one million data-center satellites in low Earth orbit.

On 25 November 2026 the FCC Space Bureau granted, in part, the application of Space Exploration Holdings LLC for the SpaceX Orbital Data Center System. File `SAT-LOA-20260108-00016`, call sign `S00798`. The grant is a radio authorization with a deployment schedule. It is not a launch, and it is not evidence that a million satellites will fly. BBC reported that it is unclear whether a million will be launched, or whether SpaceX sought a higher number than it will use.

**Live demo:** https://tz0127302-cell.github.io/starmind-atlas/

The demo is published from `main` by GitHub Pages. In the repository settings, Pages → Build and deployment → Source should be **GitHub Actions**.

![Starmind Atlas, 10,000-point preset: Earth, six nominal shells, and the license clock](docs/atlas.jpg)

The picture above is the running app at its 10,000-point preset. The frame-rate number in the corner is the capture machine under software WebGL, not a performance target. See [Performance](#performance).

## 中文简介

Starmind Atlas 是一个非官方的教育向互动图集，用来看懂 SpaceX 的 Starmind（轨道数据中心）计划在纸面上长什么样。2026 年 11 月 25 日，美国联邦通信委员会（FCC）空间局部分批准了 Space Exploration Holdings LLC 的申请：最多 100 万颗非对地静止轨道卫星，文件号 SAT-LOA-20260108-00016，呼号 S00798。

请把「一百万」读成授权上限，而不是已经发射的数量。BBC 写过：目前并不清楚是否真会发射一百万颗，也不清楚 SpaceX 申请的数字是否高于它实际会使用的数量。批准不等于发射。

图集把授权书上的六个名义壳层画成示意分布。你可以开关壳层和倾角族、在 1 万 / 10 万 / 100 万以及里程碑数量之间切换、旋转和缩放，并对照 2033–2040 年的部署期限和一份写明日期的 Starlink 报道数字。页眉有 English / 中文 开关，选择会记在这个浏览器里。第一次打开、还没有选择时，如果浏览器语言以 zh 开头，界面默认是中文。它不是 SpaceX 或 FCC 的产品，也不提供官方星历。本地运行：`npm install` 然后 `npm run dev`。

## What you can do

- Spin a globe, or switch to a flat plate if you prefer it or if WebGL2 is missing. Drag to look around, scroll or pinch to zoom, and use Overview, Equator, and Pole to reframe. `R` resets the camera.
- Turn shells on and off, or keep only the low-inclination family (about 30°) or the sun-synchronous family.
- Draw 10,000, 100,000, or 1,000,000 points, or jump to a license milestone: 1 satellite, 10%, 50%, 100%.
- Stretch altitude so the shells separate, or switch back to true radial scale. The kilometre labels do not change.
- Read the 2026–2040 license clock, including a hollow mark for a reported 2027 launch hope that is not a license date.
- Compare the number on screen with a cited Starlink snapshot, on a linear bar and a log bar.
- Open Sources for the order and the newsroom links. The Debate section is short, attributed criticism, not a manifesto.
- Switch the whole interface between English and 中文. The choice is remembered in this browser. A first visit with no saved choice follows the browser language when it starts with `zh`.

## What the order actually says

The 25 November 2026 grant stamp describes an NGSO constellation of 1,000,000 satellites in shells spanning 50 km, from 500 to 1,002 km, at about 30° and at sun-synchronous inclinations. It then lists six nominal bands:

| Nominal altitude | Inclination |
| --- | --- |
| 550–568 km | 26–32° |
| 565–585 km | 97.7° |
| 686–718 km | 30° |
| 707–744 km | 97.2° |
| 946–978 km | 30° |
| 967–1,002 km | 99.4° |

Some of those bands overlap in altitude. They are different inclinations.

The scope of the grant is backup and emergency telemetry, tracking, and command in 18.8–19.3 GHz (space-to-Earth) and 28.6–29.1 GHz (Earth-to-space), unprotected and non-interference. The order says the primary links are optical, including optical links with Starlink.

The license becomes null and void if the schedule is missed:

- one satellite in its assigned orbit and operating by 25 November 2033
- 10% by 25 November 2035
- 50% by 25 November 2038
- the rest by 25 November 2040

Ten percent of 1,000,000 is 100,000, and half is 500,000. Those two products are arithmetic done here, not extra figures printed in the order.

The February 2026 application, as accepted in [DA 26-113](https://docs.fcc.gov/public/attachments/DA-26-113A1.txt), described altitudes from 500 to 2,000 km. The November grant stamp says 500 to 1,002 km. BBC’s “500–2,000 km” matches the application. This atlas draws the grant.

Satellites that will operate above 600 km need a modification with a final debris plan before deployment. SpaceX’s request to waive atmospheric re-entry is deferred.

## Methodology

The picture is a schematic, not an ephemeris. The grant does not publish how many satellites sit in each shell, or how many planes each shell has.

- Earth radius is the conventional 6,371 km. The gravitational parameter μ is 398,600.4418 km³/s². Neither number comes from the order. They only drive the drawing and the period readout (about 95.5 minutes at 550 km).
- Satellites are split evenly across the six nominal bands. The remainder goes to the lower bands.
- Inside a band, altitude is uniform across the reported range. Inclination is uniform from 26° to 32° on that one band, and fixed where the grant prints a single angle. RAAN and mean anomaly come from a hash seeded with `20261125`, so growing the sample does not reshuffle satellites already drawn.
- Each band also draws six sample orbit lines so you can see the inclination. Six is a drawing choice.
- “True” scale uses physical radius. ×2.4 and ×4 multiply only the altitude above the surface. The legend stays in real kilometres.
- Orbits are circular and the argument of perigee is zero. Nothing precesses. One clock drives the satellites and, if you leave it on, the Earth’s spin. 600× is the default so motion is visible. Real time is available and will look almost still. Reduced-motion preferences start paused.
- The Starlink comparison uses **nearly 11,200**, the figure Spaceflight Now reported on 26 November 2026 and attributed to Jonathan McDowell. BBC the same week wrote “more than 10,000.” The chart does not pretend either number is a live census. One million divided by 11,200 is about 89, and the copy says “about,” because the source said “nearly.”

Points are one `THREE.Points` draw with positions computed in the vertex shader. The app does not build a million meshes.

## Official, and unofficial

This is not a SpaceX product and not an FCC product. An authorization is not a launch campaign. The Debate panel collects criticism already reported by BBC, CNBC, and Spaceflight Now — environmental review, the night sky, and whether a million satellites will actually be built — and links back to those pieces and to the order. It does not add a new argument.

## Sources

- [FCC Space Bureau order, 25 November 2026 (PDF)](https://eu-assets.contentstack.com/v3/assets/blt23eb5bbc4124baa6/bltf4cdf2af47159e12/6b071c5f5506bb38bca5b0ec/FCC_report_and_order_on_SpaceX_Starmind_AI_constellation_11-25-2026.pdf) — Memorandum Opinion and Order and Authorization, ICFS File No. SAT-LOA-20260108-00016, call sign S00798. The PDF is the text circulated with coverage of the grant.
- [DA 26-113](https://docs.fcc.gov/public/attachments/DA-26-113A1.txt) — Space Bureau public notice, 4 February 2026, accepting the application for filing.
- [BBC News, November 2026](https://www.bbc.com/news/articles/cwp836l8n1jgo) — Max Matza. The “higher number than it will use” line is quoted from this piece.
- [CNBC, 25 November 2026](https://www.cnbc.com/2026/11/25/spacex-fcc-satellite-approval.html) — Lora Kolodny and Annie Palmer, including the Earthjustice criticism of the missing environmental review.
- [Spaceflight Now, 26 November 2026](https://spaceflightnow.com/2026/11/26/fcc-green-lights-spacexs-plan-to-launch-1-million-starmind-data-center-satellites/) — Will Robinson-Smith. Milestones, the reported Q3 2027 remark, the Starlink snapshot, and the deferred disposal waiver.

## Performance

Default sample is 100,000 points on a desktop with more than 4 CPU cores and more than 4 GB reported, and 10,000 on a phone, a narrow window, or a smaller machine. 1,000,000 is one click, and it is one draw call, but it is a real fill-rate cost. If the globe stays under 22 fps for about 2.5 seconds, the sample steps down and says so. You can turn it back up.

The plate view draws at most 8,000 dots plus the orbit lines, using the same elements. It is the fallback when WebGL2 is missing, and it is also a manual toggle.

There is no tracker, no account, and no API key. Earth images are stored in the repo.

## Run locally

Node 22 or newer.

```bash
npm install
npm run dev
```

```bash
npm test
npm run build
npm run preview
```

`npm test` runs Vitest on the shell math, the milestone dates, and the count formatters. `npm run build` typechecks, then bundles. GitHub Actions runs tests and the production build on pull requests and pushes. A second workflow deploys `main` to GitHub Pages with the base path `/starmind-atlas/`.

## Contributing

Keep new orbital numbers tied to a source, and do not present a drawing choice — planes per shell, an even split, an exaggerated altitude — as if the FCC had published it. `npm test` should stay green. The license is MIT.

## Textures

- Day: NASA Visible Earth / Blue Marble, land surface, ocean color, and sea ice. Wikimedia Commons file `Land ocean ice 2048.jpg`. Public domain.
- Night: NASA Earth at Night. Wikimedia Commons file `The earth at night.jpg`. Public domain.

Both files live in `public/textures/`. See `public/textures/CREDITS.txt`.

## License

[MIT](LICENSE). Copyright (c) 2026 starmind-atlas contributors.
