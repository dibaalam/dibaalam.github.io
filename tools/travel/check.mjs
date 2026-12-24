// Checks every trip file, then creates anything a newly visited country needs. Run before you publish: npm run travel
import fs from 'node:fs';
import * as yaml from 'js-yaml';
import { feature } from 'topojson-client';
import { geoContains, geoDistance } from 'd3-geo';
import { sync } from './sync.mjs';

const TRANSPORT = ['flight', 'train', 'bus', 'car', 'ferry', 'cruise', 'unknown'];
const world = JSON.parse(fs.readFileSync('assets/travel/world.json', 'utf8'));
const shapes = new Map(feature(world, world.objects.countries).features.map((f) => [f.id, f]));
const countries = yaml.load(fs.readFileSync('_data/countries.yml', 'utf8'));
const territories = yaml.load(fs.readFileSync('_data/territories.yml', 'utf8')) ?? {};
const places = { ...countries, ...territories };
const landmarks = yaml.load(fs.readFileSync('_data/landmarks.yml', 'utf8')) ?? [];
const art = yaml.load(fs.readFileSync('_data/landmark_art.yml', 'utf8')) ?? {};
const landmarkIds = landmarks.map((l) => l.id);
const allShips = (yaml.load(fs.readFileSync('_data/cruise_lines.yml', 'utf8')) ?? []).flatMap((l) => [...(l.ships ?? []), ...(l.past ?? [])]);
const airports = yaml.load(fs.readFileSync('_data/airports.yml', 'utf8')) ?? [];
const AIRPORT_TAGS = ['stub', 'square', 'strip', 'round', 'ticket', 'arch']; // in _includes/travel/airport-tag.html
const AIRPORT_COLOURS = ['sand', 'periwinkle', 'indigo', 'paper', 'coral', 'sky']; // in _sass/_travel-airports.scss
const DUCK_SIZES = ['small', 'medium', 'large'];
const DUCK_COLOURS = ['yellow', 'pink', 'blue', 'green', 'purple', 'orange', 'white', 'red'];
// Phones store where a photo was taken inside the file (the "GPS" entry of its Exif data)
const hasLocation = (file) => /Exif|II\*\0|MM\0\*/.test(fs.readFileSync(file, 'latin1')) && /\x25\x88\x04\0|\x88\x25\0\x04/.test(fs.readFileSync(file, 'latin1'));
// They store the moment it was taken too, like 2024:09:07 18:30:00
const hasDate = (file) => /\d{4}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}/.test(fs.readFileSync(file, 'latin1'));
const files = fs.existsSync('_data/trips') ? fs.readdirSync('_data/trips').filter((f) => /\.ya?ml$/.test(f)) : [];
const errors = [];
const warnings = [];
const trips = [];

