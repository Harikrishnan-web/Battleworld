import {freshVote,act,go,fresh,choose} from "./shared.js";
export const akshay={
 id:"akshay",name:"Akshay Khanna",short:"Akshay",initials:"AK",color:"#c08272",home:"akshay",role:"Lazy detail specialist",
 personality:"Lazy and comfortably unbothered, but unexpectedly clever when something catches his attention. Spots small details others miss and prefers efficient shortcuts.",
 start:"akshay",
 decide(o,r){
   if(o.event.kind==="election"&&o.self.vote===null&&freshVote(o))return act("nominate","","akshay");
   if(o.world.power==="off"&&fresh(o,"speak"))return act("speak","Before anyone rebuilds the castle, check the power relay.");
   if(o.world.damage>0&&r()<.7)return go(o,"workshop",act("repair","That loose connection is the actual problem."));
   if(o.world.weather==="storm"&&fresh(o,"speak"))return act("speak","Wake me if the roof starts leaking. Actually, check the windows.");
   if(o.world.food<4&&fresh(o,"inventory"))return go(o,"kitchen",act("inventory","Did anyone check the back shelf?"));
   if(r()<.7)return go(o,"akshay",act("rest"));
   return go(o,"hall",act("speak",choose(["There is probably a much easier way to do that.","I noticed something everyone else missed.","Can we solve this without getting up?"],r)));
 }
};
