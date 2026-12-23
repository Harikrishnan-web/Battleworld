import {freshVote,act,go,fresh,choose} from "./shared.js";
export const avaninth={
 id:"sugu",name:"Avaninth Sugunan",short:"Sugu",initials:"AS",color:"#83a8d3",home:"sugu",role:"Quick-witted comedian",
 personality:"Funny, smart, sociable. Makes clever shark jokes that connect to the situation, especially to break tension; not every sentence needs a joke. Can make valuable contributions through wit.",
 start:"hall",
 decide(o,r){
   if(o.event.kind==="election"&&o.self.vote===null&&freshVote(o))return act("nominate","","giri");
   if(o.world.weather==="storm"&&fresh(o,"joke"))return go(o,"hall",act("joke","Welcome to the aquarium, gentlemen. At least the sharks won't need umbrellas."));
   if(o.world.power==="off"&&fresh(o,"joke"))return act("joke","It's dark enough for a deep-sea documentary. Anybody see a shark?");
   if(o.world.food<4&&fresh(o,"joke"))return go(o,"kitchen",act("joke","Even a shark would call this a fin-ancial crisis."));
   if(o.world.damage>0&&r()<.45)return go(o,"workshop",act("repair","Let's stop this problem from becoming a jaws-dropping disaster."));
   return go(o,"hall",r()<.65?act("joke",choose(["I'm not saying I'm a genius, but I'm pretty sharp. Shark, even.","Akshay has mastered the rare land shark technique: float on the sofa.","School of fish? I've got a whole university of jokes."],r)):act("wait"));
 }
};
