// Entry point for every travel map. The 3D code is only downloaded on pages that show the globe.
import { feature } from 'topojson-client';
import { createMenu } from './menu.js';
import { createFlat } from './flat.js';
import { startCountry } from './country.js';
import { citiesOf } from './shared.js';

const data = JSON.parse(document.getElementById('travel-data').textContent);
const section = document.querySelector('[data-travel-map]');
const home = section.dataset.travelMap === 'home';
const stage = section.querySelector('[data-stage]');
const tip = section.querySelector('[data-tip]');
const tools = section.querySelector('[data-tools]');
const orb = section.querySelector('[data-orb]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const globeCode = home ? import('./globe.js') : null;
globeCode?.catch(() => {});

function showTip(text, e) {
  tip.hidden = !text;
  if (!text) return;
  tip.textContent = text;
  const box = stage.getBoundingClientRect();
  const x = e.clientX - box.left;
  tip.style.left = `${Math.max(60, Math.min(box.width - 60, x))}px`;
  tip.style.top = `${e.clientY - box.top}px`;
}

const onHover = (f, e) => {
  if (!f) return showTip('', e);
  const country = data.countries[f.id]?.name ?? f.properties?.name;
  showTip([...new Set([f.city, country])].filter(Boolean).join(', '), e); // Vatican City is only said once
};
const pickHome = (f) => { if (data.countries[f.id]) location.href = data.countries[f.id].url; };

async function start() {
  const response = await fetch(data.world);
  if (!response.ok) throw new Error(`Map data: ${response.status}`);
  const world = await response.json();
  const options = { features: feature(world, world.objects.countries).features, data, onHover, reduced };
  if (home) await startHome({ ...options, cities: citiesOf(data), onPick: pickHome });
  else if (section.dataset.travelMap === 'country') await startCountry(section, stage, tools, { ...options, showTip });
  else startTrips(options);
  tools.hidden = false;
}

async function startHome(options) {
  const views = {};
  const buttons = [...tools.querySelectorAll('[data-view]')];
  const spin = tools.querySelector('[data-spin]');
  const pins = tools.querySelector('[data-pins]');
  let pinned = false;
  let current;

  async function show(name) {
    if (name === 'globe' && !views.globe) {
      try {
        const { createGlobe } = await globeCode;
        views.globe = createGlobe(stage, options);
        views.globe.onSpin = (on) => {
          spin.classList.toggle('is-off', !on);
          spin.title = on ? 'Pause spin' : 'Spin';
          spin.setAttribute('aria-label', spin.title);
        };
      } catch (error) {
        console.warn('3D globe unavailable, showing the flat map.', error);
        buttons.find((b) => b.dataset.view === 'globe').disabled = true;
        name = 'flat';
      }
    }
    if (name === 'flat' && !views.flat) views.flat = createFlat(stage, { ...options, trips: [] }); // countries only
    orb?.remove();
    current = name;
    for (const key in views) views[key].setVisible(key === name);
    views[name].showPins(pinned);
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === name)));
    spin.hidden = name !== 'globe' || reduced;
    onHover(null);
  }

  buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.view)));
  pins.hidden = !options.cities.length;
  pins.addEventListener('click', () => {
    pinned = !pinned;
    pins.setAttribute('aria-pressed', String(pinned));
    views[current].showPins(pinned);
  });
  spin.addEventListener('click', () => views.globe.spin(!views.globe.spinning));
  tools.querySelector('[data-reset-view]').addEventListener('click', () => views[current].reset());
  // The flat map follows the theme through CSS; the globe has to be repainted
  new MutationObserver(() => views.globe?.recolour()).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  await show(reduced ? 'flat' : 'globe');
}

function startTrips(options) {
  const filters = document.querySelector('[data-filters]');
  const reset = document.querySelector('[data-reset]');
  const count = document.querySelector('[data-count]');
  const cards = [...document.querySelectorAll('[data-trip]')];
  const button = (card) => card.querySelector('button');
  const stacked = matchMedia('(max-width: 900px)'); // the map sits above the list, as in _travel.scss
  const menus = [filters.country, filters.year].map(createMenu);
  let selected = null;

  const flat = createFlat(stage, {
    ...options,
    onPick: (f) => { if ([...filters.country.options].some((o) => o.value === f.id)) { filters.country.value = f.id; selected = null; update(); } }
  });

  function update(remember = true) {
    menus.forEach((sync) => sync());
    const { country, year } = { country: filters.country.value, year: filters.year.value };
    const matches = cards.filter((c) => (!country || c.dataset.countries.split(' ').includes(country)) && (!year || c.dataset.year === year));
    if (!matches.some((c) => c.dataset.trip === selected)) selected = null;
    cards.forEach((c) => {
      c.hidden = !matches.includes(c);
      button(c).setAttribute('aria-pressed', String(c.dataset.trip === selected));
      c.classList.toggle('is-selected', c.dataset.trip === selected);
    });
    document.querySelectorAll('[data-year-group]').forEach((g) => { g.hidden = !g.querySelector('[data-trip]:not([hidden])'); });
    const ids = selected ? [selected] : matches.map((c) => c.dataset.trip);
    flat.show(data.trips.filter((t) => ids.includes(t.id)), !!selected);
    count.textContent = `${matches.length} ${matches.length === 1 ? 'trip' : 'trips'}${selected ? ', 1 selected' : ''}`;
    reset.hidden = !country && !year && !selected;
    if (!remember) return;
    const query = new URLSearchParams(Object.entries({ country, year, trip: selected }).filter(([, v]) => v)).toString();
    history.replaceState(null, '', query ? `?${query}` : location.pathname);
  }

  cards.forEach((c) => button(c).addEventListener('click', () => {
    selected = selected === c.dataset.trip ? null : c.dataset.trip;
    update();
    if (selected && stacked.matches) section.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }));
  filters.addEventListener('change', () => update());
  filters.addEventListener('submit', (e) => e.preventDefault());
  reset.addEventListener('click', () => { filters.reset(); selected = null; update(); filters.querySelector('button').focus(); });
  tools.querySelector('[data-reset-view]').addEventListener('click', flat.reset);

  const query = new URLSearchParams(location.search);
  for (const name of ['country', 'year']) {
    const wanted = query.get(name);
    if ([...filters[name].options].some((o) => o.value === wanted)) filters[name].value = wanted;
  }
  selected = query.get('trip');
  filters.hidden = false;
  update(false);
  if (!stacked.matches) cards.find((c) => c.dataset.trip === selected)?.scrollIntoView({ block: 'nearest' });
}

start().catch((error) => {
  console.error(error);
  orb?.remove();
  stage.classList.add('is-failed');
  stage.textContent = 'The map could not load. Every country is listed under Collections, and every trip under Trips.';
});
