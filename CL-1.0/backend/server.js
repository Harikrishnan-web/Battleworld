import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';
import config from '../config.js';
import * as env from '../environment.js';
import { command } from '../god.js';
import { decide } from './brain.js';
import * as store from './storage.js';
const people = await Promise.all(['harikrishnan','jeeva','akshay','avaninth','girijan'].map(async n => (await import(`../agents/${n}.js`)).default));
store.acquire();
const s = store.load() || { seq: 0, minute: 480, king: 'harikrishnan', election: null, ai: 'starting', usage: {}, talk: [], events: [], queue: [], speech: null,
  env: { weather: 'clear', food: 20, meals: 5, power: true, damage: 0, secured: false }, agents: {} };
people.forEach((p, i) => s.agents[p.id] ||= { ...p, pos: env.spot('c' + i), path: [], action: 'idle', activity: 'idle', goal: '', emotion: 'calm', memory: [], longTerm: [], observations: [], relations: {}, decisions: [], invitation: null, due: Date.now() + Math.random() * config.decisionMs,
  needs: { hunger: 30, energy: 80, mood: 70, fitness: 50, knowledge: 50, social: 30 } });
const log = t => s.events = [...s.events, { t: Date.now(), text: t }].slice(-60);
const str = (v, n = 240) => typeof v === 'string' ? v.slice(0, n) : '';
function go(a, action, place) {
  a.action = action; a.path = env.path(a.pos, env.spot(place)); a.activity = 'walking';
}
function execute(a, d) {
  const action = Object.hasOwn(env.actions, d.action) ? d.action : 'idle';
  const other = id => id !== a.id && Object.hasOwn(s.agents, id) ? s.agents[id] : null;
  const to = other(d.to), room = env.rooms.some(r => r.id === d.place) ? d.place : 'hall';
  a.goal = str(d.goal, 120); a.emotion = str(d.emotion, 30) || a.emotion;
  a.decisions = [...a.decisions, action].slice(-10);
  if (str(d.remember)) { const k = d.lasting === true ? 'longTerm' : 'memory'; a[k] = [...a[k], str(d.remember)].slice(-20); }
  a.memory = a.memory.slice(-20);
  if (str(d.say)) s.queue.push({ from: a.id, to: to?.id || '', text: str(d.say), tone: Math.max(-1, Math.min(1, +d.tone || 0)) });
  if (s.election && other(d.vote) || s.election && d.vote === a.id) {
    s.election[a.id] = d.vote;
    if (Object.keys(s.election).length === people.length) {
      const count = {}; for (const v of Object.values(s.election)) count[v] = (count[v] || 0) + 1;
      s.king = Object.keys(count).sort((x, y) => count[y] - count[x] || (y === s.king) - (x === s.king))[0];
      s.election = null; log(s.agents[s.king].name + ' now wears the crown');
    }
  }
  if (a.invitation && ['accept','decline','postpone'].includes(d.rsvp)) {
    const i = a.invitation; log(`${a.name}: ${d.rsvp} (meeting with ${s.agents[i.from].name})`);
    if (d.rsvp !== 'postpone') a.invitation = null;
    if (d.rsvp === 'accept') return go(a, 'meet', i.place);
  }
  if (action === 'meet') {
    const guests = (Array.isArray(d.invite) ? d.invite : []).map(other).filter(Boolean);
    for (const g of guests) { g.invitation = { from: a.id, place: room }; g.due = Date.now() + 3000; }
    if (!guests.length) return;
    log(`${a.name} calls a meeting: ${guests.map(g => g.name).join(', ')}`);
    return go(a, action, room);
  }
  if (action === 'talk' && to) { a.action = action; a.path = env.path(a.pos, to.pos); a.activity = 'walking'; return; }
  go(a, action, ['rest','sleep','idle','talk'].includes(action) ? 'c' + people.findIndex(p => p.id === a.id) : env.actions[action]);
}
let thinking = false, last = 0;
function tick() {
  const now = Date.now(); env.decay(s);
  for (const a of Object.values(s.agents)) if (a.path.length) { a.pos = a.path.shift(); if (!a.path.length) env.apply(s, a); }
  if (s.speech && now > s.speech.until) s.speech = null;
  if (!s.speech && s.queue.length) { // one speaker at a time
    const m = s.queue.shift(); s.speech = { ...m, t: now, until: now + Math.max(config.minSpeechMs, m.text.length * 80) };
    s.talk = [...s.talk, s.speech].slice(-50);
    const to = s.agents[m.to];
    if (to) { to.relations[m.from] = Math.max(-100, Math.min(100, (to.relations[m.from] || 0) + m.tone * 5)); to.due = Math.min(to.due, s.speech.until); s.agents[m.from].needs.social = 0; }
    for (const a of Object.values(s.agents)) a.memory = [...a.memory, `${m.from} to ${m.to || 'all'}: ${m.text}`].slice(-20);
  }
  // no fixed order: whoever is most overdue decides; wait while someone speaks
  const a = Object.values(s.agents).filter(a => a.due <= now && !a.path.length).sort((x, y) => x.due - y.due)[0];
  if (a && !thinking && !s.speech && now - last > 4000) {
    thinking = true; last = now; a.activity = 'thinking';
    decide(s, a).then(d => execute(a, d)).catch(e => console.error(e.message))
      .finally(() => { thinking = false; a.due = Date.now() + config.decisionMs * (1 + Math.random()); });
  }
  s.seq++; send();
}
const clients = new Set();
const snapshot = () => { const { queue, usage, ...pub } = s; return `data: ${JSON.stringify(pub)}\n\n`; };
const send = () => { const d = snapshot(); for (const c of clients) c.write(d); };
const hash = v => crypto.createHash('sha256').update(v).digest();
const hits = new Map(); setInterval(() => hits.clear(), 60000);
http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || 'http://localhost:8787');
  res.setHeader('Access-Control-Allow-Headers', 'authorization,content-type');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  if (url === '/events') {
    if (clients.size >= 200) return res.writeHead(503).end();
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
    res.write(snapshot()); clients.add(res); return req.on('close', () => clients.delete(res));
  }
  if (url === '/god' && req.method === 'POST') {
    const ip = req.socket.remoteAddress, n = (hits.get(ip) || 0) + 1; hits.set(ip, n);
    if (n > 20) return res.writeHead(429).end();
    const token = process.env.ADMIN_TOKEN;
    if (!token || !crypto.timingSafeEqual(hash(req.headers.authorization || ''), hash('Bearer ' + token))) return res.writeHead(401).end();
    let body = '';
    req.on('data', c => { body += c; if (body.length > 2000) req.destroy(); });
    return req.on('end', () => {
      try { const t = str(JSON.parse(body).text, 300).trim(); if (!t) throw 0; command(s, t); log('GOD: ' + t); store.save(s); res.writeHead(200).end(); }
      catch { res.writeHead(400).end(); }
    });
  }
  const files = { '/': 'index.html', '/index.html': 'index.html', '/style.css': 'style.css', '/config.js': 'config.js', '/environment.js': 'environment.js' };
  if (!files[url]) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': url.endsWith('.js') ? 'text/javascript' : url.endsWith('.css') ? 'text/css' : 'text/html' });
  res.end(fs.readFileSync(new URL('../' + files[url], import.meta.url)));
}).listen(process.env.PORT || 8787);
setInterval(tick, config.tickMs);
setInterval(() => store.save(s), 15000);
