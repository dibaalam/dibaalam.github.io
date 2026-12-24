// Run by "npm run travel" once the trip files are free of errors. For each visited country or territory it makes what is missing:
//   _countries/<name>.md            the country's page, where you write your overview and tips (never overwritten)
//   _data/regions/<code>.json       its regions, and which region each of your places is in
//   assets/travel/regions/<code>.json   the shapes for its map
// It also adds any country or territory missing from _data/country_facts.yml. Lines already there are yours to edit.
//
// Sources: Natural Earth 1:10m states and provinces (public domain), World Bank population (CC BY 4.0),
// Unicode CLDR currencies and languages (Unicode License), flag-icons capitals (MIT).
import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';
import { geoArea, geoContains, geoDistance } from 'd3-geo';
import { geoStitch } from 'd3-geo-projection';
import { topology } from 'topojson-server';
import { mergeArcs, quantize } from 'topojson-client';
import { presimplify, simplify, sphericalTriangleArea } from 'topojson-simplify';

const CACHE = 'tools/travel/.cache';
const NATURAL_EARTH = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
const WORLD_BANK = 'https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&mrv=1&per_page=400';

// Natural Earth splits these into very small areas, so they are joined into larger regions.
// Remove a code to see its smaller areas instead, then delete its file in _data/regions and run again.
const JOINED = new Set('AZ BF ES FR GB HU IT LV MK MT PH SI TH VN XK'.split(' '));
const RENAME = {
  Piemonte: 'Piedmont', Lombardia: 'Lombardy', Toscana: 'Tuscany', Sardegna: 'Sardinia', "Valle d'Aosta": 'Aosta Valley',
  Cataluña: 'Catalonia', Andalucía: 'Andalusia', 'País Vasco': 'Basque Country', 'Foral de Navarra': 'Navarre', Aragón: 'Aragon',
  'Canary Is.': 'Canary Islands', 'Islas Baleares': 'Balearic Islands', Valenciana: 'Valencian Community', 'Castilla y León': 'Castile and León',
  'Castilla-La Mancha': 'Castilla–La Mancha', 'Malta Xlokk': 'South East Malta', 'Malta Majjistral': 'North West Malta',
  Bretagne: 'Brittany', Normandie: 'Normandy', Corse: 'Corsica', East: 'East of England', 'Greater London': 'London', 'MX:Mexico': 'Mexico City',
  Đakovica: 'Gjakova', Gnjilane: 'Gjilan', 'Kosovska Mitrovica': 'Mitrovica', Peć: 'Peja', Uroševac: 'Ferizaj'
};
// Where CLDR's list of official languages is incomplete or too technical
const LANGUAGES = {
  CH: 'German, French, Italian, Romansh',
  ZA: '12 official languages, including Zulu, Xhosa, Afrikaans and English'
};

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const slug = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function cached(name, url) {
  const file = path.join(CACHE, name);
  if (!fs.existsSync(file)) {
    console.log(`Downloading ${name} (first time only)...`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Download failed: ${res.status} ${url}`);
    fs.mkdirSync(CACHE, { recursive: true });
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return read(file);
}

async function addFacts(countries, codes) {
  const icons = Object.fromEntries(read('node_modules/flag-icons/country.json').map((c) => [c.code.toUpperCase(), c]));
  const territory = read('node_modules/cldr-core/supplemental/territoryInfo.json').supplemental.territoryInfo;
  const money = read('node_modules/cldr-core/supplemental/currencyData.json').supplemental.currencyData.region;
  const people = Object.fromEntries((await cached('population.json', WORLD_BANK))[1].map((r) => [r.country.id, r]));
  const currencyName = new Intl.DisplayNames('en', { type: 'currency' });
  const languageName = new Intl.DisplayNames('en', { type: 'language' });
  const say = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)} billion` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} million` : n.toLocaleString('en'));
  const lines = codes.map((code) => {
    const spoken = Object.entries(territory[code]?.languagePopulation ?? {});
    let languages = spoken.filter(([, l]) => ['official', 'de_facto_official'].includes(l._officialStatus));
    if (!languages.length) languages = spoken.sort((a, b) => b[1]._populationPercent - a[1]._populationPercent).slice(0, 1);
    const currencies = (money[code] ?? []).flatMap(Object.entries).filter(([, c]) => !c._to && c._tender !== 'false').map(([c]) => `${currencyName.of(c)} (${c})`);
    const count = people[code]?.value;
    const facts = {
      capital: icons[code]?.capital ?? '',
      population: count ? `${say(count)} (${people[code].date})` : `about ${say(+(territory[code]?._population ?? 0))}`,
      currency: currencies.join(', '),
      language: LANGUAGES[code] ?? languages.map(([l]) => languageName.of(l.replace('_', '-'))).join(', ')
    };
    return `"${code}": { ${Object.entries(facts).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(', ')} }`;
  });
  const file = '_data/country_facts.yml';
  if (!fs.existsSync(file)) fs.writeFileSync(file, `# Facts shown on country and territory pages. Edit freely: existing lines are never changed.
# Population: World Bank (CC BY 4.0). Currency and official languages: Unicode CLDR. Capitals: flag-icons.

`);
  fs.appendFileSync(file, `${lines.join('\n')}\n`);
  console.log(`Added ${codes.map((c) => countries[c].name).join(', ')} to ${file}`);
}

// The regions file lists these under the country they belong to
const FILED_ELSEWHERE = { GUF: 'GF', GLP: 'GP', MTQ: 'MQ', REU: 'RE', MYT: 'YT', NSV: 'SJ', CXR: 'CX', CCK: 'CC' };
const codeOf = (p) => FILED_ELSEWHERE[p.gu_a3] ?? (p.gu_a3 === 'NLD' && ['Bonaire', 'Saba', 'St. Eustatius'].includes(p.name) ? 'BQ' : p.iso_a2);

// Two halves of one island: each map also needs the other half in the same detail, or a gap shows between them
const OTHER_HALF = { SX: 'MF', MF: 'SX' };

function areaOf(p, code) {
  if (code === 'GB' && p.geonunit !== 'England') return p.geonunit;
  const name = (JOINED.has(code) && p.region) || p.name_en || p.name;
  return RENAME[`${code}:${name}`] ?? RENAME[name] ?? name?.replace(/ Prefecture$/, '');
}

export function buildRegions(code, all, units, world, home) {
  const owner = Object.fromEntries(units.features.map((f) => [f.properties.GU_A3, f.properties.ISO_A2_EH]));
  const others = world.filter((f) => f.id !== code);
  const parts = all.features.filter((f) => {
    const p = f.properties;
    if (codeOf(p) !== code || !areaOf(p, code)) return false;
    if (code !== p.iso_a2) return true;
    // Overseas territories have their own code on the world map, so they are not regions here
    if (p.gu_a3 === 'BVT' || (owner[p.gu_a3] && owner[p.gu_a3] !== code && owner[p.gu_a3] !== '-99')) return false;
    return !others.some((o) => geoContains(o, [p.longitude, p.latitude]) && geoDistance([p.longitude, p.latitude], home) > 0.3);
  });
  const beside = all.features.filter((f) => OTHER_HALF[code] && codeOf(f.properties) === OTHER_HALF[code]);
  let topo = topology({ beside: { type: 'FeatureCollection', features: beside.map((f) => ({ type: 'Feature', id: OTHER_HALF[code], properties: {}, geometry: f.geometry })) }, parts: geoStitch({ type: 'FeatureCollection', features: parts.map((f) => ({ type: 'Feature', properties: { name: areaOf(f.properties, code) }, geometry: f.geometry })) }) }, 1e6);
  const size = parts.reduce((sum, f) => sum + geoArea(f), 0);
  topo = simplify(presimplify(topo, sphericalTriangleArea), size / 4e5);
  const groups = new Map();
  for (const g of topo.objects.parts.geometries) if (g.type) groups.set(g.properties.name, [...(groups.get(g.properties.name) ?? []), g]);
  topo.objects = { ...(beside.length && { beside: topo.objects.beside }), regions: { type: 'GeometryCollection', geometries: [...groups].map(([name, gs]) => ({ ...mergeArcs(topo, gs), id: slug(name) })) } };
  // Countries on both sides of the 180 degree meridian span the whole grid, so they need a finer one
  const spans = topo.bbox[2] - topo.bbox[0] > 180;
  return { shapes: quantize(topo, spans ? 5e5 : 1e4), parts, names: [...groups.keys()].sort((a, b) => a.localeCompare(b, 'en')) };
}

const vertices = (geometry) => geometry.coordinates.flat(geometry.type === 'Polygon' ? 1 : 2);
function regionAt(parts, code, here) {
  const inside = parts.find((f) => geoContains(f, here));
  if (inside) return slug(areaOf(inside.properties, code));
  let best = null;
  let gap = 0.0095; // about 60 km, for ports and islands just off a simplified coast
  for (const f of parts) for (const v of vertices(f.geometry)) { const d = geoDistance(v, here); if (d < gap) { gap = d; best = f; } }
  return best && slug(areaOf(best.properties, code));
}

export async function sync({ trips, home, countries, territories, world, warn }) {
  const all = { ...countries, ...territories };
  const known = fs.existsSync('_data/country_facts.yml') ? yaml.load(fs.readFileSync('_data/country_facts.yml', 'utf8')) ?? {} : {};
  const missing = Object.keys(all).filter((code) => !known[code]);
  if (missing.length) await addFacts(all, missing);

  const visited = new Map(); // code -> place -> [lng, lat]
  for (const stop of [...trips.flatMap((t) => t.stops), ...(home ? [home] : [])]) {
    if (stop.visit === false || !all[stop.country]) continue;
    if (!visited.has(stop.country)) visited.set(stop.country, new Map());
    if (stop.place) visited.get(stop.country).set(String(stop.place), [stop.lng, stop.lat]);
  }

  fs.mkdirSync('_countries', { recursive: true });
  fs.mkdirSync('_data/regions', { recursive: true });
  const pages = new Map(fs.readdirSync('_countries').filter((f) => f.endsWith('.md'))
    .map((f) => [fs.readFileSync(`_countries/${f}`, 'utf8').match(/^code:\s*"?(\w\w)"?/m)?.[1], f]));
  let sources;

  for (const [code, places] of visited) {
    const { name } = all[code];
    if (!pages.has(code)) {
      fs.writeFileSync(`_countries/${slug(name)}.md`, `---
code: "${code}"
title: ${JSON.stringify(name)}
description: ${JSON.stringify(`Trips, places and regions visited in ${name}, from Diba Alam's travel log.`)}
${territories[code] ? `permalink: /travel/territories/${slug(name)}/\n` : ''}# Tips appear on the page once you add some, for example:
# tips:
#   - "First tip"
#   - "Second tip"
---
`);
      console.log(`Created _countries/${slug(name)}.md: write your overview below the second ---`);
    }
    const file = `_data/regions/${code.toLowerCase()}.json`;
    const old = fs.existsSync(file) ? read(file) : null;
    const wanted = JSON.stringify([...places]);
    if (old && JSON.stringify(old.checked) === wanted && fs.existsSync(`assets/travel/regions/${code.toLowerCase()}.json`)) continue;
    sources ??= await Promise.all([
      cached('regions10.json', `${NATURAL_EARTH}ne_10m_admin_1_states_provinces.geojson`),
      cached('units50.json', `${NATURAL_EARTH}ne_50m_admin_0_map_units.geojson`)
    ]);
    const { shapes, parts, names } = buildRegions(code, ...sources, world, [all[code].lng, all[code].lat]);
    fs.mkdirSync('assets/travel/regions', { recursive: true });
    fs.writeFileSync(`assets/travel/regions/${code.toLowerCase()}.json`, JSON.stringify(shapes));
    const found = Object.fromEntries([...places].map(([place, here]) => [place, regionAt(parts, code, here)]));
    for (const [place, region] of Object.entries(found)) if (!region) warn(`${place} (${name}) is not in or near any region of ${name}; check lat and lng`);
    const kept = Object.fromEntries((old?.regions ?? []).map((r) => [r.id, r.name])); // keep names you have changed
    fs.writeFileSync(file, `${JSON.stringify({ regions: names.map((n) => ({ id: slug(n), name: kept[slug(n)] ?? (territories[code] && names.length === 1 ? name : n) })), places: found, checked: [...places] }, null, 1)}\n`);
    console.log(`${name}: ${names.length} regions, ${new Set(Object.values(found)).size} visited`);
  }
  for (const [code, file] of pages) if (!visited.has(code)) warn(`_countries/${file} has no trips any more; delete it if you do not need it`);
}
