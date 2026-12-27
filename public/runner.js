import {CONFIG} from './firebase.js';
// Public runner endpoint only. No secret belongs here.
const RUNNER_URL=''; // Set ONCE to the deployed Supabase Edge Function URL.
const SDK='https://www.gstatic.com/firebasejs/13.5.1/';
export const configured=()=>Boolean(CONFIG.firebaseConfig.apiKey&&CONFIG.firebaseConfig.authDomain&&CONFIG.firebaseConfig.projectId&&CONFIG.firebaseConfig.appId&&CONFIG.recaptchaSiteKey&&CONFIG.adminUid);
export const partiallyConfigured=()=>Boolean(Object.values(CONFIG.firebaseConfig).some(Boolean)||CONFIG.recaptchaSiteKey||CONFIG.adminUid);
export async function connect(){
 const [app,auth,db,check]=await Promise.all(['app','auth','firestore','app-check'].map(name=>import(SDK+'firebase-'+name+'.js')));
 const instance=app.initializeApp(CONFIG.firebaseConfig);
 const appCheck=check.initializeAppCheck(instance,{provider:new check.ReCaptchaEnterpriseProvider(CONFIG.recaptchaSiteKey),isTokenAutoRefreshEnabled:true});
 const authentication=auth.initializeAuth(instance,{persistence:auth.inMemoryPersistence});
 return new Store(db,auth,authentication,db.getFirestore(instance),check,appCheck);
}
// User-visible errors are bounded and never include URLs or credentials.
export function safeErrorMessage(error){
 const value=String(error?.message||error||'Unknown error.').replace(/AIza[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+/g,'[redacted]').replace(/https?:\/\/\S+/g,'[redacted]').slice(0,240),code=String(error?.code||'');
 if(/invalid-credential|wrong-password|user-not-found/.test(code))return 'Invalid administrator email or password.';
 if(/permission-denied|unauthenticated/.test(code))return 'Access denied: verify administrator UID and App Check registration.';
 return value;
}
export class Store{
 constructor(db,auth,authentication,firestore,check,appCheck){Object.assign(this,{db,auth,authentication,firestore,check,appCheck});}
 get admin(){return Boolean(CONFIG.adminUid)&&this.authentication.currentUser?.uid===CONFIG.adminUid;}
 assertAdmin(){if(!this.admin)throw Error('Administrator authentication required.');}
 watchAuth(fn){return this.auth.onAuthStateChanged(this.authentication,fn)}
 async login(email,password){await this.auth.signInWithEmailAndPassword(this.authentication,email,password);if(!this.admin){await this.logout();throw Error('This account is not the administrator.');}}
 logout(){return this.auth.signOut(this.authentication)}
 ref(id){return this.db.doc(this.firestore,'simulations',id)}
 list(fn,fail){const d=this.db;return d.onSnapshot(d.query(d.collection(this.firestore,'simulations'),d.orderBy('updatedAt','desc'),d.limit(40)),s=>fn(s.docs.map(x=>({id:x.id,...x.data()})),s.size===40?s.docs.at(-1):null),fail);}
 async older(cursor){const d=this.db,s=await d.getDocsFromServer(d.query(d.collection(this.firestore,'simulations'),d.orderBy('updatedAt','desc'),d.startAfter(cursor),d.limit(40)));return {items:s.docs.map(x=>({id:x.id,...x.data()})),cursor:s.size===40?s.docs.at(-1):null};}
 async get(id){const s=await this.db.getDocFromServer(this.ref(id));if(!s.exists())throw Error('Simulation not found.');return JSON.parse(s.data().snapshot)}
 watch(id,fn,fail){return this.db.onSnapshot(this.ref(id),s=>fn(s.exists()?JSON.parse(s.data().snapshot):null),fail)}
 async command(command,id,extra={}){this.assertAdmin();return this.request('control',{command,...(id?{id}:{}),...extra});}
 async create(w){return (await this.command('create',null,{settings:w.settings})).id;}
 async testAI(){this.assertAdmin();try{await this.check.getToken(this.appCheck,true)}catch{throw Error('App Check token unavailable. Verify Fraud Defense registration and allowed website domains.');}return this.request('test',{});}
 async resetAll(confirmation){this.assertAdmin();return this.request('reset',{confirmation});}
 async request(action,data){this.assertAdmin();if(!/^https:\/\/[a-z0-9]+\.supabase\.co\/functions\/v1\/battleworld$/.test(RUNNER_URL))throw Error('Configure the public runner URL in runner.js first.');const [token,attestation]=await Promise.all([this.authentication.currentUser.getIdToken(),this.check.getToken(this.appCheck)]);const r=await fetch(RUNNER_URL,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token,'X-Firebase-AppCheck':attestation.token},body:JSON.stringify({action,data}),signal:AbortSignal.timeout(90000)});let v;try{v=await r.json()}catch{throw Error('External runner returned an invalid response. Check its deployment.')}if(!r.ok)throw Error(v.message||'External runner request failed.');return v;}
 async resetStatus(){return this.request('resetStatus',{});}
 async events(id,cutoff,signal){
  this.assertAdmin();const d=this.db,ref=d.collection(this.firestore,'simulations',id,'events'),out=[];let last=null;
  while(true){signal?.throwIfAborted();const clauses=[...(Number.isFinite(cutoff)?[d.where('seq','<=',cutoff)]:[]),d.orderBy('seq'),...(last?[d.startAfter(last)]:[]),d.limit(250)],s=await d.getDocsFromServer(d.query(ref,...clauses));signal?.throwIfAborted();for(const x of s.docs){const e=x.data();out.push({...e,frame:JSON.parse(e.frame)});}if(s.size<250)break;last=s.docs.at(-1);}
  return out;
 }
}
