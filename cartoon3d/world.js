import * as THREE from 'three';
import { makeBuilder } from './char.js';

const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const has = (s, re) => re.test(String(s).toLowerCase());

// ---------- tekstur kanvas ----------
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const T = {};
export function textures() {
  if (T.heart) return T;
  T.heart = tex(128, 128, (x) => { x.fillStyle = '#ff3b5c'; x.strokeStyle = '#7a1230'; x.lineWidth = 6; x.beginPath(); x.moveTo(64, 112); x.bezierCurveTo(-10, 60, 20, 8, 64, 44); x.bezierCurveTo(108, 8, 138, 60, 64, 112); x.fill(); x.stroke(); });
  T.star = tex(128, 128, (x) => { x.fillStyle = '#ffd93b'; x.strokeStyle = '#8a6a00'; x.lineWidth = 6; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 26 : 58, a = -Math.PI / 2 + i * Math.PI / 5; x.lineTo(64 + r * Math.cos(a), 66 + r * Math.sin(a)); } x.closePath(); x.fill(); x.stroke(); });
  T.spark = tex(128, 128, (x) => { x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(64, 4); x.quadraticCurveTo(64, 64, 124, 64); x.quadraticCurveTo(64, 64, 64, 124); x.quadraticCurveTo(64, 64, 4, 64); x.quadraticCurveTo(64, 64, 64, 4); x.fill(); });
  T.bulb = tex(128, 160, (x) => { x.fillStyle = '#ffe45c'; x.strokeStyle = '#7a6a10'; x.lineWidth = 6; x.beginPath(); x.arc(64, 62, 40, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#9aa3ad'; x.fillRect(46, 100, 36, 22); x.strokeRect(46, 100, 36, 22); x.fillRect(52, 124, 24, 12); x.strokeStyle = '#ffe45c'; x.lineWidth = 7; for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; x.beginPath(); x.moveTo(64 + 50 * Math.cos(a), 62 + 50 * Math.sin(a)); x.lineTo(64 + 62 * Math.cos(a), 62 + 62 * Math.sin(a)); x.stroke(); } });
  T.flame = tex(96, 128, (x) => { const g = x.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, '#ff3d00'); g.addColorStop(0.6, '#ff9d00'); g.addColorStop(1, '#ffe24a'); x.fillStyle = g; x.beginPath(); x.moveTo(48, 4); x.bezierCurveTo(100, 50, 96, 120, 48, 124); x.bezierCurveTo(0, 120, -4, 60, 48, 4); x.fill(); });
  T.burst = tex(256, 256, (x) => { x.fillStyle = '#fff6b0'; x.beginPath(); for (let i = 0; i < 28; i++) { const r = i % 2 ? 70 : 124, a = i * Math.PI / 14; x.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); } x.closePath(); x.fill(); });
  const glyph = (ch, col) => tex(128, 128, (x) => { x.font = 'bold 110px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = '#1b1620'; x.strokeText(ch, 64, 70); x.fillStyle = col; x.fillText(ch, 64, 70); });
  T.z = glyph('Z', '#bcd7ff'); T.bang = glyph('!', '#ff4d4d'); T.q = glyph('?', '#ffd93b');
  return T;
}
const spr = (map, s = 0.3) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false })); m.scale.set(s, s, s); m.visible = false; m.renderOrder = 10; return m; };

// ---------- latar ----------
export function pickBgKind(setting) {
  const s = String(setting || '').toLowerCase();
  if (has(s, /bed(room)?|nightstand|pillow|dorm/)) return 'bedroom';
  if (has(s, /living ?room|lounge|couch|sofa|\btv\b|television/)) return 'living';
  if (has(s, /kitchen|dining|fridge|cook/)) return 'kitchen';
  if (has(s, /caf[eé]|coffee|restaurant|shop|store|market|bar\b|diner|bakery/)) return 'cafe';
  if (has(s, /class|school|lecture|university|library|exam/)) return 'classroom';
  if (has(s, /office|work|desk|meeting|boss|cubicle|computer|studio apartment/)) return 'office';
  if (has(s, /street|city|road|outside|bus|station|airport|mall|sidewalk|traffic|crosswalk|town/)) return 'street';
  if (has(s, /park|garden|beach|forest|field|camp|farm|mountain|lake|playground|yard/)) return 'park';
  if (has(s, /living|room|home|house|couch|sofa|tv|apartment|hall/)) return 'living';
  return 'plain';
}

