export default {
 id:"jeeva", name:"Jeeva", short:"Jeeva", title:"The silent athlete",
 home:"jeeva", start:"gym", color:"#92c5a7",
 personality:"Quiet male athlete, excellent soft skills and physical fitness. Speaks rarely, listens carefully, and offers concise, useful words. Helps through action.",
 sprite:{skin:"#a76e45",hair:"#2d2824",shirt:"#4f9277",trim:"#b8d6a0",pants:"#384c45",boots:"#2d332e",accessory:"headband"},
 animation:{walk:7.8,idle:1.1,talk:5,gesture:0.7},
 preferences:{creativity:5,initiative:8,rest:3,social:5,fitness:10,practical:9},
 initiative(o,h){
   const fresh=o.self.lastCallEvent!==o.event.id;
   // In immediate danger he usually acts, instead of convening a meeting.
   if(o.world.weather==="storm"&&!o.world.secure)return null;
   if(o.world.food<4&&fresh&&h.chance(.4))return h.invite("shortage","garden",["giri"],1,"Can you help gather supplies?");
   if(o.self.socialNeed>62&&o.self.energy>65&&h.chance(.45))return h.invite("training","gym",["hari","sugu"],1,"Join me for training?");
   return null;
 },
 acceptInvite(o,h,i){
   if(o.self.energy<25||o.self.hunger>84)return {response:"decline",reason:"Need to rest or eat"};
   if(["secure","repair","harvest","eat"].includes(o.self.task))return {response:"defer",reason:"Finishing the task first"};
   if(i.topic==="storm"&&!o.world.secure&&o.self.room!=="hall")return {response:"accept",reason:"I'll help keep everyone safe"};
   if(["training","storm","shortage","damage","outage","help","election"].includes(i.topic))return {response:"accept",reason:"I'll be there"};
   return {response:o.self.socialNeed>45||h.chance(.35)?"accept":"decline",reason:"I prefer action over a long talk"};
 },
 interrupt(o,h){return o.event.id>0&&o.world.weather==="storm"&&!o.world.secure&&o.self.task!=="secure"||o.event.id>0&&o.world.food<3&&o.self.task!=="harvest";},
 speakBid(o,h){
   const c=o.conversation,last=c.messages.at(-1),n=c.messages.filter(x=>x.actor===this.id).length;
   if(n)return 0;
   if(last?.to===this.id||["storm","training","shortage","help","damage","outage"].includes(c.topic))return 7;
   return h.chance(.25)?3:0;
 },
 converse(o,h){
   const c=o.conversation,last=c.messages.at(-1),secured=c.commitments.some(x=>x.type==="secure");
   if(c.messages.some(m=>m.actor===this.id))return {speech:"",stance:"listen"};
   const to=last?.actor;
   if(c.topic==="training")return {speech:"Let's train together. Start slow.",stance:"offer",to,type:"exercise",target:"gym"};
   if(c.topic==="music")return {speech:"A quiet break sounds good.",stance:"agree",to};
   if(c.topic==="friendship")return {speech:"I'm doing fine. Good to see you.",stance:"agree",to};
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
