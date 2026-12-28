// A role is an assignment, not proof of work. Only completed material jobs renew a duty.
export const DUTIES=[
 {id:"crown",title:"Castle security",action:"secure",description:"Inspect and secure the castle",impact:"Castle protection and stability"},
 {id:"farmer",title:"Farming",action:"harvest",description:"Harvest crops for the kitchen",impact:"Food production"},
 {id:"engineer",title:"Engineering",action:"repair",description:"Maintain equipment and power",impact:"Infrastructure and power"},
 {id:"steward",title:"Food management",action:"cook",description:"Prepare meals from harvested crops",impact:"Meal supplies"},
 {id:"entertainer",title:"Morale",action:"music",description:"Perform music or entertain the residents",impact:"Morale and cooperation"}
];
const clamp=n=>Math.max(0,Math.min(100,n));
export const dutyWindow=w=>Math.max(110000,Math.min(w.settings.durationMinutes*60000*.22,w.settings.dayMinutes*11000));
export function initializeDuties(w){
 const at=w.activeMs||0;
 w.duties=Object.fromEntries(DUTIES.map(d=>[d.id,{lastAt:at,integrity:100,count:0,lastBy:null,overdue:false}]));
}
export function dutyRows(w){
 if(!w.duties)return [];
 const window=dutyWindow(w),now=w.activeMs||0;
 return DUTIES.map(d=>{const s=w.duties[d.id]||{lastAt:now,integrity:100,count:0,lastBy:null};
  const remaining=Math.max(0,window-(now-s.lastAt));
  return {...d,...s,owner:w.roles?.[d.id]||w.coverage?.[d.id]||null,remaining,overdue:remaining<=0};
 });
}
export function renewDuty(w,action,id,successful=true){
 if(!successful)return null;
 const d=DUTIES.find(x=>x.action===action);if(!d)return null;
 if(!w.duties)initializeDuties(w);
 const s=w.duties[d.id],was=s.overdue;
 s.lastAt=w.activeMs;s.integrity=clamp(s.integrity+24);s.count++;s.lastBy=id;s.overdue=false;
 if(was)w.record("recovery",d.title+" is restored by "+id+".",id);
 return d.id;
}
export function advanceDuties(w,elapsed){
 if(!w.duties)initializeDuties(w);
 const window=dutyWindow(w);let failed=null;
 for(const d of DUTIES){
  const s=w.duties[d.id],over=w.activeMs-s.lastAt>=window;
  if(over&&!s.overdue)w.record("risk",d.title+" is overdue. "+d.impact+" will deteriorate until someone completes the task.");
  s.overdue=over;const previous=s.integrity;
  // A single neglected duty reaches zero after two further maintenance windows.
  s.integrity=clamp(s.integrity+(over?-50:20)*elapsed/window);
  if(over){
   const step=elapsed/window;
   if(d.id==="crown"){w.world.secure=false;w.world.stability=clamp(w.world.stability-9*step);}
   if(d.id==="farmer"&&Math.floor(previous/10)>Math.floor(s.integrity/10))w.world.produce=Math.max(0,w.world.produce-1);
   if(d.id==="engineer"){if(s.integrity<45)w.world.power=false;w.world.stability=clamp(w.world.stability-6*step);}
   if(d.id==="steward"&&Math.floor(previous/10)>Math.floor(s.integrity/10))w.world.food=Math.max(0,w.world.food-2);
   if(d.id==="entertainer")w.world.morale=clamp(w.world.morale-14*step);
  }
  if(s.integrity<=0)failed=d;
 }
 return failed;
}
export const dutyLimit=w=>w.duties?Math.min(...Object.values(w.duties).map(s=>s.integrity)):100;
export function urgentDuty(w,id){
 const rows=dutyRows(w).filter(d=>d.owner===id||!d.owner);
 // Only real work renews the deadline; prioritize the nearest deadline across inherited roles.
 return rows.filter(d=>d.remaining<=dutyWindow(w)*.72).sort((a,b)=>Math.min(a.remaining/dutyWindow(w),a.integrity/100)-Math.min(b.remaining/dutyWindow(w),b.integrity/100))[0]||null;
}
