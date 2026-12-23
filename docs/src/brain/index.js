export const rulesBrain={name:"Rules",async decide(agent,observation,random){return agent.decide(observation,random)}};
export function modelBrain(){
 return {name:"Ollama",async decide(agent,observation){
   const res=await fetch("/api/decide",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:agent.id,observation}),signal:AbortSignal.timeout(120000)});
   if(!res.ok){const detail=await res.json().catch(()=>({}));throw Error(detail.error||"Model server unavailable.");}
   return await res.json();
 }};
}
