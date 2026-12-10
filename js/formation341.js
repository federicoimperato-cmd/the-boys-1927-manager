// Formation saves: verify the actual document and its match link, not a stale UI snapshot.
export const formationValueMatches=(row,value)=>!!row&&Object.entries(value).every(([key,v])=>JSON.stringify(row[key])===JSON.stringify(v));
export async function persistFormation({store,id,eventId='',value,approve=false,existing=false,accept=()=>{}}){
 const final={...value,status:approve&&!value.archived?'approved':'draft'};
 // Firestore permits creation only as draft. Existing approved formations can be updated
 // atomically by captain/admin, without a temporary draft or a second write.
 const initial={...final,status:existing?final.status:'draft'};
 const ops=[{c:'formations',id,value:initial}];
 if(eventId)ops.push({c:'matches',id:eventId,value:{formationId:id}});
 if(eventId)await store.batch(ops);else await store.put('formations',id,initial);
 if(!existing&&final.status==='approved')await store.put('formations',id,{status:'approved'});
 const [saved,event]=await Promise.all([store.get('formations',id),eventId?store.get('matches',eventId):null]);
 if(saved)accept('formations',saved);if(event)accept('matches',event);
 if(!formationValueMatches(saved,final)||eventId&&event?.formationId!==id)throw Error('Il server non conferma tutte le modifiche della formazione. Controlla se un altro membro dello staff ha modificato la stessa partita e riaprila.');
 return saved;
}
