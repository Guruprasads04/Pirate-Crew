// Pirate Crew — client: 3D ship, crew, networking, HUD, story.
import * as THREE from 'three';
import { makeCharacter, animateCharacter, nameSprite, makeParrot, makeCat, mat } from './characters.js';

const $ = id => document.getElementById(id);
const ROLE_INFO = {
  captain: { icon: '🎩', name: 'Captain', desc: 'Steers at the helm, confirms headings & makes the final accusation.', max: 1 },
  navigator: { icon: '🧭', name: 'Navigator', desc: 'Solves star-chart riddles to find the safe route.', max: 1 },
  builder: { icon: '🔨', name: 'Builder', desc: 'Patches leaks 4× faster. Keeps the ship afloat.', max: 2 },
  soldier: { icon: '⚔️', name: 'Soldier', desc: 'Fires cannons fast & true. Fights sea monsters.', max: 8 },
};
const COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#e67e22', '#1abc9c', '#fd79a8'];
const STATIONS = {
  helm: { x: 0, z: 8.6, r: 0.6 }, map: { x: 2.6, z: 5.6, r: 0.85 }, board: { x: -2.6, z: 5.6, r: 0.6 },
  c0: { x: -3.5, z: -4.5, r: 0.5 }, c1: { x: -3.5, z: 1.5, r: 0.5 }, c2: { x: 3.5, z: -4.5, r: 0.5 }, c3: { x: 3.5, z: 1.5, r: 0.5 },
};
const MASTS = [{ x: 0, z: -5.5, r: 0.4 }, { x: 0, z: 0.5, r: 0.45 }];
const halfWidth = z => (z >= 2 ? 3.4 : 3.4 * Math.sqrt(Math.max(0, (z + 11) / 13)));

// ---------------------------------------------------------------- state
let myId = null, myColor = COLORS[0], S = null; // S = latest server state
const me = { x: 0, z: 2, y: 0, vy: 0, ry: Math.PI, placed: false, moving: false };
const players = new Map(); // id -> {mesh, role, color, name, tx, tz, try, moving, act}
let phase = 'lobby';

// ---------------------------------------------------------------- three setup
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7fd3ff);
scene.fog = new THREE.Fog(0xbfe9ff, 40, 160);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
const hemi = new THREE.HemisphereLight(0xffffff, 0x2a6f8f, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d0, 2.0);
sun.position.set(12, 25, 8); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
scene.add(sun);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- weather
const WEATHER = {
  calm: { sky: 0x7fd3ff, fog: 0xbfe9ff, near: 40, far: 160, sea: 0x1fa3c9, light: 1, waves: 1 },
  storm: { sky: 0x36404e, fog: 0x4a5566, near: 15, far: 85, sea: 0x24576a, light: 0.4, waves: 2.4 },
  fog: { sky: 0x7d9a8c, fog: 0x9fbfad, near: 2, far: 32, sea: 0x3d7f74, light: 0.6, waves: 0.8 },
  night: { sky: 0x0b1633, fog: 0x0b1633, near: 30, far: 120, sea: 0x123a5a, light: 0.3, waves: 1 },
};
const W = { sky: new THREE.Color(0x7fd3ff), fog: new THREE.Color(0xbfe9ff), sea: new THREE.Color(0x1fa3c9), near: 40, far: 160, light: 1, waves: 1 };
let weather = 'calm';

// ---------------------------------------------------------------- ocean
const OCEAN_SEG = 90;
const oceanGeo = new THREE.PlaneGeometry(320, 320, OCEAN_SEG, OCEAN_SEG); oceanGeo.rotateX(-Math.PI / 2);
const oceanMat = new THREE.MeshStandardMaterial({ color: 0x1fa3c9, roughness: 0.25, metalness: 0.15, flatShading: true });
const ocean = new THREE.Mesh(oceanGeo, oceanMat); ocean.receiveShadow = true; scene.add(ocean);
let travel = 0;
function waveH(x, z, t) {
  const a = W.waves;
  return a * (0.32 * Math.sin(0.22 * x + t * 1.1) + 0.26 * Math.sin(0.17 * (z + travel) + t * 1.5) + 0.1 * Math.sin(0.55 * (x + z + travel) + t * 2.3));
}
function updateOcean(t) {
  const p = oceanGeo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, waveH(p.getX(i), p.getZ(i), t));
  p.needsUpdate = true; oceanGeo.computeVertexNormals();
}

// ---------------------------------------------------------------- textures
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
const deckTex = canvasTex(256, 256, (g, w, h) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#c48a4e' : '#b97e44'; g.fillRect(i * 32, 0, 32, h); }
  g.strokeStyle = '#7a4c22'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); }
  g.fillStyle = '#5a3416'; for (let i = 0; i < 8; i++) { g.fillRect(i * 32 + 4, (i * 97) % 256, 3, 3); g.fillRect(i * 32 + 25, (i * 53 + 120) % 256, 3, 3); }
}, 0.28);
const flagTex = canvasTex(128, 80, (g) => {
  g.fillStyle = '#111'; g.fillRect(0, 0, 128, 80);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 32, 16, 0, 7); g.fill(); g.fillRect(56, 40, 16, 12);
  g.fillStyle = '#111'; g.beginPath(); g.arc(58, 32, 4, 0, 7); g.arc(70, 32, 4, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(34, 52); g.lineTo(94, 72); g.moveTo(94, 52); g.lineTo(34, 72); g.stroke();
});
const mapTex = canvasTex(256, 160, (g) => {
  g.fillStyle = '#e9d29a'; g.fillRect(0, 0, 256, 160);
  g.fillStyle = '#7cb36b'; g.beginPath(); g.ellipse(60, 50, 30, 18, 0.4, 0, 7); g.ellipse(200, 110, 34, 22, -0.3, 0, 7); g.fill();
  g.strokeStyle = '#b0302a'; g.lineWidth = 4; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(60, 60); g.bezierCurveTo(120, 140, 150, 20, 196, 104); g.stroke();
  g.setLineDash([]); g.lineWidth = 6; g.beginPath(); g.moveTo(188, 96); g.lineTo(204, 112); g.moveTo(204, 96); g.lineTo(188, 112); g.stroke();
  g.strokeStyle = '#6b3f1d'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 154);
});
const boardTex = canvasTex(256, 200, (g) => {
  g.fillStyle = '#a0703c'; g.fillRect(0, 0, 256, 200);
  const notes = [[20, 20, '#fff4d6'], [140, 26, '#ffe08a'], [30, 110, '#d6f0ff'], [150, 112, '#ffd6e0']];
  notes.forEach(([x, y, c], i) => { g.save(); g.translate(x + 45, y + 35); g.rotate((i - 1.5) * 0.08); g.fillStyle = c; g.fillRect(-45, -35, 90, 70); g.fillStyle = '#e74c3c'; g.beginPath(); g.arc(0, -28, 6, 0, 7); g.fill(); g.fillStyle = '#333'; for (let l = 0; l < 4; l++) g.fillRect(-32, -12 + l * 12, 64 - l * 8, 4); g.restore(); });
  g.strokeStyle = '#e74c3c'; g.lineWidth = 3; g.beginPath(); g.moveTo(65, 30); g.lineTo(185, 36); g.lineTo(195, 122); g.lineTo(75, 120); g.stroke();
  g.fillStyle = '#2b1a0e'; g.font = 'bold 26px Lilita One, sans-serif'; g.fillText('WHO DUNNIT?', 50, 196);
});
const crateTex = canvasTex(64, 64, (g) => {
  g.fillStyle = '#c8954f'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#7a4c22'; g.lineWidth = 6; g.strokeRect(3, 3, 58, 58);
  g.beginPath(); g.moveTo(6, 6); g.lineTo(58, 58); g.stroke();
});

