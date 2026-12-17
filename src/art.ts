import { Game, tuning, type Crack } from './game';

type C = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const noise = (i: number) => {
  const n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};
function path(c: C, d: string, fill: string, stroke = '', width = 1) {
  const p = new Path2D(d);
  c.fillStyle = fill;
  c.fill(p);
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(p);
  }
}
function oval(
  c: C,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  angle = 0,
) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), angle, 0, tau);
  c.fillStyle = color;
  c.fill();
}
function line(c: C, points: number[][], color: string, width = 1) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function gradient(c: C, y: number, end: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, end);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
export function surface(h: number, water: number) {
  return h * (0.958 - 0.92 * water);
}
export function spot(c: Crack, w: number, h: number) {
  return { x: c.x * w, y: surface(h, c.seam ? 0 : 1 - c.y) };
}
function fit(el: HTMLCanvasElement) {
  const { width: w, height: h } = el.getBoundingClientRect(),
    d = Math.min(devicePixelRatio || 1, 2);
  if (el.width !== Math.round(w * d) || el.height !== Math.round(h * d)) {
    el.width = Math.round(w * d);
    el.height = Math.round(h * d);
  }
  const c = el.getContext('2d')!;
  c.setTransform(d, 0, 0, d, 0, 0);
  return { c, w, h };
}
function plant(
  c: C,
  x: number,
  y: number,
  len: number,
  lean: number,
  shade: number,
  scale: number,
) {
  const palette = [
    ['#477f6d', '#76a782', '#a8ba85'],
    ['#275e51', '#4e8a66', '#8fa779'],
    ['#324f42', '#588260', '#acc08a'],
  ][shade];
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const stem = (v: number) => lean * v * v + Math.sin(v * 5 + lean) * 3 * v;
  const pts = Array.from({ length: 21 }, (_, i) => [
    stem(i / 20),
    (-len * i) / 20,
  ]);
  line(c, pts, palette[0], 3);
  for (let k = 1; k <= 12; k++) {
    const f = k / 13,
      side = k % 2 ? 1 : -1,
      px = stem(f),
      py = -len * f,
      l = (1.25 - f * 0.65) * (10 + len * 0.09),
      dx = side * l,
      dy = -l * (0.65 + 0.4 * noise(k + lean));
    c.beginPath();
    c.moveTo(px, py);
    c.quadraticCurveTo(px + dx * 0.83, py + 2, px + dx, py + dy);
    c.quadraticCurveTo(px + dx * 0.13, py + dy * 0.94, px, py);
    c.fillStyle = palette[k % 3 === 0 ? 0 : 1];
    c.fill();
    line(
      c,
      [
        [px, py],
        [px + dx * 0.85, py + dy * 0.78],
      ],
      palette[2],
      0.65,
    );
  }
  c.restore();
}
function scenery(w: number, h: number) {
  const layer = document.createElement('canvas');
  const d = Math.min(devicePixelRatio || 1, 2);
  layer.width = w * d;
  layer.height = h * d;
  const c = layer.getContext('2d')!;
  c.scale(d, d);
  const s = Math.min(1.22, w / 540 + 0.33, h / 325);
  for (let i = 0; i < 30; i++) {
    const left = i < 16,
      k = noise(i + 2),
      x = (left ? k * 0.24 : 1 - k * 0.2) * w;
    const len = h * (0.09 + 0.43 * noise(i + 12)) * (1 - k * 0.58);
    plant(c, x, h * 0.94, len / s, (noise(i + 10) - 0.5) * 54, i % 3, s);
  }
  // Layered river stones, with an angular lit face on each silhouette.
  function stone(x: number, y: number, r: number, seed: number) {
    const tall = r * (0.42 + 0.38 * noise(seed)),
      tone = Math.floor(noise(seed + 9) * 5);
    c.save();
    c.translate(x, y);
    c.rotate((noise(seed + 2) - 0.5) * 0.3);
    c.beginPath();
    c.moveTo(-r, 0);
    c.quadraticCurveTo(-r * 1.08, -tall * 0.4, -r * 0.54, -tall * 0.77);
    c.quadraticCurveTo(-r * 0.1, -tall * 1.17, r * 0.42, -tall * 0.9);
    c.quadraticCurveTo(r * 0.98, -tall * 0.44, r, 0);
    c.quadraticCurveTo(r * 0.16, tall * 0.24, -r, 0);
    c.fillStyle = ['#435e55', '#607267', '#51675e', '#40534f', '#758078'][tone];
    c.fill();
    c.beginPath();
    c.moveTo(-r * 0.9, -tall * 0.14);
    c.quadraticCurveTo(-r * 0.5, -tall * 0.93, r * 0.12, -tall * 0.95);
    c.lineTo(r * 0.45, -tall * 0.85);
    c.quadraticCurveTo(-r * 0.09, -tall * 0.7, -r * 0.37, -tall * 0.42);
    c.fillStyle = '#bac0a64d';
    c.fill();
    c.restore();
  }
  for (const [x, r] of [
    [0.05, 36],
    [0.12, 48],
    [0.165, 22],
    [0.84, 34],
    [0.92, 55],
    [0.99, 26],
  ])
    stone(x * w, h * 0.943, r * s, x * 76);
  c.beginPath();
  c.moveTo(0, h);
  for (let x = 0; x <= w + 4; x += 4)
    c.lineTo(x, h * (0.94 + 0.012 * Math.sin(x / 79) + 0.008 * noise(x)));
  c.lineTo(w, h);
  c.fillStyle = '#394e49';
  c.fill();
  for (let i = 0; i < w * 1.2; i++) {
    const x = noise(i + 9) * w,
      y = h * (0.938 + 0.068 * noise(i + 5) + 0.013 * Math.sin(x / 79));
    stone(x, y, (2 + noise(i + 17) * 6) * s, i);
  }
  stone(w * 0.7, h * 0.936, 12 * s, 41);
  // A dry-brush grain ties the painted water and planted foreground together.
  for (let i = 0; i < (w * h) / 34; i++) {
    c.fillStyle = i % 3 ? '#ebf1ce12' : '#204f4510';
    c.fillRect(
      noise(i + 100) * w,
      noise(i + 603) * h,
      0.7 + noise(i + 13) * 2,
      0.8,
    );
  }
  return layer;
}
function fish(c: C, gold: boolean, t: number, turn: number) {
  const fin = gold ? '#ce873b' : '#748e87',
    edge = gold ? '#8b682e' : '#4b726e',
    tail = 3 * Math.sin(t * 7) * (Math.sin(t * 1.5) > 0.1 ? 1 : 0.35);
  c.save();
  c.scale(turn, 1);
  path(
    c,
    gold
      ? `M-18 -2 Q-29 -6 -36 ${-12 + tail} Q-31 0 -36 ${13 + tail} Q-25 9 -16 3Z`
      : `M-22 0 L-38 ${-12 + tail} Q-36 -3 -32 0 L-38 ${12 + tail}Z`,
    fin,
    edge,
    1,
  );
  path(
    c,
    gold ? 'M-13 -10 Q-3 -30 8 -14 L12 -9Z' : 'M-11 -5 L0 -15 L7 -7Z',
    fin,
    edge,
  );
  path(
    c,
    gold ? 'M-10 10 Q-6 23 2 17 L7 10Z' : 'M-8 5 L-1 15 L7 7Z',
    fin,
    edge,
  );
  const body = new Path2D(
    gold
      ? 'M-22 0 Q-18 -17 2 -17 Q17 -16 23 -2 Q25 1 21 3 Q13 19 -2 16 Q-18 15 -22 0Z'
      : 'M-25 0 Q-5 -14 13 -8 Q22 -5 26 0 Q15 10 -1 9 Q-14 8 -25 0Z',
  );
  c.fillStyle = gradient(
    c,
    -17,
    17,
    ...(gold
      ? ['#cf9739', '#ffce52', '#f5ad39', '#d99342']
      : ['#718e85', '#a9c0b0', '#e9e8ce', '#97aaa0']),
  );
  c.fill(body);
  c.strokeStyle = edge;
  c.lineWidth = 1.3;
  c.stroke(body);
  c.save();
  c.clip(body);
  for (let i = 0; i < 45; i++) {
    const x = noise(i) * 37 - 19,
      y = noise(i + 99) * 28 - 14;
    line(
      c,
      [
        [x, y],
        [x + 1.6, y - 0.7],
      ],
      gold ? '#fff5a16b' : '#fbffeb85',
      1,
    );
  }
  if (!gold) path(c, 'M-22 0 Q0 -4 21 -1 Q1 1 -21 2Z', '#607e735e');
  c.restore();
  path(c, 'M4 2 Q-2 4 -6 10 Q2 10 6 5Z', fin, edge, 0.7);
  c.beginPath();
  c.arc(17, -2, 7, 2.2, 3.95);
  c.strokeStyle = edge;
  c.lineWidth = 0.85;
  c.stroke();
  oval(c, 15, -4, 3.5, 3.7, '#f4e6b6');
  oval(c, 15.5, -4, 2.2, 2.5, '#273e36');
  oval(c, 16, -4.8, 0.7, 0.7, 'white');
  c.restore();
}
export class Aquarium {
  layer?: HTMLCanvasElement;
  size = '';
  mood = 0;
  fishState = [
    { x: 0.38, y: 0.4, face: 1 },
    { x: 0.5, y: 0.53, face: 1 },
    { x: 0.71, y: 0.64, face: -1 },
  ];
  draw(
    el: HTMLCanvasElement,
    g: Game,
    t: number,
    dt: number,
    reduce: boolean,
    keyboard: boolean,
  ) {
    const { c, w, h } = fit(el),
      sy = surface(h, g.water);
    if (this.size !== w + ',' + h) {
      this.size = w + ',' + h;
      this.layer = scenery(w, h);
    }
    c.fillStyle = gradient(c, 0, h, '#ccdcc6', '#aecabb', '#b6cfc1');
    c.fillRect(0, 0, w, h);
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w + 4; x += 4)
      c.lineTo(x, sy + Math.sin(x / 41 + t) * 1.7 + Math.sin(x / 20 - t) * 0.7);
    c.lineTo(w, h);
    c.closePath();
    c.save();
    c.clip();
    c.fillStyle = gradient(c, sy, h, '#9cd3bb', '#79bcae', '#508d87');
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 13; i++) {
      const x = noise(i) * w * 1.45;
      c.beginPath();
      c.moveTo(x, sy);
      c.lineTo(x + 9 + noise(i + 3) * 43, sy);
      c.lineTo(x - h * 0.47, h);
      c.lineTo(x - h * 0.64, h);
      c.fillStyle = '#eff7c913';
      c.fill();
    }
    for (let i = 0; i < 85; i++) {
      const x = noise(i + 10) * w,
        y = sy + noise(i + 31) * (h - sy);
      line(
        c,
        [
          [x, y],
          [x + 2 + noise(i + 7) * 10, y],
        ],
        '#e9f9cc30',
        0.8,
      );
    }
    c.fillStyle = '#e6f5cf';
    c.fillRect(0, sy - 3, w, 5);
    c.restore();
    const bevel = Math.min(19, w * 0.032);
    path(
      c,
      `M0 0 L${bevel} ${bevel * 0.6} V${h - bevel} L0 ${h}Z`,
      '#386d611d',
    );
    line(
      c,
      [
        [0, 0],
        [bevel, bevel * 0.6],
        [w - bevel, bevel * 0.6],
        [w, 0],
      ],
      '#eff5db83',
      1.4,
    );
    for (let i = 0; i < 12; i++) {
      const x = noise(i + 2) * w;
      line(
        c,
        [
          [x, sy + 3],
          [x + 7 + noise(i) * 16, sy + 3 + Math.sin(t + i)],
        ],
        '#dbefcd77',
        1,
      );
    }
    c.drawImage(this.layer!, 0, 0, w, h);
    // Etched ticks and a single painted alarm mark.
    for (let i = 1; i <= 9; i++)
      line(
        c,
        [
          [w - 9, surface(h, i / 10)],
          [w, surface(h, i / 10)],
        ],
        '#446d617f',
        1,
      );
    const alarm = surface(h, tuning.redLine);
    line(
      c,
      [
        [0, alarm],
        [w * 0.105, alarm],
      ],
      '#ab594b',
      2,
    );
    c.fillStyle = '#814f44';
    c.font = 'bold 8px monospace';
    c.fillText('LOW', 7, alarm - 5);
    const scale = Math.min(1.28, w / 540 + 0.27, h / 285);
    const stress =
      g.phase === 'won' ? 0 : Math.min(1, Math.max(0, (0.68 - g.water) / 0.48));
    this.mood += (stress - this.mood) * (1 - Math.exp(-dt * 1.5));
    this.fishState.forEach((f, i) => {
      const gold = i === 2,
        a = t * (gold ? 0.24 : 0.31) + (gold ? 2 : i * 0.38);
      const visit = gold ? Math.max(0, Math.sin(t * 0.29)) ** 4 : 0;
      const calmX = gold
        ? (0.62 + 0.18 * Math.sin(a)) * (1 - visit) + 0.7 * visit
        : 0.39 + 0.23 * Math.sin(a) + i * 0.13;
      const tx =
        calmX * (1 - this.mood) +
        (0.49 + 0.08 * Math.sin(t * 0.98 + i) + i * 0.045) * this.mood;
      const calmY = gold
        ? (0.59 + 0.15 * Math.sin(a * 0.91)) * (1 - visit) + 0.94 * visit
        : 0.3 + i * 0.16 + 0.075 * Math.sin(a * 1.4);
      const targetY =
        (sy +
          (h * 0.93 - sy) *
            (calmY * (1 - this.mood) +
              (0.64 + 0.09 * Math.sin(t + i)) * this.mood)) /
        h;
      const rate = 1 - Math.exp(-dt * (reduce ? 0.65 : 1.35));
      if (g.phase !== 'lost' && g.emptyFor < 1.45) {
        f.face += ((tx > f.x ? 1 : -1) - f.face) * (1 - Math.exp(-dt * 3));
        f.x += (tx - f.x) * rate;
        f.y += (targetY - f.y) * rate;
      }
      const ry = (gold ? 20 : 13) * scale;
      const fy = Math.min(h * 0.958 - ry, Math.max(sy + ry + 2, f.y * h));
      c.save();
      c.translate(f.x * w, fy);
      c.scale(scale, scale);
      c.rotate(0.14 * Math.min(1, Math.max(0, (g.emptyFor - 1.45) / 0.45)));
      fish(
        c,
        gold,
        g.phase === 'lost' || g.emptyFor > 1.45 ? 0 : t + i,
        Math.sign(f.face || 1) * (0.22 + 0.78 * Math.abs(f.face)),
      );
      c.restore();
    });
    if (!reduce)
      for (let i = 0; i < 19; i++) {
        const x = (i % 2 ? 0.13 : 0.87) * w + Math.sin(i * 3 + t * 0.4) * 14,
          y = h * 0.9 - ((t * (5 + (i % 4)) + noise(i) * h) % (h * 0.88));
        if (y > sy + 6) {
          c.beginPath();
          c.arc(x, y, 1.4 + noise(i) * 3, 0, tau);
          c.strokeStyle = '#e4f4df80';
          c.stroke();
          oval(c, x - 1, y - 1, 0.8, 0.8, '#fffbd9aa');
        }
      }
    for (const k of g.cracks) {
      const p = spot(k, w, h);
      this.crack(c, p.x, p.y, k, g, t, keyboard);
    }
    // The refill pipe returns over the rear rim.
    c.save();
    c.translate(w * 0.94, 0);
    const tube = new Path2D('M22 -4 H6 Q0 -4 0 4 V13');
    c.lineWidth = 9;
    c.strokeStyle = '#5e6956';
    c.stroke(tube);
    c.lineWidth = 6;
    c.strokeStyle = '#b0a581';
    c.stroke(tube);
    c.fillStyle = '#6d735e';
    c.fillRect(-5, 11, 10, 4);
    c.restore();
    if (g.action?.kind === 'pump') {
      const x = w * 0.94;
      line(
        c,
        [
          [x, 14],
          [x + 2, Math.max(14, sy)],
        ],
        '#bdf7e7',
        5,
      );
      oval(c, x, sy, 8 + Math.sin(t * 17) * 2, 2, '#e3fff3');
    }
    c.fillStyle = '#ffffff1a';
    c.fillRect(4, 0, 3, h);
    c.fillRect(10, 0, 1, h);
    c.fillRect(w - 6, 0, 2, h);
  }
  crack(
    c: C,
    x: number,
    y: number,
    k: Crack,
    g: Game,
    t: number,
    keyboard: boolean,
  ) {
    c.save();
    c.translate(x, y);
    c.rotate(Math.sin(k.id * 5) * 0.25);
    if (k.fixed) {
      c.rotate(-0.19 + (k.id % 3) * 0.16);
      path(
        c,
        'M-19 -8 L-16 -7 -15 -9 18 -9 17 -6 20 -4 18 0 20 3 18 7 -18 9 -17 5 -20 3 -18 0 -20 -4Z',
        '#cbbd89',
        '#817855',
      );
      for (let i = -14; i < 16; i += 4)
        line(
          c,
          [
            [i, -6],
            [i + 2, 6],
          ],
          '#e7dbb366',
        );
      if (g.elapsed - k.fixedAt < 0.35) {
        c.strokeStyle = '#fff1b4';
        c.beginPath();
        c.arc(0, 0, 22 + 25 * (g.elapsed - k.fixedAt), 0, tau);
        c.stroke();
      }
    } else {
      const a = Math.min(1, 0.22 + k.age / tuning.warning);
      c.save();
      c.scale(a, a);
      const d = new Path2D(
        'M-17 -18 L-9 -13 -6 -6 0 0 6 -9 16 -13 M5 -7 L4 -15 7 -20 M0 0 L9 5 12 12 20 14 M0 0 L-6 7 -13 9 -16 15 M-9 -13 L-8 -20',
      );
      c.lineJoin = 'round';
      c.strokeStyle = '#eaf3db';
      c.lineWidth = 4;
      c.stroke(d);
      c.strokeStyle = '#354f48';
      c.lineWidth = 1.7;
      c.stroke(d);
      c.restore();
      if (k.age < tuning.warning) {
        c.strokeStyle = '#fff4b8';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, 24 - k.age * 6, 0, tau);
        c.stroke();
      }
      if (g.flow(k) > 0 && g.phase === 'running') {
        const power = g.depth(k);
        for (let j = 0; j < 8; j++) {
          const v = (t * 1.75 + j / 8) % 1;
          oval(
            c,
            v * (14 + power * 32),
            v * v * 37 - v * 9,
            2.3 - v,
            3 - v,
            '#e0fff5',
          );
        }
      }
      if (k.progress) {
        const length = (34 * k.progress) / tuning.repair;
        c.save();
        c.rotate(-0.19 + (k.id % 3) * 0.16);
        c.fillStyle = '#d3c495';
        c.fillRect(-17, -7, length, 14);
        c.fillStyle = '#948a68';
        c.fillRect(-18 + length, -9, 5, 18);
        c.restore();
      }
      if (k.progress || (keyboard && g.selected === k.id)) {
        c.strokeStyle = k.progress ? '#ffdc80' : '#ffedb8';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(
          0,
          0,
          29,
          -Math.PI / 2,
          -Math.PI / 2 + tau * (k.progress ? k.progress / tuning.repair : 1),
        );
        c.stroke();
      }
    }
    c.restore();
  }
}
export function pumpArt(el: HTMLCanvasElement, t: number, on: boolean) {
  const { c, w, h } = fit(el);
  c.clearRect(0, 0, w, h);
  const s = Math.min(w / 138, h / 272);
  c.save();
  c.translate(w * 0.49, h * 0.83);
  c.scale(s, w < 70 ? s * 1.55 : s);
  oval(c, 2, 0, 60, 9, '#4b372c64');
  path(
    c,
    'M-37 -7 Q-22 -14 -21 -31 L20 -32 Q22 -16 35 -10 L40 -3 Q0 6 -38 -1Z',
    '#963e2b',
    '#513b2e',
    2,
  );
  path(
    c,
    'M-25 -20 Q0 -14 25 -21 L25 -12 Q0 -6 -25 -13Z',
    '#d7784c',
    '#6f4432',
    2,
  );
  path(
    c,
    'M-22 -138 Q-2 -147 21 -139 L21 -24 Q4 -14 -22 -24Z',
    '#bb573a',
    '#543d30',
    2.5,
  );
  path(c, 'M-16 -132 Q-10 -135 -7 -134 L-7 -27 -16 -28Z', '#de8355');
  path(c, 'M10 -136 L19 -137 18 -27 10 -25Z', '#9b452f');
  path(
    c,
    'M-22 -122 Q-34 -121 -39 -110 L-48 -112 Q-46 -140 -20 -143Z',
    '#b15a3a',
    '#553e2d',
    2,
  );
  path(c, 'M-50 -114 L-36 -111 -38 -104 -52 -107Z', '#b99e67', '#574831', 1.5);
  for (const y of [-147, -128, -40])
    path(
      c,
      `M-25 ${y} Q0 ${y - 6} 24 ${y} L24 ${y + 6} Q0 ${y + 11} -25 ${y + 6}Z`,
      '#95472f',
      '#62422f',
      2,
    );
  const stroke = on ? (1 + Math.sin(t * 10)) * 0.5 : 0;
  path(
    c,
    `M-6 -148 L-6 ${-185 + stroke * 16} 3 ${-185 + stroke * 16} 3 -148Z`,
    '#b1a78a',
    '#534c3d',
    2,
  );
  path(c, 'M11 -144 L17 -190 24 -191 22 -142Z', '#a4573b', '#594134', 2);
  c.save();
  c.translate(19, -188);
  c.rotate(-0.18 + stroke * 0.53);
  path(
    c,
    'M-29 12 Q-16 -2 -4 -4 Q16 -8 42 -11 L44 -4 Q12 -1 -2 4 L-24 18Z',
    '#c26544',
    '#523f32',
    2,
  );
  path(
    c,
    'M30 -14 Q49 -18 54 -12 L56 -6 Q50 -1 31 -3Z',
    '#403c32',
    '#292d26',
    2,
  );
  oval(c, 0, 0, 4, 4, '#b9a17a');
  c.restore();
  oval(c, -1, -84, 13, 17, '#81402e');
  oval(c, -1, -85, 11, 15, '#d6bc86');
  path(
    c,
    'M-8 -84 Q-2 -89 3 -85 L7 -88 7 -81 3 -84 Q-3 -78 -8 -84Z',
    '#655641',
  );
  for (let i = 0; i < 55; i++) {
    const x = -18 + noise(i + 4) * 34,
      y = -126 + noise(i + 7) * 81;
    line(
      c,
      [
        [x, y],
        [x + noise(i) * 3, y - 0.7],
      ],
      '#e7af817d',
      0.8,
    );
  }
  for (const x of [-28, 28]) oval(c, x, -5, 3, 1.8, '#d6ba89');
  c.restore();
}
