// Scenario notes, context and credits for Shadow Watch.
// Context lines summarise published reporting and link to it. They are not part of the detection record.
export const ORDER = ['venezuela'];
// The edge of each detailed window, drawn as a brass box on the world view.
export const BOXES = { klang: [100.2, 2.0, 102.0, 3.7], hormuz: [55.4, 24.6, 58.6, 27.1], venezuela: [-66.6, 10.0, -63.4, 12.0], blacksea: [36.2, 44.2, 38.5, 45.5] };
export const WORLD = {
  short: 'December 2025', when: 'where the records meet', title: 'Every sea in December 2025, with the sanctions then in force',
  where: 'Ships: every sea between 80° south and 80° north, 8 to 31 December 2025, loaded for the area you draw · Sanctions: every country, as recorded to December 2025',
  intro: 'The last month of the sanctions record and the first weeks of Shadow Watch\'s live record. Countries are shaded by the sanction cases in force against them. Click round a stretch of sea and the ships seen there are loaded, a day at a time or down to an hour, as each satellite pass comes in.',
  caveat: 'Satellites do not look everywhere every day. Radar passes concentrate on coasts, Europe and the main shipping lanes, and optical images need daylight and clear sky. Open ocean with no points was mostly not looked at that day. It was not seen to be empty.',
};

// Detailed windows cut from the 2017 to 2025 archive, a few months either side of a month when sanctions changed.
// The cases themselves are read from the sanctions record when a window opens; nothing about them is written here.
export const YEARS = { short: '2017 to 2025', when: 'day by day' };
export const WINDOWS = {
  'iran-2018': {
    short: 'Iran', when: 'Jun–Oct 2018', u: 'IRN', key: '2018-08', from: '2018-06-01', to: '2018-10-31', box: [47.5, 20.5, 63.5, 30.6],
    title: 'Iran, the Gulf and the Gulf of Oman, June to October 2018', where: 'The Gulf, the Strait of Hormuz, the Gulf of Oman and the approaches off Ras al Hadd · 1 June to 31 October 2018 · radar only',
    note: 'The box takes in the whole Gulf and the Gulf of Oman, so it includes the ports and anchorages of Iran\'s neighbours, Fujairah among them, as well as Iran\'s own. Optical images in this record start on 1 January 2019, so this window has radar sightings only.',
  },
  'venezuela-2018': {
    short: 'Venezuela', when: 'Sep 2018–Mar 2019', u: 'VEN', key: '2018-11', from: '2018-09-01', to: '2019-03-31', box: [-73.5, 9.4, -59.5, 15.0],
    title: 'The Venezuelan coast, September 2018 to March 2019', where: 'From the Gulf of Venezuela to the Gulf of Paria, with Aruba, Curaçao, Bonaire and the open sea to their north · 1 September 2018 to 31 March 2019',
    note: 'The box takes in Aruba, Curaçao, Bonaire, Trinidad and Tobago and the islands north of it, whose ports and terminals handle traffic of their own. Optical images in this record start on 1 January 2019, so the first four months are radar only.',
  },
  'russia-2022': {
    short: 'Russia', when: 'Dec 2021–Apr 2022', u: 'RUS', key: '2022-02', from: '2021-12-01', to: '2022-04-30', box: [27.2, 40.8, 41.9, 47.5],
    title: 'The Black Sea and the Sea of Azov, December 2021 to April 2022', where: 'The whole Black Sea and the Sea of Azov, from the Bosporus and Odesa to Crimea, Novorossiysk and the coast to Georgia · 1 December 2021 to 30 April 2022',
    note: 'One of the two Sentinel-1 radar satellites stopped working on 23 December 2021, so there are far fewer radar sightings from then on. Compare the share not broadcasting, not the number of ships. The box takes in every Black Sea coast, so Ukrainian, Romanian, Bulgarian, Turkish and Georgian waters as well as Russian ones.',
  },
  'russia-2022-12': {
    short: 'Russia', when: 'Oct 2022–Feb 2023', u: 'RUS', key: '2022-12', from: '2022-10-01', to: '2023-02-28', box: [27.2, 40.8, 41.9, 47.5],
    title: 'The Black Sea and the Sea of Azov, October 2022 to February 2023', where: 'The whole Black Sea and the Sea of Azov, from the Bosporus and Odesa to Crimea, Novorossiysk and the coast to Georgia · 1 October 2022 to 28 February 2023',
    note: 'The same box as the February 2022 window, ten months later. It takes in every Black Sea coast, not only Russia\'s.',
  },
  'denmark-2025': {
    short: 'Danish straits', when: 'Apr–Jun 2025', u: 'RUS', key: '2025-05', from: '2025-04-01', to: '2025-06-30', open: '2025-05-20T06:00', box: [1.0, 53.0, 17.0, 59.5], sat: [-4.0, 49.0, 31.0, 66.5], tracks: 'denmark-2025',
    title: 'Tankers in the Danish straits, April to June 2025', where: 'From the southern North Sea, off England and the Netherlands, to Bornholm: the German Bight and the mouth of the Eider, the coast of Jutland, the Skagerrak, the Kattegat, the Belts, the Sound and the western Baltic · 1 April to 30 June 2025',
    note: 'Tankers are followed across the whole brass box, as far as the Danish stations reach. Silences are counted only in the inner waters those stations cover closely: the straits, the western Baltic to Bornholm, the Skagerrak and the coast of Jutland to the mouth of the Eider. Out in the open North Sea ships pass in and out of reach of offshore receivers, so a gap there says nothing about the ship. Satellite sightings are drawn for the whole region, from the North Sea to the Gulf of Finland. A silence in the inner waters can still be a ship at berth with its transponder off, a receiver fault or a ship behind land. The sanctions list record is the OpenSanctions snapshot of 2 August 2026; the listing dates are the ones it gives.',
  },
};
export const WIN_ORDER = ['russia-2022', 'russia-2022-12', 'denmark-2025', 'iran-2018', 'venezuela-2018'];

