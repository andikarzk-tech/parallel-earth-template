// Ekspresi dan aksi untuk rangka dari char.js. Nama-namanya sama dengan skema naskah Gemini (EXPRESSIONS dan ACTIONS di mesin 2D).
export const EXPRESSIONS = ['happy', 'shock', 'panic', 'sleepy', 'angry', 'sad', 'smug', 'cry', 'love', 'confused'];
export const ACTIONS = ['sit', 'idle', 'talk', 'walk', 'run', 'jump', 'fall', 'facepalm', 'shrug', 'point', 'dance', 'sleep', 'shiver', 'type', 'celebrate'];

// brow: angkat alis (-1..1), slant: +marah / -sedih, eye: skala tinggi mata, pupil: skala pupil,
// mouth: smile|open|o|frown|flat|smirk|wave|wide
const FACES = {
  happy:    { brow: 0.3, slant: 0, eye: 1, pupil: 1, mouth: 'smile' },
  shock:    { brow: 1, slant: 0, eye: 1.2, pupil: 0.55, mouth: 'o' },
  panic:    { brow: 0.9, slant: -0.4, eye: 1.2, pupil: 0.6, mouth: 'wide', sweat: true },
  sleepy:   { brow: -0.3, slant: -0.2, eye: 0.3, pupil: 1, mouth: 'flat' },
  angry:    { brow: -0.2, slant: 1, eye: 0.85, pupil: 1, mouth: 'frown' },
  sad:      { brow: 0.1, slant: -1, eye: 0.95, pupil: 1, mouth: 'frown' },
  smug:     { brow: 0.2, slant: 0.2, eye: 0.55, pupil: 1, mouth: 'smirk' },
  cry:      { brow: 0.1, slant: -1, eye: 0.9, pupil: 1, mouth: 'wide', tears: true },
  love:     { brow: 0.4, slant: 0, eye: 1, pupil: 1, mouth: 'smile', hearts: true },
  confused: { brow: 0.5, slant: 0, eye: 1, pupil: 1, mouth: 'wave', asym: true },
};

export const blinkAt = (t, off = 0) => { const c = (t + off) % 3.1; return c < 0.14 ? Math.sin(c / 0.14 * Math.PI) : 0; };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => x * x * (3 - 2 * x);

// ---- wajah ----
export function applyFace(rig, name, t, talk = 0, closeEyes = 0) {
  const f = FACES[name] || FACES.happy;
  const { eyes, brows, pupils, whites, hearts, tears, smile, mouthOpen, sweat, blush } = rig;
  const bl = Math.max(blinkAt(t), closeEyes);
  eyes.forEach(e => { e.scale.y = Math.max(0.06, f.eye * (1 - 0.92 * bl)); e.visible = true; });
  pupils.forEach(p => p.scale.set(f.pupil, 1.1 * f.pupil, 0.5));
  const hh = !!f.hearts;
  whites.forEach(w => w.visible = !hh); pupils.forEach(p => p.visible = !hh);
  hearts.forEach((h, i) => { h.visible = hh; h.scale.setScalar(0.2 * (1 + 0.12 * Math.sin(t * 8 + i))); });
  brows.forEach(b => {
    const s = b.userData.s, a = f.asym && s === 1 ? -0.6 : 1;
    b.position.y = b.userData.y0 + f.brow * 0.05 * a;
    b.rotation.z = s * (-0.12 + f.slant * 0.62) * (f.asym && s === 1 ? -0.5 : 1);
  });
  tears.forEach((tr, i) => { tr.visible = !!f.tears; if (f.tears) { const k = (t * 1.3 + i * 0.5) % 1; tr.position.y = tr.userData.y0 - k * 0.45; tr.scale.set(1, 1.5 * (1 - k * 0.4), 0.7); } });
  sweat.visible = !!f.sweat; if (f.sweat) sweat.position.y = 0.3 - ((t * 0.8) % 1) * 0.2;
  blush.forEach(b => b.visible = true);

  // mulut
  const open = Math.max(talk, 0);
  smile.visible = true; mouthOpen.visible = false;
  smile.position.y = -0.2; smile.scale.set(1.1, 0.9, 0.6); smile.rotation.z = Math.PI;
  const setOpen = (sx, sy) => { smile.visible = false; mouthOpen.visible = true; mouthOpen.scale.set(sx, sy, 0.4); mouthOpen.position.y = -0.21; };
  switch (f.mouth) {
    case 'o': setOpen(0.7, 1.0); break;
    case 'wide': setOpen(1.15, 0.55 + 0.25 * Math.sin(t * 12) * (f.tears ? 0.3 : 1)); break;
    case 'frown': smile.rotation.z = 0; smile.position.y = -0.27; if (open > 0.06) setOpen(0.9, 0.12 + open * 0.8); break;
    case 'flat': smile.scale.set(1.0, 0.08, 0.6); if (open > 0.06) setOpen(0.8, 0.1 + open * 0.6); break;
    case 'smirk': smile.rotation.z = Math.PI + 0.28; smile.scale.set(0.85, 0.8, 0.6); smile.position.x = 0.03; if (open > 0.06) setOpen(0.85, 0.1 + open * 0.8); break;
    case 'wave': smile.rotation.z = Math.PI + 0.15; smile.scale.set(1.0, 0.25, 0.6); if (open > 0.06) setOpen(0.85, 0.1 + open * 0.8); break;
    default: if (open > 0.06) setOpen(1, 0.12 + open * 0.95);
  }
  if (f.mouth !== 'smirk' && f.mouth !== 'wave') smile.position.x = 0;
}

