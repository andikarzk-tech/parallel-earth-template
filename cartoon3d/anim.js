// Gerakan dasar untuk rangka dari char.js. Semua fungsi murni: dipanggil per frame dengan waktu t.
export function applyPose(rig, p) {
  const { group, head, body, arms, legs, eyes, brows, smile, mouthOpen } = rig;
  const walk = p.walk || 0, ph = (p.t || 0) * 7.5;
  // jalan
  legs[-1].rotation.x = Math.sin(ph) * 0.6 * walk;
  legs[1].rotation.x = -Math.sin(ph) * 0.6 * walk;
  const swing = Math.sin(ph) * 0.55 * walk;
  arms[-1].rotation.set(-swing, 0, 0.18); arms[1].rotation.set(swing, 0, -0.18);
  // melambai
  if (p.wave) { arms[1].rotation.set(0, 0, 2.0 + Math.sin((p.t || 0) * 11) * 0.28); }
  // angkat tangan kaget
  if (p.surprise) { arms[-1].rotation.set(0, 0, -1.2); arms[1].rotation.set(0, 0, 1.2); }
  // badan naik turun
  const bob = walk ? Math.abs(Math.sin(ph)) * 0.05 * walk : Math.sin((p.t || 0) * 2.2) * 0.008;
  group.position.y = (p.hop || 0) + bob;
  body.rotation.z = walk ? Math.sin(ph) * 0.03 : 0;
  head.rotation.y = (p.look || 0) - 0.22 * (1 - (p.straight || 0));
  head.rotation.z = p.tilt || 0;
  // kedip
  const bl = p.blink || 0; eyes.forEach(e => e.scale.y = 1 - 0.92 * bl);
  // ekspresi alis
  const raise = p.brow || 0;
  brows.forEach(b => { b.position.y = b.userData.y0 + raise * 0.05; b.rotation.z = b.userData.s * (-0.12 + raise * -0.1 + (p.angry || 0) * 0.5); });
  // mulut: talk 0..1
  const talk = p.talk || 0, o = p.oMouth || 0;
  if (talk > 0.06 || o > 0) { smile.visible = false; mouthOpen.visible = true; mouthOpen.scale.set(o ? 0.75 : 1, o ? 1.0 : 0.12 + talk * 0.95, 0.4); }
  else { smile.visible = true; mouthOpen.visible = false; }
}

// Amplitudo bicara tiruan (nanti diganti amplitudo audio Kokoro asli)
export const fakeTalk = t => Math.max(0, Math.sin(t * 17) * 0.5 + Math.sin(t * 7.3) * 0.5 + 0.1) ** 0.8;
export const blinkAt = t => { const c = t % 3.1; return c < 0.14 ? Math.sin(c / 0.14 * Math.PI) : 0; };
