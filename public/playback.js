// Read-only spectator playback of committed speech. No Firebase calls, no
// simulated decisions, and no writes. A bounded queue avoids infinite lag.
const GAP=300,MAX_QUEUE=12;
const duration=text=>Math.max(1800,Math.min(3200,String(text).trim().split(/\s+/).length*160+600));
export function speechFromEvent(e){
 if(e?.type!=="speech"||!e.actor||!Number.isSafeInteger(e.seq))return null;
 const text=e.dialogue?.text??String(e.text||"").replace(/^[^:]*:\s*/,"");
 if(!text)return null;
 return {seq:e.seq,actor:e.actor,to:e.dialogue?.to||null,text,source:e.source||e.dialogue?.source||"recorded",duration:duration(text)};
}
export class DialoguePlayback{
 constructor(){this.reset();}
 reset(){this.worldId=null;this.seen=0;this.queue=[];this.active=null;this.latest=null;this.dropped=0;}
 ingest(id,snapshot){
  if(!snapshot)return;
  const fresh=this.worldId!==id||snapshot.seq<this.seen;
  if(fresh){this.reset();this.worldId=id;}
  const lines=(snapshot.recent||[]).map(speechFromEvent).filter(Boolean).sort((a,b)=>a.seq-b.seq);
  const ordered=lines.filter(l=>l.seq>this.seen);
  // A first visit replays the latest few *recorded* lines, not the entire era.
  this.queue.push(...(fresh?ordered.slice(-4):ordered));
  this.seen=Math.max(this.seen,Number(snapshot.seq)||0);
  if(this.queue.length>MAX_QUEUE){this.dropped+=this.queue.length-MAX_QUEUE;this.queue=this.queue.slice(-MAX_QUEUE);}
 }
 frame(now){
  if(this.active&&now>=this.active.gapUntil){this.latest=this.active;this.active=null;}
  if(!this.active&&this.queue.length){
   const l=this.queue.shift();this.active={...l,startedAt:now,until:now+l.duration,gapUntil:now+l.duration+GAP};this.latest=this.active;
  }
  return {speech:this.active||this.latest,active:!!this.active&&now<this.active.until,waiting:!!this.active&&now>=this.active.until,remaining:this.active?Math.max(0,this.active.until-now):0,queued:this.queue.length,dropped:this.dropped};
 }
}
