// Pure local calculations. Existing matches remain authoritative; no migrations or Firebase requests.
const kinds=new Set(['match','friendly','tournament']);
const realEvent=m=>m&&kinds.has(m.kind||'match');
export const opponentKey=name=>String(name||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('it-IT');
export function opponentNames(matches){
 const names=new Map();
 for(const m of matches.filter(realEvent).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))){
  const name=String(m.opponent||'').trim().replace(/\s+/g,' '),key=opponentKey(name);
  if(key&&!names.has(key))names.set(key,name);
 }
 return [...names.values()].sort((a,b)=>a.localeCompare(b,'it'));
}
export function canonicalOpponent(matches,name){return opponentNames(matches).find(n=>opponentKey(n)===opponentKey(name))||String(name).trim().replace(/\s+/g,' ');}
export function scoreNumber(v){if(typeof v!=='number'&&typeof v!=='string')return null;if(typeof v==='string'&&!/^\d+$/.test(v.trim()))return null;const n=Number(v);return Number.isSafeInteger(n)&&n>=0?n:null;}
export function isCleanSheet(m){return !!m&&realEvent(m)&&m.status==='played'&&!m.walkover&&scoreNumber(m.ga)===0&&scoreNumber(m.gf)!==null;}
export function opponentHistory(matches,key){
 const rows=matches.filter(m=>realEvent(m)&&m.status==='played'&&opponentKey(m.opponent)===opponentKey(key)&&scoreNumber(m.gf)!==null&&scoreNumber(m.ga)!==null).slice().sort((a,b)=>String((b.date||'')+(b.time||'')).localeCompare(String((a.date||'')+(a.time||''))));
 const actual=rows.filter(m=>!m.walkover),result=actual.map(m=>[scoreNumber(m.gf),scoreNumber(m.ga)]);
 return {rows,n:actual.length,w:result.filter(([g,a])=>g>a).length,d:result.filter(([g,a])=>g===a).length,l:result.filter(([g,a])=>g<a).length,gf:result.reduce((s,[g])=>s+g,0),ga:result.reduce((s,[,a])=>s+a,0),clean:actual.filter(isCleanSheet).length,walkovers:rows.length-actual.length};
}
// Prefer explicitly assigned primary role, then the natural role provided by the original UI,
// then a single adapted role if there is no natural one. Do not invent a role for ambiguously assigned players.
export function ratingRole(p,natural){const role=p?.primaryRole;if(role&&['natural','adapted'].includes(p?.roles?.[role]))return role;if(natural)return natural;const adapted=Object.keys(p?.roles||{}).filter(k=>p.roles[k]==='adapted');return adapted.length===1?adapted[0]:'';}
