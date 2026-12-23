// A decision is a proposed world action, never a direct mutation.
export const act=(type,speech="",target="")=>({type,speech,target});
export const choose=(items,random)=>items[Math.floor(random()*items.length)];
export function go(o,room,onArrival){return o.self.room===room?onArrival:act("move","",room)}
export function fresh(o,type){return !o.self.memory.some(m=>m.event===o.event.id&&m.type===type&&m.actor===o.self.id)}

export const freshVote=o=>!o.self.memory.some(m=>m.event===o.event.id&&m.type==="vote"&&m.actor===o.self.id);
