// Career calculations: no network or private report data. Dates use the club's Rome calendar.
import {department,monthlyRating} from './pro29.js?v=328';
import {romeDate} from './week324.js?v=324';
export const CAREER_START='2026-12-09';
export const shift=(d,n)=>{const a=new Date(d+'T12:00:00Z');a.setUTCDate(a.getUTCDate()+n);return a.toISOString().slice(0,10)};
const daysBetween=(a,b)=>Math.max(0,Math.round((Date.parse(b)-Date.parse(a))/86400000));
const clamp=(n,lo=0,hi=100)=>Math.min(hi,Math.max(lo,n));
const num=x=>Math.max(0,Number(x)||0);
const day=x=>String(x||'').slice(0,10);
const validDay=x=>/^\d{4}-\d{2}-\d{2}$/.test(x||'')&&Number.isFinite(Date.parse(x));
const unique=x=>[...new Set(x)];
const kind=m=>m.kind||'match';
export const realMatch=m=>!!m&&['match','friendly','tournament'].includes(kind(m))&&m.status==='played'&&!m.walkover&&validDay(m.date)&&m.gf!==null&&m.gf!==''&&m.gf!==undefined&&m.ga!==null&&m.ga!==''&&m.ga!==undefined&&Number.isFinite(Number(m.gf))&&Number.isFinite(Number(m.ga));
const activeEvent=m=>realMatch(m)||m?.status==='played'&&kind(m)==='training'&&!m.walkover&&validDay(m.date);
const playedRecord=r=>r.appeared!==false;
const resp=r=>['yes','no','maybe'].includes(r?.status);
const weekday=d=>new Date(d+'T12:00:00Z').getUTCDay();
const monday=d=>shift(d,-((weekday(d)+6)%7));
const range=(dates,start,end)=>dates.filter(d=>d>=start&&d<=end);
export function periodBounds(period='',now=romeDate()) {if(period&&typeof period==='object'&&validDay(period.start)&&validDay(period.end)&&period.start<=period.end)return [period.start,[period.end,now].sort()[0]];if(period==='recent')return [shift(now,-29),now];if(/^\d{4}-\d{2}$/.test(period)){const start=period+'-01',a=new Date(start+'T12:00:00Z');a.setUTCMonth(a.getUTCMonth()+1);return [start,[shift(a.toISOString().slice(0,10),-1),now].sort()[0]]}return ['0000-01-01',now];}
export const PROFILE_TASKS=[['photo','Foto del Pro',100],['number','Numero di maglia',25],['profile','Nickname, piattaforma e ruolo',50],['build','Prima build',150],['attributes','Build con attributi compilati',100]];
export const TITLE_NAMES=['L’Immancabile','Sempre sul pezzo','Il Cecchino','Il Muro','Il Guardiano','Il Maestro','L’Inarrestabile','Il Tattico','Bandiera del club','Il Veterano','La Leggenda'];
export function profileTasks(p,pro={}){const builds=Array.isArray(pro.builds)?pro.builds:[];return {photo:typeof pro.photo==='string'&&pro.photo.startsWith('data:image/jpeg;base64,'),number:p.number!==null&&p.number!==undefined&&p.number!==''&&Number.isInteger(Number(p.number)),profile:!!(pro.gamertag&&pro.platform&&Object.values(p.roles||{}).some(x=>['natural','adapted'].includes(x))),build:builds.length>0,attributes:builds.some(b=>b&&typeof b==='object'&&Object.values(b.attrs||{}).filter(x=>Number(x)>=1&&Number(x)<=99).length>=15)};}
export function rarity(score){return score===null?'Standard':score>=97?'Legend':score>=92?'Hero':score>=85?'Elite':score>=75?'Gold':score>=60?'Silver':'Bronze';}
function streak(xs,key){let best=0,n=0;for(const x of xs){n=key(x)?n+1:0;best=Math.max(n,best);}return best;}
function tail(xs,key){let n=0;for(let i=xs.length-1;i>=0&&key(xs[i]);i--)n++;return n;}
export function createCareer(data,now=romeDate()){
 const gameMatches=(data.matches||[]).filter(m=>['match','friendly','tournament'].includes(kind(m))&&m.status==='played'&&!m.walkover&&validDay(m.date));
 const ms=gameMatches.filter(realMatch).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
 const byMatch=new Map((data.matches||[]).map(m=>[m.id,m])),ids=new Set(gameMatches.map(m=>m.id));
 const g=(data.fields||[]).find(f=>!f.archived&&f.scope==='match'&&f.name.trim().toLowerCase()==='gol')?.id,a=(data.fields||[]).find(f=>!f.archived&&f.scope==='match'&&f.name.trim().toLowerCase()==='assist')?.id;
 const recs=(data.records||[]).filter(r=>playedRecord(r)&&ids.has(r.matchId));
 const players=data.players||[],byPlayer=new Map(),participants=new Map();
 for(const r of recs){if(!byPlayer.has(r.playerId))byPlayer.set(r.playerId,[]);if(!participants.has(r.matchId))participants.set(r.matchId,new Set());const ps=participants.get(r.matchId);if(ps.has(r.playerId))continue;ps.add(r.playerId);const m=byMatch.get(r.matchId);byPlayer.get(r.playerId).push({matchId:m.id,date:m.date,g:num(r.values?.[g]),a:num(r.values?.[a]),c:realMatch(m)&&Number(m.ga)===0?1:0,win:realMatch(m)&&Number(m.gf)>Number(m.ga),gf:Number(m.gf),ga:Number(m.ga),m});}
 for(const games of byPlayer.values())games.sort((a,b)=>(a.date+(a.m.time||'')).localeCompare(b.date+(b.m.time||'')));
 const proMap=new Map((data.profiles||[]).map(x=>[x.id,x])),availability=new Map(),studies=new Map(),reviews=new Map(),kudos=new Map();
 for(const r of data.dailyAvailability||[]){if(!availability.has(r.playerId))availability.set(r.playerId,new Map());if(validDay(r.date))availability.get(r.playerId).set(r.date,r);}
 for(const r of data.clubResponses||[]){if(r.kind!=='study'&&r.kind!=='poll')continue;if(!studies.has(r.playerId))studies.set(r.playerId,[]);studies.get(r.playerId).push(r);}
 for(const r of data.actionReviewReads||[]){if(!reviews.has(r.playerId))reviews.set(r.playerId,[]);reviews.get(r.playerId).push(r);}
 for(const doc of data.careerKudos||[]){for(const [matchId,item] of Object.entries(doc.items||{})){const r={...item,matchId,playerId:doc.playerId};const m=byMatch.get(r.matchId);if(!realMatch(m)||r.playerId===r.target||!participants.get(m.id)?.has(r.playerId)||!participants.get(m.id)?.has(r.target))continue;if(!kudos.has(r.target))kudos.set(r.target,[]);kudos.get(r.target).push({...r,date:m.date});}}
 const settings=(data.privacyConfig||[]).find(x=>x.id==='main')||{};
 const memo=new Map(),careerMemo=new Map();
 const baseStart=[CAREER_START,validDay(settings.activityStart)?settings.activityStart:CAREER_START].sort().at(-1);
 function eligibleStart(p){const joined=day(p.careerJoined||p.createdAt);return validDay(joined)&&joined>baseStart?joined:baseStart;}
 function responseInfo(p,period){const [start,end]=periodBounds(period,now),map=availability.get(p.id)||new Map(),first=eligibleStart(p),lastKnown=[...map.keys(),...(byPlayer.get(p.id)||[]).map(x=>x.date)].sort().at(-1),cut=p.active===false?(lastKnown||'0000-01-01'):now;
  const past=[],yes=[];let d=[first,start].sort().at(-1),last=[end,cut].sort()[0];
  // Only 4 days are collected; never penalize today before the day closes or historical days before rollout.
  if(validDay(d)&&validDay(last)&&d<=last){for(let i=0;i<Math.min(10000,daysBetween(d,last)+1);i++){const date=shift(d,i);if(weekday(date)<1||weekday(date)>4)continue;const r=map.get(date);if(date<now||resp(r)){past.push(date);if(resp(r))yes.push(date);}}}
  const done=new Set(yes),weeks=unique(past.map(monday)),fullWeeks=weeks.filter(w=>[0,1,2,3].every(i=>done.has(shift(w,i)))).length;
  const legacy=unique((data.matches||[]).filter(m=>activeEvent(m)&&m.date>=first&&m.date>=start&&m.date<=end&&m.careerAttendance?.[p.id]?.status==='absent'&&m.careerAttendance[p.id].date===m.date&&!participants.get(m.id)?.has(p.id)&&!(data.records||[]).some(r=>r.matchId===m.id&&r.playerId===p.id&&playedRecord(r))).map(m=>m.date));
  const confirmed=unique([...legacy.filter(date=>!map.get(date)?.careerDayStatus),...[...map.values()].filter(r=>r.careerDayStatus==='absent'&&r.date>=first&&r.date>=start&&r.date<=end).map(r=>r.date)]);
  return {expected:past.length,answered:yes.length,missing:past.length-yes.length,fullWeeks,dates:yes,absent:confirmed.length,absentDates:confirmed,weekStreak:streak(weeks,w=>[0,1,2,3].every(i=>done.has(shift(w,i))))};
 }
 function calc(p,period='',role=''){const key=JSON.stringify([p.id,period,role]);if(memo.has(key))return memo.get(key);const v=compute(p,period,role);memo.set(key,v);return v;}
 function compute(p,period='',role=''){
  const [start,end]=periodBounds(period,now),inside=d=>validDay(d)&&d>=start&&d<=end,all=byPlayer.get(p.id)||[],games=all.filter(x=>inside(x.date)),n=games.length,sum=k=>games.reduce((s,x)=>s+x[k],0),tot={n,g:sum('g'),a:sum('a'),c:sum('c')},r=responseInfo(p,period),pro=proMap.get(p.id)||{},tasks=profileTasks(p,pro),milestones=unique([...Object.keys(tasks).filter(k=>tasks[k]),...(Array.isArray(pro.careerMilestones)?pro.careerMilestones:[])]).filter(k=>PROFILE_TASKS.some(t=>t[0]===k)),complete=milestones.length===PROFILE_TASKS.length,dept=department(role),def=['POR','DIF'].includes(dept),sport=tot.g*4+tot.a*4+(def?tot.c*4:0)+games.filter(x=>x.win).length*3;
  const joined=day(p.careerJoined||p.createdAt),opportunityStart=validDay(joined)?joined:all[0]?.date||eligibleStart(p);const trainingIds=new Set((data.matches||[]).filter(m=>kind(m)==='training'&&activeEvent(m)&&inside(m.date)&&m.date>=opportunityStart&&(data.records||[]).some(r=>r.matchId===m.id&&playedRecord(r))).map(m=>m.id));const training=unique((data.records||[]).filter(r=>r.playerId===p.id&&trainingIds.has(r.matchId)&&playedRecord(r)).map(r=>r.matchId)).length;const opportunities=gameMatches.filter(m=>inside(m.date)&&m.date>=opportunityStart).length+trainingIds.size;
  const study=(studies.get(p.id)||[]).filter(x=>x.kind==='study'&&inside(day(x.createdAt))),rev=(reviews.get(p.id)||[]).filter(x=>x.status==='understood'&&inside(day(x.updatedAt))),received=(kudos.get(p.id)||[]).filter(x=>inside(x.date));
  // Only meaningful activity, no rewards for repeated page loads or changes to the same response.
  const engagementDays=unique([...r.dates.filter(d=>!availability.get(p.id)?.get(d)?.actor?.onBehalf),...study.map(x=>day(x.createdAt)),...rev.map(x=>day(x.updatedAt)),...(Array.isArray(pro.careerDays)?pro.careerDays:[]).filter(inside)]);
  const completedOn=day(pro.careerCompletedAt),completionBonus=complete&&(period===''||inside(completedOn))?30:0;
  const participation=opportunities?clamp((n+training)/opportunities*100):null,response=r.expected?clamp((r.answered-r.missing+r.fullWeeks*.5)/r.expected*100):null;
  const performance=n?clamp(sport/(n*5)*100):null;
  const exposure=period===''||typeof period==='object'?Math.max(8,Math.ceil(Math.max(0,daysBetween([start,eligibleStart(p)].sort().at(-1),end)+1)*4/7)):Math.max(4,Math.min(16,Math.ceil(Math.max(0,daysBetween([start,eligibleStart(p)].sort().at(-1),end)+1)*4/7)));
  const interaction=clamp((engagementDays.length*3+study.length*5+rev.length*5+received.length*3+completionBonus)/Math.max(20,exposure*3)*100);
  const parts=[[participation,35],[response,30],[performance,20],[interaction,15]],valid=parts.filter(([v])=>v!==null),hasActivity=n||training||r.expected||engagementDays.length||completionBonus||received.length;
  const hype=hasActivity?Math.round(clamp(valid.reduce((s,[v,w])=>s+v*w,0)/valid.reduce((s,[,w])=>s+w,0)-20*r.absent)):null;
  const reliability=r.expected?Math.round(clamp(r.answered/r.expected*100-r.absent*15)):r.absent?0:null;
  const rating=monthlyRating(tot,role).score,rarityParts=[[rating,40],[hype,35],[reliability,25]].filter(([v])=>v!==null);let overall=rarityParts.length?Math.round(rarityParts.reduce((s,[v,w])=>s+v*w,0)/rarityParts.reduce((s,[,w])=>s+w,0)):null;if(overall!==null&&rating===null)overall=Math.min(74,overall);
  const pts=n*10+training*8+r.answered*5-r.missing*5+r.fullWeeks*10-r.absent*20+sport+study.length*5+rev.length*5+engagementDays.length*3+received.length*3+completionBonus;
  return {...tot,games,training,opportunities,role,dept,hype,reliability,rating,overall,edition:rarity(overall),responses:r,participation,response,performance,interaction,points:pts,engagementDays:engagementDays.length,studies:study.length,reviews:rev.length,kudos:received.length,milestones,complete,form:monthlyRating({n:games.slice(-5).length,g:games.slice(-5).reduce((s,x)=>s+x.g,0),a:games.slice(-5).reduce((s,x)=>s+x.a,0),c:games.slice(-5).reduce((s,x)=>s+x.c,0)},role).score,goalStreak:tail(games,x=>x.g>0),cleanStreak:tail(games,x=>x.c>0),winStreak:tail(games,x=>x.win)};
 }
 function career(p,role){const key=JSON.stringify([p.id,role]);if(careerMemo.has(key))return careerMemo.get(key);const v=computeCareer(p,role);careerMemo.set(key,v);return v;}
 function computeCareer(p,role){const a=calc(p,'',role),recent=calc(p,'recent',role),pro=proMap.get(p.id)||{},tasks=profileTasks(p,pro);const training=(data.records||[]).filter(r=>r.playerId===p.id&&playedRecord(r)&&kind(byMatch.get(r.matchId)||{})==='training'&&activeEvent(byMatch.get(r.matchId))).length;
  // XP derived from confirmed career history; negative HYPE never reduces XP. Corrected source records can correct XP.
  const weeks=new Map();for(const x of a.games){const k=monday(x.date),w=weeks.get(k)||{n:0,g:0,a:0,c:0};w.n++;w.g+=x.g;w.a+=x.a;w.c+=x.c;weeks.set(k,w);}let missionXP=0;for(const w of weeks.values()){if(w.n>=3)missionXP+=100;if(w.a>=3)missionXP+=150;if(['POR','DIF'].includes(a.dept)?w.c>=2:w.g>=3)missionXP+=150;}
  const xp=a.n*50+training*40+a.g*20+a.a*20+(['POR','DIF'].includes(a.dept)?a.c*20:0)+a.responses.answered*15+a.responses.fullWeeks*50+a.studies*30+a.reviews*30+a.engagementDays*10+a.kudos*20+PROFILE_TASKS.reduce((s,[k,,v])=>s+(a.milestones.includes(k)?v:0),0)+missionXP;
  const level=Math.min(50,1+Math.floor(xp/500)),titles=[];
  if(a.n>=10&&streak(ms.filter(m=>m.date>=(a.games[0]?.date||now)),m=>participants.get(m.id)?.has(p.id))>=10)titles.push(TITLE_NAMES[0]);if(a.responses.weekStreak>=4)titles.push(TITLE_NAMES[1]);if(a.g>=25)titles.push(TITLE_NAMES[2]);if(a.c>=15&&a.dept==='DIF')titles.push(TITLE_NAMES[3]);if(a.c>=15&&a.dept==='POR')titles.push(TITLE_NAMES[4]);if(a.a>=25)titles.push(TITLE_NAMES[5]);if(streak(a.games,x=>x.g>0)>=5)titles.push(TITLE_NAMES[6]);if(a.studies>=10)titles.push(TITLE_NAMES[7]);if(a.n>=100)titles.push(TITLE_NAMES[8]);if(level>=25)titles.push(TITLE_NAMES[9]);if(level>=50)titles.push(TITLE_NAMES[10]);
  const title=titles.includes(pro.careerTitle)?pro.careerTitle:titles.at(-1)||'Recluta';const w=monday(now),week=weeks.get(w)||{n:0,g:0,a:0,c:0};const missions=[['Sempre presente',week.n,3,100],['Lavoro di squadra',week.a,3,150],['POR','DIF'].includes(a.dept)?['Porta blindata',week.c,2,150]:['Precisione letale',week.g,3,150]];
  return {all:a,recent,xp,level,title,titles,tasks,missions,training,special:recent.goalStreak>=3?'ON FIRE':recent.cleanStreak>=3&&['POR','DIF'].includes(a.dept)?'THE WALL':recent.reliability>=95&&recent.responses.expected>=8?'LOYALTY':level>=25?'CLUB ICON':''};
 }
 function impact(p,selected=ms){const yes=selected.filter(m=>realMatch(m)&&participants.get(m.id)?.has(p.id)),no=selected.filter(m=>realMatch(m)&&participants.has(m.id)&&!participants.get(m.id).has(p.id));return {with:result(yes),without:result(no)};}
 function pairs(selected=ms){const map=new Map();for(const m of selected.filter(realMatch)){const ps=[...(participants.get(m.id)||[])].sort();for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){const k=JSON.stringify([ps[i],ps[j]]),v=map.get(k)||{ids:[ps[i],ps[j]],n:0,w:0,gf:0,ga:0};v.n++;v.w+=Number(m.gf)>Number(m.ga)?1:0;v.gf+=Number(m.gf);v.ga+=Number(m.ga);map.set(k,v);}}return [...map.values()].filter(x=>x.n>=5).sort((a,b)=>b.w/b.n-a.w/a.n||b.n-a.n||b.gf-b.ga-a.gf+a.ga);}
 return {calc,career,impact,pairs,ms,participants,players};
}
export function result(ms){const n=ms.length,w=ms.filter(m=>Number(m.gf)>Number(m.ga)).length,d=ms.filter(m=>Number(m.gf)===Number(m.ga)).length;return {n,w,d,l:n-w-d,gf:ms.reduce((s,m)=>s+Number(m.gf),0),ga:ms.reduce((s,m)=>s+Number(m.ga),0),rate:n?Math.round(100*w/n):null};}
