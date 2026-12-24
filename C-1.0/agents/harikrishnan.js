export default {
 id:"hari", name:"Harikrishnan", short:"Hari", title:"The creative king",
 home:"hari", start:"throne", color:"#d9b66d",
 personality:"Creative thinker and problem solver. Inventive, sometimes causes problems with experiments and asks friends for help. Initially king, but the crown is transferable.",
 sprite:{skin:"#d8a170",hair:"#38251f",shirt:"#944951",trim:"#f1ca72",pants:"#4a3946",boots:"#322c2d",accessory:"cloak"},
 animation:{walk:6,idle:1.4,talk:7,gesture:1.2},
 preferences:{creativity:10,initiative:9,rest:2,social:8,fitness:4,practical:7},
 // Initiative is this resident's choice, not a scheduled world event.
 initiative(o,h){
   const fresh=o.self.lastCallEvent!==o.event.id,w=o.world;
   if(o.election&&fresh)return h.invite("election","throne",["giri","jeeva"],4,"I want to hear everyone's view on the crown.");
   if((w.damage||!w.power)&&fresh)return h.invite(!w.power?"outage":"damage","workshop",["akshay","giri","jeeva"],2,"I need a second opinion on the equipment.");
   if(w.weather==="storm"&&!w.secure&&fresh)return h.invite("storm","hall",["jeeva","giri","akshay"],3,"Let's agree on how to protect the castle.");
   if(w.food<5&&fresh)return h.invite("shortage","kitchen",["giri","jeeva"],2,"We need a plan for food.");
   if(o.event.kind==="custom"&&fresh)return h.invite("custom","hall",["giri","akshay"],2,"Can we work out what the new situation means?");
   if(o.self.socialNeed>42&&h.chance(.48))return h.invite("invention",o.king===this.id?"throne":"workshop",["akshay","giri"],2,"I want feedback on a new idea before I try it.");
   return null;
 },
 acceptInvite(o,h,i){
   if(o.self.hunger>82||o.self.energy<24)return {response:"decline",reason:"I need to eat or rest first"};
   if(["repair","cook","secure"].includes(o.self.task))return {response:"defer",reason:"Finishing important work"};
   if(i.topic==="training"&&h.chance(.35))return {response:"decline",reason:"I'd rather finish my project"};
   return {response:"accept",reason:"A second opinion is worth my time"};
 },
 interrupt(o,h){return o.event.id>0&&o.self.task!=="eat"&&o.self.task!=="sleep"&&(o.world.damage>0||!o.world.power||o.world.weather==="storm"&&!o.world.secure||o.world.food<4);},
 speakBid(o,h){
   const c=o.conversation,last=c.messages.at(-1),n=c.messages.filter(x=>x.actor===this.id).length;
   if(n>=3||n>=1&&c.commitments.length>=2&&!h.chance(.35))return 0;
   return (last?.to===this.id?9:0)+(c.host===this.id?4:0)+(!n?4:1)+(h.chance(.4)?3:0);
 },
 converse(o,h){
   const c=o.conversation, last=c.messages.at(-1), own=c.messages.filter(m=>m.actor===this.id).length;
   const from=c.participants.find(p=>p.id===last?.actor)?.name?.split(" ")[0];
   const opening=from?from+", ":"";
   if(c.topic==="training")return {speech:own?"I'll let you get back to practice.":"Jeeva, show me a routine I can actually stick to.",stance:own?"close":"agree",to:"jeeva",type:"exercise",target:"gym"};
   if(c.topic==="music")return {speech:own?"Thanks for the company. I have a few things to work on.":"Giri, can we try something new in the music room today?",stance:own?"close":"observe",to:"giri",type:"music",target:"music"};
   if(c.topic==="friendship")return {speech:own?"Good to catch up. I'll head back to my work.":h.pick(["I needed a break from the workshop. How's your day?","Does anyone have a good idea for something to do together?"]),stance:own?"close":"observe",to:last?.actor};
   if(own&&c.commitments.length)return {speech:opening+"we have "+c.commitments.length+" jobs agreed. I'll support the plan rather than start another invention.",stance:"agree",to:last?.actor};
   switch(c.topic){
    case "storm":return {speech:opening+"let's close the windows before the rain gets in. If the relay fails, I can look at the workshop.",stance:"offer",to:"jeeva",type:"repair",target:"workshop"};
    case "damage":case "outage":return {speech:opening+"I could redesign the relay, but Akshay, what detail should I check first?",stance:"observe",to:"akshay",type:"repair",target:"workshop"};
    case "shortage":return {speech:"We have "+o.world.food+" meals and "+o.world.produce+" produce. Could we split cooking and growing food?",stance:"offer",to:"giri",type:"cook",target:"kitchen"};
    case "election":return {...h.vote(o,{giri:8,jeeva:4}),speech:"The crown should belong to someone who earns people's trust. I want to hear your views.",stance:"observe",to:"giri"};
    case "custom":return {speech:"GOD's situation is unexpected. What can we actually change, and what must we live with?",stance:"observe",to:"giri"};
    case "festival":return {speech:"Can we make the hall into a place for everyone to celebrate? Giri, would you play something?",stance:"offer",to:"giri"};
    case "heat":return {speech:"Let's avoid the hottest rooms and keep food and water supplies protected.",stance:"offer",to:"jeeva"};
    default:return {speech:opening+(last?"that gives me an idea. ":"Good morning, everyone. ")+h.pick(["I want to test a small invention in the workshop; Akshay, will you check my plan?","I'd like to build something useful today. What problem should we tackle first?","Let's improve the castle. But I'd rather have a second opinion before I start."]),stance:"offer",to:"akshay",type:"experiment",target:"workshop"};
   }
 },
 decide(o,h){
   if(h.election(o))return h.vote(o,{giri:8,jeeva:4,hari:0});
   if(o.self.hunger>72&&o.world.food>0)return h.go("eat","kitchen","I need food before another experiment.");
   if(o.self.energy<25)return h.go("sleep",this.home);
   if(o.world.damage>0||!o.world.power)return h.go("repair","workshop",h.pick(["Let's isolate what went wrong. I could use another pair of hands.","I can redesign the faulty part. Anyone want to check my plan?","We have a problem, but we also have an opportunity to improve it."]));
   if(o.event.kind==="storm"&&h.fresh("storm"))return h.go("secure","hall","Let's protect the windows first, then work on a backup plan.");
   if(o.world.food<5)return h.go("cook","kitchen","What can we make with the supplies we have?");
   if(o.event.kind==="custom"&&h.fresh("custom"))return h.talk("This is a new situation. Let's consider different approaches.");
   if(o.self.mood<35)return h.go("social","hall","I need a second opinion. What do you think?");
   if(h.chance(.44))return h.go("experiment","workshop",h.pick(["I've got a new idea. I think this will work.","A prototype could solve several problems at once.","Let's test a small version before making it bigger."]));
   if(h.chance(.5))return h.go("read","library");
   return h.go("social",o.king===this.id?"throne":"hall",h.pick(["What should we improve next?","A good idea gets better when people challenge it.","Anyone want to help me think through a new project?"]));
 }
};
