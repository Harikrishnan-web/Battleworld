export default {
 id:"giri", name:"Girijan", short:"Giri", title:"The musical philosopher",
 home:"giri", start:"music", color:"#b0a0d5",
 personality:"Passionate about music, philosophical, calm, practical. Thinks carefully and balances consequences; mediates disagreements and solves problems effectively.",
 sprite:{skin:"#be8a67",hair:"#342c36",shirt:"#77629a",trim:"#d2bceb",pants:"#45435f",boots:"#302e3c",accessory:"lute"},
 animation:{walk:5.8,idle:1.25,talk:5.5,gesture:1.1},
 preferences:{creativity:9,initiative:8,rest:5,social:7,fitness:4,practical:10},
 initiative(o,h){
   const fresh=o.self.lastCallEvent!==o.event.id,w=o.world;
   if(w.food<5&&fresh)return h.invite("shortage","kitchen",["jeeva","akshay"],2,"Let's divide the food work rather than duplicate effort.");
   if(w.damage>0&&fresh)return h.invite("damage","workshop",["hari","akshay"],2,"Let's identify the fault together.");
   if(w.weather==="storm"&&!w.secure&&fresh)return h.invite("storm","hall",["jeeva","hari"],2,"We should coordinate before the rain gets worse.");
   if(o.event.kind==="custom"&&fresh)return h.invite("custom","hall",["hari","jeeva"],2,"Let's separate what we know from what we assume.");
   if(o.self.socialNeed>56&&h.chance(.45))return h.invite("music","music",["sugu","jeeva"],2,"I could use some company in the music room.");
   return null;
 },
 acceptInvite(o,h,i){
   if(o.self.energy<24||o.self.hunger>82)return {response:"decline",reason:"I need to look after my needs first"};
   if(["repair","cook","secure","eat"].includes(o.self.task))return {response:"defer",reason:"I should finish this essential work"};
   return {response:"accept",reason:"Listening might help us find a better solution"};
 },
 interrupt(o,h){return o.event.id>0&&o.self.task!=="eat"&&(o.world.food<4||!o.world.power||o.world.weather==="storm"&&!o.world.secure);},
 speakBid(o,h){
   const c=o.conversation,last=c.messages.at(-1),n=c.messages.filter(x=>x.actor===this.id).length;
   if(n>=2)return 0;
   return (last?.to===this.id?8:0)+(!n?4:0)+(last?.stance==="challenge"?5:0)+(n&&c.commitments.length>=2?4:0)+(h.chance(.35)?2:0);
 },
 converse(o,h){
   const c=o.conversation,last=c.messages.at(-1),from=c.participants.find(p=>p.id===last?.actor)?.name?.split(" ")[0],to=last?.actor;
   const tasks=c.commitments.map(x=>x.type),prefix=from?from+", ":"";
   if(c.topic==="training")return {speech:"Train at your own pace. The goal is consistency, not exhaustion.",stance:"agree",to,type:"exercise",target:"gym"};
   if(c.topic==="music")return {speech:c.messages.some(x=>x.actor===this.id)?"Thank you for joining me. Let's enjoy the music now.":"Let's leave the castle problems outside for a moment. I'll play something.",stance:c.messages.some(x=>x.actor===this.id)?"close":"offer",to,type:"music",target:"music"};
   if(c.topic==="friendship")return {speech:c.messages.some(x=>x.actor===this.id)?"Good conversation. Let's carry on with the day.":"Friendship needs small moments like this, not only meetings when there's a crisis.",stance:c.messages.some(x=>x.actor===this.id)?"close":"agree",to};
   if(c.messages.some(x=>x.actor===this.id))return {speech:prefix+"we don't all need the same opinion. We do need to follow through on our "+c.commitments.length+" promises.",stance:"agree",to};
   switch(c.topic){
    case "storm":return {speech:prefix+"that's sensible. "+(tasks.includes("secure")?"The windows are assigned. I'll check the equipment.":"Let's secure the windows now, before making a second plan."),stance:"offer",to,type:tasks.includes("secure")?"repair":"secure",target:"hall"};
    case "outage":case "damage":return {speech:prefix+"let's work from what we know. There are "+o.world.damage+" faults. We'll fix one at a time.",stance:"agree",to,type:"repair",target:"workshop"};
    case "shortage":return {speech:prefix+"we have "+o.world.food+" meals. "+(tasks.includes("cook")?"Someone has cooking covered. I'll look for more food.":"I'll turn our produce into meals while someone harvests."),stance:"offer",to,type:tasks.includes("cook")?"harvest":"cook",target:"kitchen"};
    case "election":return {...h.vote(o,{jeeva:4,hari:5}),speech:"Leadership isn't a possession. It's a responsibility to the others.",stance:"observe",to};
    case "custom":return {speech:prefix+"we can observe the new situation, agree on what we know, and avoid assuming facts that aren't there.",stance:"agree",to};
    case "heat":return {speech:prefix+"rest matters more than stubbornness. Let's keep our energy for later.",stance:"agree",to,type:"sleep",target:this.home};
    case "festival":return {speech:"I'll play something in the music room. Perhaps everyone can join later.",stance:"offer",to,type:"music",target:"music"};
    default:return {speech:prefix+(tasks.includes("experiment")?"test the idea carefully. Progress doesn't mean creating work for everybody else.":"there's no rush. A little practice makes the day better.")+" I'll be in the music room if anyone wants company.",stance:"agree",to,type:"music",target:"music"};
   }
 },
 decide(o,h){
   if(h.election(o))return h.vote(o,{jeeva:4,hari:5,giri:0});
   if(o.self.hunger>70&&o.world.food>0)return h.go("eat","kitchen");
   if(o.self.energy<28)return h.go("sleep",this.home);
   if(o.world.weather==="storm"&&!o.world.secure)return h.go("secure","hall","Secure the castle first. Everything else can wait.");
   if(o.world.damage>0||!o.world.power)return h.go("repair","workshop","Let's isolate the fault and restore the essentials.");
   if(o.world.food<5)return h.go("cook","kitchen","Count what we have. Then make a plan.");
   if(o.event.kind==="custom"&&h.fresh("custom"))return h.talk("Let's distinguish what we can control from what we cannot.");
   if(h.chance(.6))return h.go("music","music",h.chance(.35)?"A little music might help us think clearly.":"");
   return h.go("social","hall",h.pick(["The simplest solution is often the most practical.","We needn't agree on everything to cooperate.","A quiet moment can reveal what a loud argument misses."]));
 }
};
