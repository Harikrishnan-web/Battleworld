export default {
 id:"giri", name:"Girijan", short:"Giri", title:"The musical philosopher",
 home:"giri", start:"music", color:"#b0a0d5",
 personality:"Passionate about music, philosophical, calm, practical. Thinks carefully and balances consequences; mediates disagreements and solves problems effectively.",
 sprite:{skin:"#be8a67",hair:"#342c36",shirt:"#77629a",trim:"#d2bceb",pants:"#45435f",boots:"#302e3c",accessory:"lute"},
 animation:{walk:5.8,idle:1.25,talk:5.5,gesture:1.1},
 preferences:{creativity:9,initiative:8,rest:5,social:7,fitness:4,practical:10},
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
