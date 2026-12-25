// The scrolling story at the top of the page. Scrolling assembles SAJAG part by
// part, then walks it along a railway track past the other projects, from
// morning to night and back to morning.
import {
  AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color,
  CylinderGeometry, DirectionalLight, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Scene, Shape, ShapeGeometry,
  AdditiveBlending, PCFSoftShadowMap, ShadowMaterial, SphereGeometry, SRGBColorSpace, WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const C = { terracotta: '#7a3e26', sand: '#dfbfa0', card: '#f1e2d3', cream: '#fcf8f4', ink: '#261a14' };

// What each stretch of scrolling adds to the robot. Text lives in index.html (.step).
const STEPS = 5;
const STOPS = [
  { id: 'arm', x: 18, title: 'Robot arm', text: 'It watches your hand through a webcam and copies it with four servos.', model: true },
  { id: 'offerline', x: 35, title: 'Offerline', text: 'One place for a student to run their whole placement season.' },
  { id: 'casely', x: 52, title: 'Casely', text: 'Turns case files into a timeline, a network of people and a money trail.' },
  { id: 'aarogya', x: 69, title: 'Aarogya Darpan', text: 'Hospital records, appointments and prescriptions in one system.' },
  { id: 'cosmatrix', x: 88, title: 'COSMATRIX', text: 'Shows where dark matter turns up in 175 real galaxies.' },
];
const END = 106;

// Colours of the day by distance along the track: sky, far hills, middle hills, near hills, ground, sun
const DAY = [
  [0, '#fcf8f4', '#f3e5d7', '#ead2ba', '#dfbfa0', '#e8d2bb', '#efc79a'],
  [35, '#f7dfc6', '#e6bf9a', '#d09a6e', '#b8774c', '#d2a57b', '#e9945a'],
  [66, '#cf8860', '#ab6040', '#83432a', '#632f1c', '#8f4f33', '#f3c08c'],
  [84, '#1b110c', '#291912', '#33211a', '#402a20', '#2c1c15', '#1b110c'],
  [93, '#1b110c', '#291912', '#33211a', '#402a20', '#2c1c15', '#1b110c'],
  [98, '#e9b48c', '#cc8a60', '#a9643f', '#874a2d', '#b47650', '#f8d6a8'],
  [END, '#fcf8f4', '#f3e5d7', '#ead2ba', '#dfbfa0', '#e8d2bb', '#efc79a'],
].map(([x, ...colors]) => [x, colors.map((c) => new Color(c))]);

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// Scroll timeline, in screens
const HERO = 0.8;
const STEP = 0.75;
const HOLD = 0.75;
const BUILT = HERO + STEPS * STEP;
const timeline = STOPS.map((_, i) => ({ start: BUILT + i * (1.15 + HOLD), arrive: BUILT + i * (1.15 + HOLD) + 1.15, leave: BUILT + (i + 1) * (1.15 + HOLD) }));
const EXIT = timeline.at(-1).leave;
export const SCREENS = EXIT + 1.1;

function canvas(w, h, draw) {
  const el = document.createElement('canvas');
  el.width = w; el.height = h;
  draw(el.getContext('2d'));
  const map = new CanvasTexture(el);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function wrap(g, text, x, y, width, line) {
  let row = '';
  text.split(' ').forEach((word) => {
    if (row && g.measureText(`${row} ${word}`).width > width) { g.fillText(row, x, y); y += line; row = word; } else row = row ? `${row} ${word}` : word;
  });
  g.fillText(row, x, y);
}

function drawChart(g, x, y, w) {
  const svg = document.querySelector('.tile .curve');
  if (!svg) return;
  g.save(); g.translate(x, y); g.scale(w / 660, w / 660);
  g.fillStyle = C.sand; g.fill(new Path2D(svg.querySelector('.gap').getAttribute('d')));
  g.strokeStyle = '#b07a4f'; g.lineWidth = 6; g.stroke(new Path2D(svg.querySelector('.bar').getAttribute('d')));
  g.fillStyle = C.terracotta;
  svg.querySelectorAll('circle').forEach((c) => { g.beginPath(); g.arc(+c.getAttribute('cx'), +c.getAttribute('cy'), 6, 0, 7); g.fill(); });
  g.fillStyle = C.ink; g.font = '700 27px Archivo, sans-serif';
  g.fillText('Measured speed', 300, 32); g.fillText('Visible matter only', 300, 262);
  g.restore();
}

function panelMap(stop, tall, image) {
  const [W, H] = tall ? [1250, 1400] : [2048, 1126];
  return canvas(W, H, (g) => {
    const area = tall ? { x: 0, y: 610, w: W, h: H - 610 } : { x: 860, y: 0, w: W - 860, h: H };
    g.fillStyle = C.cream; g.fillRect(0, 0, W, H);
    g.fillStyle = stop.id === 'casely' ? '#121417' : C.card; g.fillRect(area.x, area.y, area.w, area.h);
    if (image) {
      const pad = tall ? 60 : 70;
      const w = area.w - pad; const x = area.x + pad;
      let h = (w * image.naturalHeight) / image.naturalWidth;
      if (stop.id === 'casely') {
        h = area.h * (tall ? 0.72 : 0.5); const sw = image.naturalHeight * (w / h);
        g.drawImage(image, image.naturalWidth * 0.05, 0, sw, image.naturalHeight, x, area.y + (area.h - h) / 2, w, h);
      } else {
        const inner = area.w - 60; h = (inner * image.naturalHeight) / image.naturalWidth;
        g.drawImage(image, area.x + 30, area.y + (area.h - h) / 2, inner, h);
      }
    }
    if (stop.id === 'cosmatrix') drawChart(g, area.x + 60, area.y + (tall ? 90 : 230), area.w - 120);
    const left = tall ? 70 : 90; const width = (tall ? W : 860) - left - 70;
    g.fillStyle = C.ink; g.textBaseline = 'alphabetic';
    if ('fontStretch' in g) g.fontStretch = 'expanded';
    let size = tall ? 150 : 140;
    do { size -= 4; g.font = `800 ${size}px Archivo, sans-serif`; } while (Math.max(...stop.title.split(' ').map((w) => g.measureText(w).width)) > width);
    const two = g.measureText(stop.title).width > width;
    const y = tall ? 190 : two ? 340 : 400;
    wrap(g, stop.title, left, y, width, size * 1.02);
    if ('fontStretch' in g) g.fontStretch = 'normal';
    g.font = `500 ${tall ? 66 : 60}px Archivo, sans-serif`;
    wrap(g, stop.text, left, y + (two ? size * 1.02 : 0) + 105, width, tall ? 82 : 78);
  });
}

const solid = (color, more) => new MeshStandardMaterial({ color, roughness: 0.7, ...more });
const flat = (color) => new MeshBasicMaterial({ color });
const box = (w, h, d, material) => new Mesh(new BoxGeometry(w, h, d), material);
// Softened corners for the robots
const block = (w, h, d, material) => new Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.22), material);
const ball = (r, material) => new Mesh(new SphereGeometry(r, 22, 16), material);
const at = (mesh, x, y, z) => { mesh.position.set(x, y, z); return mesh; };

