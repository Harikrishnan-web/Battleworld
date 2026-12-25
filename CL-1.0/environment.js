export const W = 43, H = 25;
const row = (y, h, list, w) => list.map(([id, name, item], i) => ({ id, name, item, x: 1 + i * (w + 1), y, w, h }));
export const rooms = [
  ...row(1, 5, [['c0',"Harikrishnan's chamber",'bed'],['c1',"Jeeva's chamber",'bed'],['c2',"Akshay's chamber",'bed'],['c3',"Avaninth's chamber",'bed'],['c4',"Girijan's chamber",'bed'],['throne','Throne room','throne']], 6),
  ...row(10, 5, [['hall','Great hall','window'],['dining','Dining room','table'],['kitchen','Kitchen','stove'],['library','Library','books'],['music','Music room','lute']], 7),
  ...row(19, 5, [['workshop','Workshop','bench'],['training','Training yard','dummy'],['garden','Garden','crops'],['courtyard','Courtyard','well'],['storage','Storage room','crates']], 7)];
export const doors = rooms.flatMap(r => { const x = r.x + 3; return r.y === 1 ? [[x, 6], [x, 7]] : r.y === 10 ? [[x, 9], [x, 15], [x, 16]] : [[x, 18]]; });
export const grid = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) =>
  (x > 0 && x < W - 1 && (y === 8 || y === 17)) || doors.some(d => d[0] === x && d[1] === y) ||
  rooms.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) ? 0 : 1));
for (const r of rooms) grid[r.y + 1][r.x + 1] = 2; // furniture blocks movement
export const spot = id => { const r = rooms.find(r => r.id === id); return [r.x + 1, r.y + 2]; };
export function path(from, to) {
  const q = [from], prev = new Map([[from + '', null]]);
  while (q.length) {
    const c = q.shift();
    if (c + '' === to + '') { const out = []; for (let n = c; n + '' !== from + ''; n = prev.get(n + '')) out.unshift(n); return out; }
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const n = [c[0] + dx, c[1] + dy];
      if (grid[n[1]]?.[n[0]] === 0 && !prev.has(n + '')) { prev.set(n + '', c); q.push(n); }
    }
  }
  return [];
}
export const actions = { rest:null, sleep:null, eat:'dining', cook:'kitchen', harvest:'garden', repair:'workshop', secure:'hall', train:'training', read:'library', music:'music', meet:null, talk:null, vote:'throne', idle:null };
const clamp = v => Math.max(0, Math.min(100, v));
export function apply(s, a) { // on arrival: the only place actions change the world
  const n = a.needs, e = s.env, add = (k, v) => n[k] = clamp(n[k] + v);
  const fail = why => { a.memory.push('Failed: ' + why); a.activity = 'thinking'; };
  switch (a.action) {
    case 'eat': if (e.meals < 1) return fail('no meals'); e.meals--; add('hunger', -55); a.activity = 'eating'; break;
    case 'cook': if (e.food < 3) return fail('not enough ingredients'); e.food -= 3; e.meals += 3; a.activity = 'working'; break;
    case 'harvest': e.food += 4; add('energy', -8); a.activity = 'working'; break;
    case 'repair': e.damage = Math.max(0, e.damage - 35); if (!e.damage) e.power = true; add('energy', -10); a.activity = 'working'; break;
    case 'secure': e.secured = true; a.activity = 'working'; break;
    case 'train': add('fitness', 6); add('energy', -15); a.activity = 'exercising'; break;
    case 'read': add('knowledge', 6); a.activity = 'sitting'; break;
    case 'music': add('mood', 12); a.activity = 'music'; break;
    case 'sleep': add('energy', 50); a.activity = 'sleeping'; break;
    case 'rest': add('energy', 20); a.activity = 'sitting'; break;
    default: a.activity = 'idle';
  }
}
export function decay(s) {
  const e = s.env; s.minute = (s.minute + 1) % 1440;
  if (s.minute % 30) return;
  for (const a of Object.values(s.agents)) {
    const n = a.needs; n.hunger = clamp(n.hunger + 3); n.energy = clamp(n.energy - 2); n.social = clamp(n.social + 3);
    if (n.hunger > 75 || !e.power) n.mood = clamp(n.mood - 3);
  }
  if (e.weather === 'storm' && !e.secured) e.damage = Math.min(100, e.damage + 5);
}
