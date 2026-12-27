// Supabase's own gateway JWT verification is disabled only to accept Firebase tokens.
// Every privileged request is verified here against Google's signing keys.
import {createRemoteJWKSet, jwtVerify, decodeProtectedHeader, importX509} from 'npm:jose@6.1.0';
import {worldControl,testAI,runKingdoms,resetBattleworld,resetStatus} from './engine.js';
const env=(k)=>Deno.env.get(k)||'';
const project=env('FIREBASE_PROJECT_ID')||'battleworld-d6ea4';
const projectNumber=env('FIREBASE_PROJECT_NUMBER')||'181258761710';
const appId=env('FIREBASE_APP_ID')||'1:181258761710:web:a1f7e23cfb3ba3d72e4aff';
const uid=env('FIREBASE_ADMIN_UID');
const trustedOrigins=new Set(['https://'+project+'.web.app','https://'+project+'.firebaseapp.com']);
const appKeys=createRemoteJWKSet(new URL('https://firebaseappcheck.googleapis.com/v1/jwks'),{cacheMaxAge:3600000});
let certs={},expires=0;
const safe=(e)=>String(e?.message||'Runner failed.').replace(/AIza[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+/g,'[redacted]').replace(/https?:\/\/\S+/g,'[redacted]').slice(0,200);
async function firebaseAuth(req){
 if(!uid)throw Error('Server administrator UID not configured.');
 const token=(req.headers.get('authorization')||'').replace(/^Bearer /,'');
 const attestation=req.headers.get('x-firebase-appcheck')||'';
 if(!token||!attestation)throw Error('Authentication and App Check are required.');
 const {kid,alg}=decodeProtectedHeader(token);
 if(!kid||alg!=='RS256')throw Error('Invalid sign-in token.');
 if(Date.now()>expires||!certs[kid]){
  const r=await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',{signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('Sign-in verification unavailable.');
  certs=await r.json();
  expires=Date.now()+1000*Math.min(3600,Number(r.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]||300));
 }
 if(!certs[kid])throw Error('Unknown signing key.');
 const {payload}=await jwtVerify(token,await importX509(certs[kid],'RS256'),{algorithms:['RS256'],issuer:'https://securetoken.google.com/'+project,audience:project,requiredClaims:['exp','iat','sub','auth_time']});
 if(payload.sub!==uid||Number(payload.iat)>Date.now()/1000+60||Number(payload.auth_time)>Date.now()/1000+60)throw Error('Administrator authorization required.');
 const result=await jwtVerify(attestation,appKeys,{algorithms:['RS256'],issuer:'https://firebaseappcheck.googleapis.com/'+projectNumber,audience:'projects/'+projectNumber,requiredClaims:['exp','sub']});
 if(result.protectedHeader.typ!=='JWT'||result.payload.sub!==appId)throw Error('App Check must belong to the registered Battleworld app.');
 return {uid,token:payload};
}
function secureEqual(a,b){const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);let d=x.length^y.length;for(let i=0;i<Math.max(x.length,y.length);i++)d|=(x[i]||0)^(y[i]||0);return d===0;}
const status={'permission-denied':403,'failed-precondition':409,'invalid-argument':400,'not-found':404,'resource-exhausted':429};
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'';
 const cors=trustedOrigins.has(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Authorization, Content-Type, X-Firebase-AppCheck','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'}:{};
 const json=(body,s=200)=>new Response(JSON.stringify(body),{status:s,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
 if(req.method==='OPTIONS')return trustedOrigins.has(origin)?new Response(null,{status:204,headers:cors}):json({message:'Origin not allowed.'},403);
 if(req.method!=='POST')return json({message:'POST required.'},405);
 // Cron uses a private randomly generated token. It cannot invoke admin methods.
 if(req.headers.has('x-battleworld-cron')){
  const secret=env('CRON_SECRET');
  if(origin||secret.length<32||!secureEqual(req.headers.get('x-battleworld-cron')||'',secret))return json({message:'Not authorized.'},403);
  try{await runKingdoms();return json({ok:true});}catch(e){console.error(safe(e));return json({message:'Scheduled runner failed. See logs.'},500);}
 }
 if(!trustedOrigins.has(origin))return json({message:'Origin not allowed.'},403);
 let auth;try{auth=await firebaseAuth(req)}catch{return json({message:'Access denied. Verify administrator UID, Firebase sign-in and App Check.'},403);}
 try{
  if(Number(req.headers.get('content-length')||0)>12000)return json({message:'Request too large.'},413);
  const raw=await req.text();if(raw.length>12000)return json({message:'Request too large.'},413);
  const {action,data}=JSON.parse(raw),call={auth,data:data||{}};
  switch(action){
   case 'control':return json(await worldControl(call));
   case 'test':return json(await testAI(call));
   case 'reset':return json(await resetBattleworld(call));
   case 'resetStatus':return json(await resetStatus(call));
   default:return json({message:'Unknown operation.'},400);
  }
 }catch(e){const code=e?.code||'';return json({message:status[code]?safe(e):'Runner failed. Check its private logs.'},status[code]||500);}
});
