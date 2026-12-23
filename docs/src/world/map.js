export const rooms = [
  {id:"hari",name:"Harikrishnan's chamber",type:"private",x:1,y:1,w:2,h:2,feature:"🛏"},
  {id:"jeeva",name:"Jeeva's chamber",type:"private",x:3,y:1,w:2,h:2,feature:"🛏"},
  {id:"throne",name:"Throne room",type:"royal",x:5,y:1,w:4,h:3,feature:"♛"},
  {id:"akshay",name:"Akshay's chamber",type:"private",x:9,y:1,w:2,h:2,feature:"🛏"},
  {id:"sugu",name:"Sugu's chamber",type:"private",x:11,y:1,w:2,h:2,feature:"🛏"},
  {id:"library",name:"Library",x:1,y:3,w:4,h:3,feature:"▤"},
  {id:"hall",name:"Great hall",x:5,y:4,w:4,h:2,feature:"✦"},
  {id:"giri",name:"Girijan's chamber",type:"private",x:9,y:3,w:2,h:2,feature:"♪"},
  {id:"east",name:"East gallery",x:11,y:3,w:2,h:2,feature:"◇"},
  {id:"music",name:"Music room",x:9,y:5,w:4,h:3,feature:"♫"},
  {id:"kitchen",name:"Kitchen",x:1,y:6,w:4,h:2,feature:"♨"},
  {id:"courtyard",name:"Courtyard",type:"outdoor",x:5,y:6,w:4,h:4,feature:"♧"},
  {id:"gym",name:"Training yard",type:"outdoor",x:1,y:8,w:4,h:2,feature:"⚒"},
  {id:"workshop",name:"Workshop",x:9,y:8,w:4,h:2,feature:"⚙"}
];
export const roomMap = Object.fromEntries(rooms.map(r=>[r.id,r]));
export const neighbors = id => {const a=roomMap[id]; if(!a)return [];return rooms.filter(b=>b.id!==id&&(((a.x+a.w===b.x||b.x+b.w===a.x)&&Math.max(a.y,b.y)<Math.min(a.y+a.h,b.y+b.h))||((a.y+a.h===b.y||b.y+b.h===a.y)&&Math.max(a.x,b.x)<Math.min(a.x+a.w,b.x+b.w)))).map(b=>b.id)};
export function nextRoom(from,to,owner){if(from===to)return from;const queue=[[from]],seen=new Set([from]);while(queue.length){const path=queue.shift();for(const n of neighbors(path.at(-1))){if(roomMap[n].type==="private"&&n!==owner)continue;if(n===to)return [...path,n][1];if(!seen.has(n)){seen.add(n);queue.push([...path,n])}}}return from}
