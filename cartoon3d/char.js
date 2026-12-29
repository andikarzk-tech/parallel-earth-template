import * as THREE from 'three';

const HEX = c => new THREE.Color(c);
export const DARK = '#1b1620';

// Pabrik material dan penambah mesh, dipakai karakter, latar, dan prop supaya gayanya seragam.
export function makeBuilder(style) {
  const smooth = style === 'smooth';
  const grad = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
  const mat = c => smooth
    ? new THREE.MeshToonMaterial({ color: HEX(c), gradientMap: grad })
    : new THREE.MeshStandardMaterial({ color: HEX(c), flatShading: true, roughness: 0.85, metalness: 0 });
  const outlineMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { t: { value: 0.022 }, col: { value: new THREE.Color(0x1b1620) } },
    vertexShader: 'uniform float t;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*t,1.0);}',
    fragmentShader: 'uniform vec3 col;void main(){gl_FragColor=vec4(col,1.0);}',
  });
  const S = smooth ? 36 : 6;
  const sph = (r, ws = S, hs = Math.max(4, S * 0.7 | 0)) => smooth ? new THREE.SphereGeometry(r, ws, hs) : new THREE.IcosahedronGeometry(r, r > 0.3 ? 1 : 0);
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, smooth ? 8 : 2, smooth ? 24 : 6);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const cyl = (rt, rb, h, seg) => new THREE.CylinderGeometry(rt, rb, h, seg || (smooth ? 24 : 7));
  function add(parent, geo, color, pos = [0, 0, 0], scl = [1, 1, 1], rot = [0, 0, 0], outline = true) {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(...pos); m.scale.set(...scl); m.rotation.set(...rot);
    parent.add(m);
    if (smooth && outline) m.add(new THREE.Mesh(geo, outlineMat));
    m.castShadow = true;
    return m;
  }
  const flat = (parent, geo, color, pos, scl, rot) => add(parent, geo, color, pos, scl, rot, false);
  return { smooth, mat, add, flat, sph, cap, box, cyl, outlineMat };
}

let _heart;
export function heartGeo() {
  if (_heart) return _heart;
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.5); sh.bezierCurveTo(-0.62, -0.08, -0.5, 0.52, 0, 0.25); sh.bezierCurveTo(0.5, 0.52, 0.62, -0.08, 0, -0.5);
  _heart = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false });
  _heart.translate(0, 0, -0.06);
  return _heart;
}

