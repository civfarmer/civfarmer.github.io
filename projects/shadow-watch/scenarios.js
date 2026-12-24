// Scenario notes, context and credits for Shadow Watch.
// Context lines summarise published reporting and link to it. They are not part of the detection record.
export const ORDER = ['blacksea', 'straits', 'hormuz', 'klang', 'venezuela'];
// The Danish straits: every tanker's own broadcast positions, April and May 2026, on the world record's satellite sightings
export const STRAITS = {
  short: 'Danish straits', when: 'Apr–May 2026', box: [1.0, 53.0, 17.0, 59.5], sat: [-4.0, 49.0, 31.0, 66.5], tracks: 'denmark-2026', open: '2026-04-23T06:00',
  title: 'Tankers in the Danish straits, April and May 2026', where: 'From the southern North Sea, off England and the Netherlands, to Bornholm: the German Bight and the mouth of the Eider, the coast of Jutland, the Skagerrak, the Kattegat, the Belts, the Sound and the western Baltic · 1 April to 31 May 2026',
  note: 'Tankers are followed across the whole brass box, as far as the Danish stations reach. Silences are counted only in the inner waters those stations cover closely: the straits, the western Baltic to Bornholm, the Skagerrak and the coast of Jutland to the mouth of the Eider. Out in the open North Sea ships pass in and out of reach of offshore receivers, so a gap there says nothing about the ship. Satellite sightings are drawn for the whole region, from the North Sea to the Gulf of Finland. A silence in the inner waters can still be a ship at berth with its transponder off, a receiver fault or a ship behind land. The sanctions list record is the OpenSanctions snapshot of 2 August 2026; the listing dates are the ones it gives.',
};
// The edge of each detailed window, drawn as a brass box on the world view.
export const BOXES = { straits: [1.0, 53.0, 17.0, 59.5], klang: [99.6, 1.0, 104.6, 4.0], hormuz: [54.0, 24.0, 60.0, 27.6], venezuela: [-68.6, 10.0, -62.0, 12.6], blacksea: [33.0, 43.6, 40.2, 47.4] };
export const WORLD = {
  short: 'World', when: 'Dec 2025–Jul 2026', title: 'Every sea, December 2025 to July 2026',
  where: 'The whole globe between 80° south and 80° north · 8 December 2025 to 21 July 2026 · loaded for the area you draw',
  intro: 'The same public detections as the detailed windows, pulled for every sea and every day across the months that join them. Click round the stretch of water you want and that area is loaded for the whole period. The brass boxes mark the detailed windows, where the record goes deeper: named vessels, events at sea, watch areas and ships broadcasting hour by hour, and in the Danish straits every tanker\'s own track.',
  caveat: 'Satellites do not look everywhere every day. Radar passes concentrate on coasts, Europe and the main shipping lanes, and optical images need daylight and clear sky. Open ocean with no points was mostly not looked at that day. It was not seen to be empty.',
};