// ---------------------------------------------------------------- ship
function hullShape(s = 1) {
  const sh = new THREE.Shape();
  sh.moveTo(-3.8 * s, -9.5 * s); sh.lineTo(3.8 * s, -9.5 * s); sh.lineTo(4.0 * s, -2 * s);
  sh.quadraticCurveTo(4.0 * s, 6 * s, 0, 11.5 * s); sh.quadraticCurveTo(-4.0 * s, 6 * s, -4.0 * s, -2 * s);
  sh.lineTo(-3.8 * s, -9.5 * s);
  return sh;
}
function extrude(shape, depth, y) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 });
  g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g;
}
const m = (geo, material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const ship = new THREE.Group(); scene.add(ship);
const deckMat = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.8 });
const hullMat = mat(0x7a4a22, { roughness: 0.7 });
ship.add(m(extrude(hullShape(1), 1.7, -1.7), [deckMat, hullMat]));
ship.add(m(extrude(hullShape(1.012), 0.28, -1.1), mat(0xc0392b)));
ship.add(m(extrude(hullShape(1.012), 0.12, -0.25), mat(0xffc93c, { metalness: 0.4 })));
{ // rail ring
  const outer = hullShape(1); const inner = hullShape(0.93);
  outer.holes.push(new THREE.Path(inner.getPoints(24).reverse()));
  ship.add(m(extrude(outer, 0.55, 0), mat(0x8a5a2b)));
}
// masts + sails
const sailMat = new THREE.MeshStandardMaterial({ color: 0xfff4d6, side: THREE.DoubleSide, roughness: 0.9 });
function sail(w, h) {
  const g = new THREE.PlaneGeometry(w, h, 12, 8); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2); p.setZ(i, -0.7 * (1 - u * u) * (1 - 0.3 * v * v)); }
  g.computeVertexNormals(); return m(g, sailMat);
}
const sails = [];
MASTS.forEach((ms, i) => {
  const h = i === 1 ? 11 : 9;
  ship.add(m(new THREE.CylinderGeometry(0.2, 0.28, h, 12), mat(0x6b3f1d), ms.x, h / 2, ms.z));
  for (const [yy, w] of [[h * 0.45, 6], [h * 0.8, 4.4]]) {
    const yard = m(new THREE.CylinderGeometry(0.1, 0.1, w + 0.4, 8), mat(0x6b3f1d), 0, yy + (w > 5 ? 1.5 : 1.1), ms.z); yard.rotation.z = Math.PI / 2; ship.add(yard);
    const s = sail(w, w > 5 ? 3.2 : 2.4); s.position.set(0, yy, ms.z - 0.15); ship.add(s); sails.push(s);
  }
  if (i === 1) { // crow's nest + flag
    ship.add(m(new THREE.CylinderGeometry(0.7, 0.55, 0.5, 14, 1, true), mat(0x8a5a2b, { side: THREE.DoubleSide }), 0, h - 1.4, ms.z));
  }
});
const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1, 8, 1), new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide }));
flag.position.set(0, 11.6, 0.5 + 0.8); flag.rotation.y = Math.PI / 2; ship.add(flag);
flag.position.set(0.8, 11.5, 0.5); flag.rotation.y = 0;
// helm
const helm = new THREE.Group(); helm.position.set(0, 0, 8.6); ship.add(helm);
helm.add(m(new THREE.BoxGeometry(0.35, 1.3, 0.35), mat(0x6b3f1d), 0, 0.65, 0));
const wheel = new THREE.Group(); wheel.position.set(0, 1.35, -0.25); helm.add(wheel);
wheel.add(m(new THREE.TorusGeometry(0.55, 0.06, 8, 24), mat(0x8a5a2b)));
for (let i = 0; i < 8; i++) { const sp = m(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 6), mat(0x8a5a2b)); sp.rotation.z = (i / 8) * Math.PI; wheel.add(sp); }
wheel.add(m(new THREE.CylinderGeometry(0.12, 0.12, 0.15, 12), mat(0xffc93c, { metalness: 0.5 })).rotateX(Math.PI / 2));
// map table
const mapTable = new THREE.Group(); mapTable.position.set(2.6, 0, 5.6); ship.add(mapTable);
mapTable.add(m(new THREE.BoxGeometry(1.4, 0.1, 1.0), mat(0x8a5a2b), 0, 1.0, 0));
for (const [a, b] of [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]]) mapTable.add(m(new THREE.BoxGeometry(0.1, 1, 0.1), mat(0x6b3f1d), a, 0.5, b));
const mapTop = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9), new THREE.MeshStandardMaterial({ map: mapTex })); mapTop.rotation.x = -Math.PI / 2; mapTop.position.y = 1.06; mapTable.add(mapTop);
// mystery board
const board = new THREE.Group(); board.position.set(-2.6, 0, 5.6); board.rotation.y = Math.PI / 2; ship.add(board);
for (const s of [-0.7, 0.7]) board.add(m(new THREE.BoxGeometry(0.1, 2.2, 0.1), mat(0x6b3f1d), s, 1.1, 0));
const boardFace = m(new THREE.PlaneGeometry(1.5, 1.15), new THREE.MeshStandardMaterial({ map: boardTex })); boardFace.position.set(0, 1.5, 0.06); board.add(boardFace);
// cannons
const cannonMeshes = {};
for (const id of ['c0', 'c1', 'c2', 'c3']) {
  const st = STATIONS[id], side = Math.sign(st.x);
  const g = new THREE.Group(); g.position.set(st.x - side * 0.3, 0, st.z); ship.add(g);
  g.add(m(new THREE.BoxGeometry(0.9, 0.35, 0.7), mat(0x6b3f1d), 0, 0.3, 0));
  for (const w of [-0.3, 0.3]) for (const q of [-0.36, 0.36]) { const wh = m(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), mat(0x3a2410), w, 0.16, q); wh.rotation.x = Math.PI / 2; g.add(wh); }
  const barrel = m(new THREE.CylinderGeometry(0.16, 0.22, 1.3, 14), mat(0x22252b, { metalness: 0.6, roughness: 0.35 }), side * 0.45, 0.62, 0);
  barrel.rotation.z = Math.PI / 2 * -side; g.add(barrel);
  cannonMeshes[id] = { g, barrel, side };
}
// deco barrels
for (const [x, z] of [[-2.4, 3.6], [-2.0, 3.3], [2.4, -1.8]]) {
  const b = m(new THREE.CylinderGeometry(0.35, 0.3, 0.8, 12), mat(0x9a6a35), x, 0.4, z); ship.add(b);
  ship.add(m(new THREE.TorusGeometry(0.34, 0.03, 6, 16), mat(0x444444), x, 0.55, z).rotateX(Math.PI / 2));
}
// lanterns (visible at night)
const lanterns = [];
for (const [x, z] of [[0, 9.2], [-3.4, -1], [3.4, -1], [0, -9.5]]) {
  const l = new THREE.PointLight(0xffb347, 0, 9); l.position.set(x, 1.6, z); ship.add(l); lanterns.push(l);
  ship.add(m(new THREE.BoxGeometry(0.22, 0.32, 0.22), mat(0xffcc66, { emissive: 0xff9900, emissiveIntensity: 0.6 }), x, 1.6, z));
}
// water flooding the deck
const floodMat = new THREE.MeshStandardMaterial({ color: 0x3ab0e0, transparent: true, opacity: 0.55, roughness: 0.1 });
const floodGeo = new THREE.ShapeGeometry(hullShape(0.92)); floodGeo.rotateX(-Math.PI / 2);
const flood = new THREE.Mesh(floodGeo, floodMat); flood.visible = false; ship.add(flood);