// cfg: skin, shirt, pants, hair, hair_color, beard_color, glasses, beard + opsional outfit ('suit'|'dress'|'hoodie'), tie
export function makeCharacter(style, cfg) {
  const B = makeBuilder(style), { smooth, add, flat, sph, cap } = B;
  const g = new THREE.Group();
  const skin = cfg.skin, hairC = cfg.hair_color, dark = DARK;

  // ---- badan
  const body = new THREE.Group(); g.add(body);
  add(body, cap(0.24, 0.32), cfg.shirt, [0, 0.9, 0], [1.1, 1, 0.85]);
  add(body, new THREE.CylinderGeometry(0.1, 0.12, 0.14, smooth ? 20 : 6), skin, [0, 1.17, 0]);
  if (cfg.outfit === 'dress') add(body, new THREE.CylinderGeometry(0.26, 0.42, 0.55, smooth ? 28 : 8), cfg.shirt, [0, 0.58, 0], [1, 1, 0.85]);
  if (cfg.outfit === 'suit' || cfg.tie) {
    flat(body, new THREE.BoxGeometry(0.09, 0.4, 0.03), cfg.tie || '#c0392b', [0, 0.94, 0.215], [1, 1, 1]);
    flat(body, new THREE.BoxGeometry(0.2, 0.05, 0.03), '#ffffff', [0, 1.13, 0.2]);
  }
  if (cfg.outfit === 'hoodie') add(body, new THREE.TorusGeometry(0.13, 0.06, 8, smooth ? 20 : 6), cfg.shirt, [0, 1.14, -0.1], [1.3, 1, 1], [Math.PI / 2 - 0.3, 0, 0]);
  const legs = {};
  for (const s of [-1, 1]) {
    const lp = new THREE.Group(); lp.position.set(s * 0.12, 0.6, 0); body.add(lp); legs[s] = lp;
    add(lp, cap(0.105, 0.3), cfg.outfit === 'dress' ? skin : cfg.pants, [0, -0.18, 0]);
    add(lp, sph(0.13), cfg.outfit === 'suit' ? '#222222' : '#f4f0ea', [0, -0.5, 0.06], [1, 0.62, 1.55]);
  }
  const arms = {}, hands = {};
  for (const s of [-1, 1]) {
    const pv = new THREE.Group(); pv.position.set(s * 0.29, 1.03, 0); body.add(pv); arms[s] = pv;
    add(pv, cap(0.072, 0.26), cfg.shirt, [0, -0.19, 0]);
    hands[s] = add(pv, sph(0.085), skin, [0, -0.4, 0]);
  }
  arms[-1].rotation.z = 0.18; arms[1].rotation.z = -0.18;

  // ---- kepala
  const head = new THREE.Group(); head.position.set(0, 1.62, 0); g.add(head);
  const R = 0.56;
  add(head, sph(R, 48, 34), skin, [0, 0, 0], [1.04, 0.96, 1]);
  for (const s of [-1, 1]) add(head, sph(0.1), skin, [s * 0.57, -0.02, 0], [0.6, 1, 0.9]);
  const zOn = (x, y) => Math.sqrt(Math.max(0.01, R * R - (x / 1.04) ** 2 - (y / 0.96) ** 2));

  const eyes = [], brows = [], pupils = [], whites = [], hearts = [], tears = [];
  const browC = (cfg.hair === 'beanie' || cfg.hair === 'cap') ? dark : hairC;
  for (const s of [-1, 1]) {
    const x = s * 0.2, y = 0.02, z = zOn(x, y) - 0.02;
    const eg = new THREE.Group(); eg.position.set(x, y, z); head.add(eg); eyes.push(eg);
    whites.push(flat(eg, sph(0.115, 24, 16), '#ffffff', [0, 0, 0], [1, 1.15, 0.5]));
    pupils.push(flat(eg, sph(0.058, 20, 14), dark, [s * -0.005, -0.01, 0.04], [1, 1.1, 0.5]));
    flat(eg, sph(0.02, 10, 8), '#ffffff', [0.022, 0.03, 0.062], [1, 1, 0.5]);
    const br = flat(head, new THREE.BoxGeometry(0.17, 0.034, 0.03), browC, [x, y + 0.17, zOn(x, y + 0.17)], [1, 1, 1], [0, 0, s * -0.12]);
    br.userData = { y0: br.position.y, s }; brows.push(br);
    const h = new THREE.Mesh(heartGeo(), new THREE.MeshBasicMaterial({ color: HEX('#ff3b5c') })); h.scale.setScalar(0.2); h.position.set(x, y, z + 0.05); h.visible = false; head.add(h); hearts.push(h);
    const tr = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: HEX('#6fc3ff') })); tr.scale.set(1, 1.5, 0.7); tr.position.set(x + s * 0.02, y - 0.1, z + 0.03); tr.visible = false; tr.userData = { x0: tr.position.x, y0: tr.position.y }; head.add(tr); tears.push(tr);
  }
  add(head, sph(0.05, 16, 12), skin, [0, -0.1, zOn(0, -0.1) + 0.015], [1, 0.9, 0.8], [0, 0, 0], false);
  const mz = zOn(0, -0.2) + (cfg.beard ? 0.06 : 0.012);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 8, smooth ? 24 : 6, Math.PI), new THREE.MeshBasicMaterial({ color: HEX(dark) }));
  smile.rotation.z = Math.PI; smile.position.set(0, -0.2, mz); smile.scale.set(1.1, 0.9, 0.6); head.add(smile);
  const mouthOpen = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: HEX('#3a0f1a') }));
  mouthOpen.position.set(0, -0.21, mz); mouthOpen.scale.set(1, 0.01, 0.4); mouthOpen.visible = false; head.add(mouthOpen);
  const blush = [];
  for (const s of [-1, 1]) blush.push(flat(head, sph(0.05, 12, 8), '#ff8d8d', [s * 0.33, -0.12, zOn(s * 0.33, -0.12) - 0.01], [1, 0.6, 0.35]));
  const sweat = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: HEX('#6fc3ff') }));
  sweat.scale.set(0.8, 1.3, 0.6); sweat.position.set(0.46, 0.3, zOn(0.46, 0.3) - 0.02); sweat.visible = false; head.add(sweat);

  if (cfg.beard) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(R * 1.03, smooth ? 40 : 8, smooth ? 24 : 5, Math.PI / 2 - 1.0, 2.0, 2.12, 0.85), B.mat(cfg.beard_color));
    b.scale.set(1.04, 0.96, 1.01); b.material.side = THREE.DoubleSide; head.add(b);
  }
  if (cfg.glasses) {
    for (const s of [-1, 1]) flat(head, new THREE.TorusGeometry(0.15, 0.017, 8, smooth ? 32 : 8), '#222831', [s * 0.2, 0.02, zOn(s * 0.2, 0.02) + 0.045]);
    flat(head, new THREE.BoxGeometry(0.1, 0.016, 0.016), '#222831', [0, 0.04, zOn(0, 0.04) + 0.05]);
  }
  const hairShell = (theta, y = 0.03, tilt = -0.2, grow = 1.06) => {
    const h = add(head, new THREE.SphereGeometry(R * grow, smooth ? 40 : 8, smooth ? 24 : 5, 0, Math.PI * 2, 0, theta), hairC, [0, y, -0.01], [1.05, 0.98, 1.03], [tilt, 0, 0]);
    h.material.side = THREE.DoubleSide; return h;
  };
  switch (cfg.hair) {
    case 'spiky':
      hairShell(1.0, 0.04, -0.25);
      [[-0.32, 0.5, 0.05, 0.5], [-0.14, 0.58, 0.1, 0.25], [0.04, 0.62, 0.1, 0.05], [0.22, 0.56, 0.08, -0.25], [0.38, 0.45, 0.04, -0.5]].forEach(([x, y, z, a]) =>
        add(head, new THREE.ConeGeometry(0.1, 0.28, smooth ? 16 : 5), hairC, [x, y + 0.08, z], [1, 1, 1], [-0.25, 0, -a]));
      break;
    case 'short': hairShell(1.05); break;
    case 'long': hairShell(1.15); add(head, cap(0.4, 0.4), hairC, [0, -0.22, -0.2], [1.2, 1.1, 0.7]); break;
    case 'bun': hairShell(1.05); add(head, sph(0.19), hairC, [0, 0.6, -0.12]); break;
    case 'beanie': {
      hairShell(1.32, 0.02, -0.1, 1.09);
      const t = new THREE.Mesh(new THREE.TorusGeometry(R * 1.04, 0.05, 10, smooth ? 40 : 10), B.mat(hairC)); t.rotation.x = Math.PI / 2 - 0.1; t.position.set(0, 0.26, 0); t.scale.set(1.06, 1.03, 1); head.add(t);
      add(head, sph(0.1), '#ffffff', [0, 0.64, -0.04]); break; }
    case 'cap':
      hairShell(1.25, 0.03, -0.12, 1.08);
      add(head, new THREE.CylinderGeometry(0.4, 0.4, 0.045, smooth ? 28 : 8, 1, false, -Math.PI / 2 - 0.9, 1.8), hairC, [0, 0.2, 0.34], [1, 1, 1.15], [0.1, 0, 0]);
      break;
    default: break;
  }
  head.rotation.y = -0.22;
  return { group: g, head, body, arms, hands, legs, eyes, brows, pupils, whites, hearts, tears, smile, mouthOpen, blush, sweat, zOn };
}

