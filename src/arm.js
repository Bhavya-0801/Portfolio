// The interactive robot arm. mapValue, the limits and the smoothing factor are
// the ones in hand_control.py (github.com/Bhavya-0801/Hand-Gesture-Robo-Arm);
// here the cursor stands in for the hand.
const LIMITS = [[20, 160], [30, 150], [30, 150], [30, 150]];
const SMOOTHING = 0.25;
const REACH = [185, 165, 78];
const BASE = { x: 350, y: 500 };
const SVG = 'http://www.w3.org/2000/svg';
const rad = (d) => (d * Math.PI) / 180;

function mapValue(value, inMin, inMax, outMin, outMax) {
  const v = Math.max(inMin, Math.min(value, inMax));
  return outMin + ((v - inMin) / (inMax - inMin)) * (outMax - outMin);
}

export function initArm() {
  const svg = document.getElementById('arm');
  const group = document.getElementById('links');
  const mark = document.getElementById('mark');
  const stage = document.querySelector('.arm-tile');
  const sliders = [...document.querySelectorAll('#servos input')];
  const outputs = [...document.querySelectorAll('#servos output')];
  if (!svg || !group || !stage) return;

  const make = (tag, cls) => {
    const el = document.createElementNS(SVG, tag);
    el.setAttribute('class', cls);
    group.append(el);
    return el;
  };
  const set = (el, attrs) => Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));

  const claw = make('path', 'claw');
  const sticks = [46, 40, 32].map((w) => {
    const edge = make('line', 'edge');
    const stick = make('line', 'stick');
    edge.style.strokeWidth = w;
    stick.style.strokeWidth = w - 10;
    return [edge, stick];
  });
  const motors = [64, 54, 44].map((size) => {
    const motor = make('rect', 'motor');
    set(motor, { width: size, height: size * 0.8, rx: 5 });
    const hub = make('circle', 'hub');
    hub.setAttribute('r', size * 0.17);
    return { motor, hub, size };
  });

  const current = [90, 90, 90, 90];
  let target = [136, 122, 112, 104];
  let frame = 0;

  function draw() {
    const [j1, j2, j3, j4] = current;
    const yaw = rad(j1);
    // Side view of the arm, then turned by the base servo and flattened to the screen.
    let angle = 18 + (j2 - 30) * 0.62;
    let reach = 0;
    let height = 0;
    const points = [[0, 0]];
    [0, -(150 - j3) * 0.85, (j4 - 90) * 0.7].forEach((bend, i) => {
      angle += bend;
      reach += Math.cos(rad(angle)) * REACH[i];
      height += Math.sin(rad(angle)) * REACH[i];
      points.push([reach, height]);
    });
    const screen = points.map(([r, h]) => [
      BASE.x - r * Math.cos(yaw),
      Math.min(BASE.y - h + r * Math.sin(yaw) * 0.28, 545),
    ]);

    sticks.forEach((pair, i) => {
      const [a, b] = [screen[i], screen[i + 1]];
      pair.forEach((line) => set(line, { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }));
    });
    motors.forEach(({ motor, hub, size }, i) => {
      const [a, b] = [screen[i], screen[i + 1]];
      const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
      set(motor, { x: a[0] - size / 2, y: a[1] - size * 0.4, transform: `rotate(${turn} ${a[0]} ${a[1]})` });
      set(hub, { cx: a[0], cy: a[1] });
    });
    const [p, tip] = [screen[2], screen[3]];
    const turn = (Math.atan2(tip[1] - p[1], tip[0] - p[0]) * 180) / Math.PI;
    set(claw, { d: 'M0 0 24-26 56-20M0 0 24 26 56 20', transform: `translate(${tip}) rotate(${turn})` });
    set(mark, { x1: BASE.x, y1: 526, x2: BASE.x - Math.cos(yaw) * 108, y2: 526 + Math.sin(yaw) * 16 });

    current.forEach((value, i) => {
      const shown = Math.round(value);
      if (sliders[i] !== document.activeElement) sliders[i].value = shown;
      outputs[i].textContent = `${shown}°`;
    });
  }

  function step() {
    let moving = false;
    for (let i = 0; i < 4; i += 1) {
      current[i] += SMOOTHING * 0.5 * /* screen runs ~2x the webcam rate */ (target[i] - current[i]);
      if (Math.abs(target[i] - current[i]) > 0.2) moving = true;
      else current[i] = target[i];
    }
    draw();
    frame = moving ? requestAnimationFrame(step) : 0;
  }
  const wake = () => { if (!frame) frame = requestAnimationFrame(step); };

  stage.addEventListener('pointermove', (e) => {
    if (e.target.closest('.servos')) return;
    if (e.pointerType === 'touch' && !e.target.closest('#arm')) return;
    if (sliders.includes(document.activeElement)) document.activeElement.blur();
    const box = (e.pointerType === 'touch' ? svg : stage).getBoundingClientRect();
    const rig = svg.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = (e.clientY - box.top) / box.height;
    const dx = (e.clientX - (rig.left + rig.width / 2)) / box.width;
    const dy = (rig.bottom - rig.height * 0.15 - e.clientY) / box.height;
    target = [
      mapValue(x, 0.1, 0.9, 20, 160),
      mapValue(y, 0.2, 0.8, 150, 30),
      mapValue(Math.hypot(dx, dy), 0.15, 0.55, 30, 150),
      mapValue((Math.atan2(dy, dx) * 180) / Math.PI, -90, 90, 30, 150),
    ].map((v, i) => Math.max(LIMITS[i][0], Math.min(v, LIMITS[i][1])));
    wake();
  });

  sliders.forEach((slider, i) => slider.addEventListener('input', () => {
    target[i] = Number(slider.value);
    wake();
  }));
  document.getElementById('servos').addEventListener('submit', (e) => e.preventDefault());

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    target.forEach((v, i) => { current[i] = v; });
    draw();
  } else {
    draw();
    wake();
  }
}
