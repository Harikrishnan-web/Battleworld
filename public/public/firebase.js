export const CONFIG = {
  firebaseConfig: {
    apiKey: "AIzaSyBed4x7gmy5ixigF5-mq1xUyiFG_isJVy8",
    authDomain: "battleworld-d6ea4.firebaseapp.com",
    projectId: "battleworld-d6ea4",
    appId: "1:181258761710:web:a1f7e23cfb3ba3d72e4aff"
  },

  recaptchaSiteKey: "6LeCT1EuAAAAADr0A_ql7LU7ficmfSMhybERkIlh",
  adminUid: "gAt41nqluiR71HEITNegX0z39nH3",
  model: "gemini-3.5-flash-lite",
  replayProtection: true
};
const SDK='https://www.gstatic.com/firebasejs/13.5.1/';
export const configured=()=>Boolean(CONFIG.firebaseConfig.apiKey&&CONFIG.firebaseConfig.authDomain&&CONFIG.firebaseConfig.projectId&&CONFIG.firebaseConfig.appId&&CONFIG.recaptchaSiteKey&&CONFIG.adminUid);
export const partiallyConfigured=()=>Boolean(Object.values(CONFIG.firebaseConfig).some(Boolean)||CONFIG.recaptchaSiteKey||CONFIG.adminUid);
export async function connect(){
 const [app,auth,db,check,func]=await Promise.all(['app','auth','firestore','app-check','functions'].map(name=>import(SDK+'firebase-'+name+'.js')));
 const instance=app.initializeApp(CONFIG.firebaseConfig);
 const appCheck=check.initializeAppCheck(instance,{provider:new check.ReCaptchaEnterpriseProvider(CONFIG.recaptchaSiteKey),isTokenAutoRefreshEnabled:true});
 const authentication=auth.initializeAuth(instance,{persistence:auth.inMemoryPersistence});
 return new Store(db,auth,authentication,db.getFirestore(instance),func,func.getFunctions(instance,CONFIG.functionsRegion),check,appCheck);
}
// User-visible errors are bounded and never include URLs or credentials.
export function safeErrorMessage(error){
 const value=String(error?.message||error||'Unknown error.').replace(/AIza[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+/g,'[redacted]').replace(/https?:\/\/\S+/g,'[redacted]').slice(0,240),code=String(error?.code||'');
 if(/invalid-credential|wrong-password|user-not-found/.test(code))return 'Invalid administrator email or password.';
 if(/permission-denied|unauthenticated/.test(code))return 'Access denied: verify administrator UID and App Check registration.';
 return value;
}
export class Store{
 constructor(db,auth,authentication,firestore,func,functions,check,appCheck){Object.assign(this,{db,auth,authentication,firestore,func,functions,check,appCheck});}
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
 async command(command,id,extra={}){this.assertAdmin();const call=this.func.httpsCallable(this.functions,'worldControl',{timeout:60000});return (await call({command,...(id?{id}:{}),...extra})).data;}
 async create(w){return (await this.command('create',null,{settings:w.settings})).id;}
 async testAI(){this.assertAdmin();try{await this.check.getToken(this.appCheck,true)}catch{throw Error('App Check token unavailable. Verify Fraud Defense registration and allowed website domains.');}const call=this.func.httpsCallable(this.functions,'testAI',{timeout:60000});return (await call({})).data;}
 async resetAll(confirmation){this.assertAdmin();const call=this.func.httpsCallable(this.functions,'resetBattleworld',{timeout:540000});return (await call({confirmation})).data;}
 async events(id,cutoff,signal){
  this.assertAdmin();const d=this.db,ref=d.collection(this.firestore,'simulations',id,'events'),out=[];let last=null;
  while(true){signal?.throwIfAborted();const clauses=[...(Number.isFinite(cutoff)?[d.where('seq','<=',cutoff)]:[]),d.orderBy('seq'),...(last?[d.startAfter(last)]:[]),d.limit(250)],s=await d.getDocsFromServer(d.query(ref,...clauses));signal?.throwIfAborted();for(const x of s.docs){const e=x.data();out.push({...e,frame:JSON.parse(e.frame)});}if(s.size<250)break;last=s.docs.at(-1);}
  return out;
 }
}
