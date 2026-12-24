import { geoArea, geoBounds, geoCircle, geoContains } from 'd3-geo';

export const TINY = 4.7e-4; // steradians, about 19,000 square km (Fiji): smaller countries also get a dot

// Same patterns as .route-line in _sass/_travel.scss
export const DASH = { flight: [2, 5], train: [12, 4], bus: [6, 4], car: [], ferry: [10, 4, 2, 4], cruise: [14, 4, 2, 4, 2, 4], unknown: [] };

export function colours() {
  const css = getComputedStyle(document.documentElement);
  const get = (name) => css.getPropertyValue(`--map-${name}`).trim();
  return { sea: get('sea'), land: get('land'), visited: get('visited'), edge: get('edge'), route: get('route'), halo: get('halo') };
}

// True while the page itself is being scrolled, so a map passing under the pointer does not grab the scroll
let scrolledAt = -1000;
window.addEventListener('scroll', () => { scrolledAt = performance.now(); }, { passive: true });
export const pageIsScrolling = () => performance.now() - scrolledAt < 250;

export const isVisit = (stop) => stop.visit !== false;
// A stop can be just a country, until its cities are known. It has no pin and no line.
export const isPlace = (stop) => !!stop.place;

// One leg per pair of stops. A day trip ("side: true") goes out from the stop before it, and the route then carries on
// from that stop. Points are [lng, lat], the order D3 expects.
export function legsOf(trip) {
  const legs = [];
  let base = null; // the last stop that was not a day trip
  (trip.stops || []).forEach((stop) => {
    const from = base;
    if (!stop.side) base = stop;
    if (!from || !stop.by || !isPlace(from) || !isPlace(stop)) return;
    const via = (stop.via || []).map(([lat, lng]) => [lng, lat]);
    legs.push({
      by: stop.by,
      from,
      to: stop,
      line: { type: 'LineString', coordinates: [[from.lng, from.lat], ...via, [stop.lng, stop.lat]] }
    });
  });
  return legs;
}

export function pinsOf(trips, includeLayovers) {
  const pins = new Map();
  for (const trip of trips) {
    for (const stop of trip.stops || []) {
      if (isPlace(stop) && (isVisit(stop) || includeLayovers)) pins.set(`${stop.country}|${stop.place}`, stop);
    }
  }
  return [...pins.values()];
}

// Every visited city, plus home (from _data/home.yml), which is in no trip
export function citiesOf({ trips, home }) {
  const cities = pinsOf(trips).filter((c) => !home || c.country !== home.country || c.place !== home.place);
  return home ? [home, ...cities] : cities;
}

// Small dots for visited places too small to see. The world map's shape can be empty (Vatican City) or missing (Gibraltar).
export function tinyVisited(features, countries) {
  const large = new Set(features.filter((f) => countries[f.id] && geoArea(f) > TINY).map((f) => f.id));
  return Object.keys(countries).filter((id) => !large.has(id))
    .map((id) => ({ id, point: [countries[id].lng, countries[id].lat] }));
}

export const dot = (point, degrees) => geoCircle().center(point).radius(degrees)();

// Which country is at [lng, lat]? Checks each country's bounding box first to stay quick.
export function finder(features) {
  const boxes = features.map((f) => geoBounds(f));
  return (point) => features.find((f, i) => {
    const [[w, s], [e, n]] = boxes[i];
    if (!(point[1] >= s && point[1] <= n)) return false;
    if (w <= e ? point[0] < w || point[0] > e : point[0] < w && point[0] > e) return false;
    return geoContains(f, point);
  });
}