for (const file of files) {
  const bad = (text) => errors.push(`${file}: ${text}`);
  let trip;
  try { trip = yaml.load(fs.readFileSync(`_data/trips/${file}`, 'utf8')); } catch (e) { bad(e.message); continue; }
  if (!trip || typeof trip !== 'object') { bad('is empty'); continue; }
  if (trip.id !== file.replace(/\.ya?ml$/, '')) bad(`id should be "${file.replace(/\.ya?ml$/, '')}", the same as the file name`);
  if (!trip.title) bad('needs a title');
  // Privacy: a trip says which month it was, never which days
  if (/\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b/.test(fs.readFileSync(`_data/trips/${file}`, 'utf8') + file)) bad('has an exact date in it. Use months only, like 2024-09');
  for (const key of ['start', 'end']) {
    if (key === 'end' && !trip.end) continue;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(trip[key])) bad(`${key} should be a month, like 2024-09`);
  }
  if (trip.end && trip.end < trip.start) bad('ends before it starts');
  if (!Array.isArray(trip.stops) || !trip.stops.length) { bad('needs at least one stop'); continue; }
  if (trip.landmarks && !Array.isArray(trip.landmarks)) bad('landmarks should be a list, like [eiffel-tower, colosseum]');
  else for (const id of trip.landmarks ?? []) if (!landmarkIds.includes(id)) bad(`landmark "${id}" is not in _data/landmarks.yml`);
  if (trip.activities && !(Array.isArray(trip.activities) && trip.activities.every((a) => typeof a === 'string'))) bad('activities should be a list of short texts, each in quotes');
  if (trip.ships && !Array.isArray(trip.ships)) bad('ships should be a list, like ["MSC World Europa"]');
  else for (const ship of trip.ships ?? []) if (!allShips.includes(ship)) bad(`ship "${ship}" is not in _data/cruise_lines.yml; check the spelling, or add it there`);
  if (trip.ducks && !Array.isArray(trip.ducks)) bad('ducks should be a list');
  else for (const [i, duck] of (trip.ducks ?? []).entries()) {
    const which = `duck ${i + 1}${duck.location ? ` (${duck.location})` : ''}`;
    if (!duck.location) bad(`${which} needs a location, like "Naples, Italy"`);
    if (duck.ship ? !allShips.includes(duck.ship) : !trip.ships?.length) bad(duck.ship ? `${which}: ship "${duck.ship}" is not in _data/cruise_lines.yml; check the spelling, or add it there` : `${which} needs a ship: add "ships" to the trip`);
    if (!DUCK_SIZES.includes(duck.size)) bad(`${which}: "size" should be one of ${DUCK_SIZES.join(', ')}`);
    if (!DUCK_COLOURS.includes(duck.colour)) bad(`${which}: "colour" should be one of ${DUCK_COLOURS.join(', ')}`);
    if (duck.photo) {
      const photo = `assets/images/ducks/${duck.photo}`;
      if (!fs.existsSync(photo)) bad(`${which}: there is no photo at ${photo}`);
      else if (hasLocation(photo)) bad(`${which}: ${photo} says where it was taken. Remove its location data before publishing`);
      else if (hasDate(photo)) bad(`${which}: ${photo} says which day it was taken. Remove its date before publishing`);
    }
  }
  if (!trip.draft) trips.push(trip);
  trip.stops.forEach((stop, i) => {
    const at = `stop ${i + 1}${stop.place ? ` (${stop.place})` : ''}`;
    if (stop.country === false) return bad(`${at}: write Norway as "NO", with quotes`);
    if (stop.by && !TRANSPORT.includes(stop.by)) bad(`${at}: "by" should be one of ${TRANSPORT.join(', ')}`);
    if (stop.ship && !trip.ships?.includes(stop.ship)) bad(`${at}: ship "${stop.ship}" is not in this trip's "ships"`);
    if (stop.side && (!i || !stop.place)) bad(`${at} is a day trip, so it needs a place, and a stop before it`);
    if (!stop.place) { // just a country, until its cities are known
      if (stop.lat !== undefined || stop.lng !== undefined || stop.via) bad(`${at} needs a place`);
      else if (!places[stop.country]) bad(`${at}: unknown country code "${stop.country}"`);
      return;
    }
    if (!(Math.abs(stop.lat) <= 90 && Math.abs(stop.lng) <= 180)) return bad(`${at} needs lat between -90 and 90, and lng between -180 and 180`);
    for (const p of stop.via || []) if (!(Array.isArray(p) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180)) bad(`${at}: each "via" point should be [lat, lng]`);
    if (!places[stop.country] && !shapes.has(stop.country)) return bad(`${at}: unknown country code "${stop.country}"`);
    if (!places[stop.country] && stop.country !== 'AQ' && stop.visit !== false) warnings.push(`${file}: ${at} is in ${stop.country}, which is not in _data/countries.yml or _data/territories.yml, so it is not counted`);
    // Catches swapped or mistyped coordinates: a stop should be in its country, or within about 60 km of its coast
    const here = [stop.lng, stop.lat];
    const shape = shapes.get(stop.country);
    const near = shape && (geoContains(shape, here) || JSON.stringify(shape.geometry.coordinates ?? []).match(/-?[\d.]+,-?[\d.]+/g)?.some((c) => geoDistance(c.split(',').map(Number), here) < 0.0095));
    const home = places[stop.country];
    if (!near && !(home && geoDistance([home.lng, home.lat], here) < 0.0095)) warnings.push(`${file}: ${at} does not look like it is in ${home?.name ?? stop.country}; check lat and lng`);
  });
}
const home = fs.existsSync('_data/home.yml') ? yaml.load(fs.readFileSync('_data/home.yml', 'utf8')) : null;
if (home) {
  if (!home.place) errors.push('home.yml: needs a place');
  if (!places[home.country]) errors.push(`home.yml: unknown country code "${home.country}"`);
  if (!(Math.abs(home.lat) <= 90 && Math.abs(home.lng) <= 180)) errors.push('home.yml: needs lat between -90 and 90, and lng between -180 and 180');
  else if (shapes.has(home.country) && !geoContains(shapes.get(home.country), [home.lng, home.lat])) warnings.push(`home.yml: ${home.place} does not look like it is in ${places[home.country]?.name}; check lat and lng`);
}
for (const [i, l] of landmarks.entries()) {
  if (!l.id || !l.name) errors.push(`landmarks.yml: landmark ${i + 1} needs an id and a name`);
  else if (landmarkIds.indexOf(l.id) !== i) errors.push(`landmarks.yml: "${l.id}" is there twice`);
  const drawing = `_includes/travel/landmarks/${l.id}.svg`;
  if (l.drawn && !fs.existsSync(drawing)) errors.push(`landmarks.yml: ${l.name} says "drawn: true", but there is no ${drawing}`);
  else if (l.drawn) {
    const svg = fs.readFileSync(drawing, 'utf8');
    if (!/id="lines"/.test(svg)) errors.push(`${drawing} needs a layer named "lines". In Figma, export with "Include id attribute" on`);
    if (!/id="colou?r"/.test(svg)) errors.push(`${drawing} needs a layer named "colour". In Figma, export with "Include id attribute" on`);
    if (!/viewBox="0 0 64 64"/.test(svg)) errors.push(`${drawing} should be 64 by 64`);
    if (/<(linearGradient|radialGradient|filter|mask|pattern|image)\b/.test(svg)) warnings.push(`${drawing} has a gradient, shadow, mask or image, which can clash with other badges; use flat colours`);
  } else if (l.id && fs.existsSync(drawing)) warnings.push(`landmarks.yml: ${drawing} is not used yet; add "drawn: true" to ${l.name}`);
  if (l.id && !l.drawn && !art[l.id]) warnings.push(`landmarks.yml: ${l.name} has no drawing in landmark_art.yml, so it gets a star`);
  if (!places[l.country] && !l.continent) errors.push(`landmarks.yml: ${l.name} has an unknown country code "${l.country}"`);
}
const airportCodes = airports.map((a) => a.code);
for (const [i, a] of airports.entries()) {
  const which = `airports.yml: ${a.code ?? `airport ${i + 1}`}`;
  if (!/^[A-Z]{3}$/.test(a.code)) errors.push(`${which}: "code" should be three capital letters, like YYZ`);
  else if (airportCodes.indexOf(a.code) !== i) errors.push(`${which} is there twice`);
  if (!a.city) errors.push(`${which} needs a city`);
  if (a.tag && !AIRPORT_TAGS.includes(a.tag)) errors.push(`${which}: "tag" should be one of ${AIRPORT_TAGS.join(', ')}`);
  if (a.colour && !AIRPORT_COLOURS.includes(a.colour)) errors.push(`${which}: "colour" should be one of ${AIRPORT_COLOURS.join(', ')}`);
  for (const key of Object.keys(a)) if (!['code', 'city', 'tag', 'colour', 'sample'].includes(key)) errors.push(`${which}: "${key}" is not used. Keep dates and flights out of this file, for privacy`);
}
for (const code of Object.keys(territories)) if (countries[code]) errors.push(`${code} is in both _data/countries.yml and _data/territories.yml; keep one`);
if (!errors.length) await sync({ trips, home, countries, territories, world: [...shapes.values()], warn: (text) => warnings.push(text) });
for (const w of warnings) console.log(`Warning  ${w}`);
for (const e of errors) console.log(`Error    ${e}`);
console.log(`${files.length} trip files checked: ${errors.length} errors, ${warnings.length} warnings.`);
process.exitCode = errors.length ? 1 : 0;