// ---- tubuh ----
const base = () => ({
  gx: 0, gy: 0, gz: 0, grx: 0, gry: 0, grz: 0,
  legL: [0, 0], legR: [0, 0], armL: [0, 0.18], armR: [0, -0.18], armLen: [1, 1],
  bodyRz: 0, bodyRx: 0, headRx: 0, headRy: 0, headRz: 0, closeEyes: 0, talkBoost: 0, walkSpan: 0, held: false,
});

// act: nama aksi, t: detik sejak adegan mulai, dur: panjang adegan, env: amplitudo suara 0..1
export function poseFor(act, t, dur, env) {
  const P = base();
  const ph = t * 7.5;
  const talkWave = Math.sin(t * 5.1) * 0.5 + 0.5;
  // gestur kecil saat bicara
  const gest = env * (0.25 + 0.35 * talkWave);
  switch (act) {
    case 'walk': case 'run': {
      const run = act === 'run', sp = run ? 1.9 : 1, p2 = ph * sp;
      const k = (t / Math.max(dur, 0.5)) % 1;
      P.walkSpan = 1; P.gx = -1.0 + 2.0 * k; P.gry = 1.2;
      P.legL = [Math.sin(p2) * (run ? 0.95 : 0.6), 0]; P.legR = [-Math.sin(p2) * (run ? 0.95 : 0.6), 0];
      const sw = Math.sin(p2) * (run ? 0.9 : 0.55);
      P.armL = [-sw, 0.18]; P.armR = [sw, -0.18];
      P.gy = Math.abs(Math.sin(p2)) * (run ? 0.12 : 0.05); P.bodyRz = Math.sin(p2) * 0.03; P.bodyRx = run ? 0.25 : 0.04;
      P.headRy = 0; break; }
    case 'jump': {
      const k = (t * 1.25) % 1, j = Math.sin(k * Math.PI);
      P.gy = j * 0.55; P.armL = [0, 2.5 * j + 0.18]; P.armR = [0, -2.5 * j - 0.18];
      P.legL = [j * 0.35, 0]; P.legR = [-j * 0.25, 0]; P.bodyRx = -0.05; break; }
    case 'fall': {
      const k = cl(t / 0.55), fall = ease(k);
      P.grz = -1.5 * fall; P.gy = 0.37 * fall + 0.25 * Math.sin(k * Math.PI) * (1 - k);
      P.armL = [0, 0.18 + 1.6 * (1 - fall) * Math.sin(k * 3)]; P.armR = [0, -0.18 - 1.6 * (1 - fall)];
      P.legL = [0.3 * (1 - fall), 0]; P.legR = [-0.2 * (1 - fall), 0];
      if (k >= 1) { P.armL = [0, 0.9 + Math.sin(t * 3) * 0.05]; P.armR = [0, -0.9 - Math.sin(t * 3) * 0.05]; }
      P.fallen = k >= 1; break; }
    case 'facepalm': {
      const k = ease(cl(t / 0.35));
      P.armR = [-2.2 * k, -0.18 - 0.0 * k]; P.armLen[1] = 1 + 0.9 * k; P.armL = [0, 0.18 + 0.1 * k];
      P.headRx = 0.25 * k; P.bodyRx = 0.08 * k; P.headRz = -0.08 * k; P.closeEyes = 0.0; break; }
    case 'shrug': {
      const k = ease(cl(t / 0.3)), b = Math.sin(t * 6) * 0.05;
      P.armL = [-0.2 * k, 0.18 - 1.15 * k + b]; P.armR = [-0.2 * k, -0.18 + 1.15 * k - b];
      P.headRz = 0.15 * Math.sin(t * 3); P.gy = 0.03 * k; break; }
    case 'point': {
      const k = ease(cl(t / 0.3));
      P.armR = [-1.25 * k, -0.18 + (-0.0 - 0.6) * -k * 0 + 0.6 * k]; P.armL = [0, 0.18]; P.headRy = 0.2 * k;
      P.armR = [-1.3 * k, 0.55 * k - 0.18 * (1 - k)]; P.bodyRz = 0.03; break; }
    case 'dance': {
      const q = t * 6;
      P.gy = Math.abs(Math.sin(q)) * 0.1; P.bodyRz = Math.sin(q) * 0.14; P.headRz = -Math.sin(q) * 0.14;
      P.armL = [0, 0.18 + 1.7 + Math.sin(q) * 0.7]; P.armR = [0, -0.18 - 1.7 + Math.sin(q + Math.PI) * 0.7];
      P.legL = [Math.max(0, Math.sin(q)) * 0.7, 0]; P.legR = [Math.max(0, -Math.sin(q)) * 0.7, 0]; P.gx = Math.sin(q * 0.5) * 0.15; break; }
    case 'sleep': {
      P.grz = -Math.PI / 2; P.gx = -0.95; P.gy = 1.05; P.closeEyes = 1; P.armL = [0, 0.15]; P.armR = [0, -0.15];
      P.gy += Math.sin(t * 1.6) * 0.012; P.sleeping = true; P.noOffset = true; break; }
    case 'shiver': {
      const s = Math.sin(t * 60);
      P.gx = s * 0.018; P.armL = [-1.1, 0.7]; P.armR = [-1.1, -0.7]; P.bodyRz = s * 0.02; P.headRx = 0.1; P.talkBoost = 0.55 + 0.4 * Math.sin(t * 45);
      P.legL = [0.05, 0]; P.legR = [0.05, 0]; break; }
    case 'type': {
      P.sit = true; P.gy = -0.17; P.legL = [-1.45, 0]; P.legR = [-1.45, 0];
      P.armL = [-1.25 + Math.sin(t * 17) * 0.1, 0.05]; P.armR = [-1.25 + Math.sin(t * 17 + 2) * 0.1, -0.05]; P.headRx = 0.1; P.bodyRx = 0.04; break; }
    case 'celebrate': {
      const j = Math.abs(Math.sin(t * 5.5));
      P.gy = j * 0.3; P.armL = [0, 2.65 + Math.sin(t * 11) * 0.15]; P.armR = [0, -2.65 - Math.sin(t * 11 + 1) * 0.15];
      P.legL = [j * 0.3, 0]; P.legR = [-j * 0.2, 0]; P.headRx = -0.1; P.talkBoost = 0.7; break; }
    case 'sit': {
      P.sit = true; P.gy = -0.17; P.legL = [-1.45, 0]; P.legR = [-1.45, 0];
      P.armL = [-0.3, 0.1]; P.armR = [-0.3 - gest, -0.1]; P.bodyRx = 0.03; break; }
    default: { // idle / talk
      P.gy = Math.sin(t * 2.2) * 0.008;
      P.armL = [-gest * 0.5, 0.18 + gest * 0.3]; P.armR = [-gest, -0.18 - gest * 0.9];
      P.headRz = Math.sin(t * 1.9) * 0.04 + env * Math.sin(t * 6) * 0.03; P.headRy = Math.sin(t * 1.3) * 0.08; P.bodyRz = Math.sin(t * 1.5) * 0.01; }
  }
  return P;
}

export function applyPose(rig, P, offX = 0) {
  const { group, head, body, arms, legs } = rig;
  group.position.set(P.gx + (P.noOffset ? 0 : offX), P.gy, P.gz); group.rotation.set(P.grx, P.gry, P.grz);
  legs[-1].rotation.set(P.legL[0], 0, P.legL[1]); legs[1].rotation.set(P.legR[0], 0, P.legR[1]);
  arms[-1].rotation.set(P.armL[0], 0, P.armL[1]); arms[1].rotation.set(P.armR[0], 0, P.armR[1]);
  arms[-1].scale.y = P.armLen[0]; arms[1].scale.y = P.armLen[1];
  body.rotation.set(P.bodyRx, 0, P.bodyRz);
  head.rotation.set(P.headRx, P.headRy - 0.22 * (P.gry ? 0.0 : 1), P.headRz);
}
