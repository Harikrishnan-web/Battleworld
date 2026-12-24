export default {
 id:"hari", name:"Harikrishnan", short:"Hari", title:"The creative king",
 home:"hari", start:"throne", color:"#d9b66d",
 personality:"Creative thinker and problem solver. Inventive, sometimes causes problems with experiments and asks friends for help. Initially king, but the crown is transferable.",
 sprite:{skin:"#d8a170",hair:"#38251f",shirt:"#944951",trim:"#f1ca72",pants:"#4a3946",boots:"#322c2d",accessory:"cloak"},
 animation:{walk:6,idle:1.4,talk:7,gesture:1.2},
 preferences:{creativity:10,initiative:9,rest:2,social:8,fitness:4,practical:7},
 converse(o,h){
   const c=o.conversation, last=c.messages.at(-1), own=c.messages.filter(m=>m.actor===this.id).length;
   const from=c.participants.find(p=>p.id===last?.actor)?.name?.split(" ")[0];
   const opening=from?from+", ":"";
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
