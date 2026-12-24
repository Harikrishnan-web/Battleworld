export default {
 id:"akshay", name:"Akshay Khanna", short:"Akshay", title:"The lazy genius",
 home:"akshay", start:"akshay", color:"#d49582",
 personality:"Lazy, likes relaxing, occasionally surprisingly smart. Notices important details others overlook and prefers efficient shortcuts.",
 sprite:{skin:"#c38b60",hair:"#39312c",shirt:"#a76b57",trim:"#e4b28d",pants:"#51474d",boots:"#403536",accessory:"scarf"},
 animation:{walk:4.7,idle:.7,talk:5.8,gesture:.8},
 preferences:{creativity:8,initiative:3,rest:10,social:4,fitness:2,practical:9},
 initiative(o,h){
   const fresh=o.self.lastCallEvent!==o.event.id;
   if((o.world.damage||!o.world.power)&&fresh&&o.self.energy>40)return h.invite(!o.world.power?"outage":"damage","workshop",["hari"],1,"I spotted a detail worth checking before we replace the whole machine.");
   if(o.world.food<4&&fresh&&h.chance(.5))return h.invite("shortage","kitchen",["giri"],1,"Can we avoid wasting what little food we have?");
   if(o.self.socialNeed>76&&h.chance(.35))return h.invite("friendship","hall",["sugu"],1,"Come sit down for a minute.");
   return null;
 },
 acceptInvite(o,h,i){
   if(o.self.energy<45||o.self.hunger>76)return {response:"decline",reason:"I'd rather rest or eat"};
   if(["sleep","eat"].includes(o.self.task))return {response:"defer",reason:"I'm not getting up just yet"};
   if(["invention","damage","outage","help","shortage"].includes(i.topic))return {response:"accept",reason:"There might be a simpler solution"};
   if(i.topic==="training")return {response:"decline",reason:"No thanks, I'm not exercising today"};
   if(i.topic==="storm")return {response:"accept",reason:"I should check the latch"};
   return h.chance(.4)?{response:"accept",reason:"Fine, but let's keep it short"}:{response:"decline",reason:"I'm comfortable here"};
 },
 interrupt(o,h){return o.event.id>0&&(!o.world.power||o.world.damage>1)&&o.self.energy>45&&o.self.task!=="sleep"&&o.self.task!=="repair";},
 speakBid(o,h){
   const c=o.conversation,last=c.messages.at(-1),n=c.messages.filter(x=>x.actor===this.id).length;
   if(n>=2)return 0;
   const technical=["invention","damage","outage","storm","shortage"].includes(c.topic);
   return (last?.to===this.id?9:0)+(technical&&!n?6:0)+(h.chance(.3)?2:0)-(n?3:0);
 },
 converse(o,h){
   const c=o.conversation,last=c.messages.at(-1),from=c.participants.find(p=>p.id===last?.actor)?.name?.split(" ")[0];
   const to=last?.actor,already=c.messages.some(x=>x.actor===this.id);
   const prefix=from?from+", ":"";
   if(c.topic==="training")return {speech:"I'll watch. That counts as participating, right?",stance:"observe",to};
   if(c.topic==="music")return {speech:"Something relaxing, please. No extra work.",stance:"agree",to};
   if(c.topic==="friendship")return {speech:already?"Fine, I've talked enough. Time for the sofa.":prefix+"the best part of today is that nobody asked me to fix anything. Yet.",stance:already?"close":"observe",to};
   if(already)return {speech:prefix+"fine. As long as the plan doesn't involve twice as much work as necessary.",stance:"agree",to};
   switch(c.topic){
    case "storm":return {speech:prefix+(c.commitments.some(x=>x.type==="secure")?"the windows are covered; check the workshop relay before we invent anything else.":"the hall latch is the obvious weak point. I'll check it rather than build a new window."),stance:"challenge",to,type:c.commitments.some(x=>x.type==="secure")?"repair":"secure",target:"hall"};
    case "outage":case "damage":return {speech:prefix+"the equipment has "+o.world.damage+" fault(s). Check the connector first, not the whole machine.",stance:"offer",to,type:"repair",target:"workshop"};
    case "shortage":return {speech:prefix+"we only have "+o.world.produce+" produce. Don't cook everything at once. I'll check the garden.",stance:"observe",to,type:"harvest",target:"garden"};
    case "election":return {...h.vote(o,{giri:4,akshay:2}),speech:"Whoever fixes problems without making ten more gets my vote.",stance:"observe",to};
    case "custom":return {speech:"Before we panic, can we identify one thing that actually changed?",stance:"challenge",to};
    case "heat":return {speech:"Doing less is suddenly the correct solution. I'm going to rest.",stance:"observe",to,type:"sleep",target:this.home};
    default:return {speech:prefix+h.pick(["test one part first. Please don't blow up the workshop before my nap.","the quickest solution is usually the one nobody bothers checking. Show me the simplest version.","I'll look at it after a nap. One good fix beats five complicated ones."]),stance:"challenge",to,type:"sleep",target:this.home};
   }
 },
 decide(o,h){
   if(h.election(o))return h.vote(o,{giri:4,akshay:2,hari:1});
   if(o.self.hunger>74&&o.world.food>0)return h.go("eat","kitchen","Is there anything ready to eat?");
   if(!o.world.power&&h.fresh("outage"))return h.talk("Before inventing a new machine, check the relay. A loose connection could explain it.");
   if(o.world.damage>0&&h.chance(.55))return h.go("repair","workshop",h.pick(["It's the loose fitting. Not the entire machine.","There. One screw. You can stop debating now.","The obvious part is usually the one everyone misses."]));
   if(o.world.weather==="storm"&&!o.world.secure&&h.fresh("storm"))return h.go("secure","hall","That window latch isn't closed properly. Fine, I'll check it.");
   if(o.world.food<5&&h.chance(.5))return h.go("harvest","garden","Didn't we have vegetables growing out there?");
   if(o.self.energy<55||h.chance(.64))return h.go("sleep",this.home);
   return h.go("social","hall",h.pick(["There has to be an easier way.","I noticed something. Don't make it my problem yet.","Can we solve this from the sofa?"]));
 }
};
