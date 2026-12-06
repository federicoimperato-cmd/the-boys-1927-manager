// Calendar days are always based on Europe/Rome, independent of the device zone.
export function romeDate(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
 return `${parts.year}-${parts.month}-${parts.day}`;
}
export function collectionWeek(now=new Date()){
 const d=new Date(romeDate(now)+'T12:00:00Z'),weekday=d.getUTCDay();
 const offset=(weekday+6)%7;
 d.setUTCDate(d.getUTCDate()-offset+(offset>=4?7:0));
 return Array.from({length:4},(_,i)=>{const a=new Date(d);a.setUTCDate(a.getUTCDate()+i);return a.toISOString().slice(0,10)});
}
