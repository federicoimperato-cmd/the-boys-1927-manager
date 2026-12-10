// In-memory cache, isolated by authenticated session. No private data persisted.
export const spec=(name,filters=[])=>({name,filters,key:JSON.stringify([name,filters])});
const field=(row,k)=>k==='__name__'?row.id:row[k];
const matches=(s,row)=>s.filters.every(([k,op,v])=>op==='=='?field(row,k)===v:op==='in'?v.includes(field(row,k)):false);
// A complete or broader query can satisfy a narrower query without another network read.
export function covers(broad,narrow){
 if(broad.name!==narrow.name)return false;
 return broad.filters.every(([k,op,v])=>narrow.filters.some(([nk,no,nv])=>nk===k&&(op==='=='?no==='=='&&nv===v:op==='in'&&(no==='=='?v.includes(nv):no==='in'&&nv.every(x=>v.includes(x))))));
}
export function createDataCache({store,collections,onChange,ttl=600000}){
 const entries=new Map();let stopped=false,scheduled=false,sequence=0;
 const notify=()=>{if(stopped||scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;if(!stopped)onChange()})};
 const maxAge=s=>typeof ttl==='function'?ttl(s):ttl;
 function entry(s){if(!entries.has(s.key))entries.set(s.key,{s,rows:null,at:0,stamp:0,off:null,promise:null,error:null,revision:0,waiters:[]});return entries.get(s.key)}
 function settle(e,err){for(const [ok,bad] of e.waiters.splice(0))err?bad(err):ok(e.rows);}
 function candidate(s){return [...entries.values()].filter(e=>e.s.key!==s.key&&e.rows!==null&&!e.error&&covers(e.s,s)&&(e.off||Date.now()-e.at<maxAge(s))).sort((a,b)=>Number(!!b.off)-Number(!!a.off)||b.stamp-a.stamp)[0];}
 function load(s,{force=false}={}){
  const e=entry(s);if(e.off){if(e.rows!==null)return Promise.resolve(e.rows);return new Promise((ok,bad)=>e.waiters.push([ok,bad]));}
  if(e.promise)return e.promise;
  if(!force&&e.rows!==null&&Date.now()-e.at<maxAge(s)&&!e.error)return Promise.resolve(e.rows);
  const broad=!force&&candidate(s);if(broad){e.rows=broad.rows.filter(row=>matches(s,row));e.at=broad.off?Date.now():broad.at;e.stamp=broad.stamp;e.error=null;notify();return Promise.resolve(e.rows);}
  const pending=!force&&[...entries.values()].find(x=>x!==e&&x.promise&&covers(x.s,s));if(pending)return pending.promise.then(()=>load(s));
  const rev=e.revision;e.error=null;
  e.promise=(store.fetchCompact?store.fetchCompact(s.name,s.filters):store.fetch(s.name,s.filters)).then(rows=>{if(!stopped&&e.revision===rev){e.rows=rows;e.at=Date.now();e.stamp=++sequence;e.error=null;}return e.rows??rows;},err=>{if(!stopped&&e.revision===rev)e.error=err;throw err;}).finally(()=>{e.promise=null;notify()});return e.promise;
 }
 function watch(s){const e=entry(s);if(e.off)return;e.error=null;const generation=++e.revision;
  e.off=store.watch(s.name,s.filters,(rows,meta)=>{if(stopped||e.revision!==generation||meta?.pending||meta?.cache)return;const changed=e.rows===null||JSON.stringify(e.rows)!==JSON.stringify(rows)||!!e.error;e.rows=rows;e.at=Date.now();e.stamp=++sequence;e.error=null;settle(e);if(changed)notify();},err=>{if(stopped||e.revision!==generation)return;e.error=err;e.off?.();e.off=null;settle(e,err);notify()});
 }
 function setLive(specs){const keys=new Set(specs.map(s=>s.key));for(const e of entries.values())if(e.off&&!keys.has(e.s.key)){e.off();e.off=null;e.revision++;settle(e,Error('Vista cambiata durante il caricamento.'));}for(const s of specs){const e=entry(s);if(!e.error)watch(s)}const dates=[...entries.values()].filter(e=>e.s.name==='dailyAvailability'&&e.s.filters.length&&!e.off&&!e.promise).sort((a,b)=>b.at-a.at);for(const e of dates.slice(40))entries.delete(e.s.key);}
 function rows(s){return entry(s).rows??[]}
 function ready(s){return entry(s).rows!==null}
 function error(s){return entry(s).error}
 function change(name,id,value,replace=false){for(const e of entries.values()){if(e.s.name!==name||e.rows===null||e.off)continue;const old=e.rows.find(r=>r.id===id);if(!old&&!replace&&e.s.filters.length){e.at=0;continue;}const row=value===null?null:{...(replace?{}:old||{}),...value,id};e.rows=e.rows.filter(r=>r.id!==id);if(row&&matches(e.s,row))e.rows.push(row);e.stamp=++sequence;e.revision++;}notify()}
 // Apply an explicit server read to the existing cache, including live queries.
 function confirmRow(name,row){if(!row?.id)return;for(const e of entries.values()){if(e.s.name!==name||e.rows===null)continue;e.rows=e.rows.filter(r=>r.id!==row.id);if(matches(e.s,row))e.rows.push(row);e.stamp=++sequence;e.at=Date.now();if(!e.off)e.revision++;}notify()}
 function invalidate(name){for(const e of entries.values())if(e.s.name===name&&!e.off)e.at=0;notify()}
 function resetErrors(){for(const e of entries.values())e.error=null;}
 function data(){const d=Object.fromEntries(collections.map(k=>[k,[]]));for(const name of collections){const full=entries.get(spec(name).key);const by=new Map((full?.rows||[]).map(r=>[r.id,r]));const scoped=[...entries.values()].filter(e=>e.s.name===name&&e.s.filters.length&&e.rows!==null).sort((a,b)=>Number(!!a.off)-Number(!!b.off)||a.stamp-b.stamp);for(const e of scoped){if(full?.rows!==null&&full?.rows!==undefined&&!e.off&&(full.off||full.stamp>e.stamp))continue;for(const [id,row] of by)if(matches(e.s,row))by.delete(id);for(const row of e.rows)by.set(row.id,row)}d[name]=[...by.values()]}return d}
 function stop(){stopped=true;for(const e of entries.values()){e.off?.();settle(e,Error('Sessione terminata.'));}entries.clear()}
 return {load,watch,setLive,rows,ready,error,change,confirmRow,invalidate,resetErrors,data,stop};
}
