// GOD changes circumstances only. Unknown text is just an observation.
const rules = [
  [/storm/i, s => { s.env.weather = 'storm'; s.env.secured = false; }],
  [/clear|sunny/i, s => { s.env.weather = 'clear'; }],
  [/food|famine/i, s => { s.env.food = Math.min(s.env.food, 3); s.env.meals = Math.min(s.env.meals, 1); }],
  [/electric|power/i, s => { s.env.power = false; s.env.damage = Math.max(s.env.damage, 30); }],
  [/workshop|damage/i, s => { s.env.damage = Math.min(100, s.env.damage + 50); }],
  [/celebrat|festival/i, s => { for (const a of Object.values(s.agents)) a.needs.mood = Math.min(100, a.needs.mood + 10); }],
  [/elect|new king/i, s => { s.election = {}; }]
];
export function command(s, text) {
  for (const [re, fn] of rules) if (re.test(text)) fn(s);
  for (const a of Object.values(s.agents)) { a.observations = [...a.observations, text].slice(-5); a.due = Date.now() + Math.random() * 20000; }
}
