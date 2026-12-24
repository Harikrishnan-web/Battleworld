export default {
 id:"sugu", name:"Avaninth Sugunan", short:"Sugu", title:"The shark comedian",
 home:"sugu", start:"hall", color:"#80b6d8",
 personality:"Intelligent and quick-witted, makes smart context-sensitive shark jokes, laughs with others, eases tension and contributes through humour.",
 sprite:{skin:"#bd845c",hair:"#302723",shirt:"#397eaa",trim:"#a2deee",pants:"#344c70",boots:"#2b3444",accessory:"shark"},
 animation:{walk:7,idle:2.3,talk:8.8,gesture:1.9},
 preferences:{creativity:9,initiative:7,rest:4,social:10,fitness:5,practical:6},
 initiative(o,h){
   const fresh=o.self.lastCallEvent!==o.event.id;
   if(o.event.kind==="festival"&&fresh)return h.invite("festival","hall",["giri","hari","jeeva"],4,"Everyone needs a celebration and a few fin-tastic jokes.");
   if(o.self.socialNeed>51&&h.chance(.75))return h.invite("friendship",h.pick(["courtyard","hall","dining"]),["akshay","jeeva","hari"],h.chance(.4)?3:2,"I haven't caught up with you lot. Let's hang out.");
   if(o.world.weather==="storm"&&!o.world.secure&&fresh&&h.chance(.25))return h.invite("storm","hall",["jeeva","giri"],2,"This aquarium is getting out of hand. Let's talk.");
   return null;
 },
 acceptInvite(o,h,i){
   if(o.self.energy<23||o.self.hunger>85)return {response:"decline",reason:"Even sharks need food and sleep"};
   if(["repair","cook","eat"].includes(o.self.task))return {response:"defer",reason:"Finishing this, then I'll join"};
   return {response:"accept",reason:"Sounds fin-tastic; I'll join"};
 },
 interrupt(o,h){return o.event.id>0&&o.event.kind==="festival"&&o.self.energy>35&&o.self.hunger<75&&o.self.task!=="eat";},
 speakBid(o,h){
   const c=o.conversation,last=c.messages.at(-1),n=c.messages.filter(x=>x.actor===this.id).length;
   if(n>=2||n&&last?.stance==="joke")return 0;
   return (last?.to===this.id?8:0)+(!n?5:1)+(c.topic==="friendship"||c.topic==="festival"?3:0)+(h.chance(.65)?2:0);
 },
 converse(o,h){
   const c=o.conversation,last=c.messages.at(-1),to=last?.actor;
   const name=c.participants.find(p=>p.id===to)?.name?.split(" ")[0];
   const p=name?name+", ":"";
   if(c.topic==="training")return {speech:p+"a shark never skips fin day. Let's see if I can keep up.",stance:"joke",to,type:"exercise",target:"gym"};
   if(c.topic==="music")return {speech:p+"play something with a good bass line. Sharks love bass!",stance:"joke",to};
   if(c.topic==="friendship")return {speech:p+h.pick(["my jokes have been swimming around my head all day. How's yours?","I missed this school of friends. Even sharks need company."]),stance:"joke",to};
   const choices={
    storm:["are we building a castle or an aquarium? I'll help before the sharks move in.","even a shark would ask for an umbrella. Let's keep everybody dry."],
    outage:["we've gone deep-sea mode. Good thing sharks don't need a lamp!","this is a blackout, not a submarine tour. Let's fix it."],
    shortage:["this isn't just a food shortage, it's a fin-ancial crisis. I'll help gather supplies.","a school of sharks would call this a very disappointing lunch."],
    damage:["that repair is looking jaws-droppingly complicated. Let's not make it a sequel.","that's a pretty big bite out of our equipment budget!"],
    election:["the only party I represent is the shark party. But seriously, vote for a good listener.","if the crown had fins, I'd be an excellent candidate."],
    heat:["a heatwave? I'm starting to miss the ocean.","our castle has become a shark-sized oven. Time to cool off."],
    festival:["finally, a school of party fish! Giri, I expect a live performance.","I promise the shark jokes will be off the scales tonight."],
    custom:["whatever GOD sends us, a shark would call it a change of current. We'll figure it out."],
    everyday:["a clever shark always has a backup fin. Hari, maybe test your invention in small doses.","Akshay has invented the land-shark technique: float on the sofa.","I support the plan, as long as it doesn't turn into another jaws-dropping disaster."],
    morning:["a clever shark always has a backup fin. Hari, maybe test your invention in small doses.","Akshay has invented the land-shark technique: float on the sofa."]
   };
   const text=p+h.pick(choices[c.topic]||choices.everyday);
   const action=c.topic==="election"?h.vote(o,{giri:4,jeeva:3}):c.topic==="shortage"?{type:"harvest",target:"garden"}:["damage","outage"].includes(c.topic)?{type:"repair",target:"workshop"}:{};
   return {...action,speech:text,stance:"joke",to};
 },
 decide(o,h){
   if(h.election(o))return h.vote(o,{giri:4,jeeva:3,hari:2});
   if(o.self.hunger>70&&o.world.food>0)return h.go("eat","kitchen","Even sharks need breakfast.");
   if(o.self.energy<29)return h.go("sleep",this.home);
   if(o.world.weather==="storm"&&h.fresh("storm"))return h.go("joke","hall",h.pick(["Welcome to the castle aquarium. My people are finally represented.","Even a shark would ask for an umbrella in this weather.","The weather forecast said showers. It forgot to mention the ocean."]));
   if(!o.world.power&&h.fresh("outage"))return h.go("joke","hall","We've gone full deep-sea documentary. Anybody see a submarine?");
   if(o.world.food<5&&h.fresh("shortage"))return h.go("joke","hall","This isn't a food shortage. It's a fin-ancial crisis.");
   if(o.world.damage>0&&h.chance(.42))return h.go("repair","workshop","Time to stop this from becoming a jaws-dropping disaster.");
   if(!h.recent("joke",25)&&h.chance(.68))return h.go("joke","hall",h.pick(["What do you call a clever shark? Well, you're looking at one.","Akshay has mastered the land shark technique: float on the sofa.","A school of fish sounds great until the shark becomes the teacher.","I tried to play hide and seek with a shark. The idea was fin-tastic."]));
   return h.go("social",h.chance(.5)?"courtyard":"hall","Anyone up for a conversation?");
 }
};