// SAJAG as separate parts. Each part knows where it belongs, where it floats
// before assembly, and which step brings it in.
function makeDog() {
  const dog = new Group(); const parts = []; const legs = [];
  const [shell, white, joint, dark] = [solid('#9a4f30'), solid('#ffffff'), solid(C.sand, { roughness: 0.4 }), solid(C.ink)];
  const part = (step, home, away, turn, ...meshes) => {
    const g = at(new Group(), ...home); g.add(...meshes); dog.add(g); parts.push({ g, home, away, turn, step }); return g;
  };
  part(0, [0, 1.55, 0], [0, 0.55, 0], [0.25, 0.5, 0.12], block(2.3, 0.5, 0.95, shell), at(block(2.32, 0.08, 0.6, dark), 0, -0.05, 0));
  [[-0.95, 0.52], [0.95, 0.52], [-0.95, -0.52], [0.95, -0.52]].forEach(([x, z], i) => {
    const hip = new Group(); const knee = at(new Group(), 0, -0.72, 0);
    hip.add(block(0.3, 0.3, 0.26, joint), at(block(0.17, 0.72, 0.17, white), 0, -0.36, 0), knee);
    knee.add(block(0.25, 0.25, 0.24, joint), at(block(0.15, 0.68, 0.15, white), 0, -0.34, 0), at(ball(0.1, dark), 0, -0.68, 0));
    part(1 + i * 0.12, [x, 1.42, z], [x * 0.75, -0.3 + (i % 2) * 0.45, z * 1.5], [z * 1.6, 0.4, x * 0.8], hip);
    legs.push({ hip, knee, phase: i === 0 || i === 3 ? 0 : Math.PI });
  });
  const pins = []; for (let i = 0; i < 6; i += 1) pins.push(at(block(0.05, 0.03, 0.62, joint), -0.25 + i * 0.1, -0.02, 0));
  part(2, [0, 1.84, 0], [-0.2, 1.4, 0.3], [0.9, 0.6, 0], block(0.66, 0.08, 0.5, dark), at(block(0.3, 0.06, 0.28, white), 0, 0.06, 0), ...pins);
  const head = part(3, [1.4, 1.78, 0], [0.5, 0.95, 0.2], [0.2, -0.7, 0.3], block(0.55, 0.5, 0.6, shell), at(ball(0.13, dark), 0.27, 0.09, 0), at(ball(0.07, white), 0.33, 0.12, 0),
    at(ball(0.075, joint), 0.27, -0.13, -0.13), at(ball(0.075, joint), 0.27, -0.13, 0.13));
  part(3.25, [-0.8, 1.88, 0], [-0.75, 1.15, 0.2], [0.5, 0, 0.7], new Mesh(new CylinderGeometry(0.17, 0.17, 0.18, 26), joint), at(new Mesh(new CylinderGeometry(0.12, 0.12, 0.05, 26), dark), 0, 0.1, 0));
  dog.userData.look = (turn, nod) => { head.rotation.y += turn; head.rotation.z += nod; };
  dog.userData.build = (s, time, spread) => parts.forEach(({ g, home, away, turn, step }, i) => {
    const start = HERO + step * STEP - 0.25; const loose = 1 - smooth(start, start + 0.6, s);
    const bob = Math.sin(time * 0.9 + i * 1.7) * 0.07 * loose;
    g.position.set(home[0] + away[0] * loose * spread, home[1] + away[1] * loose * Math.min(1, spread * 1.1) + bob, home[2] + away[2] * loose);
    g.rotation.set(turn[0] * loose, (turn[1] + Math.sin(time * 0.4 + i) * 0.15) * loose, turn[2] * loose);
  });
  dog.userData.move = (t, stride) => {
    legs.forEach(({ hip, knee, phase }) => {
      hip.rotation.z = mix(-0.32, -0.35 + Math.sin(t + phase) * 0.36, stride); knee.rotation.z = mix(0.62, 0.68 + Math.max(0, Math.cos(t + phase)) * 0.5, stride);
    });
    dog.position.y = Math.abs(Math.sin(t)) * 0.06 * stride + 0.08;
  };
  return dog;
}