export const SCENARIOS = {
  klang: {
    short: 'Port Klang', when: 'Jul 2026', title: 'Port Klang and the Malacca Strait, July 2026',
    where: 'Malaysia and Singapore · 1 to 21 July 2026 · the strait from Port Klang to the Singapore Strait and the anchorages off Johor',
    open: '2026-07-08T12:00:00',
    intro: 'In July 2026 Iranian oil was reported moving east through the Malacca Strait to be passed from ship to ship off Malaysia and carried on to China, while Iranian container ships called at Port Klang. This window covers the strait as those ships passed through it.',
    caveat: 'This is one of the busiest stretches of water in the world, and most of what is drawn here is ordinary traffic. Many of the unmatched detections are small craft that carry no transponder: switch on the 120 m filter under Layers to set them aside. The box reaches the anchorages off Johor named in the reporting, east of Singapore, where ships wait and pass cargo from one to another.',
    context: [
      { date: '2026-07-01', label: '1 July 2026', text: 'A group that tracks Iranian shipping counted nine or more tankers carrying Iranian crude and petrochemicals through the Malacca Strait, probably heading for ship-to-ship transfers off Johor.', src: 'United Against Nuclear Iran, shipping update', url: 'https://www.unitedagainstnucleariran.com/blog/iran-shipping-update-july-1-2026' },
      { date: '2026-07-06', label: '3 to 6 July 2026', text: 'More Iran-flagged tankers were tracked heading for the same Malaysian anchorage, and an Iranian container ship left Colombo for Port Klang.', src: 'United Against Nuclear Iran, shipping update', url: 'https://www.unitedagainstnucleariran.com/analysis/iran-shipping-update-july-6-2026' },
      { date: '2026-07-15', label: '15 July 2026', text: 'Two Iranian container ships went alongside at the Westport terminal in Port Klang while two others waited at anchor.', src: 'United Against Nuclear Iran, shipping update', url: 'https://www.unitedagainstnucleariran.com/index.php/analysis/iran-shipping-update-july-15-2026' },
      { date: '2026-07-20', label: '20 July 2026', text: 'Four Iranian container ships were reported at anchor off Port Klang. A fifth had sailed and was described as open to interception under the United States blockade.', src: 'United Against Nuclear Iran, shipping update', url: 'https://www.unitedagainstnucleariran.com/analysis/iran-shipping-update-july-20-2026' },
    ],
  },
  hormuz: {
    short: 'Hormuz', when: 'Feb–Apr 2026', title: 'The Strait of Hormuz, February to April 2026',
    where: 'Iran, Oman and the UAE · 22 February to 6 April 2026 · the strait, its approaches on both sides, and the Fujairah and Khor Fakkan anchorages',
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
    where: 'Venezuela · 8 December 2025 to 21 January 2026 · from Bonaire to the Paria peninsula: Puerto La Cruz, the Jose terminal, Margarita and the coast either side',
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
    where: 'Russia and Ukraine · 5 January to 21 February 2026 · Crimea, the Sea of Azov, the Kerch Strait, Novorossiysk, the CPC terminal and Tuapse',
    open: '2026-01-14T23:00:00',
    intro: 'Novorossiysk and the nearby Caspian Pipeline Consortium terminal load Russian and Kazakh crude for export, and the anchorages south of the Kerch Strait are a long-standing place for ship-to-ship transfers. In January 2026 tankers waiting to load here were struck by drones.',
    caveat: 'This is a war zone. Satellite-navigation interference is routine along this coast and a vessel may stop broadcasting for its own safety, so a large share of unmatched detections is expected here whatever the ships are doing. The Gulf of Finland was the first choice for a Russian oil window, but the public record holds no detections there in January and February, when the gulf is iced and dark.',
    context: [
      { date: '2026-01-13', label: '13 January 2026', text: 'Drones hit Greek-managed tankers waiting off the CPC terminal near Novorossiysk. The operators of two of them, Matilda and Delta Harmony, confirmed the strikes.', src: 'Riviera Maritime Media', url: 'https://www.rivieramm.com/news-content-hub/news-content-hub/greek-managed-tankers-hit-by-drone-attacks-near-cpc-terminal-87396' },
      { date: '2026-01-14', label: '14 January 2026', text: "Kazakhstan's energy ministry confirmed that two tankers tied to its exports had been targeted, one of them chartered by a subsidiary of the national oil company.", src: 'Caspian News', url: 'https://caspiannews.com/news-detail/kazakhstan-confirms-drone-strikes-on-tankers-near-cpc-terminal-2026-1-14-0/' },
    ],
  },
};
SCENARIOS.straits = { ...STRAITS, context: [] };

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
  { what: 'Radar vessel detections, matched and unmatched', cite: `Global Fishing Watch, dataset public-global-sar-presence, through the ${a('https://globalfishingwatch.org/our-apis/', 'Global Fishing Watch API')} version 3. Derived by Global Fishing Watch from Copernicus Sentinel-1 radar. Published as daily counts in cells of one hundredth of a degree.`, lic: 'CC BY-NC 4.0 · © Global Fishing Watch' },
  { what: 'Optical vessel detections with measured length', cite: `Global Fishing Watch, dataset public-global-sentinel2-presence, through the same API. Derived by Global Fishing Watch from Copernicus Sentinel-2 imagery.`, lic: 'CC BY-NC 4.0 · © Global Fishing Watch' },
  { what: 'Loitering, meetings at sea and transponder gaps', cite: `Global Fishing Watch, datasets public-global-loitering-events, public-global-encounters-events and public-global-gaps-events, through the same API. Built from AIS transponder tracks.`, lic: 'CC BY-NC 4.0 · © Global Fishing Watch' },
  { what: 'Vessel names, numbers, flags and types', cite: `Global Fishing Watch, dataset public-global-vessel-identity, through the same API.`, lic: 'CC BY-NC 4.0 · © Global Fishing Watch' },
  { what: 'Ships broadcasting, hour by hour (detailed windows)', cite: `Global Fishing Watch, dataset public-global-presence, through the same API, hourly, in cells of one hundredth of a degree. Pulled on 22 and 23 December 2026.`, lic: 'CC BY-NC 4.0 · © Global Fishing Watch' },
  { what: 'Tanker positions in the Danish straits', cite: `Danish Maritime Authority, ${a('https://www.dma.dk/safety-at-sea/navigational-information/ais-data', 'historical AIS data')}, 1 April to 31 May 2026, downloaded on 23 December 2026. Tankers only, one position every three minutes.`, lic: 'Public sector information, Danish Act no. 596 of 24 June 2005' },
  { what: 'Where and when the radar looked', cite: `Sentinel-1 scene footprints from the ${a('https://dataspace.copernicus.eu/', 'Copernicus Data Space Ecosystem')} catalogue.`, lic: 'Contains modified Copernicus Sentinel data, 2025 and 2026' },
  { what: 'Sanctions list matches', cite: `${a('https://www.opensanctions.org/', 'OpenSanctions')} vessel entities, snapshot of 2 August 2026, matched on IMO number.`, lic: 'CC BY-NC 4.0' },
  { what: 'Satellite backdrop', cite: `${a('https://s2maps.eu', 'Sentinel-2 cloudless')} by EOX IT Services GmbH, 2016 mosaic. A backdrop only: it does not show the dates on the timeline.`, lic: 'CC BY 4.0 · contains modified Copernicus Sentinel data 2016 and 2017' },
  { what: 'Offline backdrop', cite: `Natural Earth II, as bundled with CesiumJS.`, lic: 'Public domain' },
  { what: 'Globe engine', cite: `${a('https://cesium.com/platform/cesiumjs/', 'CesiumJS')} 1.124, stored with this page.`, lic: 'Apache License 2.0' },
  { what: 'Tanker size classes', cite: `Length and deadweight bands after Rodrigue, ${a('https://porteconomicsmanagement.org/', 'Port Economics, Management and Policy')}.`, lic: 'Reference' },
  { what: 'Context notes', cite: 'Short summaries of published reporting, each linked beside the note in the Scenario panel.', lic: 'Linked sources' },
  { what: 'Approach', cite: `The globe-first layout follows the open ${a('https://github.com/bilawalsidhu/gods-eye-view', "God's Eye View")} project by Bilawal Sidhu. The shadow method, design and code of this page are Christopher Farmer's own.`, lic: 'Credit' },
];
