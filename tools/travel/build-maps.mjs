// Builds the world map (assets/travel/world.json) from Natural Earth. Run: npm run travel:maps
// Only needed to change the map's detail or source. The output is committed.
//
// Map data: Natural Earth 1:50m "admin 0 map units", public domain (naturalearthdata.com).
// This version keeps overseas territories apart, so visiting France never highlights French Guiana.
// Each shape's id is its ISO 3166 two-letter code (GF for French Guiana, FR for mainland France).
//
// It also creates, only if missing, the two things you can edit freely afterwards:
//   _data/countries.yml          193 UN members, 2 observer states, Taiwan and Kosovo
//   assets/images/flags/*.svg    temporary flags (flag-icons, MIT) for you to replace
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { geoArea } from 'd3-geo';
import { geoStitch } from 'd3-geo-projection';
import { topology } from 'topojson-server';
import { mergeArcs } from 'topojson-client';
import { presimplify, simplify, sphericalTriangleArea } from 'topojson-simplify';
import { quantize } from 'topojson-client';
import * as yaml from 'js-yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const cache = path.join(root, 'tools/travel/.cache/units50.json');
const SOURCE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_map_units.geojson';
const MIN_DETAIL = 3e-7; // smaller = more detailed coastlines and a bigger file

const STATES = `AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA
CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN
GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT
MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC
VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB
US UY UZ VU VE VN YE ZM ZW VA PS TW XK`.split(/\s+/);

if (!fs.existsSync(cache)) {
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`Map download failed: ${res.status}`);
  fs.mkdirSync(path.dirname(cache), { recursive: true });
  fs.writeFileSync(cache, Buffer.from(await res.arrayBuffer()));
}
const source = JSON.parse(fs.readFileSync(cache, 'utf8'));
const iconList = JSON.parse(fs.readFileSync(path.join(root, 'node_modules/flag-icons/country.json'), 'utf8'));
const icon = Object.fromEntries(iconList.map((c) => [c.code.toUpperCase(), c]));

const codeOf = (f) => (f.properties.ISO_A2_EH !== '-99' ? f.properties.ISO_A2_EH : f.properties.ADM0_A3);
const label = {};
for (const f of source.features) {
  const code = codeOf(f);
  const area = geoArea(f);
  if (!label[code] || area > label[code].area) {
    label[code] = { area, lat: +f.properties.LABEL_Y.toFixed(2), lng: +f.properties.LABEL_X.toFixed(2), name: f.properties.NAME_EN };
  }
}
const RENAME = { VA: "Vatican City", PS: "Palestine" };
const nameOf = (code) => RENAME[code] ?? icon[code]?.name ?? label[code].name;

// Stitching removes the artificial cut along the 180 degree meridian
let topo = topology({
  units: geoStitch({
    type: 'FeatureCollection',
    features: source.features.map((f) => ({ type: 'Feature', properties: { code: codeOf(f) }, geometry: f.geometry }))
  })
}, 1e6);
topo = simplify(presimplify(topo, sphericalTriangleArea), MIN_DETAIL);

// Join the parts of one country (England + Scotland + ..., Flanders + Wallonia + ...)
const groups = new Map();
for (const g of topo.objects.units.geometries) {
  if (!g.type) continue;
  if (!groups.has(g.properties.code)) groups.set(g.properties.code, []);
  groups.get(g.properties.code).push(g);
}
topo.objects = {
  countries: {
    type: 'GeometryCollection',
    geometries: [...groups].map(([code, parts]) => ({ ...mergeArcs(topo, parts), id: code, properties: { name: nameOf(code) } }))
  }
};
const out = path.join(root, 'assets/travel/world.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(quantize(topo, 2e4)));
const missing = STATES.filter((c) => !groups.has(c));
console.log(`world.json: ${groups.size} shapes, ${(fs.statSync(out).size / 1024).toFixed(0)} KB`, missing.length ? `MISSING ${missing}` : '');

const list = path.join(root, '_data/countries.yml');
if (!fs.existsSync(list)) {
  const rows = STATES.map((c) => ({ ...label[c], c, name: nameOf(c), continent: icon[c].continent }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  fs.writeFileSync(list, `# Countries that count towards the travel log: 193 UN members, 2 observer states (Vatican City and
# Palestine), Taiwan and Kosovo. Edit freely: add a line and it counts everywhere.
# Territories such as Aruba are counted separately, in territories.yml.
# Keep the quotes around each code, because YAML reads a bare NO (Norway) as "false".
# lat and lng are where the country's marker or label goes on a map.

${rows.map((r) => `"${r.c}": { name: ${JSON.stringify(r.name)}, continent: ${r.continent}, lat: ${r.lat}, lng: ${r.lng} }`).join('\n')}
`);
  console.log(`countries.yml: ${rows.length} countries`);
}

const flags = path.join(root, 'assets/images/flags');
fs.mkdirSync(flags, { recursive: true });
let added = 0;
const territories = Object.keys(yaml.load(fs.readFileSync(path.join(root, '_data/territories.yml'), 'utf8')));
for (const code of [...STATES, ...territories].map((c) => c.toLowerCase())) {
  const to = path.join(flags, `${code}.svg`);
  if (fs.existsSync(to)) continue; // never overwrite a hand-drawn flag
  fs.copyFileSync(path.join(root, `node_modules/flag-icons/flags/4x3/${code}.svg`), to);
  added++;
}
console.log(`flags: ${added} temporary flags added`);
