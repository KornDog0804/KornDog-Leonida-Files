// Pure rules shared by the app and the tests.
import {cleanPins} from './mapview.js';
export const TRACKED=['treasures','vehicles','missions','collectibles','eastereggs','activities','trophies'];
export const STATES={verified:'Verified',community:'Community reported',unconfirmed:'Unconfirmed',personal:'Personally confirmed',disproven:'Disproven',outdated:'Outdated'};
export const fresh=()=>({schema:2,chapter:1,lastMission:'Find the Lost Drugs, delivered to Donnie',official:'',region:'Leonida Keys',done:{'mis-user-lost-drugs':true},verdict:{},notes:{},fav:{},owned:{},pins:[],journal:[],recent:[],seen:[]});
export const statusOf=(r,s)=>s.verdict[r.id]||r.status;
export const countable=(rs,s)=>rs.filter(r=>TRACKED.includes(r.file)&&statusOf(r,s)!=='disproven');
export function progress(rs,s){const a=countable(rs,s),d=a.filter(r=>s.done[r.id]).length;return{total:a.length,done:d,left:a.length-d,pct:a.length?Math.floor(d/a.length*100):0}}
export const missable=(rs,s)=>countable(rs,s).filter(r=>r.missable&&r.chapter===s.chapter&&!s.done[r.id]);
export function filter(rs,s,f){const q=(f.q||'').trim().toLowerCase();return rs.filter(r=>
 (!f.file||r.file===f.file)&&(!f.region||r.region===f.region)&&(!f.chapter||r.chapter===+f.chapter)&&
 (!f.status||statusOf(r,s)===f.status)&&(!f.done||(f.done==='done')===!!s.done[r.id])&&(!f.fav||s.fav[r.id])&&(!f.value||r.value>0)&&
 (!q||[r.name,r.grid,r.region,r.location,r.directions,r.code,r.rewards,r.notes,r.description,r.type,r.category].join(' ').toLowerCase().includes(q)))}
