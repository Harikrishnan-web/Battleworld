// Public replay is built FROM public event fields. No private state, memories,
// relationship scores, prompts, auth information or complete event archive.
import {selectHighlights} from "./story.js?v=10.8";
export function selectReplayHighlights(index){
 const key=new Set(["founding","ending","death","arrival","collapse","coronation","relationship","courtship","conflict","peace","crisis","tension","god","risk","recovery","chapter","succession","coverage","election"]);
 return selectHighlights(index.filter(e=>key.has(e.type)||e.type==="speech"&&e.priority>=72||e.type==="work"&&e.priority>=68));
}
const fields=(object,keys)=>Object.fromEntries(keys.filter(k=>object&&Object.hasOwn(object,k)).map(k=>[k,object[k]]));
const worldFields=["food","produce","stability","morale","damage","power","secure","weather","partner","life","lifeDelta"];
const spriteFields=["id","x","y","direction","home","pose","present","alive","health","energy","hunger","mood","jealousy","reactionUntil"];
const safeIds=new Set(["hari","jeeva","akshay","sugu","giri","witch"]);
export function publicReplayRecord(event){
 const f=event.frame;if(!f?.world||!f?.residents||!Number.isSafeInteger(event.seq))return null;
 const dialogue=event.dialogue?fields(event.dialogue,["text","to","source","duration"]):undefined;
 const residents=Object.fromEntries(Object.entries(f.residents).filter(([id])=>safeIds.has(id)).map(([id,a])=>[id,{...fields(a,spriteFields),prevX:a.x,prevY:a.y,bubble:null}]));
 const activeSpeech=event.type==="speech"&&event.actor&&dialogue?.text?{actor:event.actor,text:dialogue.text}:null;
 const clash=f.meeting?.clash&&Array.isArray(f.meeting.clash.pair)?{pair:f.meeting.clash.pair.filter(id=>safeIds.has(id)),startTick:Number(f.meeting.clash.startTick)||0,endTick:Number(f.meeting.clash.endTick)||0}:null;
 return {seq:event.seq,day:event.day,tick:event.tick,at:event.at,type:event.type,actor:safeIds.has(event.actor)?event.actor:null,text:String(event.text||"").slice(0,400),...(event.source?{source:event.source}:{}),...(dialogue?{dialogue}:{}),frame:{frameVersion:2,settings:{dayMinutes:f.settings?.dayMinutes||10},tick:f.tick,day:f.day,activeMs:f.activeMs,speechClock:f.speechClock,status:f.status,king:safeIds.has(f.king)?f.king:null,world:fields(f.world,worldFields),residents,activeSpeech,meeting:clash?{clash}:null}};
}
export function retainReplay(buffer,event,index){
 // Retain current indexed candidates (bounded by per-group limits), so a
 // different selected set can be published later without re-reading the archive.
 const ids=new Set(index.map(x=>x.seq)),kept=(buffer||[]).filter(e=>ids.has(e.seq));
 if(ids.has(event.seq)){const e=publicReplayRecord(event);if(e)kept.push(e);}
 return kept.slice(-80);
}
export function publicReplay(w){
 const available=new Map((w.replayBuffer||[]).map(e=>[e.seq,e]));
 const index=(w.highlights||[]).filter(e=>available.has(e.seq));
 const records=selectReplayHighlights(index).map(e=>available.get(e.seq));
 // Defensive hard limits: never publish a large or unbounded replay payload.
 let kept=records.slice(0,32);while(JSON.stringify(kept).length>180000&&kept.length>1)kept.splice(1,1);
 return {version:1,cutoff:w.seq,day:w.day,complete:kept.some(e=>e.type==="founding")&&(w.status==="living"||kept.some(e=>e.type==="ending")),records:kept};
}
