// Headless bot that plays the full voyage against a running server: node test/playthrough.js [polly|sam]
const WebSocket = require('ws');
const STORY = require('../story');
const accuse = process.argv[2] || 'polly';
const ws = new WebSocket('ws://localhost:3000');
const STATIONS = { helm: [0, 8.6], map: [2.6, 5.6], board: [-2.6, 5.6], c0: [-3.5, -4.5] };
let S = null, last = '', riddleKey = null;
const send = m => ws.send(JSON.stringify(m));
const goUse = (x, z, id) => { send({ t: 'pos', x, z, ry: 0, moving: false }); send({ t: 'use', id }); };
const t0 = Date.now();

ws.on('open', () => send({ t: 'create', name: 'Bot', color: '#3498db' }));
ws.on('message', raw => {
  const m = JSON.parse(raw);
  if (m.t === 'joined') { send({ t: 'role', role: 'captain' }); setTimeout(() => send({ t: 'start' }), 300); }
  if (m.t === 'state') {
    S = m;
    const key = `${m.phase} ch${m.chapter} step${m.step} :: ${m.objectives.map(o => o.label).join(' | ')}`;
    if (key !== last) { console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] hull=${m.hull} ${key}`); last = key; }
    if (m.phase === 'ending') { console.log('RESULT', JSON.stringify(m.result)); process.exit(0); }
  }
  if (m.t === 'riddle') {
    const r = Object.values(STORY.riddles).find(r => r.q === m.riddle.q);
    send({ t: 'answer', choice: r.answer });
  }
  if (m.t === 'verdict') console.log('VERDICT', m.suspect.name, 'correct=', m.correct);
  if (m.t === 'story' && m.title === 'SHIPWRECK!') console.log('!! SHIPWRECK');
});
setInterval(() => {
  if (!S || S.phase !== 'playing') return;
  if (S.items.length) { const i = S.items[0]; return goUse(i.x, i.z, i.id); }
  if (S.leaks.length) { const l = S.leaks[0]; return goUse(l.x, l.z, l.id); }
  if (S.helmPending) return goUse(...STATIONS.helm, 'helm');
  if (S.riddleActive) return goUse(...STATIONS.map, 'map');
  if (S.enemy && S.enemy.hp > 0) return goUse(...STATIONS.c0, 'c0');
  if (S.objectives.some(o => o.type === 'accuse' && !o.done)) { goUse(...STATIONS.board, 'board'); send({ t: 'vote', suspect: accuse }); }
}, 160);
setTimeout(() => { console.log('TIMEOUT'); process.exit(1); }, 400000);