export const SCENARIOS = {
  klang: {
    short: 'Port Klang', when: 'Jul 2026', title: 'Port Klang and the Malacca Strait, July 2026',
    where: 'Malaysia · 1 to 21 July 2026 · the strait from Port Klang south towards Port Dickson',
    open: '2026-07-08T12:00:00',
    intro: 'In July 2026 Iranian oil was reported moving east through the Malacca Strait to be passed from ship to ship off Malaysia and carried on to China, while Iranian container ships called at Port Klang. This window covers the strait as those ships passed through it.',
    caveat: 'This is one of the busiest stretches of water in the world, and most of what is drawn here is ordinary traffic. Many of the unmatched detections are small craft that carry no transponder: switch on the 120 m filter under Layers to set them aside. The transfer anchorage off Johor named in the reporting lies south-east of the brass box and is not in this record.',
    context: [
      { date: '2026-07-01', label: '1 July 2026', text: 'A group that tracks Iranian shipping counted nine or more tankers carrying Iranian crude and petrochemicals through the Malacca Strait, probably heading for ship-to-ship transfers off Johor.', src: 'United Against Nuclear Iran, shipping update', url: 'https://www.unitedagainstnucleariran.com/blog/iran-shipping-update-july-1-2026' },
      { date: '2026-07-06', label: '3 to 6 July 2026', text: 'More Iran-flagged tankers were tracked heading for the same Malaysian anchorage, and an Iranian container ship left Colombo for Port Klang.', src: 'United Against Nuclear Iran, shipping update', url: 'https://www.unitedagainstnucleariran.com/analysis/iran-shipping-update-july-6-2026' },
      { date: '2026-07-15', label: '15 July 2026', text: 'Two Iranian container ships went alongside at the Westport terminal in Port Klang while two others waited at anchor.', src: 'United Against Nuclear Iran, shipping update', url: 'https://www.unitedagainstnucleariran.com/index.php/analysis/iran-shipping-update-july-15-2026' },
      { date: '2026-07-20', label: '20 July 2026', text: 'Four Iranian container ships were reported at anchor off Port Klang. A fifth had sailed and was described as open to interception under the United States blockade.', src: 'United Against Nuclear Iran, shipping update', url: 'https://www.unitedagainstnucleariran.com/analysis/iran-shipping-update-july-20-2026' },
    ],
  },
  hormuz: {
    short: 'Hormuz', when: 'Feb–Apr 2026', title: 'The Strait of Hormuz, February to April 2026',
    where: 'Iran, Oman and the UAE · 22 February to 6 April 2026 · the strait and the Fujairah and Khor Fakkan anchorages',
    open: '2026-03-13T23:00:00',
    intro: 'Strikes on Iran at the end of February 2026 were followed by attacks on shipping and the near-closure of the strait. Traffic collapsed, hundreds of ships waited at anchor on either side, and transponder signals across the region stopped being reliable.',
    caveat: 'Satellite navigation and transponder signals were jammed and spoofed across this area for most of the window. A ship drawn in red here may have been broadcasting honestly and not been received, or been received in the wrong place. On some days almost nothing matches at all. In this window the red points show where the transponder picture failed, and cannot by themselves show intent.',
    context: [
      { date: '2026-02-28', label: '28 February 2026', text: 'Movement through the strait was badly disrupted from this date. Within a day a maritime intelligence firm had counted more than a thousand ships affected by positioning and transponder interference.', src: 'Fox News, citing Windward', url: 'https://www.foxnews.com/world/strait-hormuz-maritime-incidents-follow-us-israeli-operation-epic-fury-strikes-iran.print' },
      { date: '2026-03-04', label: '4 March 2026', text: 'Tanker traffic through the strait was running at less than a tenth of normal. A naval advisory noted that no formal legal closure had been declared.', src: 'gCaptain', url: 'https://gcaptain.com/strait-of-hormuz-traffic-grinds-to-near-halt-as-security-threat-remains-critical-advisory-warns/' },
      { date: '2026-03-09', label: '9 March 2026', text: 'A naval information centre logged over six hundred positioning disruptions in one day, and trackers noted six laden tankers silent on transponders for more than two days west of the strait.', src: 'gCaptain', url: 'https://gcaptain.com/critical-threat-persists-in-hormuz-as-attacks-and-gps-jamming-shake-shipping' },
      { date: '2026-03-11', label: '11 March 2026', text: 'A Thai bulk carrier was attacked near the strait. Analysts expected the number of dark vessels to rise and noted that Gulf states were jamming satellite navigation in self-defence.', src: 'Chatham House', url: 'https://www.chathamhouse.org/2026/03/conflict-strait-hormuz-spilling-indian-ocean' },
    ],
  },
  venezuela: {
    short: 'Venezuela', when: 'Dec 2025–Jan 2026', title: 'The Venezuelan oil coast, December 2025 to January 2026',
    where: 'Venezuela · 8 December 2025 to 21 January 2026 · Puerto La Cruz, the Jose terminal and Margarita',
    open: '2026-01-05T23:00:00',
    intro: 'The United States began seizing tankers carrying Venezuelan oil in December 2025, declared a blockade of sanctioned tankers, and on 3 January 2026 captured the Venezuelan president. Tankers were reported leaving with their transponders off. This window covers the main crude export coast across those weeks.',
    caveat: 'Radar coverage here is thin: most Sentinel-1 scenes over this coast have no published detections, so the record leans on optical images, which need clear daylight. Fishing boats and coastal craft without transponders make up much of the red. The 120 m filter under Layers isolates the larger hulls.',
    context: [
      { date: '2025-12-10', label: '10 December 2025', text: 'United States forces made their first seizure of a tanker carrying Venezuelan crude.', src: 'Al Jazeera', url: 'https://www.aljazeera.com/news/2026/1/21/us-seizes-a-seventh-venezuela-linked-oil-tanker' },
      { date: '2025-12-16', label: '16 December 2025', text: 'Washington announced a blockade aimed at sanctioned tankers sailing to or from Venezuela.', src: "FDD's Long War Journal", url: 'https://www.longwarjournal.org/?p=126312' },
      { date: '2026-01-03', label: '3 January 2026', text: 'A United States military operation seized President Nicolás Maduro and flew him out of the country.', src: 'PBS NewsHour, Associated Press timeline', url: 'https://pbs.org/newshour/world/a-timeline-of-u-s-military-escalation-against-venezuela-leading-to-maduros-capture' },
      { date: '2026-01-05', label: '5 January 2026', text: 'A tanker-tracking service estimated that between four and sixteen tankers had slipped past the blockade in the two days after the capture.', src: 'Bloomberg Law', url: 'https://news.bloomberglaw.com/international-trade/venezuela-oil-blockade-dodged-by-sanctioned-ships-tracker-says' },
      { date: '2026-01-20', label: '20 January 2026', text: 'A seventh tanker linked to Venezuela was taken by United States forces.', src: 'Al Jazeera', url: 'https://www.aljazeera.com/news/2026/1/21/us-seizes-a-seventh-venezuela-linked-oil-tanker' },
    ],
  },
  blacksea: {
    short: 'Black Sea', when: 'Jan–Feb 2026', title: 'Novorossiysk and the Kerch Strait, January to February 2026',
    where: 'Russia · 5 January to 21 February 2026 · Novorossiysk, the CPC terminal and the Kerch Strait anchorages',
    open: '2026-01-14T23:00:00',
    intro: 'Novorossiysk and the nearby Caspian Pipeline Consortium terminal load Russian and Kazakh crude for export, and the anchorages south of the Kerch Strait are a long-standing place for ship-to-ship transfers. In January 2026 tankers waiting to load here were struck by drones.',
    caveat: 'This is a war zone. Satellite-navigation interference is routine along this coast and a vessel may stop broadcasting for its own safety, so a large share of unmatched detections is expected here whatever the ships are doing. The Gulf of Finland was the first choice for a Russian oil window, but the public record holds no detections there in January and February, when the gulf is iced and dark.',
    context: [
      { date: '2026-01-13', label: '13 January 2026', text: 'Drones hit Greek-managed tankers waiting off the CPC terminal near Novorossiysk. The operators of two of them, Matilda and Delta Harmony, confirmed the strikes.', src: 'Riviera Maritime Media', url: 'https://www.rivieramm.com/news-content-hub/news-content-hub/greek-managed-tankers-hit-by-drone-attacks-near-cpc-terminal-87396' },
      { date: '2026-01-14', label: '14 January 2026', text: "Kazakhstan's energy ministry confirmed that two tankers tied to its exports had been targeted, one of them chartered by a subsidiary of the national oil company.", src: 'Caspian News', url: 'https://caspiannews.com/news-detail/kazakhstan-confirms-drone-strikes-on-tankers-near-cpc-terminal-2026-1-14-0/' },
    ],
  },
};

