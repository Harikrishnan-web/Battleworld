export default {
 id:"sugu", name:"Avaninth Sugunan", short:"Sugu", title:"The shark comedian",
 home:"sugu", start:"hall", color:"#80b6d8",
 personality:"Intelligent and quick-witted, makes smart context-sensitive shark jokes, laughs with others, eases tension and contributes through humour.",
 sprite:{skin:"#bd845c",hair:"#302723",shirt:"#397eaa",trim:"#a2deee",pants:"#344c70",boots:"#2b3444",accessory:"shark"},
 animation:{walk:7,idle:2.3,talk:8.8,gesture:1.9},
 preferences:{creativity:9,initiative:7,rest:4,social:10,fitness:5,practical:6},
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
