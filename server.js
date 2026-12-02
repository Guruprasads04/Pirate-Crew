// Pirate Crew: The Curse of the Sunken Compass
// Multiplayer room server (static files + WebSocket game logic).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const STORY = require('./story');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const VENDOR = {
  '/vendor/three.module.js': path.join(__dirname, 'node_modules/three/build/three.module.js'),
};
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };

// ---------- static file server ----------
const server = http.createServer((req, res) => {
  let url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/') url = '/index.html';
  const file = VENDOR[url] || path.join(PUBLIC, path.normalize(url).replace(/^([\\/]\.\.)+/, ''));
  if (!file.startsWith(PUBLIC) && !VENDOR[url]) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

// ---------- constants ----------
const ROLES = { captain: 1, navigator: 1, builder: 2, soldier: 8 };
const MAX_PLAYERS = 8;
const DECK = { minX: -3.4, maxX: 3.4, minZ: -9, maxZ: 7.5 };
const STATIONS = {
  helm: { x: 0, z: 8.6 },
  map: { x: 2.6, z: 5.6 },
  board: { x: -2.6, z: 5.6 },
  c0: { x: -3.5, z: -4.5 }, c1: { x: -3.5, z: 1.5 },
  c2: { x: 3.5, z: -4.5 }, c3: { x: 3.5, z: 1.5 },
};
const USE_RANGE = 2.4;
// deck half-width at a given z (the bow tapers to a point at z = -11)
function halfWidth(z) { return z >= 2 ? 3.4 : 3.4 * Math.sqrt(Math.max(0, (z + 11) / 13)); }

const rooms = new Map();
let nextId = 1;

function makeCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let c;
  do { c = Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join(''); } while (rooms.has(c));
  return c;
}
const rand = (a, b) => a + Math.random() * (b - a);
function randomDeckSpot() {
  // stay on the (tapered) deck, away from masts, cannons and stern stations
  for (let tries = 0; tries < 40; tries++) {
    const z = rand(DECK.minZ + 0.6, 4);
    const hw = halfWidth(z) - 0.7;
    const s = { x: +rand(-hw, hw).toFixed(2), z: +z.toFixed(2) };
    const blocked = [{ x: 0, z: -5.5 }, { x: 0, z: 0.5 }, ...Object.values(STATIONS)].some(o => Math.hypot(o.x - s.x, o.z - s.z) < 1.3);
    if (!blocked) return s;
  }
  return { x: 0, z: -2.5 };
}
function send(ws, msg) { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); }
function broadcast(room, msg) { const s = JSON.stringify(msg); for (const p of room.players.values()) if (p.ws.readyState === 1) p.ws.send(s); }
function hasRole(room, role) { for (const p of room.players.values()) if (p.role === role) return true; return false; }

function log(room, text, kind = 'info') {
  room.log.push({ text, kind, t: Date.now() });
  if (room.log.length > 30) room.log.shift();
  broadcast(room, { t: 'toast', text, kind });
}

// ---------- room lifecycle ----------
function createRoom() {
  const room = {
    code: makeCode(), players: new Map(), hostId: null, phase: 'lobby',
    chapter: 0, step: 0, hull: 100, water: 0, weather: 'calm',
    objectives: [], leaks: [], items: [], enemy: null,
    riddle: null, helmPending: false, clues: [], votes: {}, accused: null,
    log: [], startedAt: 0, wrecks: 0, correct: null, cooldowns: {}, uid: 1,
  };
  rooms.set(room.code, room);
  return room;
}

function publicState(room) {
  return {
    t: 'state', code: room.code, phase: room.phase, hostId: room.hostId,
    chapter: room.chapter, step: room.step, chapterTitle: STORY.chapters[room.chapter]?.title,
    hull: Math.round(room.hull), water: Math.round(room.water), weather: room.weather,
    objectives: room.objectives.map(o => ({ type: o.type, label: o.label, done: o.done, have: o.have, need: o.need })),
    leaks: room.leaks.map(l => ({ id: l.id, x: l.x, z: l.z, p: l.p })),
    items: room.items.map(i => ({ id: i.id, kind: i.kind, x: i.x, z: i.z })),
    enemy: room.enemy && { kind: room.enemy.kind, name: room.enemy.name, hp: room.enemy.hp, max: room.enemy.max },
    riddleActive: !!room.riddle, helmPending: room.helmPending,
    clues: room.clues.map(id => ({ id, ...STORY.clues[id] })), votes: room.votes,
    suspects: STORY.suspects,
    players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, color: p.color, role: p.role })),
    result: room.result || null,
  };
}
function pushState(room) { broadcast(room, publicState(room)); }