function makeArm() {
  const arm = new Group();
  const [dark, white, hot] = [solid(C.ink), solid('#ffffff'), solid(C.terracotta, { roughness: 0.4 })];
  arm.add(at(new Mesh(new CylinderGeometry(0.75, 0.82, 0.3, 40), dark), 0, 0.15, 0));
  const joints = []; let parent = at(new Group(), 0, 0.45, 0); arm.add(parent);
  [[1.25, 0.3], [1.05, 0.25], [0.5, 0.2]].forEach(([len, w]) => {
    const joint = new Group();
    joint.add(block(w * 1.7, w * 1.35, w * 1.8, hot), at(block(w, len, w, white), 0, len / 2, 0));
    parent.add(joint); joints.push(joint);
    parent = at(new Group(), 0, len, 0); joint.add(parent);
  });
  [-1, 1].forEach((s) => { const jaw = at(block(0.09, 0.4, 0.14, dark), s * 0.15, 0.18, 0); jaw.rotation.z = -s * 0.25; parent.add(jaw); });
  arm.userData.move = (t) => {
    arm.rotation.y = Math.sin(t * 0.35) * 0.5;
    joints[0].rotation.z = 0.35 + Math.sin(t * 0.5) * 0.25; joints[1].rotation.z = -0.95 + Math.sin(t * 0.7 + 1) * 0.35; joints[2].rotation.z = -0.55 + Math.sin(t * 0.9) * 0.4;
  };
  return arm;
}

