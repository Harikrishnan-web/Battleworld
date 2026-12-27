// Minimal Firestore REST adapter; server credentials never enter the browser.
import {SignJWT,importPKCS8} from 'npm:jose@6.1.0';
const env=k=>Deno.env.get(k);
const project=env('FIREBASE_PROJECT_ID')||'battleworld-d6ea4';
const database='projects/'+project+'/databases/(default)';
const base='https://firestore.googleapis.com/v1/'+database+'/documents';
let access,accessExpiry=0;
async function credentials(){
 if(access&&Date.now()<accessExpiry)return access;
 const service=JSON.parse(env('FIREBASE_SERVICE_ACCOUNT')||'{}');
 if(service.project_id!==project||!service.client_email||!service.private_key)throw Error('Server Firestore credentials not configured for this project.');
 const key=await importPKCS8(service.private_key,'RS256');
 const assertion=await new SignJWT({scope:'https://www.googleapis.com/auth/datastore'}).setProtectedHeader({alg:'RS256'}).setIssuer(service.client_email).setAudience('https://oauth2.googleapis.com/token').setIssuedAt().setExpirationTime('1h').sign(key);
 const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('Firestore service account authorization failed.');
 const value=await response.json();access=value.access_token;accessExpiry=Date.now()+(value.expires_in-60)*1000;return access;
}
export class FirestoreError extends Error{constructor(status,code){super('Firestore request failed: '+code+' ('+status+').');this.status=status;this.code=code}}
async function request(path,{method='GET',body,missing=false}={}){
 const response=await fetch(base+path,{method,headers:{Authorization:'Bearer '+await credentials(),'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});
 if(missing&&response.status===404)return null;
 let value;try{value=await response.json()}catch{value={}};
 if(!response.ok)throw new FirestoreError(response.status,value.error?.status||'UNKNOWN');
 return value;
}
const name=path=>database+'/documents/'+path;
const encodePath=path=>path.split('/').map(encodeURIComponent).join('/');
function encode(v){
 if(v===null)return {nullValue:null};
 if(v instanceof Date)return {timestampValue:v.toISOString()};
 if(typeof v==='string')return {stringValue:v};
 if(typeof v==='boolean')return {booleanValue:v};
 if(typeof v==='number')return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};
 if(Array.isArray(v))return {arrayValue:{values:v.map(encode)}};
 if(v&&typeof v==='object')return {mapValue:{fields:fields(v)}};
 throw Error('Unsupported Firestore field.');
}
function fields(v){return Object.fromEntries(Object.entries(v).filter(([,x])=>x!==undefined).map(([k,x])=>[k,encode(x)]))}
function decode(v){
 if(!v||'nullValue'in v)return null;
 if('integerValue'in v)return Number(v.integerValue);
 if('doubleValue'in v)return v.doubleValue;
 if('booleanValue'in v)return v.booleanValue;
 if('stringValue'in v)return v.stringValue;
 if('timestampValue'in v)return v.timestampValue;
 if('arrayValue'in v)return (v.arrayValue.values||[]).map(decode);
 if('mapValue'in v)return unpack(v.mapValue.fields);
 return null;
}
const unpack=f=>Object.fromEntries(Object.entries(f||{}).map(([k,v])=>[k,decode(v)]));
const snapshot=v=>({exists:!!v?.fields,data:()=>v?.fields?unpack(v.fields):undefined});
const collection=path=>({path,doc:(id=crypto.randomUUID())=>doc(path+'/'+id)});
const doc=path=>({path,id:path.split('/').at(-1),collection:id=>collection(path+'/'+id),get:()=>read(path)});
async function read(path,transaction){return snapshot(await request('/'+encodePath(path)+(transaction?'?transaction='+encodeURIComponent(transaction):''),{missing:true}));}
const update=(r,value,merge=false,exists=false)=>({update:{name:name(r.path),fields:fields(value)},...(merge?{updateMask:{fieldPaths:Object.keys(value)}}:{}),...(exists?{currentDocument:{exists:true}}:{})});
async function tx(fn){
 for(let attempt=0;attempt<4;attempt++){
  const {transaction}=await request(':beginTransaction',{method:'POST',body:{}});
  const writes=[],writer={get:r=>read(r.path,transaction),set:(r,v,opt)=>writes.push(update(r,v,!!opt?.merge)),update:(r,v)=>writes.push(update(r,v,true,true))};
  try{
   const result=await fn(writer);
   if(writes.length)await request(':commit',{method:'POST',body:{transaction,writes}});
   else await request(':rollback',{method:'POST',body:{transaction}});
   return result;
  }catch(e){
   try{await request(':rollback',{method:'POST',body:{transaction}})}catch{}
   if((e.code==='ABORTED'||e.status===409)&&attempt<3){await new Promise(r=>setTimeout(r,100*(attempt+1)));continue;}
   throw e;
  }
 }
}
export const FieldValue={serverTimestamp:()=>new Date()};
export const db={doc,collection,runTransaction:tx,
 async list(path,pageSize=200){let pageToken='';do{const q=new URLSearchParams({pageSize:String(pageSize),showMissing:'true','mask.fieldPaths':'seq',...(pageToken?{pageToken}:{})});const value=await request('/'+encodePath(path)+'?'+q);const rows=(value.documents||[]).map(v=>v.name.slice(database.length+'/documents/'.length));if(rows.length)return rows;pageToken=value.nextPageToken||'';}while(pageToken);return [];},
 async collectionIds(path){const result=await request('/'+encodePath(path)+':listCollectionIds',{method:'POST',body:{pageSize:100}});return result.collectionIds||[];},
 async delete(paths){if(paths.length)await request(':commit',{method:'POST',body:{writes:paths.map(path=>({delete:name(path)}))}});}
};