export const MOODS={'Treasure hunting':r=>r.file==='treasures'&&r.code!=='Random','Rare car hunting':r=>r.file==='vehicles','Underwater exploration':r=>/yacht|underwater|dive|diving|seabed/i.test(r.name+r.location),'Easter egg hunting':r=>r.file==='eastereggs','Side missions':r=>r.file==='missions'&&r.type==='side','Activities and wildlife':r=>r.file==='activities','Money making':r=>r.file==='treasures'||r.value>0,'Completely random':r=>r.file!=='trophies'&&r.file!=='missions'};
export function adventure(rs,s,mood,minutes,rand=Math.random){
 const pool=countable(rs,s).filter(r=>!s.done[r.id]&&MOODS[mood](r)&&!(r.chapter>s.chapter));
 // Lower rank first: known open now in your region, then your region, then everything else.
 const rank=r=>(r.region===s.region?0:2)+(r.chapter&&r.chapter<=s.chapter?0:1);
 const n={15:1,30:2,60:3,120:5,0:8}[minutes]??3;
 return pool.map(r=>[rank(r)+rand()*0.9,r]).sort((a,b)=>a[0]-b[0]).slice(0,n).map(x=>x[1]);
}
// Version 1 saved checkmarks by list position. This maps those positions to permanent IDs.
export const V1=['mis-user-lost-drugs','mis-get-shirley-s-rum+mis-steal-the-scooter','col-meditate','col-ringbell','col-revolver',null,'col-save','col-lucia-glasses','col-donnie-glasses',null,'col-money',null,'col-jacket','lead-saber','lead-lento','lead-watson','lead-belpoint','egg-tmnt','veh-chino','veh-coquette',null,null,null,null,null,null];
export function restore(raw){
 const o=raw&&typeof raw==='object'?raw:null,isObj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 if(!o)throw Error('Not a backup file');
 if(o.schema===2){
  if(!['done','verdict','notes','fav','owned'].every(k=>isObj(o[k]))||!Array.isArray(o.journal)||!o.journal.every(j=>isObj(j)&&typeof j.title==='string'))throw Error('Damaged backup');
  const s={...fresh(),...o};s.verdict=Object.fromEntries(Object.entries(o.verdict).filter(([,v])=>v==='personal'||v==='disproven'));s.chapter=Math.min(5,Math.max(1,+s.chapter||1));
  s.pins=cleanPins(s.pins);if(!Array.isArray(s.recent))s.recent=[];if(!Array.isArray(s.seen))s.seen=[];return s}
 if(Array.isArray(o.done)&&Array.isArray(o.custom)){
  const s=fresh(),note=(title,text)=>s.journal.push({id:'j-old-'+s.journal.length,title,text,kind:'Discovery',date:''});
  for(const i of o.done){if(V1[i]){for(const id of V1[i].split('+'))s.done[id]=true}else if(i>=0&&i<V1.length)note('Old checklist item #'+(i+1)+' was ticked','No exact match in the new database.')}
  o.custom.forEach((c,n)=>{if(Array.isArray(c)&&c[1])note(String(c[1]),String(c[2]||'')+(o.done.includes(V1.length+n)?' (was ticked)':''))});
  if(o.notes)note('Old field notes',String(o.notes));
  return s}
 throw Error('Not a Leonida Files backup');
}
export function validate(db){
 const errs=[],ids=new Set(),names=new Set(),regions=new Set((db.regions||[]).map(r=>r.name));
 for(const[f,list]of Object.entries(db))for(const r of list){
  const at=f+':'+(r.id||r.name);
  if(!r.id)errs.push(at+' missing id');else if(ids.has(r.id))errs.push(at+' duplicate id');ids.add(r.id);
  const key=f+'|'+r.name+'|'+(r.chapter||'')+(r.region||'');if(names.has(key))errs.push(at+' duplicate entry');names.add(key);
  if(!r.name)errs.push(at+' missing name');
  if(!['verified','community','unconfirmed','disproven','outdated'].includes(r.status))errs.push(at+' bad status');
  if(!r.sources?.length)errs.push(at+' missing source');
  const urls=(r.sources||[]).filter(s=>/^https:\/\//.test(s.url||''));
  if(r.status==='verified'&&((urls.length<2&&!(r.sources||[]).some(s=>s.official))||!r.verifiedOn))errs.push(at+' verified needs two links and a date');
  if(r.region&&!regions.has(r.region))errs.push(at+' unknown region '+r.region);
  if(r.chapter!=null&&![1,2,3,4,5].includes(r.chapter))errs.push(at+' invalid chapter');
  if(r.coordinates!=null&&!(Array.isArray(r.coordinates)&&r.coordinates.length===2&&r.coordinates.every(Number.isFinite)))errs.push(at+' invalid coordinates');
 }
 return errs;
}
// Photo guide: areas with open items, closest first. Points are fractions of the poster map.
export function nearest(rs,s,areas,from,aspect,count=4){
 const dirs=['east','southeast','south','southwest','west','northwest','north','northeast'];
 return Object.entries(areas).map(([name,[x,y]])=>{const dx=(x-from[0])*aspect,dy=y-from[1],d=Math.hypot(dx,dy);
  return{name,d,dir:d<.02?'right here':dirs[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8],items:inArea(rs,s,name)}})
 .filter(a=>a.items.length).sort((a,b)=>a.d-b.d).slice(0,count);
}
// Follow mode. Reported points of no return; guides disagree on some details, so each says what to watch.
export const PNR={1:{mission:'Tourist Trap',note:'Jason\'s house and carried cash are lost. One source says the house goes at Recalibration, so clear it before then.'},2:{mission:'Checking Out',note:'The Starlet Motel is lost. Reported to need $15,000 and the other main jobs.'},3:{mission:'The Cartel Heist',note:'The Bayside apartment is lost.'},4:{mission:'Sunset',note:'Reported to close free roam for most of Chapter 5.'},5:{mission:'Protective Custody',note:'Choosing Proceed leads into the ending.'}};
export function follow(rs,s,chapter){
 const story=rs.filter(r=>r.file==='missions'&&r.type==='story'&&r.chapter===chapter).sort((a,b)=>a.order-b.order);
 const next=story.find(r=>!s.done[r.id])||null,pos=Object.fromEntries(story.map(r=>[r.id,r.order]));
 const open=countable(rs,s).filter(r=>r.file==='collectibles'&&r.chapter===chapter&&!s.done[r.id]);
 const during=next?open.filter(r=>r.during===next.id):[];
 const before=next?open.filter(r=>r.before===next.id):[];
 // A mission already ticked off means its window has probably closed.
 const passed=open.filter(r=>(pos[r.during]&&s.done[r.during])||(pos[r.before]&&s.done[r.before]));
 const later=open.filter(r=>![...during,...before,...passed].includes(r)).sort((a,b)=>(pos[a.during||a.before]??99)-(pos[b.during||b.before]??99));
 const side=rs.filter(r=>r.file==='missions'&&r.type==='side'&&r.chapter===chapter&&!s.done[r.id]&&statusOf(r,s)!=='disproven');
 return{story,next,during,before,passed,later,side};
}
// Items that name a place with a marker position.
export const inArea=(rs,s,name)=>countable(rs,s).filter(r=>!s.done[r.id]&&!(r.chapter>s.chapter)&&(r.area===name||(!r.area&&typeof r.location==='string'&&r.location.toLowerCase().includes(name.toLowerCase()))));