const tagAt = (s, y) => { s.position.y = y; return s; };
// NPCs (the suspects)
const npcs = {};
{
  const sam = makeCharacter('#ffffff', 'cook', { pegLeg: true }); sam.position.set(-2.2, 0, -7.2); sam.rotation.y = 0.6; ship.add(sam);
  sam.add(tagAt(nameSprite('🍳 Salty Sam', '#ffe08a'), 2.75));
  const grim = makeCharacter('#7f8c8d', 'grumpy'); grim.position.set(2.0, 0, -7.0); grim.rotation.y = -0.6; ship.add(grim);
  grim.add(tagAt(nameSprite('💍 Grimsby', '#ffe08a'), 2.45));
  const polly = makeParrot(); polly.position.set(0, 2.05, 8.6); polly.rotation.y = Math.PI; ship.add(polly);
  polly.add(tagAt(nameSprite('🦜 Polly', '#ffe08a'), 1.0));
  const cat = makeCat(); cat.position.set(-1.3, 0, 7.6); cat.rotation.y = 2.4; ship.add(cat);
  cat.add(tagAt(nameSprite('🐈 Mr Whiskers', '#ffe08a'), 0.9));
  Object.assign(npcs, { sam, grim, polly, cat });
}

// objective markers (bouncing "!" above things to do)
function markerSprite(txt = '!') {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#ffcc33'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.strokeStyle = '#6b3f1d'; g.lineWidth = 5; g.stroke();
  g.fillStyle = '#6b3f1d'; g.font = 'bold 40px Lilita One, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 32, 35);
  const t = new THREE.CanvasTexture(c); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); s.scale.set(0.6, 0.6, 1); s.renderOrder = 11; return s;
}
const stationMarkers = {};
for (const [id, st] of Object.entries(STATIONS)) { const s = markerSprite(id.startsWith('c') ? '💥' : '!'); s.position.set(st.x, 2.7, st.z); s.visible = false; ship.add(s); stationMarkers[id] = s; }

// ---------------------------------------------------------------- items & leaks
const itemMeshes = new Map(), leakMeshes = new Map();
function makeItem(it) {
  const g = new THREE.Group();
  if (it.kind === 'crate') g.add(m(new THREE.BoxGeometry(0.7, 0.7, 0.7), new THREE.MeshStandardMaterial({ map: crateTex }), 0, 0.35, 0));
  else if (it.kind === 'chest') {
    g.add(m(new THREE.BoxGeometry(1.0, 0.6, 0.7), mat(0x8a5a2b), 0, 0.3, 0));
    const lid = m(new THREE.CylinderGeometry(0.35, 0.35, 1.0, 12, 1, false, 0, Math.PI), mat(0x8a5a2b), 0, 0.6, 0); lid.rotation.z = Math.PI / 2; g.add(lid);
    g.add(m(new THREE.BoxGeometry(1.04, 0.1, 0.74), mat(0xffc93c, { metalness: 0.7, emissive: 0x553300 }), 0, 0.55, 0));
  } else { // clue: glowing scroll in a bottle
    g.add(m(new THREE.CylinderGeometry(0.16, 0.16, 0.6, 12), mat(0x9be7ff, { transparent: true, opacity: 0.6, emissive: 0x2288aa }), 0, 0.5, 0).rotateZ(Math.PI / 2));
    g.add(m(new THREE.CylinderGeometry(0.1, 0.1, 0.45, 10), mat(0xfff4d6, { emissive: 0x665522 }), 0, 0.5, 0).rotateZ(Math.PI / 2));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffee88, transparent: true, opacity: 0.5, depthWrite: false })); glow.scale.set(1.4, 1.4, 1); glow.position.y = 0.5; g.add(glow);
  }
  const mk = markerSprite(it.kind === 'clue' ? '?' : '!'); mk.position.y = 1.6; g.add(mk);
  g.position.set(it.x, 0, it.z); g.userData.kind = it.kind; ship.add(g); return g;
}
function makeLeak(l) {
  const g = new THREE.Group(); g.position.set(l.x, 0.02, l.z);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), new THREE.MeshBasicMaterial({ color: 0x1a0d04 })); hole.rotation.x = -Math.PI / 2; g.add(hole);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.25, 1.2, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0x5ed1f5, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
  spout.position.y = 0.6; g.add(spout);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 32, 1, 0, 0.001), new THREE.MeshBasicMaterial({ color: 0x2ecc71, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring);
  const mk = markerSprite('🔨'); mk.position.y = 1.8; g.add(mk);
  g.userData = { spout, ring, p: -1 }; ship.add(g); return g;
}
function syncList(list, map, make, update) {
  const seen = new Set();
  for (const it of list) { seen.add(it.id); let o = map.get(it.id); if (!o) { o = make(it); map.set(it.id, o); } update && update(o, it); }
  for (const [id, o] of map) if (!seen.has(id)) { ship.remove(o); map.delete(id); if (o.userData.kind) burst(ship.localToWorld(o.position.clone().setY(0.6)), 0xffee88, 14); }
}

