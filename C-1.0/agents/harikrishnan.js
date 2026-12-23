export default {
 id:"hari", name:"Harikrishnan", short:"Hari", title:"The creative king",
 home:"hari", start:"throne", color:"#d9b66d",
 personality:"Creative thinker and problem solver. Inventive, sometimes causes problems with experiments and asks friends for help. Initially king, but the crown is transferable.",
 sprite:{skin:"#d8a170",hair:"#38251f",shirt:"#944951",trim:"#f1ca72",pants:"#4a3946",boots:"#322c2d",accessory:"cloak"},
 animation:{walk:6,idle:1.4,talk:7,gesture:1.2},
 preferences:{creativity:10,initiative:9,rest:2,social:8,fitness:4,practical:7},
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
