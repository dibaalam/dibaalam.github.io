import { geoArea, geoBounds, geoCircle, geoContains } from 'd3-geo';

export const TINY = 4.7e-4; // steradians, about 19,000 square km (Fiji): smaller countries also get a dot

// Same patterns as .route-line in _sass/_travel.scss
export const DASH = { flight: [2, 5], train: [12, 4], bus: [6, 4], car: [], ferry: [10, 4, 2, 4], cruise: [14, 4, 2, 4, 2, 4] };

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

// One leg per pair of stops. Points are [lng, lat], the order D3 expects.
export function legsOf(trip) {
  const legs = [];
  (trip.stops || []).forEach((stop, i, stops) => {
    if (!i || !stop.by) return;
    const from = stops[i - 1];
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
      if (isVisit(stop) || includeLayovers) pins.set(`${stop.country}|${stop.place}`, stop);
    }
  }
  return [...pins.values()];
}

// Small dots for visited countries too small to see. Natural Earth's shape can even be empty (Vatican City).
export function tinyVisited(features, countries) {
  return features
    .filter((f) => countries[f.id] && !(geoArea(f) > TINY))
    .map((f) => ({ id: f.id, point: [countries[f.id].lng, countries[f.id].lat] }));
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
