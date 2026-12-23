export default {
 id:"akshay", name:"Akshay Khanna", short:"Akshay", title:"The lazy genius",
 home:"akshay", start:"akshay", color:"#d49582",
 personality:"Lazy, likes relaxing, occasionally surprisingly smart. Notices important details others overlook and prefers efficient shortcuts.",
 sprite:{skin:"#c38b60",hair:"#39312c",shirt:"#a76b57",trim:"#e4b28d",pants:"#51474d",boots:"#403536",accessory:"scarf"},
 animation:{walk:4.7,idle:.7,talk:5.8,gesture:.8},
 preferences:{creativity:8,initiative:3,rest:10,social:4,fitness:2,practical:9},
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