function startGame(room) {
  room.phase = 'playing';
  room.chapter = 0; room.step = 0; room.hull = 100; room.water = 0;
  room.clues = []; room.votes = {}; room.correct = null; room.wrecks = 0; room.result = null;
  room.startedAt = Date.now();
  enterStep(room);
}

function currentStep(room) {
  const ch = STORY.chapters[room.chapter];
  if (!ch) return null;
  let step = ch.steps[room.step];
  // branch steps depend on the accusation
  if (step && step.branch) step = room.correct ? step.branch.right : step.branch.wrong;
  return step;
}

function enterStep(room) {
  const step = currentStep(room);
  if (!step) return finishGame(room);
  room.objectives = []; room.items = []; room.enemy = null; room.riddle = null; room.helmPending = false;
  room.weather = step.weather || room.weather || 'calm';
  if (room.step === 0) broadcast(room, { t: 'chapter', title: STORY.chapters[room.chapter].title, index: room.chapter });
  if (step.story) broadcast(room, { t: 'story', title: step.storyTitle || STORY.chapters[room.chapter].title, lines: step.story });

  for (const def of step.objectives || []) {
    const o = { ...def, done: false, have: 0, need: def.count || 1 };
    switch (def.type) {
      case 'sail': o.time = 0; o.need = def.duration; o.label = def.label || 'Sail onward'; break;
      case 'collect':
        for (let i = 0; i < def.count; i++) room.items.push({ id: 'i' + room.uid++, kind: def.kind, ...randomDeckSpot() });
        o.label = def.label; break;
      case 'repair': o.spawnTimer = 0; o.spawned = 0; o.label = def.label || 'Patch the leaks (Builder)'; break;
      case 'riddle': room.riddle = STORY.riddles[def.riddle]; o.label = def.label || 'Read the star chart (Navigator)'; break;
      case 'battle':
        { const hp = Math.round(def.hp * Math.min(1, 0.55 + 0.15 * room.players.size)); room.enemy = { kind: def.enemy, name: def.name, hp, max: hp, attackEvery: def.attackEvery, timer: def.attackEvery }; }
        o.label = def.label || `Defeat ${def.name} (Soldiers on cannons)`; break;
      case 'clue': {
        const c = STORY.clues[def.clue];
        room.items.push({ id: 'i' + room.uid++, kind: 'clue', clue: def.clue, ...randomDeckSpot() });
        o.label = `Find the clue: ${c.title}`; break;
      }
      case 'accuse': room.votes = {}; o.label = 'Solve the mystery at the Mystery Board (Captain decides)'; break;
      case 'story': o.time = 0; o.need = def.duration || 8; o.label = def.label || '...'; break;
    }
    room.objectives.push(o);
  }
  pushState(room);
}

function completeObjective(room, o) {
  if (o.done) return;
  o.done = true; o.have = o.need;
  if (o.type === 'riddle') { room.riddle = null; room.helmPending = false; }
  log(room, `✔ ${o.label}`, 'good');
  if (room.objectives.every(x => x.done)) {
    setTimeout(() => advance(room), 1500);
  }
  pushState(room);
}

function advance(room) {
  if (room.phase !== 'playing') return;
  room.leaks = []; room.water = 0;
  room.step++;
  if (room.step >= STORY.chapters[room.chapter].steps.length) { room.chapter++; room.step = 0; }
  enterStep(room);
}

function finishGame(room) {
  room.phase = 'ending';
  const secs = Math.round((Date.now() - room.startedAt) / 1000);
  room.result = {
    correct: room.correct, hull: Math.round(room.hull), wrecks: room.wrecks, time: secs,
    ending: room.correct ? STORY.endings.good : STORY.endings.bittersweet,
  };
  room.objectives = []; room.items = []; room.enemy = null; room.leaks = [];
  pushState(room);
}