export function buildBg(style, setting) {
  const B = makeBuilder(style), { add, flat, sph, cap, box, cyl, mat } = B;
  const g = new THREE.Group();
  const kind = pickBgKind(setting), night = has(setting, /night|midnight|dark|moon|3 ?am|2 ?am|late/) || kind === 'bedroom' && has(setting, /night|dark|moon|late|3|2 am/);
  const plain = ['#cfe3d4', '#f2d6c9', '#d6d0ee', '#f4e8b8', '#c8e2ee', '#eed2e0'][hash(setting) % 6];
  const cfg = {
    bedroom: ['#b9a7e6', '#a9784f'], living: ['#f6c9a8', '#b88a5c'], kitchen: ['#cdeac0', '#e8e0d0'], office: ['#cfe1f2', '#8e99a6'],
    cafe: ['#8b5a3c', '#4a3426'], classroom: ['#e9e3c8', '#b88a5c'], plain: [plain, '#e9e6e0'], street: [null, '#5b6770'], park: [null, '#86c27a'],
  }[kind];
  let sky = null;
  if (cfg[0]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), mat(cfg[0])); wall.position.set(0, 4.5 - 0.2, -2.3); wall.receiveShadow = true; g.add(wall);
    sky = cfg[0];
  } else {
    sky = night ? '#101a3a' : (kind === 'park' ? '#a9dcff' : '#bfe3ff');
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), mat(cfg[1])); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 1); floor.receiveShadow = true; g.add(floor);
  const Z = -2.2;
  const frameWin = (x, y, w, h, glass) => { add(g, box(w + 0.14, h + 0.14, 0.06), '#f4f1ea', [x, y, Z + 0.03]); flat(g, box(w, h, 0.05), glass, [x, y, Z + 0.07]); flat(g, box(0.05, h, 0.06), '#f4f1ea', [x, y, Z + 0.09]); flat(g, box(w, 0.05, 0.06), '#f4f1ea', [x, y, Z + 0.09]); };
  const plant = (x) => { add(g, cyl(0.16, 0.12, 0.28), '#c0603c', [x, 0.14, -1.7]); add(g, sph(0.3), '#4f9d54', [x, 0.55, -1.7], [1, 1.1, 1]); add(g, sph(0.2), '#6fb967', [x + 0.15, 0.8, -1.65]); };
  switch (kind) {
    case 'bedroom':
      frameWin(-0.55, 2.3, 0.9, 1.1, night ? '#16213e' : '#bfe3ff');
      if (night) flat(g, sph(0.13), '#fff3b0', [-0.35, 2.55, Z + 0.1], [1, 1, 0.3]);
      add(g, box(0.55, 0.6, 0.4), '#8a5a3c', [1.0, 0.3, -1.9]); add(g, cyl(0.04, 0.06, 0.25), '#d7d7d7', [1.0, 0.72, -1.9]); add(g, cyl(0.07, 0.15, 0.18), '#ffe9a8', [1.0, 0.95, -1.9]);
      add(g, box(0.5, 0.65, 0.04), '#e9d5a1', [0.85, 2.5, Z + 0.04]); flat(g, box(0.4, 0.55, 0.05), '#7fb3d5', [0.85, 2.5, Z + 0.06]); break;
    case 'living':
      add(g, box(1.6, 0.5, 0.7), '#4f7cac', [0.35, 0.3, -1.75]); add(g, box(1.6, 0.65, 0.22), '#436a96', [0.35, 0.7, -2.05]);
      add(g, box(0.5, 0.35, 0.3), '#f0c75e', [-0.2, 0.7, -1.75], [1, 1, 1], [0, 0, 0.2]);
      plant(-1.0); add(g, box(0.7, 0.55, 0.04), '#e9d5a1', [-0.35, 2.4, Z + 0.04]); flat(g, box(0.6, 0.45, 0.05), '#e08a6a', [-0.35, 2.4, Z + 0.06]);
      if (has(setting, /tv|television/)) { add(g, box(1.1, 0.65, 0.06), '#1d1f27', [0.5, 1.7, Z + 0.05]); flat(g, box(1.0, 0.55, 0.05), '#3b5b8a', [0.5, 1.7, Z + 0.09]); }
      break;
    case 'kitchen':
      add(g, box(3.0, 0.95, 0.6), '#c9b79c', [0, 0.47, -1.9]); add(g, box(3.0, 0.06, 0.66), '#efeae0', [0, 0.97, -1.9]);
      add(g, box(1.2, 0.7, 0.35), '#8fbf98', [-0.55, 2.2, -2.05]); add(g, box(0.75, 1.9, 0.6), '#e6e9ee', [0.95, 0.95, -1.9]); add(g, box(0.03, 0.5, 0.04), '#b0b6bd', [0.7, 1.3, -1.58]);
      add(g, cyl(0.17, 0.15, 0.2), '#d98a3b', [-0.3, 1.1, -1.9]); break;
    case 'office':
      frameWin(0.0, 2.3, 1.5, 1.2, '#bfe3ff'); add(g, box(1.2, 0.07, 0.3), '#8a5a3c', [-0.6, 1.1, -2.0]);
      ['#e0584f', '#4f8fe0', '#f0c75e', '#6fb967'].forEach((c, i) => add(g, box(0.1, 0.34, 0.2), c, [-1.0 + i * 0.13, 1.3, -2.0]));
      plant(1.05); break;
    case 'cafe':
      add(g, box(3.0, 1.05, 0.6), '#d9b38c', [0, 0.52, -1.85]); add(g, box(3.0, 0.07, 0.68), '#8a5a3c', [0, 1.07, -1.85]);
      add(g, box(1.3, 0.8, 0.05), '#26302c', [0.0, 2.3, Z + 0.05]); for (let i = 0; i < 4; i++) flat(g, box(0.7 - i * 0.08, 0.04, 0.02), '#f1f1e6', [-0.15, 2.5 - i * 0.16, Z + 0.09]);
      [-0.8, 0.8].forEach(x => { flat(g, cyl(0.01, 0.01, 0.9), '#222', [x, 3.4, -1.9]); add(g, sph(0.17), '#ffd36b', [x, 2.9, -1.9]); }); break;
    case 'classroom':
      add(g, box(2.0, 1.15, 0.05), '#6b4a2f', [0, 2.2, Z + 0.04]); flat(g, box(1.88, 1.03, 0.05), '#2f6f4f', [0, 2.2, Z + 0.08]);
      add(g, box(0.5, 0.05, 0.12), '#d9d2c0', [0, 1.6, Z + 0.12]); add(g, box(0.8, 0.07, 0.5), '#b88a5c', [-1.0, 0.75, -1.4]); add(g, box(0.8, 0.07, 0.5), '#b88a5c', [1.0, 0.75, -1.4]); break;
    case 'street': {
      const cols = ['#e0a574', '#7aa6c9', '#d98a8a', '#a7c48a', '#c9b3e0', '#e7d27c'];
      [[-1.1, 3.0, 0.9], [-0.2, 2.2, 0.9], [0.7, 3.5, 0.9], [1.5, 2.6, 0.9]].forEach(([x, h, w], i) => {
        add(g, box(w, h, 0.5), cols[(hash(setting) + i) % 6], [x, h / 2, -2.2]);
        for (let r = 0; r < Math.floor(h / 0.7) - 1; r++) for (let c = -1; c <= 1; c++) flat(g, box(0.17, 0.25, 0.03), night ? '#ffe9a8' : '#cfe8f7', [x + c * 0.27, 0.9 + r * 0.7, -1.93]);
      });
      add(g, box(14, 0.02, 0.9), '#cfcac0', [0, 0.01, -1.1]); flat(g, cyl(0.03, 0.03, 2.2), '#33383d', [-1.25, 1.1, -1.2]); add(g, sph(0.12), '#ffe9a8', [-1.25, 2.25, -1.2]); break; }
    case 'park':
      add(g, sph(1.6), '#6fb36a', [-1.0, -0.6, -2.5], [1.6, 0.75, 0.5]); add(g, sph(1.5), '#5ea25d', [1.1, -0.5, -2.8], [1.7, 0.7, 0.5]);
      [[-1.05, -1.6, 1.0], [0.9, -1.8, 1.2]].forEach(([x, z, s]) => { add(g, cyl(0.09 * s, 0.11 * s, 0.9 * s), '#7a5230', [x, 0.45 * s, z]); add(g, sph(0.55 * s), '#3f9d4d', [x, 1.2 * s, z]); });
      [[-0.9, 3.0], [0.7, 3.3]].forEach(([x, y]) => { add(g, sph(0.28), '#ffffff', [x, y, -2.1], [1.5, 0.8, 0.4], [0, 0, 0], false); add(g, sph(0.22), '#ffffff', [x + 0.25, y + 0.07, -2.1], [1.3, 0.8, 0.4], [0, 0, 0], false); });
      break;
    default: add(g, box(1.2, 0.04, 0.04), '#ffffff', [0, 3.0, Z + 0.05]);
  }
  return { group: g, sky: night && kind !== 'street' && kind !== 'park' ? '#2a2a4a' : sky, night, kind };
}

