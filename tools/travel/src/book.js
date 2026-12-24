// The landmarks passport: ordinary page scrolling turns its pages. The layout is in _sass/_travel-passport.scss.
// "Position" counts turned pages: 0 is the closed cover, 1 is the first opening, and 1.5 is halfway through a turn.
const root = document.querySelector('[data-passport]');
const stage = root.querySelector('[data-passport-stage]');
const book = root.querySelector('[data-book]');
const status = root.querySelector('[data-passport-status]');
const every = [...book.querySelectorAll('.travel-page')];
const tabs = [...book.querySelectorAll('.travel-book-tabs a')];
const twoPages = matchMedia('(min-width: 901px)'); // these three match _travel-passport.scss
const tall = matchMedia('(min-height: 580px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const ease = (t) => t * t * (3 - 2 * t);
let pages; // the ones in use: a phone skips those that only fill the other half of a spread
let wide; // two pages at a time, or one on a phone
let last; // the final position
let shown = 0;
let target = 0;
let heading = 0; // which way the reader is going
let scrolled = 0;
let frame = 0;
let before = 0;
let idle;

const positionOf = (page) => { const i = pages.indexOf(page); return wide ? Math.ceil(i / 2) : i; };
const perPage = () => (root.offsetHeight - stage.offsetHeight) / last;
const top = () => root.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(stage).top);

function place(page, turn, layer) {
  const seen = turn !== null;
  page.style.visibility = seen ? 'visible' : 'hidden';
  if (!seen) return;
  page.style.zIndex = layer;
  page.style.transform = turn ? `perspective(1800px) rotateY(${turn}deg)` : 'none';
  page.style.setProperty('--shade', Math.abs(turn) / 180);
}

function draw() {
  const now = Math.min(Math.floor(shown), last);
  const turned = shown - now;
  pages.forEach((page, i) => {
    let turn = null;
    let layer = 1;
    if (!wide) {
      if (i === now) { turn = turned < 0.5 ? -180 * turned : null; layer = 2; } else if (i === now + 1 && turned) turn = 0;
    } else {
      const leaf = i >> 1; // each leaf has a front (right-hand page) and a back (left-hand page)
      if (i % 2) {
        if (leaf === now - 1) turn = 0;
        else if (leaf === now && turned >= 0.5) { turn = 180 - 180 * turned; layer = 2; }
      } else if (leaf === now && turned < 0.5) { turn = -180 * turned; layer = 2; } else if (leaf === now + 1 && turned) turn = 0;
    }
    place(page, turn, layer);
  });
  book.style.setProperty('--open', clamp(shown));
  const at = Math.round(shown);
  // Two continents can face each other, so more than one tab can be current. On a continent's later pages it is the last one passed.
  const starts = tabs.map((tab) => positionOf(document.querySelector(tab.hash)));
  const nearest = Math.max(...starts.filter((s) => s <= at));
  tabs.forEach((tab, i) => (starts[i] === nearest ? tab.setAttribute('aria-current', 'true') : tab.removeAttribute('aria-current')));
  if (shown !== target) return;
  const names = new Set(pages.filter((p) => positionOf(p) === at && p.dataset.name).map((p) => p.dataset.name));
  const text = `${[...names].join(' and ')}, ${at + 1} of ${last + 1}`;
  if (status.textContent !== text) status.textContent = text;
}

function step(time) {
  const gap = target - shown;
  shown = reduced.matches || Math.abs(gap) < 0.002 ? target : shown + gap * (1 - Math.exp(-Math.min(50, time - before) / 80));
  before = time;
  draw();
  frame = shown === target ? 0 : requestAnimationFrame(step);
}
function go() {
  if (frame) return;
  before = performance.now();
  frame = requestAnimationFrame(step);
}

function follow(settle) {
  const at = clamp((window.scrollY - top()) / perPage(), 0, last);
  const page = Math.floor(at);
  const turned = ease(clamp((at - page - 0.15) / 0.7)); // flat for a moment before and after each turn
  // Once scrolling stops, a half-turned page falls the way it was going
  const rest = heading > 0 ? turned > 0.15 : heading < 0 ? turned > 0.85 : turned > 0.5;
  target = settle || reduced.matches ? page + (rest ? 1 : 0) : page + turned;
  go();
}

function open(position) {
  window.scrollTo({ top: top() + clamp(position, 0, last) * perPage(), behavior: reduced.matches ? 'instant' : 'smooth' });
}

function layout() {
  const isBook = tall.matches;
  if (!isBook) {
    every.forEach((page) => page.removeAttribute('style'));
    pages = null;
    return;
  }
  const reading = pages?.find((p) => positionOf(p) === Math.round(shown) && p.dataset.name);
  const changed = pages && wide !== twoPages.matches;
  wide = twoPages.matches;
  pages = every.filter((page) => wide || !('wideOnly' in page.dataset));
  every.forEach((page) => { if (!pages.includes(page)) page.style.visibility = 'hidden'; });
  last = wide ? Math.floor(pages.length / 2) : pages.length - 1;
  heading = 0;
  // Turning a tablet changes how many pages show at once, so stay with the page being read
  if (reading && changed) window.scrollTo({ top: top() + positionOf(reading) * perPage(), behavior: 'instant' });
  follow(true);
  shown = target;
  draw();
}

window.addEventListener('scroll', () => {
  if (!pages) return;
  if (window.scrollY !== scrolled) heading = Math.sign(window.scrollY - scrolled);
  scrolled = window.scrollY;
  follow(false);
  clearTimeout(idle);
  idle = setTimeout(() => pages && follow(true), 140);
}, { passive: true });

// The index tabs, and the continents listed on the first page
book.querySelectorAll('a[href^="#"]').forEach((link) => link.addEventListener('click', (e) => {
  if (!pages) return; // a plain list of pages: an ordinary link
  e.preventDefault();
  open(positionOf(document.querySelector(link.hash)));
}));
document.addEventListener('keydown', (e) => {
  const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!pages || !way || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('input, select, textarea')) return;
  e.preventDefault();
  open(Math.round(target) + way);
});

scrolled = window.scrollY;
layout();
window.addEventListener('resize', layout);
