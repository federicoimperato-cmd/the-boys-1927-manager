import {AWARDS} from './awards370.js?v=370';
import {SEASONS,ARCHIVES,initialSeason} from './season360.js?v=360';
import {PACKS,dirtyMeta,validMeta,createCompactRecords} from './compact325.js?v=325';
import {firebaseConfig} from '../config.js';
import {DEFAULT_FIELDS,uid,today} from './model.js?v=28';
export const COLLECTIONS=['players','fields','matches','records','formations','availability','dailyAvailability','availabilityHistory','staffNotes','users','profiles','proFeedback','objectives','mvpVotes','selfVotes','highlights','privatePlayers','privateRecords','privateFields','privacyConfig','earnedAwards','awardDefinitions','clubSchemes','clubPolls','clubResponses','personalGoals','botBriefs','botReads','actionReviews','actionReviewReads','playerReports','careerKudos','clubBoard340','clubBoardReceipts340','standings350','standingHistory350',SEASONS,ARCHIVES,AWARDS];
const DEMO_KEY='the-boys-1927-demo-v1';
export function demoStore(){
 let data;try{data=JSON.parse(localStorage.getItem(DEMO_KEY))}catch{};
 if(!data){data=Object.fromEntries(COLLECTIONS.map(k=>[k,[]]));data.fields=DEFAULT_FIELDS.map(([name,type,scope,aggregation,options],order)=>({id:'demo'+order,name,type,scope,aggregation,options:options||[],order,archived:false}));data.players=[{id:'p1',name:'Giocatore esempio A',number:9,roles:{ATT:'natural',COC:'adapted'},values:{demo8:182,demo9:76},notes:'Esempio: attacca la profondità.',active:true},{id:'p2',name:'Giocatore esempio B',number:8,roles:{CC:'natural',CDC:'natural',COC:'adapted'},values:{},notes:'Esempio: supporto alla costruzione.',active:true}];data.matches=[{id:'m1',opponent:'Avversario esempio',date:today(),time:'22:00',competition:'Amichevole',status:'planned',gf:null,ga:null,notes:''}];data.users=[{id:'demo',name:'Amministratore demo',email:'demo@example.invalid',role:'admin',playerId:'p1'}];}
 for(const k of COLLECTIONS)data[k]??=[];let listeners=[];const emit=()=>{try{localStorage.setItem(DEMO_KEY,JSON.stringify(data))}catch{};listeners.forEach(f=>f(structuredClone(data)));};return {demo:true,listen:fn=>{listeners.push(fn);fn(structuredClone(data));return()=>listeners=listeners.filter(x=>x!==fn)},async put(c,id,value){const i=data[c].findIndex(x=>x.id===id);if(i<0)data[c].push({id,...value});else data[c][i]={...data[c][i],...value,id};emit()},async saveDay(id,value){const previous=data.dailyAvailability.find(x=>x.id===id);const pick=r=>r?{status:r.status,from:r.from||'',to:r.to||''}:null;await this.batch([{c:'dailyAvailability',id,value},{c:'availabilityHistory',id:uid(),value:{date:value.date,playerId:value.playerId,previous:pick(previous),current:pick(value),updatedAt:value.updatedAt,actor:value.actor}}]);},async updateClubBoard(mutator){const old=data.clubBoard340.find(x=>x.id==='main');const items=mutator(structuredClone(old?.items||[]));await this.replace('clubBoard340','main',{items});return structuredClone(items)},async ackClubBoard(id,post,revision,name,playerId){const old=data.clubBoardReceipts340.find(x=>x.id===id);await this.put('clubBoardReceipts340',id,{name,playerId,lastPost:post,items:{...(old?.items||{}),[post]:revision}})},async saveStandings(id,value,revision,seasonRevision){const state=data[SEASONS].find(x=>x.id===id)||initialSeason(id);if(state.status!=='open'||state.seasonId!==value.seasonId||state.revision!==seasonRevision)throw Error('Stagione modificata: aggiorna.');const old=data.standings350.find(x=>x.id===id);if((old?.revision||'')!==revision)throw Error('Classifica modificata: aggiorna e riprova.');if(old&&(old.seasonId||'legacy')===value.seasonId&&!old.partial&&value.rows.length<old.rows.length)throw Error('Importazione incompleta.');const {aliases,...snapshot}=value;await this.batch([{c:'standings350',id,value},{c:'standingHistory350',id:id+'-'+value.revision,value:snapshot}]);},async saveSeason(id,value,revision,standingRevision,archive,award){const old=data[SEASONS].find(x=>x.id===id)||initialSeason(id),st=data.standings350.find(x=>x.id===id);if(old.revision!==revision||(st?.revision||'')!==standingRevision)throw Error('Dati modificati: aggiorna e riprova.');if(archive&&old.status!=='closed')throw Error('Stagione non chiusa.');if(award){const other=data[award.other.collection].find(x=>x.id===award.other.id);if(other?.revision!==award.other.revision||other.status!=='closed')throw Error('Altra competizione modificata: riprova.');data[AWARDS]=data[AWARDS].filter(x=>x.id!==award.id);data[AWARDS].push({id:award.id,...award.value});}data[SEASONS]=data[SEASONS].filter(x=>x.id!==id);data[SEASONS].push({id,...value});if(archive)data[ARCHIVES].push({id:id+'-'+archive.seasonId,...archive});emit();},async get(c,id){return structuredClone(data[c].find(x=>x.id===id)||null)},async fresh(c){return structuredClone(data[c])},async replace(c,id,value){const i=data[c].findIndex(x=>x.id===id);if(i<0)data[c].push({id,...value});else data[c][i]={id,...value};emit()},async remove(c,id){data[c]=data[c].filter(x=>x.id!==id);emit()},async removeScheme(id){data.clubSchemes=data.clubSchemes.filter(x=>x.id!==id);data.clubResponses=data.clubResponses.filter(x=>x.kind!=='study'||x.itemId!==id);emit()},async removeReview(id){data.actionReviews=data.actionReviews.filter(x=>x.id!==id);data.actionReviewReads=data.actionReviewReads.filter(x=>x.reviewId!==id);emit()},async batch(ops){for(const {c,id,value} of ops){const i=data[c].findIndex(x=>x.id===id);if(i<0)data[c].push({id,...value});else data[c][i]={...data[c][i],...value,id}}emit()},reset(){localStorage.removeItem(DEMO_KEY);location.reload()}};
}
export const configured=()=>Boolean(firebaseConfig.apiKey&&firebaseConfig.projectId&&firebaseConfig.appId&&firebaseConfig.authDomain);
export async function cloudStore(){
 const base='https://www.gstatic.com/firebasejs/10.14.1/';
 const [a,b,c]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
 const app=a.initializeApp(firebaseConfig),auth=b.getAuth(app),db=c.getFirestore(app);
 const ref=(name,id)=>c.doc(db,name,id);
 const query=(name,filters=[])=>filters.length?c.query(c.collection(db,name),...filters.map(([k,op,v])=>c.where(k==='__name__'?c.documentId():k,op,v))):c.collection(db,name);
 const docs=s=>s.docs.map(d=>({id:d.id,...d.data()}));
 let change=()=>{},scope='accesso';
 const counters=new Map();
 function metric(name,kind,n=0,origin=scope){const key=JSON.stringify([origin,name]);const row=counters.get(key)||{section:origin,collection:name,queries:0,subscriptions:0,documents:0,errors:0};if(kind==='query')row.queries++;if(kind==='watch')row.subscriptions++;if(kind==='error')row.errors++;row.documents+=n;counters.set(key,row);}
 async function measured(name,fn){const origin=scope;metric(name,'query',0,origin);try{const rows=await fn();metric(name,'result',Array.isArray(rows)?rows.length:rows?1:0,origin);return rows}catch(e){metric(name,'error',0,origin);throw e}}
 function watched(name,q,fn,err){const origin=scope;metric(name,'watch',0,origin);let previous=null;return c.onSnapshot(q,{includeMetadataChanges:true},s=>{const rows=docs(s),meta={cache:s.metadata.fromCache,pending:s.metadata.hasPendingWrites};if(!meta.cache&&!meta.pending){const next=new Map(rows.map(r=>[r.id,JSON.stringify(r)]));let n=0;for(const [id,value] of next)if(previous?.get(id)!==value)n++;if(previous)for(const id of previous.keys())if(!next.has(id))n++;metric(name,'result',n,origin);previous=next;}fn(rows,meta);},e=>{metric(name,'error',0,origin);err?.(e)});}

 const raw=(name,filters=[])=>measured(name,async()=>docs(await c.getDocsFromServer(query(name,filters))));
 const read=(name,id)=>measured(name,async()=>{const snap=await c.getDocFromServer(ref(name,id));return snap.exists()?{id:snap.id,...snap.data()}:null});
 const compact=createCompactRecords({raw,read,uid,warn:(name,e)=>console.warn('Copia compatta '+name+':',e.code||e.message),publish:async(name,previous,next,parts,stillCurrent)=>{
  return c.runTransaction(db,async tx=>{if(!stillCurrent())throw Error('Sessione cambiata');const snap=await tx.get(ref(name,'meta'));metric(name,'query');metric(name,'result',snap.exists()?1:0);const now=snap.exists()?snap.data():null;
   if((now?.revision||null)!==(previous?.revision||null))return false;
   if(validMeta(now)&&now.generation!==previous?.generation)return false;
   if(!stillCurrent())throw Error('Sessione cambiata');for(const part of parts)tx.set(ref(name,'chunk-'+part.index),part);tx.set(ref(name,'meta'),next);return true;
  });
 }});
 function affected(ops){const names=new Set();for(const op of ops){if(PACKS[op.c])names.add(op.c);if(op.c==='privacyConfig')names.add('records');}return [...names];}
 async function commit(ops){const names=affected(ops),batch=c.writeBatch(db);for(const {c:name,id,value,replace=false,remove=false} of ops){if(remove)batch.delete(ref(name,id));else if(replace)batch.set(ref(name,id),value);else batch.set(ref(name,id),value,{merge:true});}for(const name of names)batch.set(ref(PACKS[name],'meta'),dirtyMeta(uid()));await batch.commit();for(const name of names)compact.invalidate(name);}
 return {demo:false,
  onChange(fn){change=fn;},setScope(v){scope=v;},metrics(){return [...counters.values()].map(x=>({...x}));},resetMetrics(){counters.clear();compact.configure(false);},configureCompact(v){compact.configure(v);},compactStatus(){return compact.status();},async resetCompact(){const batch=c.writeBatch(db);for(const n of Object.keys(PACKS))batch.set(ref(PACKS[n],'meta'),dirtyMeta(uid()));await batch.commit();for(const n of Object.keys(PACKS))compact.invalidate(n);},
  async fetch(name,filters=[]){return raw(name,filters);},
  async fetchCompact(name,filters=[]){return !filters.length&&PACKS[name]?compact.fetch(name):raw(name,filters);},
  watch(name,filters,fn,err){return watched(name,query(name,filters),fn,err);},
  authWatch:fn=>b.onAuthStateChanged(auth,fn),login:()=>b.signInWithPopup(auth,new b.GoogleAuthProvider()),logout:()=>b.signOut(auth),
  async ensureProfile(user){
   let token;
   try { token=await b.getIdTokenResult(user); }
   catch(e){throw new Error('Aggiornamento sessione Google: '+(e.message||String(e)));}
   const r=ref('users',user.uid);let s;
   try {s=await c.getDocFromServer(r);}
   catch(e){throw new Error('Lettura del profilo: '+(e.message||String(e)));}
   if(s.exists())return;
   const email=token.claims.email;
   if(typeof email!=='string'||!email)throw new Error('Il token Google non contiene un indirizzo email.');
   try {await c.setDoc(r,{name:user.displayName||email,email,role:'pending',playerId:'',createdAt:new Date().toISOString()});}
   catch(e){
    // Another tab may have created the profile in the meantime.
    try {if((await c.getDocFromServer(r)).exists())return;}catch(_){}
    throw new Error('Creazione del profilo in attesa: '+(e.message||String(e)));
   }
  },
  profileWatch:(id,fn,err)=>c.onSnapshot(ref('users',id),s=>fn(s.exists()?{id:s.id,...s.data()}:null),err),

  async put(name,id,value){const notify=change;const op={c:name,id,value};if(affected([op]).length)await commit([op]);else await c.setDoc(ref(name,id),value,{merge:true});notify(name,id,value)},
  async saveDay(id,value){const notify=change;const day=ref('dailyAvailability',id),history=ref('availabilityHistory',uid());const savedHistory=await c.runTransaction(db,async tx=>{metric('dailyAvailability','query');const snapshot=await tx.get(day);metric('dailyAvailability','result',snapshot.exists()?1:0);const pick=r=>r?{status:r.status,from:r.from||'',to:r.to||''}:null;const previous=pick(snapshot.exists()?snapshot.data():null),current=pick(value);const audit={date:value.date,playerId:value.playerId,previous,current,updatedAt:value.updatedAt,actor:value.actor};const savedDay={...(snapshot.exists()?snapshot.data():{}),...value};tx.set(day,value,{merge:true});tx.set(history,audit);return {audit,savedDay};});notify('dailyAvailability',id,savedHistory.savedDay,true);notify('availabilityHistory',history.id,savedHistory.audit,true);},
  async updateClubBoard(mutator){const notify=change,origin=scope;const items=await c.runTransaction(db,async tx=>{const r=ref('clubBoard340','main');metric('clubBoard340','query',0,origin);const snap=await tx.get(r);metric('clubBoard340','result',snap.exists()?1:0,origin);const next=mutator(snap.exists()?snap.data().items||[]:[]);tx.set(r,{items:next});return next;});notify('clubBoard340','main',{items},true);return items;},
  async ackClubBoard(id,post,revision,name,playerId){const notify=change;await c.setDoc(ref('clubBoardReceipts340',id),{name,playerId,lastPost:post,items:{[post]:revision}},{merge:true});notify('clubBoardReceipts340',id,{name,playerId,lastPost:post,items:{[post]:revision}});},
  async saveStandings(id,value,revision,seasonRevision){const notify=change,origin=scope;const {aliases,...snapshot}=value,hid=id+'-'+value.revision;await c.runTransaction(db,async tx=>{const r=ref('standings350',id);metric('standings350','query',0,origin);const snap=await tx.get(r);metric('standings350','result',snap.exists()?1:0,origin);const old=snap.exists()?snap.data():null;const ss=await tx.get(ref(SEASONS,id)),state=ss.exists()?ss.data():initialSeason(id);if(state.status!=='open'||state.seasonId!==value.seasonId||state.revision!==seasonRevision)throw Error('Stagione modificata: aggiorna.');if((old?.revision||'')!==revision)throw Error('Classifica modificata: aggiorna e riprova.');if(old&&(old.seasonId||'legacy')===value.seasonId&&!old.partial&&value.rows.length<old.rows.length)throw Error('Importazione incompleta.');tx.set(r,value);tx.set(ref('standingHistory350',hid),snapshot);});notify('standings350',id,value,true);notify('standingHistory350',hid,snapshot,true);},
  async saveSeason(id,value,revision,standingRevision,archive,award){const notify=change;await c.runTransaction(db,async tx=>{const sr=ref(SEASONS,id),st=ref('standings350',id),[a,b]=await Promise.all([tx.get(sr),tx.get(st)]),old=a.exists()?a.data():initialSeason(id);if(old.revision!==revision||(b.exists()?b.data().revision:'')!==standingRevision)throw Error('Dati modificati: aggiorna e riprova.');if(award){const other=await tx.get(ref(award.other.collection,award.other.id));if(!other.exists()||other.data().revision!==award.other.revision||other.data().status!=='closed')throw Error('Altra competizione modificata: riprova.');}if(archive){if(old.status!=='closed'||old.seasonId!==archive.seasonId)throw Error('Stagione non chiusa.');const ar=ref(ARCHIVES,id+'-'+archive.seasonId),prev=await tx.get(ar);if(prev.exists())throw Error('Stagione già archiviata.');tx.set(ar,old);}tx.set(sr,value);if(award)tx.set(ref(AWARDS,award.id),award.value);});notify(SEASONS,id,value,true);if(archive)notify(ARCHIVES,id+'-'+archive.seasonId,archive,true);if(award)notify(AWARDS,award.id,award.value,true);},
  async get(name,id){return read(name,id)},
  async fresh(name){return measured(name,async()=>docs(await c.getDocsFromServer(c.collection(db,name))));},
  async replace(name,id,value){const notify=change;const op={c:name,id,value,replace:true};if(affected([op]).length)await commit([op]);else await c.setDoc(ref(name,id),value);notify(name,id,value,true)},
  async remove(name,id){const notify=change;const op={c:name,id,remove:true};if(affected([op]).length)await commit([op]);else await c.deleteDoc(ref(name,id));notify(name,id,null,true)},
  async removeScheme(id){
   const notify=change,filters=[['kind','==','study'],['itemId','==',id]];
   const first=await raw('clubResponses',filters),batch=c.writeBatch(db);batch.delete(ref('clubSchemes',id));
   // Delete the scheme and its study confirmations together; poll votes are never touched.
   for(const r of first.slice(0,100))batch.delete(ref('clubResponses',r.id));await batch.commit();notify('clubSchemes',id,null,true);for(const r of first.slice(0,100))notify('clubResponses',r.id,null,true);
   // A concurrent study confirmation may have arrived just before the deletion.
   try{const remaining=await raw('clubResponses',filters);for(let i=0;i<remaining.length;i+=100){const cleanup=c.writeBatch(db);for(const r of remaining.slice(i,i+100))cleanup.delete(ref('clubResponses',r.id));await cleanup.commit();for(const r of remaining.slice(i,i+100))notify('clubResponses',r.id,null,true);}}catch(e){throw Error('Schema eliminato; alcune conferme residue potrebbero essere rimaste: '+(e.message||String(e)));}
  },
  async removeReview(id){
   const notify=change;const reads=()=>c.getDocsFromServer(c.query(c.collection(db,'actionReviewReads'),c.where('reviewId','==',id)));
   const first=await reads(),batch=c.writeBatch(db);batch.delete(ref('actionReviews',id));for(const d of first.docs.slice(0,450))batch.delete(d.ref);await batch.commit();notify('actionReviews',id,null,true);for(const d of first.docs.slice(0,450))notify('actionReviewReads',d.id,null,true);
   // Clean up any remaining receipts, including ones submitted during the initial read.
   try{const remaining=await reads();for(let i=0;i<remaining.docs.length;i+=450){const cleanup=c.writeBatch(db);for(const d of remaining.docs.slice(i,i+450))cleanup.delete(d.ref);await cleanup.commit();for(const d of remaining.docs.slice(i,i+450))notify('actionReviewReads',d.id,null,true);}}catch(e){throw Error('Analisi eliminata; non è stato possibile rimuovere tutte le conferme residue: '+(e.message||String(e)));}
  },
  async batch(ops){const notify=change;await commit(ops);for(const {c:name,id,value} of ops)notify(name,id,value)}
 };
}
