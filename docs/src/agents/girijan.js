import {freshVote,act,go,fresh,choose} from "./shared.js";
export const girijan={
 id:"giri",name:"Girijan",short:"Girijan",initials:"G",color:"#ac9acb",home:"giri",role:"Calm musical philosopher",
 personality:"Passionate about music, always practical, philosophical and calm. Thinks through consequences and finds balanced solutions, mediating disagreements rather than escalating them.",
 start:"music",
 decide(o,r){
   if(o.event.kind==="election"&&o.self.vote===null&&freshVote(o))return act("nominate","","hari");
   if(o.world.weather==="storm"&&!o.world.secure)return go(o,"hall",act("secure","Secure the castle first. Everything else can wait."));
   if(o.world.damage>0||o.world.power==="off")return go(o,"workshop",act("repair","Let's isolate the fault and restore the essentials."));
   if(o.world.food<4)return go(o,"kitchen",act("inventory","Count supplies, then make a fair plan."));
   if(o.event.kind==="custom"&&fresh(o,"speak"))return act("speak","Let's distinguish what we can control from what we cannot.");
   if(r()<.6)return go(o,"music",act("music",r()<.4?"A little music might help us think clearly.":""));
   return go(o,"hall",act("speak",choose(["The simplest solution is often the most practical.","We don't need to agree on everything to cooperate.","Let's take a breath before deciding."],r)));
 }
};
