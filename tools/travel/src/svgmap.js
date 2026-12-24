// What the flat world map and the country map share: zooming, and city labels that never overlap.
import { zoom, zoomIdentity } from 'd3-zoom';
import 'd3-transition';
import { pageIsScrolling } from './shared.js';

export function zoomable(stage, svg, root, reduced, max, onScale, fill = false) {
  const [, , w, h] = svg.attr('viewBox').split(' ').map(Number);
  const scale = () => Math.max(w / (svg.node().clientWidth || w), h / (svg.node().clientHeight || h));
  // The part of the drawing on screen. With `fill`, that includes the space around a centred map, so zooming in uses it.
  const box = () => {
    if (!fill) return [[0, 0], [w, h]];
    const x = ((svg.node().clientWidth || w) * scale() - w) / 2;
    const y = ((svg.node().clientHeight || h) * scale() - h) / 2;
    return [[-x, -y], [w + x, h + y]];
  };
  let now = zoomIdentity;
  let home = zoomIdentity; // where Reset goes: the whole map, or the selected trip
  const moved = () => Math.abs(now.k / home.k - 1) > 0.01 || Math.hypot(now.x - home.x, now.y - home.y) > 2;
  const allowed = (e) => {
    if (e.type === 'wheel') {
      if (e.ctrlKey || e.metaKey) return true; // trackpad pinch
      // Scrolling up zooms in. Scrolling down zooms out, then carries on down the page.
      return !pageIsScrolling() && (e.deltaY < 0 || now.k > 1.001);
    }
    if (e.type.startsWith('touch')) return e.touches.length > 1 || moved(); // one finger scrolls the page until then
    return !e.button;
  };
  const zoomer = zoom().extent(box).scaleExtent([1, max]).translateExtent([[0, 0], [w, h]]).filter(allowed)
    .on('zoom', (e) => {
      now = e.transform;
      root.attr('transform', now);
      stage.classList.toggle('is-moved', moved());
      onScale();
    });
  svg.call(zoomer);
  const go = (ms) => (reduced ? svg : svg.transition().duration(ms));
  svg.attr('tabindex', 0).attr('role', 'application').on('keydown', (e) => {
    const pan = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
    if (pan && now.k > 1.001) svg.call(zoomer.translateBy, pan[0] / now.k, pan[1] / now.k);
    else if (e.key === '+' || e.key === '=') go(200).call(zoomer.scaleBy, 1.5);
    else if (e.key === '-') go(200).call(zoomer.scaleBy, 1 / 1.5);
    else return;
    e.preventDefault();
  });
  return {
    reset: () => go(400).call(zoomer.transform, home),
    to(transform = zoomIdentity) {
      home = zoomer.constrain()(transform, box(), zoomer.translateExtent()); // or the first drag would make it jump
      go(600).call(zoomer.transform, home);
    },
    box,
    moved,
    // Size of one screen pixel in map units: marks stay the same size on phones and when zoomed
    px: () => Math.max(1, scale()) / now.k
  };
}

export function sizeLabels(root, px) {
  const taken = [];
  root.selectAll('text').attr('font-size', 13 * px).attr('stroke-width', 4 * px).attr('dx', 8 * px).attr('dy', 4 * px)
    .style('display', null).each(function hideOverlap() {
      const { x, y, width, height } = this.getBBox();
      const clash = taken.some((t) => x < t.x + t.width && x + width > t.x && y < t.y + t.height && y + height > t.y);
      if (clash) this.style.display = 'none'; else taken.push({ x, y, width, height });
    });
}
