import {freshVote,act,go} from "./shared.js";
export const jeeva={
 id:"jeeva",name:"Jeeva",short:"Jeeva",initials:"J",color:"#85b6a3",home:"jeeva",role:"Quiet athlete",
 personality:"A silent, fit sports enthusiast with strong soft skills. Listens much more than he speaks. Short, precise and valuable advice. Helps through actions, not chatter.",
 start:"gym",
 decide(o,r){
   if(o.event.kind==="election"&&o.self.vote===null&&freshVote(o))return act("nominate","","giri");
   if(o.world.weather==="storm"&&!o.world.secure)return go(o,"hall",act("secure","Windows first."));
   if(o.world.damage>0)return go(o,"workshop",act("repair",r()<.3?"One thing at a time.":""));
   if(o.world.food<4)return go(o,"kitchen",act("inventory","Share equally."));
   if(o.world.weather==="storm")return go(o,"hall",r()<.2?act("speak","Stay together."):act("wait"));
   return r()<.75?go(o,"gym",act("exercise")):go(o,"hall",r()<.15?act("speak","Let's listen first."):act("wait"));
 }
};
