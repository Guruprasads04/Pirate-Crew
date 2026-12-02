// Chunky toy-brick style characters (big round heads, block bodies) built from primitives.
import * as THREE from 'three';

const SKIN = 0xffd23f;
const mats = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.05, ...opts }));
  return mats.get(key);
}
function mesh(geo, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o;
}

// Trapezoid torso like a toy minifigure
function torsoGeo() {
  const g = new THREE.BoxGeometry(0.62, 0.6, 0.34);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, p.getX(i) * 0.72);
  g.computeVertexNormals();
  return g;
}
const TORSO = torsoGeo();

function faceTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const eye = (x, patch) => {
    if (patch) { g.fillStyle = '#111'; g.beginPath(); g.ellipse(x, 52, 17, 15, 0, 0, Math.PI * 2); g.fill(); g.fillRect(10, 36, 108, 5); return; }
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, 52, 16, 19, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1b1b1b'; g.beginPath(); g.ellipse(x + 2, 55, 9, 11, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 5, 50, 3.5, 0, Math.PI * 2); g.fill();
  };
  eye(42, false); eye(86, kind === 'soldier');
  g.fillStyle = '#ff8a8a88'; g.beginPath(); g.arc(24, 82, 9, 0, 7); g.arc(104, 82, 9, 0, 7); g.fill();
  g.strokeStyle = '#2b1a0e'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath();
  if (kind === 'grumpy') { g.arc(64, 104, 16, Math.PI * 1.15, Math.PI * 1.85); }
  else g.arc(64, 78, 20, Math.PI * 0.15, Math.PI * 0.85);
  g.stroke();
  if (kind === 'captain' || kind === 'grumpy' || kind === 'cook') { // moustache / beard
    g.fillStyle = kind === 'grumpy' ? '#777' : '#5a3214';
    g.beginPath(); g.ellipse(50, 76, 16, 6, 0.3, 0, 7); g.ellipse(78, 76, 16, 6, -0.3, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function nameSprite(text, color = '#fff') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.font = 'bold 52px Lilita One, Trebuchet MS, sans-serif';
  const w = Math.min(500, g.measureText(text).width + 40);
  g.fillStyle = '#2b1a0ecc'; g.beginPath(); g.roundRect((512 - w) / 2, 10, w, 76, 30); g.fill();
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(2.2, 0.41, 1); s.renderOrder = 10;
  return s;
}

function addHat(head, role) {
  const black = mat(0x1d1d24), gold = mat(0xffc93c, { metalness: 0.5, roughness: 0.3 });
  if (role === 'captain') {
    const brim = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 3), black, 0, 0.32, 0); brim.rotation.y = Math.PI / 6;
    const trim = mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.03, 3), gold, 0, 0.3, 0); trim.rotation.y = Math.PI / 6;
    const top = mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.26, 16), black, 0, 0.47, 0);
    const skull = mesh(new THREE.SphereGeometry(0.06, 8, 8), mat(0xffffff), 0, 0.47, 0.25);
    head.add(brim, trim, top, skull);
  } else if (role === 'navigator') {
    const band = mesh(new THREE.SphereGeometry(0.285, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.1), mat(0x2f6fdf), 0, 0.12, 0);
    const knot = mesh(new THREE.ConeGeometry(0.08, 0.22, 6), mat(0x2f6fdf), 0, 0.15, -0.3); knot.rotation.x = -1.2;
    head.add(band, knot);
  } else if (role === 'builder') {
    const hat = mesh(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffb400), 0, 0.15, 0);
    const brim = mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 18), mat(0xffb400), 0, 0.16, 0.04);
    head.add(hat, brim);
  } else if (role === 'soldier') {
    const helm = mesh(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xb8c2cc, { metalness: 0.7, roughness: 0.3 }), 0, 0.14, 0);
    const crest = mesh(new THREE.BoxGeometry(0.05, 0.16, 0.5), mat(0xe74c3c), 0, 0.42, 0);
    const brim = mesh(new THREE.TorusGeometry(0.33, 0.035, 6, 20), mat(0xb8c2cc, { metalness: 0.7, roughness: 0.3 }), 0, 0.15, 0); brim.rotation.x = Math.PI / 2;
    head.add(helm, crest, brim);
  } else if (role === 'cook') {
    const hat = mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.42, 16), mat(0xffffff), 0, 0.38, 0);
    const puff = mesh(new THREE.SphereGeometry(0.33, 14, 10), mat(0xffffff), 0, 0.62, 0);
    head.add(hat, puff);
  } else if (role === 'grumpy') {
    const hat = mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.14, 16), mat(0x555566), 0, 0.22, 0);
    head.add(hat);
  }
}