function shipwreck(room) {
  room.wrecks++;
  broadcast(room, { t: 'story', title: 'SHIPWRECK!', lines: [{ who: 'Narrator', text: 'The ship groans and tips... but the crew washes up, hauls her back afloat and tries again!' }] });
  room.hull = 70; room.water = 0; room.leaks = [];
  room.step = 0;
  enterStep(room);
}

function spawnLeak(room) {
  if (room.leaks.length >= 6) return;
  room.leaks.push({ id: 'l' + room.uid++, p: 0, ...randomDeckSpot() });
  broadcast(room, { t: 'fx', fx: 'leak' });
}

// ---------- tick ----------
const TICK = 100;
setInterval(() => {
  const dt = TICK / 1000;
  for (const room of rooms.values()) {
    if (room.phase !== 'playing') continue;
    let changed = false;
    for (const o of room.objectives) {
      if (o.done) continue;
      if (o.type === 'sail' || o.type === 'story') {
        o.time += dt; o.have = Math.min(o.need, Math.floor(o.time));
        if (o.time >= o.need) completeObjective(room, o);
      }
      if (o.type === 'repair') {
        o.spawnTimer -= dt;
        if (o.spawned < o.count && o.spawnTimer <= 0) { spawnLeak(room); o.spawned++; o.spawnTimer = o.every || 5; changed = true; }
        if (o.spawned >= o.count && room.leaks.length === 0) completeObjective(room, o);
      }
    }
    // enemy attacks
    const e = room.enemy;
    if (e && e.hp > 0) {
      e.timer -= dt;
      if (e.timer <= 0) {
        e.timer = e.attackEvery;
        room.hull -= STORY.enemyDamage[e.kind] || 6;
        spawnLeak(room);
        broadcast(room, { t: 'fx', fx: 'hit', kind: e.kind });
        changed = true;
      }
    }
    // water
    if (room.leaks.length) room.water = Math.min(100, room.water + room.leaks.length * 1.6 * dt);
    else room.water = Math.max(0, room.water - 4 * dt);
    if (room.water >= 100) room.hull -= 4 * dt;
    if (room.hull <= 0) { shipwreck(room); continue; }
    room._acc = (room._acc || 0) + TICK;
    if (changed || room._acc >= 400) { room._acc = 0; pushState(room); }
    // positions
    broadcast(room, { t: 'pos', p: [...room.players.values()].map(p => [p.id, +p.x.toFixed(2), +p.z.toFixed(2), +p.ry.toFixed(2), p.moving ? 1 : 0, p.act || 0]) });
  }
}, TICK);

// ---------- interactions ----------
function near(p, x, z) { return Math.hypot(p.x - x, p.z - z) <= USE_RANGE; }
function deny(p, text) { send(p.ws, { t: 'toast', text, kind: 'bad' }); }