export const LISTS = {
  us_ofac_sdn: 'United States OFAC Specially Designated Nationals list',
  us_trade_csl: 'United States Consolidated Screening List',
  eu_journal_sanctions: 'European Union Official Journal',
  eu_sanctions_map: 'European Union Sanctions Map',
  eu_fsf: 'European Union financial sanctions file',
  gb_fcdo_sanctions: 'United Kingdom sanctions list',
  gb_hmt_sanctions: 'United Kingdom Treasury consolidated list',
  ca_dfatd_sema_sanctions: 'Canada Special Economic Measures Act list',
  ch_seco_sanctions: 'Switzerland SECO sanctions list',
  au_dfat_sanctions: 'Australia DFAT consolidated list',
  nz_russia_sanctions: 'New Zealand Russia sanctions register',
  ua_nsdc_sanctions: 'Ukraine National Security and Defence Council list',
  ua_war_sanctions: 'Ukraine War and Sanctions vessel register',
  jp_mof_sanctions: 'Japan Ministry of Finance list',
  un_sc_sanctions: 'United Nations Security Council list',
  sa_pcct_terrorism_list: 'Saudi Arabia terrorism list',
  kp_rok_sanctions: 'Republic of Korea sanctions list',
  tw_shtc: 'Taiwan strategic high-tech commodities list',
  mc_fund_freezes: 'Monaco fund freezes list',
  be_fod_sanctions: 'Belgium consolidated list',
  fr_tresor_gels_avoir: 'France asset freeze register',
};

