// Run before deploying. No secrets are printed; no Firebase writes are made.
import {readFile,access} from 'node:fs/promises';
const required=['firebase.json','public/firebase.js','public/index.html','public/boot.js','public/god.js','public/environment.js','public/plot.js','public/playback.js','public/dynamics.js','public/public-replay.js','public/duties.js','public/dialogue.js','public/client.js','public/decision.js','public/story.js','public/chronicle.js','public/style.css',...['harikrishnan','jeeva','akshay','avaninth','girijan','witch'].map(id=>'public/agents/'+id+'.js')];
try{
 for(const path of required)await access(new URL(path,import.meta.url));
 const raw=await readFile(new URL('public/firebase.js',import.meta.url),'utf8');
 const {CONFIG}=await import('data:text/javascript;base64,'+Buffer.from(raw).toString('base64'));
 const valid=v=>typeof v==='string'&&v.trim().length>0&&!/^(paste|replace|your[_ -])/i.test(v.trim());
 const missing=['apiKey','authDomain','projectId','appId'].filter(k=>!valid(CONFIG?.firebaseConfig?.[k]));
 for(const k of ['recaptchaSiteKey','adminUid'])if(!valid(CONFIG?.[k]))missing.push(k);
 if(missing.length)throw Error('Complete existing public/firebase.js: '+missing.join(', ')+'. Do not deploy the blank template.');
 if(CONFIG.firebaseConfig.projectId!=='battleworld-d6ea4')throw Error('Firebase PROJECT ID does not match Battleworld.');
 const spec=JSON.parse(await readFile(new URL('firebase.json',import.meta.url),'utf8'));
 if(spec.hosting?.public!=='public')throw Error('Wrong Firebase project root or configuration.');
 const page=await readFile(new URL('public/index.html',import.meta.url),'utf8');
 if(!page.includes('v10.8')||!page.includes('boot.js?v=10.8'))throw Error('Version mismatch in uploaded files.');
 console.log('Battleworld V10.8 preflight passed. Project and local configuration are complete. Existing deployed Firestore rules are unchanged. No network requests made.');
}catch(e){console.error('Preflight failed:',String(e?.message||e).replace(/AIza[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+/g,'[redacted]'));process.exitCode=1;}