function addTool(hand, role) {
  if (role === 'builder') {
    const handle = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), mat(0x8a5a2b), 0, -0.05, 0.18); handle.rotation.x = Math.PI / 2;
    const headM = mesh(new THREE.BoxGeometry(0.12, 0.12, 0.26), mat(0x666b73, { metalness: 0.6 }), 0, -0.05, 0.42); headM.rotation.x = Math.PI / 2;
    hand.add(handle, headM);
  } else if (role === 'soldier') {
    const blade = mesh(new THREE.BoxGeometry(0.05, 0.03, 0.75), mat(0xdfe6ee, { metalness: 0.8, roughness: 0.2 }), 0, -0.05, 0.45);
    const guard = mesh(new THREE.BoxGeometry(0.22, 0.05, 0.05), mat(0xffc93c, { metalness: 0.5 }), 0, -0.05, 0.08);
    hand.add(blade, guard);
  } else if (role === 'navigator') {
    const glass = mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.45, 10), mat(0xc9962c, { metalness: 0.6 }), 0, -0.05, 0.2); glass.rotation.x = Math.PI / 2;
    hand.add(glass);
  } else if (role === 'captain') {
    const hook = mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 12, Math.PI * 1.3), mat(0xcfd6dd, { metalness: 0.8 }), 0, -0.12, 0.05);
    hand.add(hook);
  } else if (role === 'cook') {
    const ladle = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6), mat(0xaaaaaa, { metalness: 0.7 }), 0, -0.05, 0.2); ladle.rotation.x = Math.PI / 2;
    hand.add(ladle);
  }
}

// Build a character. Returns {group, parts} for animation.
export function makeCharacter(color, role, opts = {}) {
  const group = new THREE.Group();
  const body = new THREE.Group(); group.add(body);
  const shirt = mat(new THREE.Color(color).getHex());
  const pantsColor = { captain: 0x1d2a44, navigator: 0x6b4a2b, builder: 0x2f5fa8, soldier: 0x3a3a3a, cook: 0x888888, grumpy: 0x403040 }[role] || 0x333333;
  const pants = mat(pantsColor), skin = mat(SKIN);

  // legs
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(0.15 * s, 0.62, 0);
    const isPeg = opts.pegLeg && s === 1;
    const leg = isPeg ? mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.6, 8), mat(0x8a5a2b), 0, -0.3, 0)
                      : mesh(new THREE.BoxGeometry(0.28, 0.5, 0.32), pants, 0, -0.27, 0);
    if (!isPeg) hip.add(mesh(new THREE.BoxGeometry(0.29, 0.12, 0.36), pants, 0, -0.56, 0.03));
    hip.add(leg); body.add(hip); legs.push(hip);
  }
  body.add(mesh(new THREE.BoxGeometry(0.62, 0.14, 0.34), pants, 0, 0.68, 0)); // hips
  const torso = mesh(TORSO, shirt, 0, 1.05, 0); body.add(torso);
  if (role === 'captain') { // gold epaulettes + buttons
    for (const s of [-1, 1]) torso.add(mesh(new THREE.BoxGeometry(0.16, 0.05, 0.3), mat(0xffc93c, { metalness: 0.5 }), 0.2 * s, 0.3, 0));
  }
  if (role === 'soldier' || role === 'navigator') { // sash
    const sash = mesh(new THREE.BoxGeometry(0.08, 0.72, 0.36), mat(role === 'soldier' ? 0xe74c3c : 0xffc93c), 0, 0, 0); sash.rotation.z = 0.7; torso.add(sash);
  }
  if (role === 'builder') torso.add(mesh(new THREE.BoxGeometry(0.5, 0.16, 0.36), mat(0x8a5a2b), 0, -0.22, 0)); // tool belt
  if (role === 'cook') torso.add(mesh(new THREE.BoxGeometry(0.46, 0.5, 0.36), mat(0xffffff), 0, -0.05, 0.005)); // apron

  // arms
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(0.33 * s, 1.27, 0);
    const arm = mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.48, 10), shirt, 0.04 * s, -0.22, 0); arm.rotation.z = 0.12 * s;
    const hand = new THREE.Group(); hand.position.set(0.07 * s, -0.5, 0.02);
    hand.add(mesh(new THREE.TorusGeometry(0.07, 0.035, 6, 12, Math.PI * 1.5), skin));
    sh.add(arm, hand); body.add(sh); arms.push(sh);
    if (s === 1) addTool(hand, role);
  }
  // neck + head (big round head: chibi proportions)
  body.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), skin, 0, 1.39, 0));
  const head = new THREE.Group(); head.position.set(0, 1.66, 0); body.add(head);
  head.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.42, 24), skin));
  const dome = mesh(new THREE.SphereGeometry(0.27, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), skin, 0, 0.21, 0);
  dome.scale.set(1, 0.35, 1); head.add(dome);
  head.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16), skin, 0, 0.28, 0)); // the stud
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.42), new THREE.MeshBasicMaterial({ map: faceTexture(role), transparent: true }));
  face.position.set(0, -0.01, 0.275); head.add(face);
  addHat(head, role);

  group.userData = { legs, arms, body, head, phase: Math.random() * 6, act: 0 };
  return group;
}

