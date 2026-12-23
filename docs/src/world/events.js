export const scenarios={
 storm:{label:"Storm approaches",text:"A severe thunderstorm approaches the castle.",patch:{weather:"storm",secure:false}},
 outage:{label:"Power failure",text:"The castle loses electrical power.",patch:{power:"off"}},
 shortage:{label:"Food shortage",text:"The kitchen is running dangerously low on food.",patch:{food:2}},
 damage:{label:"Equipment failure",text:"An essential part of the castle's equipment breaks.",patch:{damage:2}},
 election:{label:"Call a royal election",text:"The residents are invited to nominate the next ruler. Three matching nominations transfer the crown.",patch:{}},
 calm:{label:"Clear the weather",text:"The skies clear and calm returns.",patch:{weather:"clear"}}
};
export function interpret(text){
 const value=text.trim().slice(0,500);
 if(!value)throw new Error("Enter a situation first.");
 const lower=value.toLowerCase();
 const kind=/clear skies|storm.*(ends|over)|weather.*clear/.test(lower)?"calm":/election|choose.*(king|ruler)/.test(lower)?"election":/storm|thunder|heavy rain/.test(lower)?"storm":/power cut|blackout|power failure|electricity.*(off|fail|lost)/.test(lower)?"outage":/food shortage|no food|running out of food/.test(lower)?"shortage":/equipment.*(break|fail)|broken.*equipment/.test(lower)?"damage":/clear skies|storm.*(ends|over)|weather.*clear/.test(lower)?"calm":"custom";
 return {kind,text:value,patch:scenarios[kind]?.patch??{}};
}
