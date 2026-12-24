// Flat map (SVG): the alternative to the globe on /travel/, and the map on /travel/trips/.
import { geoCentroid, geoNaturalEarth1, geoPath } from 'd3-geo';
import { select } from 'd3-selection';
import { zoomIdentity } from 'd3-zoom';
import { DASH, citiesOf, isPlace, legsOf, pinsOf, tinyVisited } from './shared.js';
import { sizeLabels, zoomable } from './svgmap.js';

const W = 960;
const H = 500;

export function createFlat(stage, { features, data, trips = data.trips, cities = [], onPick, onHover, reduced }) {
  const svg = select(stage).append('svg').attr('class', 'travel-flat').attr('viewBox', `0 0 ${W} ${H}`).attr('preserveAspectRatio', 'xMidYMid')
    .attr('aria-label', 'Flat world map. Use plus and minus to zoom and the arrow keys to move. Every country is also listed under Collections, and every trip under Trips.');
  const root = svg.append('g');
  const projection = geoNaturalEarth1();
  const path = geoPath(projection);
  const tiny = tinyVisited(features, data.countries);
  let shown = { trips, single: false };
  let pinned = false; // the upright city pins on /travel/

  const view = zoomable(stage, svg, root, reduced, 40, () => size(), true);

  function size() {
    const px = view.px();
    root.selectAll('.pin').attr('r', (shown.single ? 5 : 3.5) * px).attr('stroke-width', 1.5 * px);
    root.selectAll('.tiny').attr('r', 4 * px).attr('stroke-width', 1.2 * px);
    root.selectAll('.city').attr('transform', (d) => `translate(${d.at}) scale(${px})`);
    sizeLabels(root, px);
  }

  function draw() {
    // Home is in no trip, so it is added while the Trips map shows more than one. On /travel/ it is in `cities`.
    const pins = shown.single || cities.length ? pinsOf(shown.trips, shown.single) : citiesOf({ trips: shown.trips, home: data.home });
    const legs = shown.trips.flatMap(legsOf);
    projection.rotate([0, 0]).fitExtent([[4, 4], [W - 4, H - 4]], { type: 'Sphere' });
    if (shown.single && legs.some(({ line }) => line.coordinates.some((c, i, all) => i && Math.abs(c[0] - all[i - 1][0]) > 180))) {
      // Centre the map on the trip so a Pacific route is one line, not two halves
      projection.rotate([-geoCentroid({ type: 'MultiPoint', coordinates: pins.map((p) => [p.lng, p.lat]) })[0], 0]);
    }
    root.selectAll('*').remove();
    root.append('path').attr('class', 'sea').attr('d', path({ type: 'Sphere' }));
    root.append('g').selectAll('path').data(features).join('path')
      .attr('class', (f) => (data.countries[f.id] ? 'land is-visited' : 'land')).attr('d', path)
      .on('pointerenter pointermove', (e, f) => onHover(f, e)).on('pointerleave', () => onHover(null))
      .on('click', (e, f) => onPick(f));
    const at = (point) => projection(point) || [-99, -99];
    root.append('g').selectAll('circle').data(tiny).join('circle').attr('class', 'tiny')
      .attr('cx', (d) => at(d.point)[0]).attr('cy', (d) => at(d.point)[1])
      .on('pointerenter pointermove', (e, d) => onHover(d, e)).on('pointerleave', () => onHover(null))
      .on('click', (e, d) => onPick(d));
    const lines = root.append('g').attr('class', 'routes').selectAll('g').data(legs).join('g');
    lines.append('path').attr('class', 'route-halo').attr('d', (l) => path(l.line));
    lines.append('path').attr('class', (l) => (l.by === 'unknown' ? 'route-line is-unknown' : 'route-line')).attr('d', (l) => path(l.line)).attr('stroke-dasharray', (l) => (DASH[l.by] || []).join(' ') || null);
    root.append('g').selectAll('circle').data(pins).join('circle')
      .attr('class', (p) => (p.visit === false ? 'pin is-layover' : 'pin'))
      .attr('cx', (p) => at([p.lng, p.lat])[0]).attr('cy', (p) => at([p.lng, p.lat])[1])
      .append('title').text((p) => p.place);
    // Drawn from north to south, so a nearer pin stands in front of the one behind it
    const upright = root.append('g').attr('class', 'cities').style('display', pinned ? null : 'none').selectAll('g')
      .data(cities.map((c) => ({ id: c.country, city: c.place, at: at([c.lng, c.lat]) })).sort((a, b) => a.at[1] - b.at[1]))
      .join('g').attr('class', 'city')
      .on('pointerenter pointermove', (e, d) => onHover(d, e)).on('pointerleave', () => onHover(null))
      .on('click', (e, d) => onPick(d));
    upright.append('path').attr('d', 'M-1 -11 L-0.4 0 L0.4 0 L1 -11Z');
    upright.append('circle').attr('cy', -12.5).attr('r', 3.6);
    upright.append('circle').attr('class', 'shine').attr('cx', -1.2).attr('cy', -13.7).attr('r', 1);
    if (shown.single) {
      root.append('g').selectAll('text').data(pins).join('text')
        .attr('x', (p) => at([p.lng, p.lat])[0]).attr('y', (p) => at([p.lng, p.lat])[1]).text((p) => p.place);
    }
    size();
  }

  function frame() {
    let to = zoomIdentity;
    if (shown.single && shown.trips[0]) {
      const lines = legsOf(shown.trips[0]).map((l) => l.line);
      // Without any cities, frame the middles of the countries. With only some, stay further out, as the rest of the trip is elsewhere.
      const { stops } = shown.trips[0];
      const pins = pinsOf(shown.trips, true);
      const middles = stops.map((s) => data.countries[s.country]).filter(Boolean);
      const points = { type: 'MultiPoint', coordinates: (pins.length ? pins : middles).map((p) => [p.lng, p.lat]) };
      const closest = stops.every(isPlace) ? 40 : 8;
      const [[x0, y0], [x1, y1]] = path.bounds({ type: 'GeometryCollection', geometries: [points, ...lines] });
      const [[left, top], [right, bottom]] = view.box();
      const k = Math.min(closest, Math.max(1, 0.72 / Math.max((x1 - x0) / (right - left), (y1 - y0) / (bottom - top), 0.01)));
      to = zoomIdentity.translate(W / 2 - (k * (x0 + x1)) / 2, H / 2 - (k * (y0 + y1)) / 2).scale(k);
    }
    view.to(to);
  }

  draw();
  new ResizeObserver(size).observe(stage);
  return {
    show(trips, single = false) { shown = { trips, single }; draw(); frame(); },
    showPins(on) { pinned = on; root.select('.cities').style('display', on ? null : 'none'); },
    reset: view.reset,
    setVisible(on) { svg.style('display', on ? null : 'none'); if (on) { size(); stage.classList.toggle('is-moved', view.moved()); } }
  };
}
