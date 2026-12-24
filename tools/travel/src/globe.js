// 3D globe (WebGL, three.js). The countries are painted onto the sphere in the site's own colours.
// It only shows where I've been: routes and cities belong to the Trips page.
import {
  AmbientLight, BackSide, CanvasTexture, Color, DirectionalLight, Group, Mesh, MeshPhongMaterial, PerspectiveCamera,
  Raycaster, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, WebGLRenderer
} from 'three';
import { geoDistance, geoEquirectangular, geoPath } from 'd3-geo';
import { colours, dot, finder, pageIsScrolling, tinyVisited } from './shared.js';

const RAD = Math.PI / 180;
const FAR = 4; // the globe fills 96% of the stage: keep .travel-orb in step
const NEAR = 2;

export function createGlobe(stage, { features, data, onPick, onHover, reduced }) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true }); // throws without WebGL: caller uses the flat map
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.className = 'travel-globe';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', '3D globe. Use the arrow keys to turn it, plus and minus to zoom. Every country is also listed under Collections.');
  stage.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 20);
  let distance = FAR;
  const globe = new Group();
  scene.add(globe, new AmbientLight(0xffffff, 2.3));
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(-2, 2.2, 3.5);
  scene.add(sun);

  // --- Surface -------------------------------------------------------------------------------
  const wide = Math.min(renderer.capabilities.maxTextureSize, window.innerWidth < 700 ? 2048 : 4096);
  const paper = (w) => Object.assign(document.createElement('canvas'), { width: w, height: w / 2 });
  const skin = paper(wide);
  const relief = paper(2048);
  const tiny = tinyVisited(features, data.countries);
  const flat = (precision) => geoEquirectangular().scale(wide / (2 * Math.PI)).translate([wide / 2, wide / 4]).precision(precision);
  // Tracing the coastlines is the slow part, so it happens once. Colours can then change instantly.
  const outlines = features.map((f) => {
    const shape = new Path2D();
    geoPath(flat(0), shape)(f);
    return { shape, visited: !!data.countries[f.id] };
  });

  function paint() {
    const c = colours();
    const ctx = skin.getContext('2d');
    const path = geoPath(flat(0.1), ctx);
    const px = wide / 4096;
    const trace = (shape) => { ctx.beginPath(); path(shape); };
    ctx.fillStyle = c.sea;
    ctx.fillRect(0, 0, wide, wide / 2);
    ctx.lineJoin = 'round';
    for (const visited of [false, true]) {
      ctx.fillStyle = visited ? c.visited : c.land;
      ctx.strokeStyle = visited ? c.halo : c.edge;
      ctx.lineWidth = 2 * px;
      for (const o of outlines) if (o.visited === visited) { ctx.fill(o.shape); ctx.stroke(o.shape); }
    }
    for (const t of tiny) {
      ctx.fillStyle = c.visited;
      ctx.lineWidth = 3 * px;
      trace(dot(t.point, 0.7)); ctx.fill(); ctx.stroke();
    }
  }
  {
    const ctx = relief.getContext('2d');
    ctx.fillRect(0, 0, 2048, 1024);
    ctx.scale(2048 / wide, 2048 / wide);
    ctx.fillStyle = '#fff';
    for (const o of outlines) ctx.fill(o.shape);
  }
  const texture = new CanvasTexture(skin);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const ball = new Mesh(new SphereGeometry(1, 96, 64),
    new MeshPhongMaterial({ map: texture, bumpMap: new CanvasTexture(relief), bumpScale: 1.5, shininess: 12, specular: 0x222222 }));
  globe.add(ball);

  // Soft edge glow
  const glow = new ShaderMaterial({
    side: BackSide, transparent: true, depthWrite: false, uniforms: { tint: { value: new Color() } },
    vertexShader: 'varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 tint; varying vec3 n; void main(){ gl_FragColor = vec4(tint, pow(clamp(-n.z * 1.9, 0.0, 1.0), 2.5) * 0.35); }'
  });
  scene.add(new Mesh(new SphereGeometry(1.035, 64, 48), glow));

  function recolour() {
    const c = colours();
    paint();
    texture.needsUpdate = true;
    glow.uniforms.tint.value.set(c.visited);
    dirty = true;
  }

  // --- Turning -------------------------------------------------------------------------------
  let dirty = true;
  let visible = true;
  let onScreen = true;
  let spinning = !reduced;
  let dragging = null;
  let glide = [0, 0];
  const first = data.trips.flatMap((t) => t.stops || []).find((s) => s.visit !== false);
  let view = { lng: first ? first.lng : 0, lat: first ? Math.max(-35, Math.min(35, first.lat)) : 15 };

  function turn(dLng, dLat) {
    view.lng += dLng;
    view.lat = Math.max(-85, Math.min(85, view.lat + dLat));
    dirty = true;
  }

  const ray = new Raycaster();
  function pointAt(e) {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
    const hit = ray.intersectObject(ball)[0];
    return hit && [(hit.uv.x - 0.5) * 360, (hit.uv.y - 0.5) * 180];
  }
  let find; // built on first use, so it does not delay the globe appearing
  function countryAt(e) {
    const point = pointAt(e);
    if (!point) return null;
    const near = tiny.map((t) => ({ id: t.id, away: geoDistance(t.point, point) })).filter((t) => t.away < 0.9 * RAD).sort((a, b) => a.away - b.away)[0];
    return near || (find ??= finder(features))(point) || null;
  }

  let hoverFrame = 0;
  const fingers = new Map(); // two fingers pinch to zoom
  const spread = () => { const [p, q] = [...fingers.values()]; return Math.hypot(p.x - q.x, p.y - q.y); };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size > 1) { dragging = null; glide = [0, 0]; canvas.setPointerCapture(e.pointerId); return; }
    dragging = { x: e.clientX, y: e.clientY, moved: 0 };
    glide = [0, 0];
    canvas.setPointerCapture(e.pointerId);
    onHover(null);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (fingers.size === 2 && fingers.has(e.pointerId)) {
      const before = spread();
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (before > 0) api.zoom(spread() / before);
    } else if (dragging) {
      const perPixel = (distance - 1) * 16 / canvas.clientHeight * 1.05;
      const dx = e.clientX - dragging.x;
      const dy = e.clientY - dragging.y;
      dragging.moved += Math.abs(dx) + Math.abs(dy);
      if (dragging.moved > 5) api.spin(false);
      Object.assign(dragging, { x: e.clientX, y: e.clientY });
      glide = [-dx * perPixel, dy * perPixel];
      turn(...glide);
      dragging.at = performance.now();
    } else if (!hoverFrame && e.pointerType === 'mouse') {
      hoverFrame = requestAnimationFrame(() => {
        hoverFrame = 0;
        const f = countryAt(e);
        canvas.style.cursor = f && data.countries[f.id] ? 'pointer' : '';
        onHover(f, e);
      });
    }
  });
  const release = (e) => {
    fingers.delete(e.pointerId);
    if (!dragging) return;
    const { moved, at } = dragging;
    dragging = null;
    if (reduced || !at || performance.now() - at > 60) glide = [0, 0];
    if (moved <= 5 && e.type === 'pointerup') { const f = countryAt(e); if (f) onPick(f); }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', () => onHover(null));
  canvas.addEventListener('wheel', (e) => { // same rules as the flat maps, in svgmap.js
    const pinch = e.ctrlKey || e.metaKey;
    if (!pinch && (pageIsScrolling() || (e.deltaY > 0 && distance >= FAR))) return;
    e.preventDefault();
    api.zoom(Math.exp(-e.deltaY * (e.deltaMode ? 16 : 1) * (pinch ? 0.01 : 0.002)));
  }, { passive: false });
  canvas.addEventListener('dblclick', () => api.zoom(1.6));
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
    if (step) { api.spin(false); turn(...step); } else if (e.key === '+' || e.key === '=') api.zoom(1.3); else if (e.key === '-') api.zoom(1 / 1.3); else return;
    e.preventDefault();
  });

  // --- Drawing: only when something changed and the globe can be seen ------------------------
  let last = 0;
  function tick(now) {
    const dt = Math.min(50, now - last);
    last = now;
    if (!dragging && (Math.abs(glide[0]) > 0.01 || Math.abs(glide[1]) > 0.01)) {
      turn(...glide);
      glide = glide.map((v) => v * Math.pow(0.94, dt / 16));
    } else if (spinning && !dragging) turn(-dt * 0.004, 0);
    if (!dirty) return;
    dirty = false;
    globe.rotation.set(view.lat * RAD, -Math.PI / 2 - view.lng * RAD, 0);
    camera.position.z = distance;
    renderer.render(scene, camera);
  }
  const run = () => { last = performance.now(); renderer.setAnimationLoop(visible && onScreen ? tick : null); };
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; run(); }).observe(stage);
  new ResizeObserver(() => {
    if (!stage.clientWidth || !stage.clientHeight) return;
    renderer.setSize(stage.clientWidth, stage.clientHeight, false);
    camera.aspect = stage.clientWidth / stage.clientHeight;
    // In a space that is taller than wide, fit the globe to the width instead
    camera.fov = 2 * Math.atan(Math.tan(15 * RAD) / Math.min(1, camera.aspect)) / RAD;
    camera.updateProjectionMatrix();
    dirty = true;
    if (visible && onScreen) tick(performance.now());
  }).observe(stage);

  const moved = () => stage.classList.toggle('is-moved', distance < FAR - 0.01);
  const api = {
    recolour,
    zoom(factor) { if (factor > 1) api.spin(false); distance = Math.max(NEAR, Math.min(FAR, 1 + (distance - 1) / factor)); dirty = true; moved(); },
    reset() { distance = FAR; dirty = true; moved(); },
    spin(on) { if (spinning !== on) { spinning = on; api.onSpin?.(on); } },
    get spinning() { return spinning; },
    setVisible(on) { visible = on; canvas.hidden = !on; dirty = true; if (on) moved(); run(); }
  };
  recolour();
  run();
  return api;
}