const a = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
export const SOURCES = [
  { what: 'Radar vessel detections, matched and unmatched', cite: `Global Fishing Watch, dataset public-global-sar-presence, through the ${a('https://globalfishingwatch.org/our-apis/', 'Global Fishing Watch API')} version 3. Derived by Global Fishing Watch from Copernicus Sentinel-1 radar. Published as daily counts in cells of one hundredth of a degree. 1 January 2017 to 7 December 2025 pulled on 21 and 22 December 2026; 8 to 31 December 2025 pulled on 4 December 2026.`, lic: 'CC BY-NC 4.0 · © Global Fishing Watch' },
  { what: 'Optical vessel detections with measured length', cite: `Global Fishing Watch, dataset public-global-sentinel2-presence, through the same API. Derived by Global Fishing Watch from Copernicus Sentinel-2 imagery. The record holds them from 1 January 2019.`, lic: 'CC BY-NC 4.0 · © Global Fishing Watch' },
  { what: 'Where and when the radar looked', cite: `Sentinel-1 scene footprints from the ${a('https://dataspace.copernicus.eu/', 'Copernicus Data Space Ecosystem')} catalogue, used to give each radar sighting the time of its pass.`, lic: 'Contains modified Copernicus Sentinel data, 2017 to 2025' },
  { what: 'Tanker positions in the Danish straits', cite: `Danish Maritime Authority, ${a('https://www.dma.dk/safety-at-sea/navigational-information/ais-data', 'historical AIS data')}, 1 April to 30 June 2025, downloaded on 23 December 2026. Tankers only, one position every three minutes.`, lic: 'Public sector information, Danish Act no. 596 of 24 June 2005' },
  { what: 'Ships broadcasting, hour by hour (other windows)', cite: `Global Fishing Watch, dataset public-global-presence, through the same API, hourly, in cells of one hundredth of a degree. Pulled on 22 and 23 December 2026.`, lic: 'CC BY-NC 4.0 · © Global Fishing Watch' },
  { what: 'Tankers on sanctions lists (Danish straits)', cite: `${a('https://www.opensanctions.org/', 'OpenSanctions')} vessel entities, snapshot of 2 August 2026, matched on IMO number, with the listing dates that record gives.`, lic: 'CC BY-NC 4.0' },
  { what: 'Sanctions in force', cite: `Felbermayr, G., A. Kirilakha, C. Syropoulos, E. Yalcin and Y. V. Yotov (2020), "The Global Sanctions Data Base", European Economic Review, 129, 103561 (Release 5, to December 2025). Read through ${a('../sanctions-watch/index.html', 'Sanctions Watch')}.`, lic: 'Data obtained from globalsanctionsdatabase.com' },
  { what: 'Country coasts for the waters of each country', cite: `${a('https://www.naturalearthdata.com/', 'Natural Earth')} admin 0 countries at 1:50 million.`, lic: 'Public domain' },
  { what: 'Satellite backdrop', cite: `${a('https://s2maps.eu', 'Sentinel-2 cloudless')} by EOX IT Services GmbH, 2016 mosaic. A backdrop only: it does not show the dates on the timeline.`, lic: 'CC BY 4.0 · contains modified Copernicus Sentinel data 2016 and 2017' },
  { what: 'Offline backdrop', cite: `Natural Earth II, as bundled with CesiumJS.`, lic: 'Public domain' },
  { what: 'Globe engine', cite: `${a('https://cesium.com/platform/cesiumjs/', 'CesiumJS')} 1.124, stored with Shadow Watch.`, lic: 'Apache License 2.0' },
  { what: 'Approach', cite: `The globe-first layout follows the open ${a('https://github.com/bilawalsidhu/gods-eye-view', "God's Eye View")} project by Bilawal Sidhu. The method, design and code of this page are Christopher Farmer's own.`, lic: 'Credit' },
];
