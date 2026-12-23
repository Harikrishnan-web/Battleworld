import {freshVote,act,go,fresh,choose} from "./shared.js";
export const harikrishnan={
 id:"hari",name:"Harikrishnan",short:"Hari",initials:"HK",color:"#c8aa63",home:"hari",role:"Creative problem solver",
 personality:"Inventive and unconventional. Solves problems creatively, sometimes accidentally creates new ones, then asks his friends for support. Initially king, but loyalty to friends matters more than the crown.",
 start:"throne",
 decide(o,r){
   if(o.event.kind==="election"&&o.self.vote===null&&freshVote(o))return act("nominate","","giri");
   if(o.world.power==="off")return go(o,"workshop",act("repair","I have an idea for the backup power. Akshay, could you check it with me?"));
   if(o.world.damage>0)return go(o,"workshop",act("repair","Let's tackle the damage together. I could use another pair of hands."));
   if(o.world.weather==="storm"&&fresh(o,"speak"))return act("speak","We should make a plan before this storm gets worse. Any suggestions?");
   if(o.world.food<4)return go(o,"kitchen",act("inventory","Let's invent something with what we have left."));
   if(o.event.kind==="custom"&&fresh(o,"speak"))return act("speak","This changes things. Could we approach it from another angle?");
   if(r()<.34)return go(o,"workshop",act("experiment",choose(["I've got a new design. What could possibly go wrong?","I think I can make this more efficient."],r)));
   return go(o,o.king===o.self.id?"throne":"hall",act("speak",choose(["Anyone have a better idea?","Let's start something useful today.","What would make the castle better?"],r)));
 }
};
