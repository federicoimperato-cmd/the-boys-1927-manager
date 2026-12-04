// THE BOT: deterministic local tools; no external AI or WhatsApp access.
export const CATEGORIES=['Organizzazione','Tattica','Decisioni','Discussioni'];
const patterns=[/\b(?:or[ae]|orari[oa]|stasera|domani|ritrovo|appuntamento|partita|allenamento|disponibilit[aà]|convoc|inizio|rinvi|calendario)\w*\b|\b\d{1,2}[:.]\d{2}\b/i,/\b(?:tattic|modulo|pressing|difes|attacc|terzin|mediano|schem|centr|marcatur|costruzione|possesso)\w*\b|\b\d-\d-\d(?:-\d)?\b/i,/\b(?:decis|conferm|ufficial|stabil|approvat|obblig|regol|accord)\w*\b/i];
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function extractCandidates(raw){
 const clean=String(raw??'').slice(0,2000000).replace(/\r/g,'');
 const lines=clean.split('\n').map(l=>l.trim()).filter(Boolean);
 const groups=Object.fromEntries(CATEGORIES.map(c=>[c,[]]));const seen=new Set();let ignored=0;
 for(let line of lines){
  // Common exported WhatsApp timestamps, with or without brackets. Remove sender only when timestamp matched.
  line=line.replace(/^[\u200e\u200f\u202a-\u202e]+/,'');
  const prefix=/^\[?\d{1,4}[/.\-]\d{1,2}[/.\-]\d{1,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?\]?\s*(?:[-–]\s*)?/i;
  if(prefix.test(line))line=line.replace(prefix,'').replace(/^[^:\n]{1,80}:\s*/,'');
  if(/^(?:WEBVTT|\d+|\d{2}:\d{2}[:.,\d]+\s*-->|<media omessi>|<allegato omesso>|media omitted|audio omesso|IMG-|PTT-|VID-)/i.test(line)||/crittografia end.to.end|ha aggiunto|ha abbandonato il gruppo|messaggio eliminato|audio non incluso/i.test(line)){ignored++;continue;}
  line=line.trim();if(line.length<15){ignored++;continue;}
  const key=normalize(line).replace(/\s+/g,' ');if(seen.has(key))continue;seen.add(key);
  const i=patterns[2].test(line)?2:patterns[0].test(line)?0:patterns[1].test(line)?1:3;
  if(groups[CATEGORIES[i]].length<(i===3?4:7))groups[CATEGORIES[i]].push(line.slice(0,350));
 }
 return {groups,lines:lines.length,ignored};
}
export function dayShift(date,n){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export function weekRange(date){const d=new Date(date+'T12:00:00');const start=dayShift(date,-((d.getDay()+6)%7));return [start,dayShift(start,6)];}
export function report(data,start,end){
 const matches=(data.matches||[]).filter(m=>m.status==='played'&&m.date>=start&&m.date<=end&&(!m.kind||['match','friendly','tournament'].includes(m.kind)));
 const walkovers=matches.filter(m=>m.walkover).length;
 const played=matches.filter(m=>!m.walkover),valid=played.filter(m=>Number.isFinite(m.gf)&&Number.isFinite(m.ga));
 const map=new Map(played.map(m=>[m.id,m]));const fields=(data.fields||[]).filter(f=>!f.archived&&f.scope==='match');const g=fields.find(f=>f.name.trim().toLowerCase()==='gol')?.id,a=fields.find(f=>f.name.trim().toLowerCase()==='assist')?.id;
 const stats=(data.players||[]).map(p=>{const rs=(data.records||[]).filter(r=>r.playerId===p.id&&r.appeared!==false&&map.has(r.matchId));return {id:p.id,name:p.name,n:rs.length,g:rs.reduce((s,r)=>s+(Number(r.values?.[g])||0),0),a:rs.reduce((s,r)=>s+(Number(r.values?.[a])||0),0),c:rs.filter(r=>map.get(r.matchId)?.ga===0).length};});
 const leader=(metric,filter=()=>true)=>{const eligible=stats.filter(filter),max=Math.max(0,...eligible.map(p=>p[metric]));return {value:max,names:max?eligible.filter(p=>p[metric]===max).map(p=>p.name):[]};};
 const wins=valid.filter(m=>m.gf>m.ga).length,draws=valid.filter(m=>m.gf===m.ga).length,losses=valid.length-wins-draws;
 return {start,end,n:played.length,complete:valid.length,walkovers,wins,draws,losses,gf:valid.reduce((s,m)=>s+m.gf,0),ga:valid.reduce((s,m)=>s+m.ga,0),clean:valid.filter(m=>m.ga===0).length,stats,leaders:{g:leader('g'),a:leader('a'),c:leader('c'),n:leader('n')}};
}
export function newspaper(r,ironic=true){
 const names=(x)=>x.names.join(', ');
 const result=[`THE BOT · LA GAZZETTA DEI BOYS`,`Periodo ${r.start} — ${r.end}`,r.n?`${r.n} gare disputate · ${r.wins} V · ${r.draws} N · ${r.losses} P · ${r.gf} GF · ${r.ga} GS`:'Nessuna gara disputata nel periodo.'];
 if(r.complete!==r.n)result.push(`${r.n-r.complete} gare senza punteggio completo: escluse da V/N/P e reti.`);
 if(r.walkovers)result.push(`${r.walkovers} risultati a tavolino esclusi.`);
 for(const [k,title,unit] of [['g','Il bomber','gol'],['a','L’assistman','assist'],['c','Il muro','imbattibilità'],['n','Sempre in campo','presenze']]){const x=r.leaders[k];if(x.value)result.push(`${title}: ${names(x)} — ${x.value} ${unit}.`);}
 if(ironic&&r.complete)result.push(r.wins>r.losses?'Il BOT conferma: ogni tanto alle parole seguono anche i fatti.':r.losses>r.wins?'Il BOT consiglia: meno conferenze stampa, più allenamenti.':'Il BOT rileva equilibrio: soprattutto nella capacità di farci soffrire.');
 return result;
}