// A long ridge of dunes, with an old hill fort on one of the crests
function ridge(z, base, size, seed, material, fort) {
  const shape = new Shape(); const [from, to] = [-70, 190]; shape.moveTo(from, -6);
  const y = (x) => base + (Math.sin(x * 0.07 / size + seed) + Math.sin(x * 0.031 / size + seed * 2.3) * 1.4) * size;
  for (let x = from; x <= to; x += 1.5) {
    if (fort && x > fort && x < fort + 15) {
      const top = y(fort + 7) + 1.1; const step = Math.round((x - fort) / 1.5);
      const tower = step === 2 || step === 8; const h = top + (tower ? 1.5 : 0);
      shape.lineTo(x, h);
      if (tower) { for (let a = 0; a <= 6; a += 1) shape.lineTo(x + 0.75 - Math.cos((a / 6) * Math.PI) * 0.65, h + 0.15 + Math.sin((a / 6) * Math.PI) * 0.8); shape.lineTo(x + 1.45, h); } else [0.3, 0.6, 0.9, 1.2].forEach((dx, k) => { shape.lineTo(x + dx, h + (k % 2 ? 0 : 0.28)); shape.lineTo(x + dx + 0.15, h + (k % 2 ? 0 : 0.28)); });
    } else shape.lineTo(x, y(x));
  }
  shape.lineTo(to, -6);
  return at(new Mesh(new ShapeGeometry(shape), material), 0, 0, z);
}

