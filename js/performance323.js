// Session-only cache. No private data persisted in localStorage. Query scopes are independent.
export const FULL='*';
export const spec=(name,filters=[])=>({name,filters,key:JSON.stringify([name,filters])});
export function createDataCache({store,collections,onChange,ttl=120000}){
 const entries=new Map();let stopped=false;let scheduled=false;
 const notify=()=>{if(stopped||scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;if(!stopped)onChange()})};
 function entry(s){if(!entries.has(s.key))entries.set(s.key,{s,rows:null,at:0,off:null,promise:null,error:null,revision:0});return entries.get(s.key)}
 function load(s,{force=false}={}){const e=entry(s);if(e.off)return Promise.resolve(e.rows);if(e.promise)return e.promise;if(!force&&e.rows!==null&&Date.now()-e.at<ttl)return Promise.resolve(e.rows);const full=entries.get(spec(s.name).key);if(!force&&s.filters.length&&full?.rows!==null&&full?.rows!==undefined&&!full.error&&Date.now()-full.at<ttl){e.rows=full.rows.filter(row=>matches(s,row));e.at=full.at;e.error=null;notify();return Promise.resolve(e.rows);}const rev=e.revision;e.error=null;e.promise=store.fetch(s.name,s.filters).then(rows=>{if(!stopped&&e.revision===rev){e.rows=rows;e.at=Date.now();e.error=null;}return e.rows??rows;},err=>{if(!stopped)e.error=err;throw err;}).finally(()=>{e.promise=null;notify()});return e.promise;}
 function watch(s){const e=entry(s);if(e.off)return;e.error=null;const generation=++e.revision;e.off=store.watch(s.name,s.filters,(rows,meta)=>{if(stopped||e.revision!==generation)return;if(meta?.pending)return;if(meta?.cache)return;e.rows=rows;e.at=Date.now();e.error=null;notify();},err=>{if(stopped||e.revision!==generation)return;e.error=err;e.off?.();e.off=null;notify()});}
 function setLive(specs){const keys=new Set(specs.map(s=>s.key));for(const e of entries.values())if(e.off&&!keys.has(e.s.key)){e.off();e.off=null;e.revision++;}for(const s of specs){const e=entry(s);if(!e.error)watch(s)}const dates=[...entries.values()].filter(e=>e.s.name==='dailyAvailability'&&e.s.filters.length&&!e.off&&!e.promise).sort((a,b)=>b.at-a.at);for(const e of dates.slice(30))entries.delete(e.s.key);}
 function rows(s){return entry(s).rows??[]}
 function ready(s){return entry(s).rows!==null}
 function error(s){return entry(s).error}
 function matches(s,row){return s.filters.every(([k,op,v])=>op==='=='?(k==='__name__'?row.id:row[k])===v:op==='in'?v.includes(row[k]):false)}
 function change(name,id,value,replace=false){for(const e of entries.values()){if(e.s.name!==name||e.rows===null||e.off)continue;const old=e.rows.find(r=>r.id===id);if(!old&&!replace&&e.s.filters.length) {e.at=0;continue;}const row=value===null?null:{...(replace?{}:old||{}),...value,id};e.rows=e.rows.filter(r=>r.id!==id);if(row&&matches(e.s,row))e.rows.push(row);e.revision++;/* in-flight server response cannot overwrite confirmed local change */}notify()}
 function invalidate(name){for(const e of entries.values())if(e.s.name===name&&!e.off)e.at=0;notify()}
 function resetErrors(){for(const e of entries.values())e.error=null;}
 function data(){const d=Object.fromEntries(collections.map(k=>[k,[]]));for(const name of collections){const full=entries.get(spec(name).key);const by=new Map((full?.rows||[]).map(r=>[r.id,r]));const scoped=[...entries.values()].filter(e=>e.s.name===name&&e.s.filters.length&&e.rows!==null).sort((a,b)=>a.at-b.at);for(const e of scoped){if(full?.rows!==null&&full?.rows!==undefined&&full.at>e.at)continue;for(const [id,row] of by)if(matches(e.s,row))by.delete(id);for(const row of e.rows)by.set(row.id,row)}d[name]=[...by.values()]}return d}
 function stop(){stopped=true;for(const e of entries.values())e.off?.();entries.clear()}
 return {load,watch,setLive,rows,ready,error,change,invalidate,resetErrors,data,stop};
}