// ---------- prop ----------
export function buildProp(style, name, ctx = {}) {
  const B = makeBuilder(style), { add, flat, sph, cap, box, cyl } = B;
  const g = new THREE.Group(); let held = null, hand = false, animate = null;
  switch (name) {
    case 'phone': hand = true; held = new THREE.Group(); add(held, box(0.11, 0.21, 0.02), '#2b2f3a', [0, 0.05, 0.05]); flat(held, box(0.095, 0.185, 0.004), '#6fd0ff', [0, 0.05, 0.062]); break;
    case 'coffee': hand = true; held = new THREE.Group(); add(held, cyl(0.065, 0.05, 0.13), '#ffffff', [0, 0.04, 0.05]); add(held, cyl(0.067, 0.067, 0.05), '#8a5a3c', [0, 0.04, 0.05]); flat(held, cyl(0.055, 0.055, 0.01), '#4a2c17', [0, 0.1, 0.05]); break;
    case 'wallet': hand = true; held = new THREE.Group(); add(held, box(0.17, 0.11, 0.045), '#7a4a2a', [0, 0.04, 0.05]); flat(held, box(0.1, 0.02, 0.05), '#d4a95a', [0, 0.06, 0.05]); break;
    case 'money': hand = true; held = new THREE.Group(); [-0.2, 0, 0.2].forEach(a => add(held, box(0.2, 0.09, 0.012), '#5fae5f', [a * 0.5, 0.05, 0.05], [1, 1, 1], [0, 0, a])); break;
    case 'laptop': {
      add(g, box(1.5, 0.07, 0.7), '#a8794d', [0, 0.78, 0.75]); [-0.65, 0.65].forEach(x => add(g, box(0.06, 0.78, 0.6), '#8a5f3a', [x, 0.39, 0.75]));
      add(g, box(0.55, 0.03, 0.38), '#c9ccd4', [0, 0.835, 0.75]); const sc = add(g, box(0.55, 0.36, 0.025), '#c9ccd4', [0, 1.02, 0.6], [1, 1, 1], [-0.2, 0, 0]); flat(g, box(0.49, 0.3, 0.01), '#2b3a55', [0, 1.02, 0.612], [1, 1, 1], [-0.2, 0, 0]); break; }
    case 'food': {
      add(g, cyl(0.55, 0.55, 0.06), '#e7d3b0', [0, 0.78, 0.8]); add(g, cyl(0.07, 0.1, 0.78), '#8a6a45', [0, 0.39, 0.8]);
      add(g, cyl(0.22, 0.2, 0.03), '#ffffff', [0, 0.83, 0.8]); add(g, sph(0.12), '#e8b56a', [0, 0.9, 0.8], [1.2, 0.6, 1.2]); add(g, cyl(0.12, 0.12, 0.03), '#7a3f20', [0, 0.92, 0.8]); add(g, sph(0.11), '#e8b56a', [0, 0.95, 0.8], [1.2, 0.5, 1.2]); break; }
    case 'clock': {
      add(g, cyl(0.38, 0.38, 0.06), '#f4f1ea', [-0.75, 2.45, -2.15], [1, 1, 1], [Math.PI / 2, 0, 0]); flat(g, cyl(0.32, 0.32, 0.07), '#ffffff', [-0.75, 2.45, -2.12], [1, 1, 1], [Math.PI / 2, 0, 0]);
      const hr = flat(g, box(0.03, 0.2, 0.02), '#222', [0, 0, 0]), mn = flat(g, box(0.02, 0.28, 0.02), '#c0392b', [0, 0, 0]);
      const pv = new THREE.Group(); pv.position.set(-0.75, 2.45, -2.08); pv.add(hr, mn); hr.position.y = 0.09; mn.position.y = 0.12; g.add(pv);
      animate = (t) => { mn.parent.rotation.z = -t * 1.5; hr.rotation.z = 0; }; break; }
    case 'alarm': {
      add(g, cyl(0.45, 0.45, 0.06), '#8a5a3c', [-1.05, 0.52, -0.4]); add(g, cyl(0.04, 0.05, 0.5), '#6e4a2f', [-1.05, 0.26, -0.4]);
      const al = new THREE.Group(); al.position.set(-1.05, 0.78, -0.4); g.add(al);
      add(al, sph(0.2), '#e5484d', [0, 0, 0], [1, 1, 0.7]); flat(al, cyl(0.16, 0.16, 0.02), '#ffffff', [0, 0, 0.14], [1, 1, 1], [Math.PI / 2, 0, 0]);
      [-1, 1].forEach(s => add(al, sph(0.07), '#ffd36b', [s * 0.15, 0.2, 0], [1, 0.6, 1]));
      animate = (t) => { al.rotation.z = Math.sin(t * 40) * 0.08; }; break; }
    case 'bed': {
      add(g, box(2.5, 0.38, 1.2), '#8a5a3c', [0, 0.19, 0]); add(g, box(2.4, 0.2, 1.1), '#f2f2f2', [0, 0.48, 0]);
      add(g, box(0.1, 0.9, 1.2), '#7a4e30', [1.28, 0.55, 0]); add(g, box(0.55, 0.16, 0.7), '#ffffff', [0.78, 0.66, 0]);
      add(g, box(1.45, 0.34, 1.12), '#5aa9e6', [-0.45, 0.76, 0.06]); break; }
    case 'chair': {
      add(g, box(0.55, 0.08, 0.55), '#6b7a99', [0, 0.45, -0.02]); add(g, box(0.55, 0.55, 0.07), '#5d6b88', [0, 0.78, -0.29]);
      [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.2], [0.22, 0.2]].forEach(([x, z]) => add(g, cyl(0.03, 0.03, 0.44), '#3d4658', [x, 0.22, z])); break; }
    case 'sign': {
      const map = tex(512, 340, (x, w, h) => { x.fillStyle = '#fffdf5'; x.fillRect(0, 0, w, h); x.strokeStyle = '#222'; x.lineWidth = 10; x.strokeRect(10, 10, w - 20, h - 20);
        const t = String(ctx.text || '').toUpperCase(); let fs = 110; x.fillStyle = '#1b1620'; x.textAlign = 'center'; x.textBaseline = 'middle';
        do { x.font = `bold ${fs}px Arial, Helvetica, sans-serif`; fs -= 6; } while (x.measureText(t).width > w - 60 && fs > 30);
        x.fillText(t, w / 2, h / 2 + 6); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.53), new THREE.MeshBasicMaterial({ map })); m.position.set(0, 1.28, 0.55); m.rotation.x = -0.1; g.add(m);
      const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.57), new THREE.MeshBasicMaterial({ color: 0x1b1620 })); fr.position.set(0, 1.28, 0.545); fr.rotation.x = -0.1; g.add(fr); break; }
    default: break;
  }
  return { group: g, held, hand, animate };
}

