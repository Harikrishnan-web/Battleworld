export default {
 id:"jeeva", name:"Jeeva", short:"Jeeva", title:"The silent athlete",
 home:"jeeva", start:"gym", color:"#92c5a7",
 personality:"Quiet male athlete, excellent soft skills and physical fitness. Speaks rarely, listens carefully, and offers concise, useful words. Helps through action.",
 sprite:{skin:"#a76e45",hair:"#2d2824",shirt:"#4f9277",trim:"#b8d6a0",pants:"#384c45",boots:"#2d332e",accessory:"headband"},
 animation:{walk:7.8,idle:1.1,talk:5,gesture:0.7},
 preferences:{creativity:5,initiative:8,rest:3,social:5,fitness:10,practical:9},
 converse(o,h){
   const c=o.conversation,last=c.messages.at(-1),secured=c.commitments.some(x=>x.type==="secure");
   if(c.messages.some(m=>m.actor===this.id))return {speech:"",stance:"listen"};
   const to=last?.actor;
   switch(c.topic){
    case "storm":return {speech:secured?"I'll stay nearby and help.":"I'll secure the windows. Stay inside.",stance:"offer",to,type:secured?"wait":"secure",target:"hall"};
    case "outage":case "damage":return {speech:"I'll help with the repair. No rushing.",stance:"offer",to,type:"repair",target:"workshop"};
    case "shortage":return {speech:"I'll harvest. Save the food for everyone.",stance:"offer",to,type:"harvest",target:"garden"};
    case "election":return {...h.vote(o,{giri:5,hari:3}),speech:"Choose someone who listens.",stance:"observe",to};
    case "custom":return {speech:"Listen first. Act when we know what matters.",stance:"observe",to};
    case "heat":return {speech:"Rest. Stay out of the heat.",stance:"offer",to,type:"sleep",target:this.home};
    case "festival":return {speech:"I'll join you.",stance:"agree",to};
    default:return {speech:last?"Good plan. I'll train first; call me if you need help.":"I'll be in the training yard.",stance:"agree",to,type:"exercise",target:"gym"};
   }
 },
 decide(o,h){
   if(h.election(o))return h.vote(o,{giri:5,jeeva:0,hari:3});
   if(o.self.hunger>70&&o.world.food>0)return h.go("eat","kitchen");
   if(o.self.energy<28)return h.go("sleep",this.home);
   if(o.world.weather==="storm"&&!o.world.secure)return h.go("secure","hall","Windows first.");
   if(o.world.damage>0)return h.go("repair","workshop",h.chance(.2)?"One thing at a time.":"");
   if(o.world.food<5)return h.go("harvest","garden",h.chance(.2)?"I'll get supplies.":"");
   if(o.world.weather==="storm")return h.go("social","hall",h.chance(.15)?"Stay together.":"");
   if(h.chance(.7))return h.go("exercise","gym");
   if(h.chance(.4))return h.go("read","library");
   return h.go("social","hall",h.chance(.15)?"Listen first. Then decide.":"");
 }
};