export async function startTour({ section, view, hero, ui }) {
  const renderer = new WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' });
  await Promise.all([document.fonts.load('800 100px Archivo'), document.fonts.load('500 60px Archivo')]).catch(() => {});
  const images = {};
  await Promise.all(['offerline', 'casely', 'aarogya'].map(async (id) => {
    const img = new Image(); img.src = document.querySelector(`.tile[href="#${id}"] img`).src;
    try { await img.decode(); images[id] = img; } catch { /* the board still shows its text */ }
  }));

  const scene = new Scene(); scene.background = new Color(C.cream);
  const camera = new PerspectiveCamera(40, 1, 0.1, 160);
  const sunlight = new DirectionalLight('#fff3e4', 1.7); sunlight.position.set(-4, 9, 8);
  scene.add(new HemisphereLight('#ffffff', '#c79f7c', 1.5), new AmbientLight('#ffffff', 0.5), sunlight, sunlight.target);

  // Land and sky
  const paint = { far: flat('#fff'), mid: flat('#fff'), near: flat('#fff'), ground: flat('#fff'), sun: flat('#fff') };
  scene.add(ridge(-46, 3.6, 2.4, 0.6, paint.far), ridge(-32, 2.6, 2, 2.1, paint.mid, 46), ridge(-20, 0.6, 1.1, 4.2, paint.near));
  const ground = new Mesh(new PlaneGeometry(320, 40), paint.ground); ground.rotation.x = -Math.PI / 2; scene.add(at(ground, 50, -0.1, 0));
  const sun = new Mesh(new CircleGeometry(4.2, 60), paint.sun); scene.add(sun);

  // Railway track and telegraph poles
  const [steel, wood] = [solid('#8d7666', { metalness: 0.4, roughness: 0.45 }), solid('#5c3422')];
  [-0.95, 0.95].forEach((z) => scene.add(at(box(200, 0.12, 0.1, steel), 60, 0.06, z)));
  const sleepers = new InstancedMesh(new BoxGeometry(0.32, 0.08, 2.7), wood, 220); const m = new Matrix4();
  for (let i = 0; i < 220; i += 1) sleepers.setMatrixAt(i, m.makeTranslation(-38 + i * 0.9, -0.03, 0)); scene.add(sleepers);
  for (let x = 11; x < 130; x += 8.5) { scene.add(at(box(0.12, 6.4, 0.12, wood), x, 3.1, -6.5), at(box(1.3, 0.1, 0.1, wood), x, 5.7, -6.5)); }
  [5.72, 5.95].forEach((y) => scene.add(at(box(120, 0.025, 0.025, wood), 71, y, -6.5)));

  // Night sky
  const dot = canvas(32, 32, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill(); });
  const R = Math.random;
  const scatter = (n, size, color, place) => {
    const pos = new Float32Array(n * 3); for (let i = 0; i < n; i += 1) pos.set(place(i), i * 3);
    const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(pos, 3));
    const pts = new Points(geo, new PointsMaterial({ size, color, map: dot, transparent: true, depthWrite: false, opacity: 0 })); scene.add(pts); return pts;
  };
  const stars = scatter(500, 0.22, '#f6dfc6', () => [40 + R() * 100, 8 + R() * 34, -50]);
  const galaxy = scatter(3000, 0.17, '#f0c79c', (i) => { const r = 0.4 + R() ** 0.7 * 11; const a = r * 0.55 + (i % 2) * Math.PI + (R() - 0.5) * 0.7; return [Math.cos(a) * r, Math.sin(a) * r, (R() - 0.5) * 0.6]; });
  galaxy.rotation.order = 'XYZ';

  const shade = canvas(128, 128, (g) => { const f = g.createRadialGradient(64, 64, 8, 64, 64, 64); f.addColorStop(0, 'rgb(38 20 10 / .5)'); f.addColorStop(1, 'rgb(38 20 10 / 0)'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); });
  const shadow = (r, squash) => { const b = new Mesh(new CircleGeometry(r, 32), new MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.scale.y = squash; return b; };
  const dog = makeDog(); const dogShadow = shadow(2.1, 0.5); scene.add(dog, at(dogShadow, 0, 0.13, 0));

  // Headlight, for the night stretch
  const glow = canvas(256, 128, (g) => {
    const f = g.createLinearGradient(0, 0, 256, 0); f.addColorStop(0, 'rgb(255 226 180 / .95)'); f.addColorStop(1, 'rgb(255 226 180 / 0)');
    g.fillStyle = f; g.filter = 'blur(3px)'; g.beginPath(); g.moveTo(2, 40); g.lineTo(256, 4); g.lineTo(256, 126); g.lineTo(2, 54); g.fill();
  });
  const beam = new Mesh(new PlaneGeometry(5.2, 2.6), new MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 })); scene.add(beam);
  // Real shadows from the robots
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap; sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(1024, 1024); sunlight.shadow.radius = 5; sunlight.shadow.bias = -0.0006; sunlight.shadow.normalBias = 0.03;
  Object.assign(sunlight.shadow.camera, { left: -11, right: 11, top: 9, bottom: -7, near: 1, far: 30 });
  const floor = new Mesh(new PlaneGeometry(320, 24), new ShadowMaterial({ color: '#3a1c0f', opacity: 0.22 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(at(floor, 50, -0.08, 0));

  const arm = makeArm(); const armStand = new Group(); 
  const crate = box(2.1, 1, 1.5, solid(C.card)); armStand.add(arm, crate, at(shadow(1.9, 0.6), 0, 0.02, 0));
  [dog, arm].forEach((bot) => bot.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } })); crate.receiveShadow = true; sleepers.receiveShadow = true;
  STOPS.forEach((stop) => { stop.group = at(new Group(), stop.x, 0, -2.6); scene.add(stop.group); if (stop.model) stop.group.add(armStand); });

  let tall = null; let rise = 0; let D = 9; let T = 0.36; let A = 1.6;
  function layout() {
    const w = view.clientWidth; const h = view.clientHeight; A = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(w, h, false);
    const nowTall = A < 1; camera.aspect = A; camera.fov = nowTall ? 58 : 40; camera.updateProjectionMatrix(); T = Math.tan((camera.fov * Math.PI) / 360);
    const [pw, ph] = nowTall ? [5, 5.6] : [6.6, 3.63]; const [px, py] = nowTall ? [0, 5.5] : [1.75, 3.15];
    // Fit the board and robot below the menu, whatever the shape of the screen
    const free = 1 - Math.min(0.3, 96 / h); const need = (nowTall ? 9.9 : 6.3) / free;
    D = Math.max((nowTall ? 5.7 : 13.4) / 2 / (T * A), need / 2 / T) - 2.5; rise = (need * (1 - free)) / 2;
    if (nowTall !== tall) {
      tall = nowTall;
      STOPS.forEach((stop) => {
        if (stop.board) { stop.face.material.map.dispose(); stop.group.remove(stop.board); }
        stop.face = at(new Mesh(new PlaneGeometry(pw, ph), new MeshBasicMaterial({ map: panelMap(stop, tall, images[stop.id]) })), px, py, 0.13);
        stop.board = new Group(); const post = solid('#5c3422');
        stop.board.add(stop.face, at(box(pw + 0.2, ph + 0.2, 0.22, post), px, py, 0), ...[-1, 1].map((s) => at(box(0.2, py, 0.2, post), px + s * pw * 0.36, py / 2 - 0.1, -0.05)));
        stop.group.add(stop.board);
      });
      armStand.position.set(tall ? 1.1 : px + 1.7, 0, 1); armStand.scale.setScalar(tall ? 0.95 : 0.98);
      const lift = tall ? 2.6 : 0.7; crate.scale.y = lift; crate.position.y = lift / 2; arm.position.y = lift;
    }
  }

  const steps = [...section.querySelectorAll('.step')];
  const sky = DAY[0][1].map((c) => c.clone());
  let shown = null; let walked = 0;
  function place(s, time) {
    // Where the robot and the camera are
    const stopAt = (i) => (i < 0 ? { robot: 0, cam: tall ? 0 : -2.7 } : { robot: STOPS[i].x - (tall ? 0.2 : 3.75), cam: STOPS[i].x });
    let from = -1; let go = 0; let active = null;
    if (s >= EXIT) { from = STOPS.length - 1; go = smooth(EXIT, SCREENS, s); } else if (s > BUILT) {
      const i = timeline.findIndex((k) => s <= k.leave); const k = timeline[i];
      from = i - 1; go = smooth(k.start, k.arrive, s); if (s > k.arrive - 0.15) active = STOPS[i];
    }
    const a = stopAt(from); const b = s >= EXIT ? { robot: END + 5, cam: END - 3 } : stopAt(from + 1);
    const robot = mix(a.robot, b.robot, go); const cam = mix(a.cam, b.cam, go); const mid = s > BUILT ? Math.sin(go * Math.PI) : 0;
    const building = 1 - smooth(BUILT - 0.1, BUILT + 0.7, s);
    const orbit = building * mix(tall ? 0.45 : 0.26, -0.3, smooth(HERO * 0.5, BUILT, s)) + mid * 0.42;
    const near = tall ? Math.max(8.6, 4.5 / 2 / (T * A)) : Math.max(6.4, 11.4 / 2 / (T * A));
    const dist = mix(D, near, building) - mid * (tall ? 1.2 : 2.2);
    const focus = mix(cam, robot + (tall ? 0 : 1), mid * 0.6);
    camera.position.set(focus + Math.sin(orbit) * dist, mix((tall ? 3.55 : 2.35) + rise, tall ? 4.6 : 2.3, building) - mid * (tall ? 0.6 : 0.9), Math.cos(orbit) * dist);
    camera.rotation.set(0, orbit, 0);

    walked = robot * 2.1; dog.position.x = robot; dogShadow.position.x = robot;
    dog.userData.build(s, time, tall ? 0.55 : 0.85); dog.userData.move(walked, clamp(mid * 3)); dogShadow.material.opacity = smooth(HERO, BUILT - STEP, s) * 0.7;
    // At each stop it turns to look at the board
    const rest = active ? smooth(0, 1, (s - timeline[STOPS.indexOf(active)].arrive + 0.15) / 0.3) * (1 - mid) : 0;
    dog.userData.look(rest * (tall ? 0.7 : 0.45) + Math.sin(time * 0.8) * 0.05 * rest, rest * 0.22 + Math.sin(time * 1.3) * 0.03 * rest);

    // Time of day
    let i = DAY.findIndex(([x]) => x > cam); if (i < 1) i = cam < 1 ? 1 : DAY.length - 1;
    const [[x0, c0], [x1, c1]] = [DAY[i - 1], DAY[i]]; const t = clamp((cam - x0) / (x1 - x0));
    sky.forEach((c, n) => c.lerpColors(c0[n], c1[n], t));
    scene.background.copy(sky[0]); [paint.far, paint.mid, paint.near, paint.ground, paint.sun].forEach((p, n) => p.color.copy(sky[n + 1]));
    const day = cam < 90 ? cam / 80 : (cam - END) / 80 - 0.05;
    sun.position.set(camera.position.x + (tall ? 4 : 15) - Math.sin(orbit) * 60, (tall ? 7.5 : 16) - day * 16, -52);
    const night = smooth(74, 84, cam) * (1 - smooth(92, 97, cam)); stars.material.opacity = night * 0.9; galaxy.material.opacity = night;
    beam.position.set(robot + 1.75 + 2.6, 1.35, 0); beam.material.opacity = night * 0.55;
    galaxy.position.set(camera.position.x + (tall ? 0 : -5), tall ? 24 : 14, -49); galaxy.rotation.set(0.75, 0.25, time * 0.05);
    sunlight.position.set(camera.position.x - 4, 9, 8); sunlight.target.position.set(camera.position.x, 1, 0);

    // Words
    hero.style.transform = `translateY(${-smooth(0.08, HERO, s) * 60}%)`; hero.style.opacity = 1 - smooth(0.15, HERO * 0.85, s); hero.style.visibility = s >= HERO * 0.85 ? 'hidden' : 'visible';
    steps.forEach((el, n) => {
      const start = HERO + n * STEP; const last = n === STEPS - 1;
      const seen = smooth(start - 0.08, start + 0.14, s) * (1 - smooth(start + STEP - (last ? 0 : 0.18), start + STEP + (last ? 0.25 : 0), s));
      el.style.opacity = seen; el.style.visibility = seen < 0.02 ? 'hidden' : 'visible'; el.style.transform = `translateY(${(1 - smooth(start - 0.08, start + 0.2, s)) * 30}px)`;
    });
    if (active !== shown) {
      shown = active; ui.open.hidden = !active; view.style.cursor = active ? 'pointer' : '';
      if (active) { ui.open.href = `#${active.id === 'arm' ? 'arm-tile' : active.id}`; ui.open.textContent = active.id === 'arm' ? 'Try the robot arm' : `Open ${active.title}`; }
    }
    ui.fade.style.opacity = smooth(SCREENS - 0.4, SCREENS - 0.02, s);
  }

  view.addEventListener('click', () => { if (shown) ui.open.click(); });

  const wanted = () => { const r = section.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)) * SCREENS; };
  let now = wanted(); let running = false;
  function frame(ms) {
    if (!running) return;
    const goal = wanted(); now += (goal - now) * 0.1; if (Math.abs(goal - now) < 0.0005) now = goal;
    place(now, ms / 1000);
    arm.userData.move(now * 5 + ms / 1250);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  layout(); place(now, 0);
  new ResizeObserver(layout).observe(view);
  new IntersectionObserver(([e]) => { const on = e.isIntersecting; if (on && !running) { running = true; if (Math.abs(wanted() - now) > 2) now = wanted(); requestAnimationFrame(frame); } if (!on) running = false; }).observe(section);
}
