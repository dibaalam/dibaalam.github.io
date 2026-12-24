// 3D globe (WebGL, three.js). The countries are painted onto the sphere in the site's own colours.
// It only shows where I've been: routes belong to the Trips page, and city pins are off until asked for.
import {
  AmbientLight, BackSide, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Group, Mesh, MeshPhongMaterial,
  PerspectiveCamera, Raycaster, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer
} from 'three';
import { geoDistance, geoEquirectangular, geoPath } from 'd3-geo';
import { colours, dot, finder, isPlace, pageIsScrolling, tinyVisited } from './shared.js';

const RAD = Math.PI / 180;
const FAR = 4; // the globe fills 96% of the stage: keep .travel-orb in step
const NEAR = 1.6;
const PIN = 0.056; // height of a city pin when zoomed out, where the globe's radius is 1
const PIN_ROOM = 1.04; // step back this much while pins show, so those on the edge are not cut off

export function createGlobe(stage, { features, data, cities, onPick, onHover, reduced }) {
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

  // Draws the world, `wide` units across, through whatever transform the canvas has
  function paint(ctx, line = 1) {
    const c = colours();
    const path = geoPath(flat(0.1), ctx);
    const px = (wide / 4096) * line;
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

  // --- Sharp patch ---------------------------------------------------------------------------
  // Up close the picture above is stretched until it blurs. Once the globe is still, the part in view is painted
  // again at the screen's own resolution, on a piece of sphere that lies exactly over the ball.
  const patchPaper = document.createElement('canvas');
  const patchTexture = new CanvasTexture(patchPaper);
  patchTexture.colorSpace = SRGBColorSpace;
  patchTexture.anisotropy = texture.anisotropy;
  // Drawn straight after the ball and before the pins (see renderOrder), so it needs no depth of its own
  const patch = new Mesh(undefined, new MeshPhongMaterial({ map: patchTexture, shininess: 12, specular: 0x222222, depthTest: false, depthWrite: false }));
  patch.renderOrder = 1;
  patch.visible = false;
  globe.add(patch);

  function sharpen() {
    patch.visible = false;
    const away = camera.position.z;
    const tan = Math.tan(camera.fov * RAD / 2);
    const density = canvas.height / (2 * tan * (away - 1)); // screen pixels per radian of ground, mid-view
    // How far round the globe the corners of the view reach, plus a little for small movements
    const corner = Math.atan(tan * Math.hypot(1, camera.aspect));
    const reach = away * Math.sin(corner);
    const cap = Math.min(Math.PI / 2, 1.1 * (reach < 1 ? Math.asin(reach) - corner : Math.acos(1 / away)));
    const lat = view.lat * RAD;
    const north = Math.min(Math.PI / 2, lat + cap);
    const south = Math.max(-Math.PI / 2, lat - cap);
    const polar = Math.abs(lat) + cap >= Math.PI / 2;
    const half = polar ? Math.PI : Math.asin(Math.sin(cap) / Math.cos(lat));
    const west = ((((view.lng * RAD - half + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    // Lines of longitude are closest together towards the poles, so fewer pixels are needed across
    const widest = south < 0 && north > 0 ? 1 : Math.cos(Math.min(Math.abs(north), Math.abs(south)));
    const w = 2 * half * widest * density;
    const h = (north - south) * density;
    const shrink = Math.min(1, Math.min(wide, 4096) / Math.max(w, h));
    const unit = wide / (2 * Math.PI); // the main picture's pixels per radian
    if (density * shrink < unit * 1.2) return; // it is already sharp enough

    patchTexture.dispose(); // the size may have changed
    patchPaper.width = Math.ceil(w * shrink);
    patchPaper.height = Math.ceil(h * shrink);
    const ctx = patchPaper.getContext('2d');
    const [sx, sy] = [patchPaper.width / (2 * half * unit), patchPaper.height / ((north - south) * unit)];
    const line = Math.sqrt((distance - 1) / (FAR - 1)); // finer borders up close
    for (const lap of [0, 1]) { // twice when the view crosses the 180 degree line
      if (lap && west + 2 * half <= Math.PI) break;
      ctx.setTransform(sx, 0, 0, sy, ((lap * 2 - 1) * Math.PI - west) * unit * sx, (north - Math.PI / 2) * unit * sy);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, wide, wide / 2);
      ctx.clip();
      paint(ctx, line);
      ctx.restore();
    }
    patchTexture.needsUpdate = true;
    patch.geometry.dispose();
    const pieces = (angle) => Math.max(24, Math.ceil(angle / RAD / 2));
    patch.geometry = new SphereGeometry(1, pieces(2 * half), pieces(north - south), west + Math.PI, 2 * half, Math.PI / 2 - north, north - south);
    patch.visible = true;
  }

  // Soft edge glow
  const glow = new ShaderMaterial({
    side: BackSide, transparent: true, depthWrite: false, uniforms: { tint: { value: new Color() } },
    vertexShader: 'varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 tint; varying vec3 n; void main(){ gl_FragColor = vec4(tint, pow(clamp(-n.z * 1.9, 0.0, 1.0), 2.5) * 0.35); }'
  });
  scene.add(new Mesh(new SphereGeometry(1.035, 64, 48), glow));

  // --- City pins -----------------------------------------------------------------------------
  const pins = new Group();
  pins.visible = false;
  globe.add(pins);
  const headPaint = new MeshPhongMaterial({ shininess: 70, specular: 0x555555 });
  const needlePaint = new MeshPhongMaterial({ shininess: 40 });
  const headShape = new SphereGeometry(0.014, 20, 14).translate(0, PIN, 0);
  const needleShape = new CylinderGeometry(0.0032, 0.0014, PIN, 8).translate(0, PIN / 2, 0);
  for (const city of cities) {
    const pin = new Group();
    const [lng, lat] = [city.lng * RAD, city.lat * RAD];
    pin.position.set(Math.cos(lng) * Math.cos(lat), Math.sin(lat), -Math.sin(lng) * Math.cos(lat));
    pin.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), pin.position); // stands straight up from the ground
    pin.add(new Mesh(headShape, headPaint), new Mesh(needleShape, needlePaint));
    pin.children.forEach((part) => { part.renderOrder = 2; });
    pin.userData = { id: city.country, city: city.place };
    pins.add(pin);
  }

  // The city whose pin head is under the pointer, ignoring those round the back
  function cityAt(e) {
    if (!pins.visible) return null;
    const box = canvas.getBoundingClientRect();
    let best = null;
    let closest = 11; // pixels
    for (const pin of pins.children) {
      const head = pin.localToWorld(new Vector3(0, PIN, 0));
      if (head.z < 1 / camera.position.z) continue;
      head.project(camera);
      const away = Math.hypot((head.x + 1) / 2 * box.width - (e.clientX - box.left), (1 - head.y) / 2 * box.height - (e.clientY - box.top));
      if (away < closest) { closest = away; best = pin.userData; }
    }
    return best;
  }

  function recolour() {
    const c = colours();
    headPaint.color.set(c.route);
    needlePaint.color.set(c.route);
    paint(skin.getContext('2d'));
    texture.needsUpdate = true;
    patch.visible = false; // painted in the old colours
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
  const first = data.trips.flatMap((t) => t.stops || []).find((s) => isPlace(s) && s.visit !== false);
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
  function placeAt(e) {
    const city = cityAt(e);
    if (city) return city;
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
        const f = placeAt(e);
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
    if (moved <= 5 && e.type === 'pointerup') { const f = placeAt(e); if (f) onPick(f); }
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
  let movedAt = 0;
  let blurred = true; // moved since the sharp patch was painted
  function tick(now) {
    const dt = Math.min(50, now - last);
    last = now;
    if (!dragging && (Math.abs(glide[0]) > 0.01 || Math.abs(glide[1]) > 0.01)) {
      turn(...glide);
      glide = glide.map((v) => v * Math.pow(0.94, dt / 16));
    } else if (spinning && !dragging) turn(-dt * 0.004, 0);
    if (dirty) { movedAt = now; blurred = true; } else if (blurred && !spinning && !fingers.size && now - movedAt > 120) {
      blurred = false;
      sharpen();
    } else return;
    dirty = false;
    if (spinning) patch.visible = false;
    globe.rotation.set(view.lat * RAD, -Math.PI / 2 - view.lng * RAD, 0);
    camera.position.z = distance * (pins.visible ? PIN_ROOM : 1);
    for (const pin of pins.children) pin.scale.setScalar((distance - 1) / (FAR - 1)); // same size on screen at any zoom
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
    showPins(on) { pins.visible = on; dirty = true; },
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
