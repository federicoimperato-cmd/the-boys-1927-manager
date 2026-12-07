// Exact, derived record packs. Original documents are always authoritative.
// Public and staff-only records never share a pack. No disk persistence.
export const PACKS=Object.freeze({records:'statsPublic325',privateRecords:'statsPrivate325'});
const MAX_ROWS=100, MAX_BYTES=150000, MAX_CHUNKS=32;
const bytes=s=>new TextEncoder().encode(s).length;
const plain=v=>v===null||typeof v==='string'||typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v)&&!Object.is(v,-0))||(Array.isArray(v)?v.every(plain):typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&Object.values(v).every(plain));
const validRows=rows=>Array.isArray(rows)&&rows.every(r=>r&&typeof r.id==='string'&&r.id.length>0&&plain(r))&&new Set(rows.map(r=>r.id)).size===rows.length;
export const dirtyMeta=revision=>({revision,packedRevision:'',generation:'',chunks:0,count:0,format:1});
export const validMeta=m=>!!m&&m.format===1&&typeof m.revision==='string'&&m.revision.length>0&&m.packedRevision===m.revision&&typeof m.generation==='string'&&m.generation.length>0&&Number.isInteger(m.chunks)&&m.chunks>=0&&m.chunks<=MAX_CHUNKS&&Number.isInteger(m.count)&&m.count>=0&&m.count<=MAX_ROWS*MAX_CHUNKS&&(m.chunks===0)===(m.count===0);
export function packRows(rows){
 if(!validRows(rows))throw Error('Record non compatibili con la copia compatta');
 const chunks=[];let current=[],size=2;
 for(const row of rows){const s=JSON.stringify(row),n=bytes(s);if(n+2>MAX_BYTES)throw Error('Record troppo grande');if(current.length&&(current.length>=MAX_ROWS||size+n+1>MAX_BYTES)){chunks.push('['+current.join(',')+']');current=[];size=2;}size+=n+(current.length?1:0);current.push(s);}
 if(current.length)chunks.push('['+current.join(',')+']');if(chunks.length>MAX_CHUNKS)throw Error('Archivio troppo grande per la copia compatta');return chunks;
}
export function unpackRows(meta,parts){if(!validMeta(meta)||parts.length!==meta.chunks)throw Error('Copia incompleta');const rows=[];for(let i=0;i<parts.length;i++){const p=parts[i];if(!p||p.format!==1||p.generation!==meta.generation||p.revision!==meta.revision||p.index!==i||typeof p.payload!=='string'||bytes(p.payload)>MAX_BYTES)throw Error('Copia non valida');const a=JSON.parse(p.payload);if(!Array.isArray(a)||a.length>MAX_ROWS)throw Error('Blocco non valido');rows.push(...a);}if(rows.length!==meta.count||!validRows(rows))throw Error('Copia incompleta o duplicata');return rows;}
const same=(a,b)=>validMeta(a)&&validMeta(b)&&a.revision===b.revision&&a.generation===b.generation&&a.count===b.count&&a.chunks===b.chunks;
export function publicRowsSafe(rows,privacy){return privacy?.ready===true&&Array.isArray(privacy.recordKeys)&&rows.every(r=>(r.notes??'')===''&&Object.keys(r.values||{}).every(k=>privacy.recordKeys.includes(k)));}
export function createCompactRecords(io){
 let epoch=0,buildPublic=false,buildPrivate=false;const memory=new Map(),states=new Map();
 function configure(v){epoch++;buildPublic=!!v?.public;buildPrivate=!!v?.private;memory.clear();states.clear();}
 function invalidate(name){const key=name==='privacyConfig'?'records':name;memory.delete(key);states.set(key,{collection:key,status:'da ricostruire'});}
 const mark=(name,status,rows,detail='')=>states.set(name,{collection:name,status,records:rows,detail});
 async function fetch(name){const collection=PACKS[name];if(!collection)return io.raw(name);const token=epoch;let meta;
  try{meta=await io.read(collection,'meta');}catch(e){if(token!==epoch)throw Error('Sessione cambiata');const rows=await io.raw(name);if(token!==epoch)throw Error('Sessione cambiata');mark(name,'originali',rows.length,'Metadati non accessibili');return rows;}
  if(token!==epoch)throw Error('Sessione cambiata');
  if(validMeta(meta)){
   try{const saved=memory.get(name);if(saved&&same(saved.meta,meta)){mark(name,'compatta in memoria',saved.rows.length);return structuredClone(saved.rows);}
    const parts=await Promise.all(Array.from({length:meta.chunks},(_,i)=>io.read(collection,'chunk-'+i)));
    const rows=unpackRows(meta,parts),after=await io.read(collection,'meta');if(token!==epoch)throw Error('Sessione cambiata');if(!same(meta,after))throw Error('Record modificati durante il caricamento');memory.set(name,{meta,rows});mark(name,'compatta',rows.length);return structuredClone(rows);
   }catch(e){if(token!==epoch)throw e;io.warn?.(name,e);}
  }
  // If dirty, unavailable or corrupt, always recover original documents. Only staff may rebuild.
  const rows=await io.raw(name);if(token!==epoch)throw Error('Sessione cambiata');mark(name,'originali',rows.length,'Copia non pronta o invalidata');
  if(name==='records'?buildPublic:buildPrivate){try{if(name==='records'&&!publicRowsSafe(rows,await io.read('privacyConfig','main')))return rows;if(token!==epoch)throw Error('Sessione cambiata');const payloads=packRows(rows);const revision=meta?.revision||'initial',generation=io.uid();const next={revision,packedRevision:revision,generation,chunks:payloads.length,count:rows.length,format:1};const parts=payloads.map((payload,index)=>({payload,index,revision,generation,format:1}));const published=await io.publish(collection,meta,next,parts,()=>token===epoch);if(token===epoch&&published){memory.set(name,{meta:next,rows:structuredClone(rows)});mark(name,'compatta creata',rows.length);}}catch(e){io.warn?.(name,e);}}
  if(token!==epoch)throw Error('Sessione cambiata');return rows;
 }
 return {configure,invalidate,fetch,status:()=>[...states.values()].map(x=>({...x}))};
}
