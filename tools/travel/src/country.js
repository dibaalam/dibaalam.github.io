// The zoomed-in map on a country page: regions, neighbours, cities and dotted routes between them.
import { feature } from 'topojson-client';
import { geoArea, geoAzimuthalEqualArea, geoCircle, geoPath } from 'd3-geo';
import { select } from 'd3-selection';
import { isPlace, isVisit, legsOf } from './shared.js';
import { sizeLabels, zoomable } from './svgmap.js';

const W = 640;
const H = 600;

export async function startCountry(section, stage, tools, { features, data, reduced, showTip }) {
  const { code } = section.dataset;
  const response = await fetch(section.dataset.regions);
  if (!response.ok) throw new Error(`Region data: ${response.status}`);
  const shapes = await response.json();
  const regions = feature(shapes, shapes.objects.regions).features;
  const beside = shapes.objects.beside ? feature(shapes, shapes.objects.beside).features : []; // the other half of a shared island
  const around = [...features.filter((f) => f.id !== code && !beside.some((b) => b.id === f.id)), ...beside];
  const items = new Map([...document.querySelectorAll('[data-region]')].map((li) => [li.dataset.region, li]));
  const home = data.countries[code];
  const inside = (stop) => stop.country === code && isPlace(stop) && isVisit(stop);
  const myHome = data.home?.country === code ? data.home : null;
  const allStops = [...data.trips.flatMap((t) => t.stops).filter(inside), ...(myHome ? [myHome] : [])];

  // Frame the main landmass plus anywhere visited, so distant islands do not shrink everything
  const pieces = regions.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates))
    .map((coordinates) => ({ type: 'Polygon', coordinates })).map((shape) => ({ shape, area: geoArea(shape) }));
  const largest = Math.max(...pieces.map((p) => p.area));
  const frame = {
    type: 'GeometryCollection',
    geometries: [...pieces.filter((p) => p.area >= largest * 0.04).map((p) => p.shape),
      { type: 'MultiPoint', coordinates: allStops.map((s) => [s.lng, s.lat]) }]
  };
  const lat = home?.lat ?? allStops[0]?.lat ?? 0;
  const lng = home?.lng ?? allStops[0]?.lng ?? 0;
  // Microstates: show at least 10 km across, since their outlines are only approximate
  if (largest < 1e-6) frame.geometries.push(geoCircle().center([lng, lat]).radius(0.045)());
  const projection = geoAzimuthalEqualArea().rotate([-lng, -lat]).clipAngle(120).fitExtent([[36, 36], [W - 36, H - 36]], frame);
  const path = geoPath(projection);

  const svg = select(stage).append('svg').attr('class', 'travel-flat').attr('viewBox', `0 0 ${W} ${H}`)
    .attr('aria-label', 'Map of regions and cities visited. Use plus and minus to zoom and the arrow keys to move. They are also listed on this page.');
  const root = svg.append('g');
  root.append('path').attr('class', 'sea').attr('d', path({ type: 'Sphere' }));
  root.append('g').selectAll('path').data(around).join('path').attr('class', 'land is-neighbour').attr('d', path);
  const areas = root.append('g').selectAll('path').data(regions).join('path').attr('d', path)
    .on('pointerenter pointermove', (e, f) => showTip(items.get(f.id)?.firstChild.textContent ?? '', e)).on('pointerleave', () => showTip(''));
  const marks = root.append('g');

  function size() {
    const px = view.px();
    marks.selectAll('.pin').attr('r', 5 * px).attr('stroke-width', 1.5 * px);
    sizeLabels(marks, px);
  }
  const view = zoomable(stage, svg, root, reduced, 12, size);

  function show(id) {
    const trips = data.trips.filter((t) => !id || t.id === id);
    const visited = new Set([...items].filter(([, li]) => li.dataset.trips.split(' ').some((t) => t && (!id || t === id)) || (!id && 'home' in li.dataset)).map(([region]) => region));
    areas.attr('class', (f) => (visited.has(f.id) ? 'land is-visited' : 'land'));
    for (const [region, li] of items) {
      li.classList.toggle('is-visited', visited.has(region));
      li.querySelector('.travel-sr').textContent = visited.has(region) ? ', visited' : '';
    }
    document.querySelector('[data-region-count]').textContent = `${visited.size} of ${items.size}`;
    document.querySelectorAll('.travel-latest [data-trip]').forEach((li) => { li.hidden = !!id && li.dataset.trip !== id; });
    document.querySelectorAll('[data-show]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.show === id)));

    // Only legs with both ends in this country: other journeys are on the Trips page
    const legs = trips.flatMap((t) => legsOf(t).filter((leg) => inside(leg.from) && inside(leg.to)));
    const cities = [...new Map([...(myHome && !id ? [myHome] : []), ...trips.flatMap((t) => t.stops).filter(inside)].map((s) => [s.place, s])).values()];
    marks.selectAll('*').remove();
    marks.selectAll('.route-halo').data(legs).join('path').attr('class', 'route-halo').attr('d', (l) => path(l.line));
    marks.selectAll('.route-line').data(legs).join('path').attr('class', 'route-line is-flight').attr('d', (l) => path(l.line));
    marks.selectAll('circle').data(cities).join('circle').attr('class', 'pin')
      .attr('cx', (s) => projection([s.lng, s.lat])[0]).attr('cy', (s) => projection([s.lng, s.lat])[1]);
    marks.selectAll('text').data(cities).join('text')
      .attr('x', (s) => projection([s.lng, s.lat])[0]).attr('y', (s) => projection([s.lng, s.lat])[1]).text((s) => s.place);
    size();
  }

  document.querySelectorAll('[data-show]').forEach((b) => b.addEventListener('click', () => {
    show(b.dataset.show);
    history.replaceState(null, '', b.dataset.show ? `?trip=${encodeURIComponent(b.dataset.show)}` : location.pathname);
  }));
  tools.querySelector('[data-reset-view]').addEventListener('click', view.reset);
  document.querySelector('[data-pick]')?.removeAttribute('hidden');
  const asked = new URLSearchParams(location.search).get('trip');
  show(data.trips.length > 1 && data.trips.some((t) => t.id === asked) ? asked : '');
  new ResizeObserver(size).observe(stage);
}