// ---------------------------------------------------------------- enemies
let enemyVis = null;
function makeEnemy(kind) {
  const g = new THREE.Group(); const mats = [];
  const em = (c, o = {}) => { const x = new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o }); mats.push(x); return x; };
  if (kind === 'kraken') {
    g.userData.tentacles = [];
    for (const [x, z] of [[-8, -6], [8.5, -3], [-8.5, 3], [8, 5], [-7, -10], [7, 9]]) {
      const root = new THREE.Group(); root.position.set(x, -0.5, z); g.add(root);
      let parent = root; const segs = [];
      for (let i = 0; i < 9; i++) {
        const r = 0.62 - i * 0.055;
        const seg = new THREE.Group(); seg.position.y = i ? 0.75 : 0; parent.add(seg);
        seg.add(m(new THREE.SphereGeometry(r, 12, 10), em(0x8e44ad)));
        if (i % 2) seg.add(m(new THREE.SphereGeometry(r * 0.35, 8, 6), em(0xff9ff3), Math.sign(-x) * r * 0.8, 0, 0));
        segs.push(seg); parent = seg;
      }
      g.userData.tentacles.push({ root, segs, ph: Math.random() * 6, side: Math.sign(x) });
    }
  } else if (kind === 'ghost') {
    const gm = em(0x7dffb2, { transparent: true, opacity: 0.55, emissive: 0x1f8f5a, emissiveIntensity: 0.8 });
    g.add(m(extrude(hullShape(0.8), 1.4, -1.0), gm));
    for (const z of [-4, 1]) {
      g.add(m(new THREE.CylinderGeometry(0.15, 0.2, 8, 8), gm, 0, 4, z));
      const s = m(new THREE.PlaneGeometry(4.5, 3, 6, 4), em(0xb8ffd9, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, emissive: 0x2a8f5a }), 0, 4.5, z); g.add(s);
    }
    g.position.set(-18, 0, -2); g.rotation.y = 0.2;
    g.userData.glow = new THREE.PointLight(0x55ffaa, 30, 30); g.userData.glow.position.y = 3; g.add(g.userData.glow);
  } else if (kind === 'witch') {
    g.add(m(new THREE.ConeGeometry(2.4, 6, 16), em(0x5b2c83), 0, 3, 0));
    g.add(m(new THREE.CylinderGeometry(1.1, 1.1, 1.5, 20), em(0x6ee07a), 0, 6.6, 0));
    g.add(m(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14), em(0x6ee07a), 0, 7.5, 0));
    g.add(m(new THREE.CylinderGeometry(2.0, 2.0, 0.15, 20), em(0x1d1d24), 0, 7.4, 0));
    const hat = m(new THREE.ConeGeometry(1.1, 2.6, 16), em(0x1d1d24), 0, 8.8, 0); hat.rotation.z = 0.25; g.add(hat);
    for (const s of [-1, 1]) g.add(m(new THREE.SphereGeometry(0.2, 10, 8), em(0xff2244, { emissive: 0xff0022, emissiveIntensity: 2 }), 0.4 * s, 6.8, 1.0));
    const staff = m(new THREE.CylinderGeometry(0.1, 0.1, 6, 8), em(0x3a2410), 2.4, 4.5, 0.5); staff.rotation.z = -0.2; g.add(staff);
    g.add(m(new THREE.SphereGeometry(0.5, 14, 12), em(0x55ffee, { emissive: 0x22ffdd, emissiveIntensity: 2 }), 3.0, 7.6, 0.5));
    g.userData.glow = new THREE.PointLight(0x55ffee, 60, 40); g.userData.glow.position.set(3, 7.6, 0.5); g.add(g.userData.glow);
    g.position.set(0, -10, -27);
  }
  g.userData.kind = kind; g.userData.mats = mats; g.userData.rise = 0; g.userData.dying = false; g.userData.flash = 0;
  ship.add(g); return g;
}
function enemyTarget() {
  if (!enemyVis) return null;
  const k = enemyVis.userData.kind;
  if (k === 'kraken') { const t = enemyVis.userData.tentacles[Math.floor(Math.random() * enemyVis.userData.tentacles.length)]; return t.segs[4].getWorldPosition(new THREE.Vector3()); }
  if (k === 'ghost') return enemyVis.localToWorld(new THREE.Vector3(0, 1.5, 0));
  return enemyVis.localToWorld(new THREE.Vector3(0, 5, 0));
}

// ---------------------------------------------------------------- particles & fx
const parts = [];
const partGeo = new THREE.SphereGeometry(1, 6, 5);
function burst(pos, color, n = 20, speed = 4, size = 0.15, gravity = 9) {
  for (let i = 0; i < n; i++) {
    const p = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color, transparent: true }));
    p.position.copy(pos); p.scale.setScalar(size * (0.6 + Math.random()));
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.3, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.5 + Math.random()));
    scene.add(p); parts.push({ p, v, life: 0.8 + Math.random() * 0.6, g: gravity });
  }
}
const balls = [];
function fireCannon(stationId, hit) {
  const cm = cannonMeshes[stationId]; if (!cm) return;
  const muzzle = cm.g.localToWorld(new THREE.Vector3(cm.side * 1.2, 0.62, 0));
  burst(muzzle, 0xdddddd, 14, 2.5, 0.3, -1); burst(muzzle, 0xffaa33, 8, 4, 0.15, 0);
  cm.barrel.position.x = cm.side * 0.2; // recoil
  let target = enemyTarget() || cm.g.localToWorld(new THREE.Vector3(cm.side * 15, 0, 0));
  if (!hit) target = target.clone().add(new THREE.Vector3((Math.random() - 0.5) * 8, -target.y, (Math.random() - 0.5) * 8));
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat(0x111111)); b.position.copy(muzzle); scene.add(b);
  balls.push({ b, from: muzzle, to: target, t: 0, hit });
  sfx.boom(); shake(0.15);
}
let shakeAmt = 0;
function shake(a) { shakeAmt = Math.max(shakeAmt, a); }
function flashScreen(color, ms = 250) { const f = $('flash'); f.style.background = color; f.style.opacity = 0.55; setTimeout(() => (f.style.opacity = 0), ms); }
// rain
const RAIN = 1800;
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(RAIN * 3).map((_, i) => (i % 3 === 1 ? Math.random() * 25 : (Math.random() - 0.5) * 50)), 3));
const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xbfd8ff, size: 0.12, transparent: true, opacity: 0.7 })); rain.visible = false; scene.add(rain);
// stars
const starGeo = new THREE.BufferGeometry(); const sp = [];
for (let i = 0; i < 700; i++) { const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y) + 0.05; v.multiplyScalar(180); sp.push(v.x, v.y, v.z); }
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.8, fog: false, transparent: true, opacity: 0 })); scene.add(stars);

// ---------------------------------------------------------------- audio (tiny synth)
let AC = null;
const sfx = {
  init() { if (!AC) try { AC = new AudioContext(); } catch { } },
  noise(dur, freq, type = 'lowpass', vol = 0.5) {
    if (!AC) return; const n = AC.createBufferSource(); const buf = AC.createBuffer(1, AC.sampleRate * dur, AC.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    n.buffer = buf; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = AC.createGain(); g.gain.value = vol;
    n.connect(f).connect(g).connect(AC.destination); n.start();
  },
  tone(freq, dur, type = 'sine', vol = 0.15, slide = 0, delay = 0) {
    if (!AC) return; const o = AC.createOscillator(); const g = AC.createGain(); const t = AC.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur);
  },
  boom() { this.noise(0.8, 300, 'lowpass', 0.9); },
  splash() { this.noise(0.5, 1800, 'highpass', 0.25); },
  hammer() { this.tone(880, 0.06, 'square', 0.06); },
  crash() { this.noise(0.9, 600, 'lowpass', 0.8); this.tone(90, 0.5, 'sawtooth', 0.15, 0.5); },
  good() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.12, 0, i * 0.09)); },
  bad() { this.tone(220, 0.4, 'sawtooth', 0.1, 0.6); },
  squawk() { this.tone(1400, 0.18, 'sawtooth', 0.07, 0.6); this.tone(1700, 0.15, 'sawtooth', 0.06, 0.5, 0.15); },
  thunder() { this.noise(2.2, 200, 'lowpass', 0.7); },
};

