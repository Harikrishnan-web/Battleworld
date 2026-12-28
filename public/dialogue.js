// Bounded novelty memory, saved per kingdom. No external services or fabricated AI labels.
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const fingerprint=s=>{let h=2166136261;for(const c of norm(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
function similarity(a,b){const A=new Set(norm(a).split(" ")),B=new Set(norm(b).split(" "));if(A.size<5||B.size<5)return 0;return [...A].filter(x=>B.has(x)).length/new Set([...A,...B]).size;}
export function isRepeat(w,id,text){
 if(!norm(text))return true;
 return (w.dialogueHashes||[]).includes(fingerprint(text))||(w.dialogueRecent||[]).some(x=>x.id===id&&similarity(x.text,text)>.78);
}
export function rememberLine(w,id,text){
 (w.dialogueHashes??=[]).push(fingerprint(text));w.dialogueHashes=w.dialogueHashes.slice(-256);
 (w.dialogueRecent??=[]).push({id,text});w.dialogueRecent=w.dialogueRecent.slice(-36);
}
export function rememberTopic(w,topic){(w.topicHistory??=[]).push(topic);w.topicHistory=w.topicHistory.slice(-10);}
const names={hari:"Hari",jeeva:"Jeeva",akshay:"Akshay",sugu:"Sugu",giri:"Giri",witch:"Nyra"};
const round=n=>Math.round(n||0);
export function topicsFor(w,ids){
 const s=w.world,topics=[];
 if(w.duties)for(const [id,d] of Object.entries(w.duties))if(d.overdue)topics.push("The overdue "+id+" duty");
 if(s.food<12)topics.push("How to ration the remaining meals");
 if(!s.power||s.damage>0)topics.push("The equipment failure");
 if(!s.secure)topics.push("Protecting the castle");
 if(w.arcStage>=1&&ids.includes("witch"))topics.push(w.world.partner?"Life after the wedding":"What Nyra values in a partner","Personal ambitions and loyalty","Nyra's plans for the castle");
 if(w.arcStage>=3)topics.push("The price of a crown","A possible truce","The surviving brothers' duties","The rival claims to rule");
 topics.push("Who should handle the next maintenance shift","A change to castle routines","Ways to share resources","A personal worry","Plans for tomorrow","What makes a good leader","An unexpected discovery");
 const history=w.topicHistory||[],fresh=topics.filter(t=>!history.includes(t));
 return (fresh.length?fresh:topics)[((w.plot.seed+w.seq*13)>>>0)%(fresh.length||topics.length)];
}
// Context is selected from actual state and the previous speaker; alternatives are
// finite and explicitly procedural. Skip a line altogether if nothing novel fits.
export function freshLine(w,id,target,topic="",previous=""){
 const s=w.world,a=w.residents[id],n=names[target]||"everyone",duty=Object.entries(w.duties||{}).sort((x,y)=>x[1].integrity-y[1].integrity)[0],weak=duty?duty[0]:"castle";
 const facts=[["food",round(s.food)+" meals"],["crops",round(s.produce)+" crops"],["morale",round(s.morale)+"% morale"],["stability",round(s.stability)+"% stability"],["health",round(a.health)+"% health"],["energy",round(a.energy)+"% energy"],["maintenance",weak+" maintenance"]];
 const pick=topic.toLowerCase(),last=String(previous).toLowerCase();
 const relevant=facts.filter(([k])=>pick.includes(k)||last.includes(k)||k==="maintenance"&&/duty|maintenance|overdue/.test(pick));
 const items=[...relevant,...facts.filter(x=>!relevant.includes(x))];
 const voices={
  hari:[x=>"Could we turn "+x+" into a better plan, "+n+"?",x=>"I'll redesign our routine around "+x+". What would you change?",x=>"We have "+x+". I want a practical solution, not another promise.",x=>"Before I experiment again, let's review "+x+"."],
  jeeva:[x=>n+", let's act on "+x+".",x=>"I can help. "+x+" is the priority.",x=>"I'll take a shift. Consider "+x+".",x=>"I heard you. Start with "+x+"."],
  akshay:[x=>"The number nobody checked: "+x+".",x=>"Why waste energy when "+x+" tells us where to begin?",x=>n+", what's the shortest route to improving "+x+"?",x=>"I'll inspect the details around "+x+" before volunteering for more."],
  sugu:[x=>"A shark would notice "+x+" before making another lap of the castle.",x=>"Our report says "+x+". No fishy accounting, please.",x=>n+", can we improve "+x+" without starting a feeding frenzy?",x=>"Even a shark takes a break. Let's talk about "+x+"."],
  giri:[x=>"Let's put pride aside and consider "+x+" calmly.",x=>n+", what is the sustainable answer to "+x+"?",x=>"Balance begins with understanding "+x+", not competing for credit.",x=>"I can make time to address "+x+" after our next meal."],
  witch:[x=>"I want to understand what you intend to do about "+x+", "+n+".",x=>"Don't promise me a crown; tell me how you'll improve "+x+".",x=>"My own priorities include "+x+". Can we work together?",x=>"I have a choice to make. How do you view "+x+"?"]
 };
 const person=names[target]||"everyone",trust=Math.round(a.trust?.[target]??50),owner=names[w.king]||"nobody";
 const romance=ids=>ids.includes(id)&&w.residents.witch?.present;
 const emotional=[];
 if(/nyra|partner|marriage|love|personal|loyalty/.test(pick)){
  if(id==="witch"){
   emotional.push("I want a partner who listens to me, "+person+". What matters to you?","I came here to live my own life, not to settle your succession dispute.","I notice who does the work without asking for praise. That matters.","I have my own dreams for this castle; a marriage need not define them.");
   if(w.world.partner)emotional.push("My choice was "+names[w.world.partner]+". I still care about this family's future.");
  }else if(romance(["hari","jeeva","akshay","sugu","giri"])){
   const feelings={hari:["I want to create something worth sharing with Nyra.","I'd like her to see more than the crown."],jeeva:["I trust actions more than speeches. Nyra deserves that.","I am more comfortable helping than confessing my feelings."],akshay:["Nyra makes me want to put more effort into life.","I need to understand what she actually wants, not guess."],sugu:["I can make her laugh, but that isn't the same as earning her love.","No shark jokes right now. I feel more vulnerable than I expected."],giri:["Love is not a contest. I must not forget that.","I wonder if a peaceful life matters more to her than a crown."]};
   emotional.push(...feelings[id]);
  }
 }
 if(/crown|rival|truce|leader|price|ambition/.test(pick)){
  const plans={hari:"I want my ideas to earn respect, not my birthright.",jeeva:"I can lead by carrying responsibility, not by making loud claims.",akshay:"Competence should matter more than ceremony.",sugu:"I want people to trust me, not just laugh at my jokes.",giri:"A ruler needs judgment and patience before pride.",witch:"I choose whom I care for. No law can compel affection."};
  emotional.push(plans[id],owner+" currently rules. What would make the next decision legitimate?",person+", I need to know whose interests you would defend.");
 }
 if(/worry|tomorrow|discovery|routines/.test(pick)){
  const personal={hari:"My last project deserves a second look before I start another.",jeeva:"I miss having time to train without watching the kingdom's supplies.",akshay:"I noticed how many trips we make between rooms. We could do better.",sugu:"A meal together might be more useful than another serious meeting.",giri:"I want to write a song that reminds us why we stayed together.",witch:"I want to explore the garden and learn what grows here."};
  emotional.push(personal[id]);
 }
 if(trust<45)emotional.push(person+", we disagree, but I need to hear your side first.");
 const lines=[...emotional,...items.flatMap(([,fact])=>(voices[id]||voices.hari).map(fn=>fn(fact)))];
 const start=((w.plot.seed+w.seq*31+(id.charCodeAt(0)||0))>>>0)%(emotional.length||lines.length);
 for(let i=0;i<lines.length;i++){const line=lines[(start+i)%lines.length];if(!isRepeat(w,id,line))return line;}
 return "";
}