function handleUse(room, p, id) {
  if (room.phase !== 'playing') return;
  const now = Date.now();
  // items
  const item = room.items.find(i => i.id === id);
  if (item) {
    if (!near(p, item.x, item.z)) return;
    room.items = room.items.filter(i => i !== item);
    if (item.kind === 'clue') {
      const c = STORY.clues[item.clue];
      room.clues.push(item.clue);
      broadcast(room, { t: 'clue', id: item.clue, title: c.title, text: c.text, finder: p.name });
      const o = room.objectives.find(o => o.type === 'clue' && o.clue === item.clue);
      if (o) completeObjective(room, o);
    } else {
      const o = room.objectives.find(o => o.type === 'collect' && o.kind === item.kind && !o.done);
      if (o) { o.have++; log(room, `${p.name} grabbed a ${item.kind} (${o.have}/${o.need})`); if (o.have >= o.need) completeObjective(room, o); }
    }
    return pushState(room);
  }
  // leaks (hold to repair)
  const leak = room.leaks.find(l => l.id === id);
  if (leak) {
    if (!near(p, leak.x, leak.z)) return;
    if (now - (p.lastRepair || 0) < 140) return;
    p.lastRepair = now;
    const rate = p.role === 'builder' ? 0.2 : hasRole(room, 'builder') ? 0.05 : 0.1;
    leak.p += rate;
    p.act = 1; setTimeout(() => (p.act = 0), 300);
    if (leak.p >= 1) {
      room.leaks = room.leaks.filter(l => l !== leak);
      log(room, `${p.name} patched a leak! 🔨`, 'good');
      if (p.role !== 'builder' && hasRole(room, 'builder')) send(p.ws, { t: 'toast', text: 'Tip: the Builder patches 4× faster!' });
    }
    return pushState(room);
  }
  const st = STATIONS[id];
  if (!st || !near(p, st.x, st.z)) return;

  if (id.startsWith('c')) { // cannons
    const e = room.enemy;
    if (!e || e.hp <= 0) return deny(p, 'Nothing to shoot at... yet.');
    const cd = p.role === 'soldier' ? 700 : hasRole(room, 'soldier') ? 2600 : 1400;
    const key = p.id;
    if (now - (room.cooldowns[key] || 0) < cd) return;
    room.cooldowns[key] = now;
    const dmg = p.role === 'soldier' ? 1 : 1;
    const hit = Math.random() < (p.role === 'soldier' ? 0.9 : 0.6);
    broadcast(room, { t: 'fx', fx: 'cannon', station: id, hit, by: p.id });
    if (hit) {
      e.hp = Math.max(0, e.hp - dmg);
      if (e.hp <= 0) {
        broadcast(room, { t: 'fx', fx: 'enemyDown', kind: e.kind });
        const o = room.objectives.find(o => o.type === 'battle');
        if (o) completeObjective(room, o);
      }
    }
    return pushState(room);
  }
  if (id === 'map') {
    if (!room.riddle) return send(p.ws, { t: 'toast', text: 'The map shows calm waters ahead.' });
    if (room.helmPending) return send(p.ws, { t: 'toast', text: 'Heading chosen! The Captain must confirm at the helm.' });
    if (p.role !== 'navigator' && hasRole(room, 'navigator')) return deny(p, 'Only the Navigator can read the star chart!');
    return send(p.ws, { t: 'riddle', riddle: { q: room.riddle.q, options: room.riddle.options, title: room.riddle.title } });
  }
  if (id === 'helm') {
    if (room.helmPending) {
      if (p.role !== 'captain' && hasRole(room, 'captain')) return deny(p, 'Only the Captain can turn the wheel!');
      room.helmPending = false;
      const o = room.objectives.find(o => o.type === 'riddle');
      broadcast(room, { t: 'fx', fx: 'turn' });
      if (o) completeObjective(room, o);
      return;
    }
    if (p.role === 'captain') { broadcast(room, { t: 'toast', text: `Captain ${p.name}: "Steady as she goes, ye scallywags!" 🏴‍☠️` }); }
    return;
  }
  if (id === 'board') {
    return send(p.ws, { t: 'board', canAccuse: !!room.objectives.find(o => o.type === 'accuse' && !o.done) });
  }
}

function handleAnswer(room, p, choice) {
  if (!room.riddle || room.helmPending) return;
  if (p.role !== 'navigator' && hasRole(room, 'navigator')) return;
  const r = room.riddle;
  if (choice === r.answer) {
    log(room, `🧭 ${p.name} cracked the chart: "${r.options[choice]}"!`, 'good');
    if (r.needsHelm) {
      room.helmPending = true;
      const o = room.objectives.find(o => o.type === 'riddle');
      if (o) o.label = 'Captain: confirm the heading at the helm!';
      broadcast(room, { t: 'toast', text: 'Captain to the helm! ⎈', kind: 'good' });
      pushState(room);
    } else {
      completeObjective(room, room.objectives.find(o => o.type === 'riddle'));
    }
  } else {
    room.hull -= 8; spawnLeak(room);
    log(room, `💥 Wrong way! "${r.options[choice]}" — we hit the rocks!`, 'bad');
    broadcast(room, { t: 'fx', fx: 'hit', kind: 'rocks' });
    pushState(room);
  }
}