export function animateCharacter(ch, dt, moving, acting, airborne = false) {
  const u = ch.userData;
  u.phase += dt * (moving ? 11 : 2);
  const swing = moving ? Math.sin(u.phase) * 0.7 : 0;
  u.legs[0].rotation.x = swing; u.legs[1].rotation.x = -swing;
  u.arms[0].rotation.x = -swing * 0.8;
  u.act = acting ? u.act + dt * 14 : 0;
  u.arms[1].rotation.x = acting ? -1.4 + Math.sin(u.act) * 0.9 : swing * 0.8;
  u.body.position.y = moving ? Math.abs(Math.sin(u.phase)) * 0.08 : Math.sin(u.phase) * 0.015;
  if (airborne) { u.legs[0].rotation.x = -0.6; u.legs[1].rotation.x = 0.4; u.arms[0].rotation.z = -0.9; u.arms[1].rotation.z = 0.9; }
  else { u.arms[0].rotation.z = 0; u.arms[1].rotation.z = 0; }
  u.head.rotation.z = moving ? Math.sin(u.phase * 0.5) * 0.06 : 0;
}

// Polly the parrot
export function makeParrot() {
  const g = new THREE.Group();
  const green = mat(0x2ecc40), red = mat(0xe74c3c), yel = mat(0xffd23f);
  const pbody = mesh(new THREE.SphereGeometry(0.22, 14, 10), green, 0, 0.25, 0);
  pbody.scale.set(0.9, 1.2, 0.9); g.add(pbody);
  g.add(mesh(new THREE.SphereGeometry(0.16, 14, 10), green, 0, 0.55, 0.05));
  const beak = mesh(new THREE.ConeGeometry(0.06, 0.16, 8), yel, 0, 0.52, 0.22); beak.rotation.x = Math.PI / 2; g.add(beak);
  for (const s of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.035, 8, 8), mat(0x111111), 0.09 * s, 0.6, 0.15); g.add(eye);
    const wing = mesh(new THREE.BoxGeometry(0.06, 0.32, 0.22), red, 0.2 * s, 0.25, -0.02); wing.rotation.z = 0.2 * s; g.add(wing);
  }
  const tail = mesh(new THREE.BoxGeometry(0.12, 0.4, 0.04), mat(0x2f6fdf), 0, 0.02, -0.18); tail.rotation.x = 0.6; g.add(tail);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

export function makeCat() {
  const g = new THREE.Group();
  const orange = mat(0xf39c12);
  g.add(mesh(new THREE.SphereGeometry(0.3, 14, 10), orange, 0, 0.2, 0));
  g.children[0].scale.set(1, 0.6, 1.4);
  g.add(mesh(new THREE.SphereGeometry(0.18, 14, 10), orange, 0, 0.25, 0.36));
  for (const s of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.06, 0.12, 4), orange, 0.1 * s, 0.42, 0.36); g.add(ear); }
  const tail = mesh(new THREE.TorusGeometry(0.25, 0.05, 6, 14, Math.PI), orange, 0.15, 0.15, -0.3); tail.rotation.x = Math.PI / 2; g.add(tail);
  return g;
}
