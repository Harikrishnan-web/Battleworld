// Run before deploying. No secrets are printed; no Firebase writes are made.
import {readFile,access} from 'node:fs/promises';
const required=['firebase.json','firestore.rules','public/firebase.js','public/index.html','public/boot.js','public/god.js','public/environment.js','public/plot.js','public/playback.js','public/duties.js','public/dialogue.js','public/client.js','public/decision.js','public/story.js','public/chronicle.js','public/style.css',...['harikrishnan','jeeva','akshay','avaninth','girijan','witch'].map(id=>'public/agents/'+id+'.js')];
try{
 for(const path of required)await access(new URL(path,import.meta.url));
 const raw=await readFile(new URL('public/firebase.js',import.meta.url),'utf8');
 const {CONFIG}=await import('data:text/javascript;base64,'+Buffer.from(raw).toString('base64'));
 const valid=v=>typeof v==='string'&&v.trim().length>0&&!/^(paste|replace|your[_ -])/i.test(v.trim());
 const missing=['apiKey','authDomain','projectId','appId'].filter(k=>!valid(CONFIG?.firebaseConfig?.[k]));
 for(const k of ['recaptchaSiteKey','adminUid'])if(!valid(CONFIG?.[k]))missing.push(k);
 if(missing.length)throw Error('Complete existing public/firebase.js: '+missing.join(', ')+'. Do not deploy the blank template.');
 if(CONFIG.firebaseConfig.projectId!=='battleworld-d6ea4')throw Error('Firebase PROJECT ID does not match Battleworld.');
 const rules=await readFile(new URL('firestore.rules',import.meta.url),'utf8');
 const uids=[...rules.matchAll(/request\.auth\.uid\s*==\s*["']([^"']+)["']/g)].map(m=>m[1]);
 if(!uids.includes(CONFIG.adminUid))throw Error('Administrator UID differs between Firebase config and Firestore rules.');
 if(!/data\.mode\s+is\s+string/.test(rules))throw Error('Old story-mode rules detected. Use the included Firestore rules.');
 const spec=JSON.parse(await readFile(new URL('firebase.json',import.meta.url),'utf8'));
 if(spec.hosting?.public!=='public'||spec.firestore?.rules!=='firestore.rules')throw Error('Wrong Firebase project root or configuration.');
 const page=await readFile(new URL('public/index.html',import.meta.url),'utf8');
 if(!page.includes('v10.7')||!page.includes('boot.js?v=10.7'))throw Error('Version mismatch in uploaded files.');
 console.log('Battleworld V10.7 preflight passed. Project, required files, configuration and administrator UID match. No network requests made.');
}catch(e){console.error('Preflight failed:',String(e?.message||e).replace(/AIza[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+/g,'[redacted]'));process.exitCode=1;}