// ---------------------------------------------------------------- networking
const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
const net = msg => ws.readyState === 1 && ws.send(JSON.stringify(msg));
ws.onclose = () => toast('Lost connection to the server. Refresh to rejoin.', 'bad');
ws.onmessage = ev => {
  const msg = JSON.parse(ev.data);
  switch (msg.t) {
    case 'hello': myId = msg.id; break;
    case 'joined': $('lobby-start').classList.add('hidden'); $('lobby-room').classList.remove('hidden'); $('room-code').textContent = msg.code; history.replaceState(null, '', '#' + msg.code); break;
    case 'error': $('lobby-err').textContent = msg.text; break;
    case 'state': onState(msg); break;
    case 'pos': onPos(msg.p); break;
    case 'toast': toast(msg.text, msg.kind); if (msg.kind === 'good') sfx.good(); break;
    case 'chat': chat(msg.from, msg.text, msg.color); break;
    case 'story': queueStory(msg.lines); break;
    case 'chapter': showCard(msg.title); break;
    case 'clue': sfx.good(); showModal('clue', `<h3>🔎 Clue found: ${esc(msg.title)}</h3><p>${esc(msg.text)}</p><p class="hint">Found by ${esc(msg.finder)} · pinned to the Mystery Board</p><button class="btn" data-close>Got it</button>`); break;
    case 'riddle': openRiddle(msg.riddle); break;
    case 'board': openBoard(msg.canAccuse); break;
    case 'verdict': {
      const s = msg.suspect;
      showModal('verdict', `<h3>⚖️ The Captain's Call: ${s.emoji} ${esc(s.name)}!</h3><p>${msg.correct
        ? 'Polly freezes. Her eyes flash green... "SQUAWK! You got me!" The curse cracks like an old barrel!'
        : `${esc(s.name)} gasps: "ME?!" ...but somewhere above, a parrot cackles in the Captain's voice.`}</p><button class="btn" data-close>Continue</button>`);
      msg.correct ? sfx.good() : sfx.bad(); sfx.squawk(); break;
    }
    case 'fx': onFx(msg); break;
  }
};
function onPos(list) {
  for (const [id, x, z, ry, moving, act] of list) {
    const p = players.get(id); if (!p) continue;
    if (id === myId) { if (!me.placed) { me.x = x; me.z = z; me.placed = true; } p.act = act; continue; }
    Object.assign(p, { tx: x, tz: z, try: ry, moving: !!moving, act: !!act });
    if (p.tx0 === undefined) { p.mesh.position.set(x, 0, z); p.tx0 = 1; }
  }
}
function onFx(msg) {
  if (msg.fx === 'cannon') fireCannon(msg.station, msg.hit);
  if (msg.fx === 'hit') {
    shake(0.6); flashScreen('#ff3b30'); sfx.crash();
    const side = Math.random() < 0.5 ? -1 : 1;
    burst(ship.localToWorld(new THREE.Vector3(side * 3.8, 0.4, (Math.random() - 0.5) * 12)), 0x8a5a2b, 18, 6, 0.12);
    burst(ship.localToWorld(new THREE.Vector3(side * 4.5, 0, (Math.random() - 0.5) * 12)), 0xffffff, 25, 7, 0.18);
    if (enemyVis) enemyVis.userData.attack = 1;
  }
  if (msg.fx === 'leak') sfx.splash();
  if (msg.fx === 'enemyDown') { sfx.good(); flashScreen('#ffffff', 400); }
  if (msg.fx === 'turn') { wheel.userData.spin = 6; sfx.good(); }
}

// ---------------------------------------------------------------- state -> world/HUD
function onState(st) {
  const prevPhase = phase; S = st; phase = st.phase;
  // players
  const ids = new Set(st.players.map(p => p.id));
  for (const [id, p] of players) if (!ids.has(id)) { ship.remove(p.mesh); players.delete(id); }
  for (const info of st.players) {
    let p = players.get(info.id);
    if (!p || p.role !== info.role || p.color !== info.color) {
      const pos = p ? p.mesh.position.clone() : null; if (p) ship.remove(p.mesh);
      const mesh = makeCharacter(info.color, info.role);
      const tag = nameSprite(`${ROLE_INFO[info.role].icon} ${info.name}`, info.id === myId ? '#ffcc33' : '#ffffff'); tag.position.y = 2.6; mesh.add(tag);
      if (pos) mesh.position.copy(pos);
      ship.add(mesh);
      p = Object.assign(p || {}, { mesh, role: info.role, color: info.color, name: info.name });
      players.set(info.id, p);
    }
  }
  renderLobby(st);
  if (phase !== 'lobby' && prevPhase === 'lobby') { $('lobby').classList.add('hidden'); $('hud').classList.remove('hidden'); sfx.init(); }
  if (phase === 'lobby') { $('lobby').classList.remove('hidden'); $('hud').classList.add('hidden'); }
  // weather
  weather = st.weather || 'calm';
  // items/leaks
  syncList(st.items, itemMeshes, makeItem);
  syncList(st.leaks, leakMeshes, makeLeak, (o, l) => {
    if (o.userData.p !== l.p) { if (o.userData.p >= 0 && l.p > o.userData.p) sfx.hammer(); o.userData.p = l.p; o.userData.ring.geometry.dispose(); o.userData.ring.geometry = new THREE.RingGeometry(0.55, 0.68, 32, 1, 0, Math.max(0.001, l.p * Math.PI * 2)); }
  });
  // enemy
  const ek = st.enemy && st.enemy.hp > 0 ? st.enemy.kind : null;
  if (enemyVis && (!ek || enemyVis.userData.kind !== ek) && !enemyVis.userData.dying) enemyVis.userData.dying = true;
  if (ek && (!enemyVis || enemyVis.userData.dying)) { if (enemyVis) ship.remove(enemyVis); enemyVis = makeEnemy(ek); }
  if (enemyVis && st.enemy && enemyVis.userData.lastHp !== undefined && st.enemy.hp < enemyVis.userData.lastHp) enemyVis.userData.flash = 1;
  if (enemyVis && st.enemy) enemyVis.userData.lastHp = st.enemy.hp;
  updateHud(st);
  if (modalKind === 'board') openBoard(st.objectives.some(o => o.type === 'accuse' && !o.done), true);
  if (phase === 'ending' && prevPhase !== 'ending') showEnding(st);
}

function renderLobby(st) {
  const mine = st.players.find(p => p.id === myId);
  $('roles').innerHTML = Object.entries(ROLE_INFO).map(([k, r]) => {
    const n = st.players.filter(p => p.role === k).length;
    return `<button class="role ${mine && mine.role === k ? 'sel' : ''}" data-role="${k}"><span class="rc">${n}/${r.max}</span><div class="rt">${r.icon} ${r.name}</div><div class="rd">${r.desc}</div></button>`;
  }).join('');
  $('crew').innerHTML = st.players.map(p => `<li><span class="dot" style="background:${p.color}"></span>${esc(p.name)} — ${ROLE_INFO[p.role].icon} ${ROLE_INFO[p.role].name}${p.id === st.hostId ? ' 👑' : ''}${p.id === myId ? ' (you)' : ''}</li>`).join('');
  const host = st.hostId === myId;
  $('btn-start').classList.toggle('hidden', !host); $('wait-host').classList.toggle('hidden', host);
  if (mine) $('role-badge').innerHTML = `<b>${ROLE_INFO[mine.role].icon} ${ROLE_INFO[mine.role].name}</b><br>${ROLE_INFO[mine.role].desc}`;
}

function updateHud(st) {
  $('chapter-title').textContent = st.chapterTitle || '';
  $('objectives').innerHTML = st.objectives.map(o => `<li class="${o.done ? 'done' : ''}">${o.done ? '✅' : '⬜'} ${esc(o.label)}${o.need > 1 && !o.done ? ` (${o.have}/${o.need})` : ''}</li>`).join('');
  $('hull').style.width = Math.max(0, st.hull) + '%';
  $('water').style.width = st.water + '%';
  $('enemy-wrap').classList.toggle('hidden', !(st.enemy && st.enemy.hp > 0));
  if (st.enemy) { $('enemy-name').textContent = '👹 ' + st.enemy.name; $('enemy').style.width = (100 * st.enemy.hp / st.enemy.max) + '%'; }
  $('clue-count').textContent = st.clues.length;
  // station markers
  const my = st.players.find(p => p.id === myId); const role = my && my.role;
  const has = r => st.players.some(p => p.role === r);
  stationMarkers.map.visible = st.riddleActive && !st.helmPending && (role === 'navigator' || !has('navigator'));
  stationMarkers.helm.visible = st.helmPending && (role === 'captain' || !has('captain'));
  stationMarkers.board.visible = st.objectives.some(o => o.type === 'accuse' && !o.done);
  for (const c of ['c0', 'c1', 'c2', 'c3']) stationMarkers[c].visible = !!(st.enemy && st.enemy.hp > 0);
}

// ---------------------------------------------------------------- UI helpers
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function toast(text, kind = '') {
  const d = document.createElement('div'); d.className = 'toast ' + (kind || ''); d.textContent = text; $('toasts').prepend(d);
  setTimeout(() => d.remove(), 4500); while ($('toasts').children.length > 5) $('toasts').lastChild.remove();
}
function chat(from, text, color) {
  const d = document.createElement('div'); d.innerHTML = `<span style="color:${color}">${esc(from)}:</span> ${esc(text)}`; $('chat-log').append(d);
  while ($('chat-log').children.length > 8) $('chat-log').firstChild.remove();
}
function showCard(title) { const c = $('card'); c.textContent = title; c.classList.remove('hidden'); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; setTimeout(() => c.classList.add('hidden'), 3300); }
let modalKind = null;
function showModal(kind, html) {
  modalKind = kind; $('modal-box').innerHTML = html; $('modal').classList.remove('hidden');
  $('modal-box').querySelectorAll('[data-close]').forEach(b => (b.onclick = closeModal));
}
function closeModal() { modalKind = null; $('modal').classList.add('hidden'); }
function openRiddle(r) {
  showModal('riddle', `<h3>🧭 ${esc(r.title)}</h3><p>${esc(r.q)}</p><div class="choices">${r.options.map((o, i) => `<button class="btn alt" data-c="${i}">${esc(o)}</button>`).join('')}</div><button class="btn tiny" data-close>Close</button>`);
  $('modal-box').querySelectorAll('[data-c]').forEach(b => (b.onclick = () => { net({ t: 'answer', choice: +b.dataset.c }); closeModal(); }));
}
function openBoard(canAccuse, refresh) {
  if (refresh && modalKind !== 'board') return;
  const st = S; const my = st.players.find(p => p.id === myId);
  const tally = {}; Object.values(st.votes || {}).forEach(v => (tally[v] = (tally[v] || 0) + 1));
  const clues = st.clues.length ? st.clues.map(c => `<div class="clue-card"><b>${esc(c.title)}</b><br>${esc(c.text)}</div>`).join('') : '<div class="clue-card">No clues yet... keep sailing!</div>';
  const isCap = my && my.role === 'captain', capExists = st.players.some(p => p.role === 'captain');
  showModal('board', `<h3>🕵️ Mystery Board — Who is the traitor?</h3>
    <div class="clue-list">${clues}</div>
    <div class="suspects">${st.suspects.map(s => `<div class="suspect"><span class="em">${s.emoji}</span> <span class="nm">${esc(s.name)}</span> <span class="hint">${esc(s.title)}</span><div>${esc(s.alibi)}</div>
      <div class="votes">${tally[s.id] ? '🗳️ ' + tally[s.id] + ' suspect(s)' : ''}</div>
      ${canAccuse ? `<button class="btn ${isCap ? '' : 'alt'}" data-s="${s.id}">${isCap ? '⚖️ ACCUSE (final)' : capExists ? 'Suggest to Captain' : 'Vote'}</button>` : ''}</div>`).join('')}</div>
    ${canAccuse ? `<p class="hint">${capExists ? 'Crew members suggest — the Captain\'s accusation is final!' : 'No Captain aboard: majority vote decides once everyone has voted.'}</p>` : '<p class="hint">Accusations open in the final chapter.</p>'}
    <button class="btn tiny" data-close>Close</button>`);
  $('modal-box').querySelectorAll('[data-s]').forEach(b => (b.onclick = () => net({ t: 'vote', suspect: b.dataset.s })));
}
function showEnding(st) {
  const r = st.result; if (!r) return;
  const host = st.hostId === myId;
  const mins = Math.floor(r.time / 60), secs = r.time % 60;
  showModal('ending', `<h3>🏆 ${esc(r.ending.title)}</h3><p>${esc(r.ending.text)}</p>
    <div class="clue-card">⏱️ Voyage time: ${mins}m ${secs}s<br>⛵ Hull left: ${r.hull}%<br>💀 Shipwrecks: ${r.wrecks}<br>🕵️ Traitor caught: ${r.correct ? 'YES — Polly the Parrot!' : 'No (it was Polly the Parrot!)'}</div>
    ${host ? '<button class="btn big" id="again">⛵ Sail Again</button>' : '<p class="hint">The host can start a new voyage.</p>'}`);
  if (host) $('again').onclick = () => { closeModal(); net({ t: 'start' }); };
}
// story dialogue queue
const storyQ = []; let storyTimer = null, typing = null;
function queueStory(lines) { storyQ.push(...lines); if ($('story').classList.contains('hidden')) nextStory(); }
function nextStory() {
  clearTimeout(storyTimer); clearInterval(typing);
  const line = storyQ.shift();
  if (!line) return $('story').classList.add('hidden');
  $('story').classList.remove('hidden'); $('story-who').textContent = line.who; $('story-text').textContent = '';
  if (/Polly|voice like/.test(line.who)) sfx.squawk();
  let i = 0; typing = setInterval(() => { $('story-text').textContent = line.text.slice(0, ++i); if (i >= line.text.length) clearInterval(typing); }, 22);
  storyTimer = setTimeout(nextStory, 2500 + line.text.length * 45);
}
$('story').onclick = nextStory;

// ---------------------------------------------------------------- lobby wiring
$('colors').innerHTML = COLORS.map((c, i) => `<button style="background:${c}" data-c="${c}" class="${i ? '' : 'sel'}"></button>`).join('');
$('colors').onclick = e => { const c = e.target.dataset.c; if (!c) return; myColor = c; [...$('colors').children].forEach(b => b.classList.toggle('sel', b.dataset.c === c)); net({ t: 'look', color: c }); };
$('name').value = localStorage.getItem('pirateName') || '';
const nameVal = () => { const n = $('name').value.trim() || 'Pirate' + Math.floor(Math.random() * 99); try { localStorage.setItem('pirateName', n); } catch { } return n; };
$('btn-create').onclick = () => { sfx.init(); net({ t: 'create', name: nameVal(), color: myColor }); };
$('btn-join').onclick = () => { sfx.init(); net({ t: 'join', code: $('code').value, name: nameVal(), color: myColor }); };
$('code').value = location.hash.slice(1, 5);
$('roles').onclick = e => { const b = e.target.closest('[data-role]'); if (b) net({ t: 'role', role: b.dataset.role }); };
$('btn-start').onclick = () => net({ t: 'start' });
$('btn-copy').onclick = () => navigator.clipboard?.writeText($('room-code').textContent);

// ---------------------------------------------------------------- input
const keys = {};
let yaw = 0, pitch = 0.35, dragging = false, useTarget = null, holdTimer = null;
addEventListener('keydown', e => {
  if (document.activeElement === $('chat-in')) {
    if (e.key === 'Enter') { const t = $('chat-in').value.trim(); if (t) net({ t: 'chat', text: t }); $('chat-in').value = ''; $('chat-in').blur(); }
    if (e.key === 'Escape') $('chat-in').blur();
    return;
  }
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (e.key === 'Escape') closeModal();
  if (phase !== 'playing' && phase !== 'ending') return;
  if (e.key === 'Enter') { e.preventDefault(); $('chat-in').focus(); return; }
  if (!$('story').classList.contains('hidden') && e.code === 'Space') { nextStory(); e.preventDefault(); return; }
  keys[e.code] = true;
  if (e.code === 'Space' && me.y <= 0.001 && !modalKind) me.vy = 6.5;
  if (e.code === 'KeyE' && !e.repeat && !modalKind) {
    if (useTarget) net({ t: 'use', id: useTarget.id });
    clearInterval(holdTimer);
    holdTimer = setInterval(() => { if (useTarget && (useTarget.kind === 'leak' || useTarget.kind === 'cannon')) net({ t: 'use', id: useTarget.id }); }, 150);
  }
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyE') clearInterval(holdTimer); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; clearInterval(holdTimer); });
$('c').addEventListener('pointerdown', e => { dragging = true; $('c').setPointerCapture(e.pointerId); sfx.init(); });
$('c').addEventListener('pointerup', () => (dragging = false));
$('c').addEventListener('pointermove', e => { if (!dragging) return; yaw -= e.movementX * 0.006; pitch = Math.min(1.2, Math.max(0.05, pitch + e.movementY * 0.004)); });

function findUseTarget() {
  if (!S || phase !== 'playing') return null;
  let best = null, bd = 2.1;
  const consider = (id, kind, x, z) => { const d = Math.hypot(me.x - x, me.z - z); if (d < bd) { bd = d; best = { id, kind }; } };
  for (const it of S.items) consider(it.id, it.kind, it.x, it.z);
  for (const l of S.leaks) consider(l.id, 'leak', l.x, l.z);
  for (const [id, st] of Object.entries(STATIONS)) consider(id, id.startsWith('c') ? 'cannon' : id, st.x, st.z);
  return best;
}
function promptText(t) {
  const role = players.get(myId)?.role;
  switch (t.kind) {
    case 'crate': return 'Press <kbd>E</kbd> to load the crate 📦';
    case 'chest': return 'Press <kbd>E</kbd> to open the treasure chest! 💰';
    case 'clue': return 'Press <kbd>E</kbd> to read the clue 🔎';
    case 'leak': return `Hold <kbd>E</kbd> to patch the leak 🔨${role === 'builder' ? '' : ' <small>(Builders are 4× faster)</small>'}`;
    case 'cannon': return S.enemy && S.enemy.hp > 0 ? `Hold <kbd>E</kbd> to FIRE! 💥${role === 'soldier' ? '' : ' <small>(Soldiers reload faster)</small>'}` : 'Cannon — nothing to shoot... yet';
    case 'map': return S.riddleActive ? 'Press <kbd>E</kbd> to read the star chart 🧭' : 'Map table — calm waters ahead';
    case 'helm': return S.helmPending ? 'Press <kbd>E</kbd> to TURN THE WHEEL! ⎈' : 'Press <kbd>E</kbd> — ship\'s wheel';
    case 'board': return 'Press <kbd>E</kbd> — Mystery Board 🕵️ (clues & accusation)';
  }
}

// ---------------------------------------------------------------- local movement
const obstacles = [...MASTS, ...Object.values(STATIONS)];
function moveMe(dt) {
  let ix = 0, iz = 0;
  if (!modalKind) {
    if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1;
    if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
  }
  const len = Math.hypot(ix, iz); me.moving = len > 0;
  if (me.moving) {
    ix /= len; iz /= len;
    // camera-relative: forward = from camera to player
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const dx = (rx * ix - fx * iz), dz = (rz * ix - fz * iz);
    const speed = 4.6 * (S && S.water > 60 ? 0.7 : 1);
    me.x += dx * speed * dt; me.z += dz * speed * dt;
    me.ry = Math.atan2(dx, dz);
  }
  me.vy -= 18 * dt; me.y = Math.max(0, me.y + me.vy * dt); if (me.y === 0) me.vy = Math.max(0, me.vy);
  // collisions
  for (const o of obstacles) { const d = Math.hypot(me.x - o.x, me.z - o.z), min = (o.r || 0.5) + 0.3; if (d < min && d > 0.0001) { me.x = o.x + (me.x - o.x) / d * min; me.z = o.z + (me.z - o.z) / d * min; } }
  me.z = Math.max(-9.8, Math.min(9.0, me.z));
  const hw = halfWidth(me.z) - 0.35; me.x = Math.max(-hw, Math.min(hw, me.x));
}
setInterval(() => { if (phase === 'playing' || phase === 'ending') net({ t: 'pos', x: me.x, z: me.z, ry: me.ry, moving: me.moving }); }, 66);

// ---------------------------------------------------------------- main loop
const clock = new THREE.Clock(); let t = 0, lightning = 0;
const tmpV = new THREE.Vector3();
function lerpAngle(a, b, k) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; }
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, clock.getDelta()); t += dt;
  // weather blend
  const target = WEATHER[weather] || WEATHER.calm, k = 1 - Math.exp(-dt * 1.2);
  W.sky.lerp(tmpCol.set(target.sky), k); W.fog.lerp(tmpCol.set(target.fog), k); W.sea.lerp(tmpCol.set(target.sea), k);
  W.near += (target.near - W.near) * k; W.far += (target.far - W.far) * k; W.light += (target.light - W.light) * k; W.waves += (target.waves - W.waves) * k;
  scene.background.copy(W.sky); scene.fog.color.copy(W.fog); scene.fog.near = W.near; scene.fog.far = W.far; oceanMat.color.copy(W.sea);
  hemi.intensity = 1.1 * W.light; sun.intensity = 2.0 * W.light;
  rain.visible = weather === 'storm'; stars.material.opacity += ((weather === 'night' ? 1 : 0) - stars.material.opacity) * k;
  lanterns.forEach(l => (l.intensity = W.light < 0.7 ? 14 * (1 - W.light) : 0));
  if (weather === 'storm' && Math.random() < dt * 0.25) { lightning = 1; flashScreen('#ffffff', 120); setTimeout(() => sfx.thunder(), 300); }
  if (lightning > 0) { hemi.intensity += lightning * 3; lightning -= dt * 4; }

  const sailing = phase === 'playing' && !(S && S.enemy && S.enemy.hp > 0);
  travel += dt * (sailing ? 6 : 1.5);
  updateOcean(t);
  // ship bob & roll
  ship.position.y = 0.9 + waveH(0, 0, t) * 0.6;
  ship.rotation.z = Math.sin(t * 0.9) * 0.025 * W.waves;
  ship.rotation.x = (waveH(0, -8, t) - waveH(0, 8, t)) * 0.025;
  sails.forEach((s, i) => (s.scale.z = 1 + Math.sin(t * 2 + i) * 0.08 * W.waves));
  flag.rotation.y = Math.sin(t * 3) * 0.25;
  if (wheel.userData.spin) { wheel.rotation.z += wheel.userData.spin * dt; wheel.userData.spin = Math.max(0, wheel.userData.spin - dt * 3); }
  // NPC idle
  npcs.polly.position.y = 2.05 + Math.abs(Math.sin(t * 3)) * 0.06; npcs.polly.rotation.y = Math.PI + Math.sin(t * 0.7) * 0.6;
  if (Math.random() < dt * 0.03 && phase === 'playing') sfx.squawk();
  animateCharacter(npcs.sam, dt, false, Math.sin(t) > 0.7); animateCharacter(npcs.grim, dt, false, false);
  npcs.cat.scale.y = 1 + Math.sin(t * 2) * 0.04;

  // local + remote players
  if (phase === 'playing' || phase === 'ending') moveMe(dt);
  for (const [id, p] of players) {
    if (id === myId) {
      p.mesh.position.set(me.x, me.y, me.z); p.mesh.rotation.y = lerpAngle(p.mesh.rotation.y, me.ry, 1 - Math.exp(-dt * 14));
      animateCharacter(p.mesh, dt, me.moving && me.y === 0, keys.KeyE && useTarget && useTarget.kind === 'leak', me.y > 0.05);
    } else if (p.tx !== undefined) {
      const kk = 1 - Math.exp(-dt * 12);
      p.mesh.position.x += (p.tx - p.mesh.position.x) * kk; p.mesh.position.z += (p.tz - p.mesh.position.z) * kk;
      p.mesh.rotation.y = lerpAngle(p.mesh.rotation.y, p.try, kk);
      animateCharacter(p.mesh, dt, p.moving, p.act);
    }
  }
  // items & leaks anim
  for (const o of itemMeshes.values()) {
    if (o.userData.kind === 'clue') { o.position.y = 0.15 + Math.sin(t * 3) * 0.12; o.rotation.y += dt * 1.5; }
    o.children[o.children.length - 1].position.y = 1.6 + Math.sin(t * 4) * 0.1;
  }
  for (const o of leakMeshes.values()) { o.userData.spout.scale.set(1 + Math.sin(t * 20) * 0.1, 0.7 + Math.abs(Math.sin(t * 9)) * 0.5, 1); if (Math.random() < dt * 8) burst(o.localToWorld(new THREE.Vector3(0, 1.1, 0)), 0x9be7ff, 2, 2.5, 0.08); }
  for (const s of Object.values(stationMarkers)) s.position.y = 2.7 + Math.sin(t * 4) * 0.12;
  for (const cm of Object.values(cannonMeshes)) cm.barrel.position.x += (cm.side * 0.45 - cm.barrel.position.x) * (1 - Math.exp(-dt * 6));
  // flooding
  const wl = S ? S.water / 100 : 0; flood.visible = wl > 0.02; flood.position.y = 0.02 + wl * 0.45;

  // enemy
  if (enemyVis) {
    const u = enemyVis.userData;
    u.rise = Math.min(1, u.rise + dt * (u.dying ? -0.6 : 0.5)) ;
    if (u.dying) u.rise = Math.max(-0.01, u.rise);
    if (u.kind === 'kraken') {
      u.tentacles.forEach(tn => {
        tn.root.position.y = -9 + u.rise * 8.2;
        tn.segs.forEach((s, i) => { s.rotation.z = Math.sin(t * 1.6 + tn.ph + i * 0.5) * 0.2 * tn.side + (u.attack ? 0.25 * tn.side : 0); s.rotation.x = Math.cos(t * 1.2 + tn.ph + i * 0.4) * 0.12; });
      });
    } else if (u.kind === 'ghost') {
      enemyVis.position.y = -6 + u.rise * 6 + Math.sin(t * 1.3) * 0.3; enemyVis.rotation.z = Math.sin(t) * 0.05;
    } else if (u.kind === 'witch') {
      enemyVis.position.y = -10 + u.rise * 9 + Math.sin(t * 1.5) * 0.4; enemyVis.rotation.y = Math.sin(t * 0.6) * 0.3;
      if (u.glow) u.glow.intensity = 40 + Math.sin(t * 6) * 20;
    }
    if (u.attack) u.attack = Math.max(0, u.attack - dt * 2);
    u.flash = Math.max(0, u.flash - dt * 3);
    u.mats.forEach(mm => { if (!mm.userData.base) mm.userData.base = mm.emissive.clone(); mm.emissive.copy(mm.userData.base).lerp(tmpCol.set(0xffffff), u.flash * 0.8); });
    if (u.dying && u.rise <= 0) { ship.remove(enemyVis); enemyVis = null; }
  }
  // cannonballs
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i]; b.t += dt / 0.8;
    b.b.position.lerpVectors(b.from, b.to, b.t); b.b.position.y += Math.sin(Math.PI * b.t) * 4;
    if (b.t >= 1) {
      scene.remove(b.b); balls.splice(i, 1);
      if (b.hit) { burst(b.to, 0xff7b00, 26, 7, 0.25); burst(b.to, 0x333333, 12, 3, 0.35, -1); sfx.boom(); }
      else { burst(b.to, 0xffffff, 22, 6, 0.18); sfx.splash(); }
    }
  }
  // particles
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt; p.v.y -= p.g * dt; p.p.position.addScaledVector(p.v, dt); p.p.material.opacity = Math.min(1, p.life * 2);
    if (p.life <= 0) { scene.remove(p.p); p.p.material.dispose(); parts.splice(i, 1); }
  }
  // rain follows camera
  if (rain.visible) { const rp = rainGeo.attributes.position; for (let i = 0; i < RAIN; i++) { let y = rp.getY(i) - dt * 30; if (y < 0) y += 25; rp.setY(i, y); } rp.needsUpdate = true; rain.position.set(camera.position.x, 0, camera.position.z); }

  // interaction prompt
  useTarget = findUseTarget();
  if (useTarget && !modalKind) { $('prompt').innerHTML = promptText(useTarget); $('prompt').classList.remove('hidden'); } else $('prompt').classList.add('hidden');

  // camera
  if (phase === 'lobby') {
    const a = t * 0.12; camera.position.set(Math.sin(a) * 22, 9, Math.cos(a) * 22); camera.lookAt(0, 2, 0);
  } else {
    const d = 7.5;
    const camLocal = new THREE.Vector3(me.x + Math.sin(yaw) * Math.cos(pitch) * d, 1.6 + Math.sin(pitch) * d, me.z + Math.cos(yaw) * Math.cos(pitch) * d);
    // fade sails/masts out when the camera would be behind them
    const between = MASTS.some(ms => (ms.z - camLocal.z) * (ms.z - me.z) < 0 || Math.abs(camLocal.z - ms.z) < 1.6);
    const wantOp = between && camLocal.y > 2.2 ? 0.22 : 1;
    sailMat.transparent = true; sailMat.opacity += (wantOp - sailMat.opacity) * (1 - Math.exp(-dt * 8)); sailMat.depthWrite = sailMat.opacity > 0.9;
    const want = ship.localToWorld(camLocal);
    camera.position.lerp(want, 1 - Math.exp(-dt * 8));
    if (shakeAmt > 0) { camera.position.x += (Math.random() - 0.5) * shakeAmt; camera.position.y += (Math.random() - 0.5) * shakeAmt; shakeAmt = Math.max(0, shakeAmt - dt * 1.5); }
    camera.lookAt(ship.localToWorld(tmpV.set(me.x, 1.5 + me.y, me.z)));
  }
  renderer.render(scene, camera);
}
const tmpCol = new THREE.Color();
loop();