// ---------- efek ----------
export class Fx {
  constructor(scene) {
    const t = textures(); this.sc = scene; this.t = t;
    const mk = (n, map, s) => Array.from({ length: n }, () => { const m = spr(map, s); scene.add(m); return m; });
    this.hearts = mk(7, t.heart, 0.3); this.stars = mk(5, t.star, 0.22); this.sparks = mk(14, t.spark, 0.2);
    this.flames = mk(7, t.flame, 0.34); this.zs = mk(3, t.z, 0.3); this.bulb = mk(1, t.bulb, 0.5)[0]; this.burst = mk(1, t.burst, 2.6)[0];
    this.bang = mk(1, t.bang, 0.5)[0]; this.q = mk(1, t.q, 0.5)[0];
    this.rain = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x7fb3ff })); this.rain.visible = false; this.rain.frustumCulled = false;
    const N = 70, pos = new Float32Array(N * 6); this.rain.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this.rainN = N; scene.add(this.rain);
    this.streaks = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); m.visible = false; scene.add(m); return m; });
    this.all = [...this.hearts, ...this.stars, ...this.sparks, ...this.flames, ...this.zs, this.bulb, this.burst, this.bang, this.q];
  }
  // head: posisi kepala (dunia). Mengembalikan kilatan 0..1 untuk lapisan 2D.
  update(kind, t, head, extra = {}) {
    this.all.forEach(s => s.visible = false); this.rain.visible = false; this.streaks.forEach(s => s.visible = false);
    let flash = 0; const hx = head.x, hy = head.y;
    const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    const show = (s, x, y, z, sc, op = 1) => { s.visible = true; s.position.set(x, y, z); s.scale.set(sc, sc * (s === this.bulb ? 1.25 : s === this.flames[0] ? 1.33 : 1), 1); s.material.opacity = op; };
    switch (kind) {
      case 'hearts': this.hearts.forEach((h, i) => { const k = ((t * 0.5 + i / 7) % 1); show(h, hx + (rnd(i) - 0.5) * 1.3 + Math.sin(k * 6 + i) * 0.1, hy - 0.2 + k * 1.5, 0.6, 0.22 + rnd(i + 9) * 0.14, 1 - k * k); }); break;
      case 'stars': this.stars.forEach((s, i) => { const a = t * 4 + i * Math.PI * 2 / 5; show(s, hx + Math.cos(a) * 0.6, hy + 0.58 + Math.sin(a) * 0.12, Math.sin(a) * 0.4 + 0.2, 0.2); }); break;
      case 'sparkle': this.sparks.forEach((s, i) => { const k = (t * 1.3 + rnd(i)) % 1, a = rnd(i + 3) * 6.28, r = 0.55 + rnd(i + 5) * 0.5; show(s, hx + Math.cos(a) * r, hy - 0.2 + Math.sin(a) * r * 0.9, 0.5, 0.1 + 0.2 * Math.sin(k * Math.PI), 1); }); break;
      case 'fire': this.flames.forEach((s, i) => { const x = hx + (i - 3) * 0.17, k = (t * 4 + rnd(i) * 3) % 1; show(s, x, hy + 0.7 + Math.abs(i - 3) * -0.03 + 0.05 * Math.sin(t * 17 + i), 0.0, 0.3 + 0.1 * Math.sin(t * 13 + i * 2), 0.95); }); break;
      case 'idea': show(this.bulb, hx, hy + 0.95 + Math.sin(t * 3) * 0.04, 0.5, 0.45); break;
      case 'impact': {
        const k = Math.min(1, t / 0.5); if (t < 0.7) { show(this.burst, hx, hy, -0.8, 1.8 + k * 1.2, 1 - k * 0.6); this.burst.material.rotation = t * 1.2; flash = Math.max(0, 1 - t / 0.18) * 0.7; }
        break; }
      case 'rain': {
        const p = this.rain.geometry.attributes.position; for (let i = 0; i < this.rainN; i++) { const x = (rnd(i) - 0.5) * 3.2, y = 3.4 - ((t * 3.2 + rnd(i + 1) * 4) % 4), z = rnd(i + 2) * 2 - 1.2; p.setXYZ(i * 2, x, y, z); p.setXYZ(i * 2 + 1, x - 0.03, y - 0.26, z); }
        p.needsUpdate = true; this.rain.visible = true; break; }
      case 'speed': this.streaks.forEach((s, i) => { s.visible = true; s.position.set(((t * 6 + rnd(i) * 5) % 5) - 2.5, 0.4 + rnd(i + 4) * 2.6, -0.5 - rnd(i + 8)); s.scale.x = 1 + rnd(i + 2); }); break;
      default: break;
    }
    if (extra.sleep) this.zs.forEach((s, i) => { const k = (t * 0.45 + i / 3) % 1; show(s, hx + 0.35 + k * 0.4, hy + 0.35 + k * 0.9, 0.5, 0.18 + k * 0.25, 1 - k); });
    if (extra.shock) show(this.bang, hx + 0.7, hy + 0.55, 0.6, 0.45 + 0.05 * Math.sin(t * 20));
    if (extra.confused) show(this.q, hx + 0.7, hy + 0.55, 0.6, 0.45 + 0.04 * Math.sin(t * 6));
    return flash;
  }
}
