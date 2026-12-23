export default {
 id:"jeeva", name:"Jeeva", short:"Jeeva", title:"The silent athlete",
 home:"jeeva", start:"gym", color:"#92c5a7",
 personality:"Quiet male athlete, excellent soft skills and physical fitness. Speaks rarely, listens carefully, and offers concise, useful words. Helps through action.",
 sprite:{skin:"#a76e45",hair:"#2d2824",shirt:"#4f9277",trim:"#b8d6a0",pants:"#384c45",boots:"#2d332e",accessory:"headband"},
 animation:{walk:7.8,idle:1.1,talk:5,gesture:0.7},
 preferences:{creativity:5,initiative:8,rest:3,social:5,fitness:10,practical:9},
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