// Kucing sederhana untuk tokoh "cat"
export function makeCat(style, color = '#d9a066') {
  const B = makeBuilder(style), { add, flat, sph, cap } = B;
  const g = new THREE.Group();
  const body = add(g, sph(0.3), color, [0, 0.3, 0], [1.4, 0.9, 0.9]);
  const head = new THREE.Group(); head.position.set(0.38, 0.48, 0); g.add(head);
  add(head, sph(0.2), color, [0, 0, 0], [1, 0.95, 1]);
  for (const s of [-1, 1]) {
    add(head, new THREE.ConeGeometry(0.07, 0.14, 4), color, [0.0, 0.2, s * 0.11], [1, 1, 0.8]);
    flat(head, sph(0.035, 10, 8), '#ffffff', [0.17, 0.04, s * 0.08], [0.5, 1.1, 1]);
    flat(head, sph(0.02, 10, 8), DARK, [0.19, 0.04, s * 0.08], [0.4, 1.1, 1]);
  }
  flat(head, sph(0.03, 8, 6), '#ff8d8d', [0.2, -0.04, 0]);
  const legs = [];
  for (const [x, z] of [[-0.2, -0.1], [-0.2, 0.1], [0.2, -0.1], [0.2, 0.1]]) legs.push(add(g, cap(0.05, 0.12), color, [x, 0.1, z]));
  const tail = new THREE.Group(); tail.position.set(-0.4, 0.4, 0); g.add(tail);
  add(tail, cap(0.04, 0.35), color, [-0.05, 0.18, 0], [1, 1, 1], [0, 0, 0.5]);
  return { group: g, head, tail, body };
}
