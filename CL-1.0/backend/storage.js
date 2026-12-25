import fs from 'node:fs';
import path from 'node:path';
const file = process.env.DATA_FILE || 'data/world.json', lock = file + '.lock';
export function acquire() {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  try { if (Date.now() - fs.statSync(lock).mtimeMs > 30000) fs.unlinkSync(lock); } catch {}
  fs.writeFileSync(lock, String(process.pid), { flag: 'wx' }); // throws if another engine is running
  setInterval(() => fs.utimesSync(lock, new Date(), new Date()), 5000);
  for (const sig of ['SIGINT','SIGTERM']) process.on(sig, () => { fs.rmSync(lock, { force: true }); process.exit(); });
}
export const load = () => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : null;
export const save = s => { fs.writeFileSync(file + '.tmp', JSON.stringify(s)); fs.renameSync(file + '.tmp', file); };