function handleVote(room, p, suspect) {
  const o = room.objectives.find(o => o.type === 'accuse' && !o.done);
  if (!o || !STORY.suspects.find(s => s.id === suspect)) return;
  room.votes[p.id] = suspect;
  log(room, `${p.name} suspects ${STORY.suspects.find(s => s.id === suspect).name}`);
  const captainExists = hasRole(room, 'captain');
  let decided = null;
  if (p.role === 'captain') decided = suspect; // the Captain's call is final
  else if (!captainExists && Object.keys(room.votes).length >= room.players.size) {
    const tally = {};
    Object.values(room.votes).forEach(v => (tally[v] = (tally[v] || 0) + 1));
    decided = Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0];
  }
  if (decided) {
    room.accused = decided;
    room.correct = decided === STORY.culprit;
    const s = STORY.suspects.find(s => s.id === decided);
    broadcast(room, { t: 'verdict', suspect: s, correct: room.correct });
    completeObjective(room, o);
  } else pushState(room);
}

// ---------- websocket ----------
const wss = new WebSocketServer({ server });
wss.on('connection', ws => {
  const p = { id: nextId++, ws, name: 'Pirate', color: '#e74c3c', role: 'soldier', x: 0, z: 0, ry: 0, moving: false, act: 0 };
  let room = null;
  send(ws, { t: 'hello', id: p.id });

  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'create' || m.t === 'join') {
      if (room) return;
      const r = m.t === 'create' ? createRoom() : rooms.get(String(m.code || '').toUpperCase().trim());
      if (!r) return send(ws, { t: 'error', text: 'No ship with that code, matey!' });
      if (r.players.size >= MAX_PLAYERS) return send(ws, { t: 'error', text: 'That crew is full!' });
      room = r;
      p.name = String(m.name || 'Pirate').slice(0, 14) || 'Pirate';
      p.color = /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#e74c3c';
      const free = Object.keys(ROLES).find(k => [...room.players.values()].filter(x => x.role === k).length < ROLES[k]);
      p.role = free || 'soldier';
      const n = room.players.size;
      p.x = -2 + (n % 4) * 1.3; p.z = 2 + Math.floor(n / 4) * 1.5;
      room.players.set(p.id, p);
      if (!room.hostId) room.hostId = p.id;
      send(ws, { t: 'joined', code: room.code, id: p.id });
      log(room, `${p.name} climbed aboard!`);
      return pushState(room);
    }
    if (!room) return;
    switch (m.t) {
      case 'role': {
        if (room.phase !== 'lobby' || !ROLES[m.role]) return;
        const count = [...room.players.values()].filter(x => x.role === m.role && x !== p).length;
        if (count >= ROLES[m.role]) return deny(p, `The ${m.role} spot is taken!`);
        p.role = m.role; pushState(room); break;
      }
      case 'look': if (room.phase === 'lobby') { p.color = /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : p.color; pushState(room); } break;
      case 'start': if (p.id === room.hostId && room.phase !== 'playing') startGame(room); break;
      case 'pos':
        p.x = Math.max(DECK.minX, Math.min(DECK.maxX, +m.x || 0));
        p.z = Math.max(DECK.minZ - 1.5, Math.min(DECK.maxZ + 2, +m.z || 0));
        p.ry = +m.ry || 0; p.moving = !!m.moving; break;
      case 'use': handleUse(room, p, String(m.id)); break;
      case 'answer': handleAnswer(room, p, +m.choice); break;
      case 'vote': handleVote(room, p, String(m.suspect)); break;
      case 'chat': broadcast(room, { t: 'chat', from: p.name, color: p.color, text: String(m.text || '').slice(0, 120) }); break;
    }
  });

  ws.on('close', () => {
    if (!room) return;
    room.players.delete(p.id);
    if (room.players.size === 0) return rooms.delete(room.code);
    if (room.hostId === p.id) room.hostId = room.players.keys().next().value;
    log(room, `${p.name} walked the plank (left).`);
    pushState(room);
  });
});

server.listen(PORT, () => console.log(`🏴‍☠️  Pirate Crew running at http://localhost:${PORT}`));
