import * as L from './logic.js';
import * as M from './mapview.js';
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NAMES={treasures:'Riches & codes',vehicles:'Garage',missions:'Missions',collectibles:'Collectibles & missables',eastereggs:'Mysteries',activities:'Activities',trophies:'Trophies',radio:'Radio',tips:'Gameplay tips',locations:'Places',regions:'Regions'};
let rs=[],S,db,meta,tab='home',F={},limit=30,plan=null,mood='Treasure hunting',mins=60,open=new Set(),note='',mapURL='',adding=false,pinKind='',zoomer=null,chap=0,area='',showAreas=true,posterOK=false,shot='',here=null,locating=false;
// IndexedDB: one record holds the whole save, including compressed screenshots.
const idb=()=>new Promise((ok,no)=>{const q=indexedDB.open('leonida',1);q.onupgradeneeded=()=>q.result.createObjectStore('save');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const dbRun=async(mode,fn)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('save',mode),q=fn(t.objectStore('save'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})};
const save=()=>dbRun('readwrite',o=>o.put(S,'state')).catch(()=>alert('Could not save. Phone storage may be full. Export a backup.'));
const log=text=>{S.recent=[{text,at:new Date().toLocaleString()},...S.recent].slice(0,12)};
const opts=(list,cur,all)=>(all?`<option value="">${all}</option>`:'')+list.map(([v,t])=>`<option value="${esc(v)}" ${String(cur??'')===String(v)?'selected':''}>${esc(t)}</option>`).join('');
function card(r){const st=L.statusOf(r,S),track=L.TRACKED.includes(r.file),row=(k,v)=>v?`<div class="record-field"><span>${k}</span><p>${esc(v)}</p></div>`:'';
 return `<details class="record ${S.done[r.id]?'record-done':''}" data-id="${r.id}" ${open.has(r.id)?'open':''}><summary><span class="record-head"><span class="record-name">${S.done[r.id]?'<span class="done-mark" aria-label="Completed">✓</span> ':''}${esc(r.name)}</span><span class="record-meta"><span class="tag ${st}">${L.STATES[st]}</span>${[r.region,r.chapter&&'Ch. '+r.chapter,r.grade,r.missable&&'Missable'].filter(Boolean).length?`<span class="record-context">${esc([r.region,r.chapter&&'Ch. '+r.chapter,r.grade,r.missable&&'Missable'].filter(Boolean).join(' · '))}</span>`:''}</span></span><span class="chevron" aria-hidden="true"></span></summary>
 <div class="record-body">${r.code?`<div class="safe-code"><span>Code</span><p class="code">${esc(r.code)}</p></div>`:''}<div class="record-fields">${row('Map grid',r.grid)}${row('Area',r.area)}${row('Do it during',nameOf(r.during))}${row('Do it before',nameOf(r.before))}${row('Where',r.location)}${row('How',r.directions)}${row('Requirement',r.prerequisite||r.description)}${row('Time',r.time)}${row('Deadline',r.deadline)}${row('Rewards',r.rewards)}${row('Genre',r.genre)}${row('Tracks',r.tracks)}${row('Note',r.notes)}</div>
 <p class="mute sources">Sources: ${r.sources.map(s=>s.url?`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>`:esc(s.title)).join(' · ')}${r.verifiedOn?' · checked '+r.verifiedOn:''}</p>
 <div class="row record-actions">${track?`<button data-act="done" class="${S.done[r.id]?'on':''}" aria-pressed="${!!S.done[r.id]}">${S.done[r.id]?'✓ Completed':'Mark complete'}</button>`:''}<button data-act="fav" class="${S.fav[r.id]?'on':''}" aria-pressed="${!!S.fav[r.id]}">☆ Favorite</button>${r.file==='vehicles'?`<button data-act="owned" class="${S.owned[r.id]?'on':''}" aria-pressed="${!!S.owned[r.id]}">I own it</button>`:''}
 <button data-act="personal" class="${st==='personal'?'on':''}" aria-pressed="${st==='personal'}">I confirmed it</button><button data-act="disproven" class="${st==='disproven'?'on':''}" aria-pressed="${st==='disproven'}">Disproven</button></div>
 <label>My notes<textarea data-note placeholder="Add a field note…">${esc(S.notes[r.id])}</textarea></label></div></details>`}
const nameOf=id=>id&&rs.find(r=>r.id===id)?.name;
const list=a=>a.map(card).join('')||'<div class="empty-state">Nothing here yet.</div>';
const stat=(n,t)=>`<div class="stat"><b>${n}</b><span>${t}</span></div>`;
const pageHead=(title,subtitle)=>`<div class="page-head"><h1>${title}</h1><p>${subtitle}</p></div>`;
const sectionHead=(title)=>`<h2 class="section-title">${title}</h2>`;
let GD={};
const guide=(m,open)=>{const g=GD[m.id];if(!g)return '';const L=(t,v)=>v?`<p><b>${t}</b> ${esc(v)}</p>`:'';return `<details class="guide"${open?' open':''}><summary>📖 Guide: ${esc(m.name)}</summary>${L('Start:',g.where)}<ol>${g.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>${L('Watch out:',g.watch)}${L('Prize:',g.prize)}${L('Also:',g.also)}<p class="mute">Original summary of fan guides: ${g.sources.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join(', ')}</p></details>`};
const group=(title,a,cls='')=>a.length?`<h2 class="${cls}">${title} (${a.length})</h2>${list(a)}`:'';
const views={
follow(){const c=chap||S.chapter,q=L.follow(rs,S,c),p=L.PNR[c],n=q.next;
const all=rs.filter(r=>r.file==='missions'&&r.type==='story').sort((a,b)=>a.chapter-b.chapter||a.order-b.order),cur=all.find(r=>!S.done[r.id]);
 const where=`<form id="whereform" class="card"><b>Where am I?</b><p class="mute">In the game, open <b>Brief</b> and find your current mission. Pick it here and the app ticks everything before it. Add a screenshot to save a check-in to your journal.</p><label>My current mission<select name="mission">${all.map(r=>`<option value="${r.id}"${r===cur?' selected':''}>Ch ${r.chapter}: ${esc(r.name)}${S.done[r.id]?' (done)':''}</option>`).join('')}</select></label><label>Screenshot (optional)<input type="file" name="shot" accept="image/*"></label><p><button class="on">Set my place</button></p></form>`;
 return `${pageHead('Follow','Track story missions and check reported missables before moving on.')}${where}<label>Chapter<select data-ui="chap">${opts([1,2,3,4,5].map(x=>[x,'Chapter '+x]),c)}</select></label>
 <div class="card warn"><b>⚠ Reported point of no return: ${esc(p.mission)}</b><p class="mute">${esc(p.note)} Make a manual save first.</p></div>
 ${n?`<div class="card next"><span class="eyebrow">Next mission · ${n.order} of ${q.story.length}</span><br><b>${esc(n.name)}</b>${n.name===p.mission?'<p>This is the point of no return. Clear everything below first.</p>':''}${guide(n,true)}${q.story[q.story.indexOf(n)+1]?`<p class="mute">Then: ${esc(q.story[q.story.indexOf(n)+1].name)}</p>`:''}<div class="row"><button class="on" data-mdone="${n.id}">Done, next</button></div></div>`:'<div class="card">Every story mission here is ticked.</div>'}
 ${group('Grab during this mission',q.during)}${group('Do before you finish or pass this mission',q.before)}${group('Check: may already be gone',q.passed)}${group('Still open later in the chapter',q.later)}${group('Side missions',q.side)}
 <h2>Story missions</h2><p class="mute">Already further along? Find your current mission and tap "I'm on this one".</p><ol class="card">${q.story.map(m=>`<li><button class="mrow ${S.done[m.id]?'done':''}" data-mdone="${m.id}">${S.done[m.id]?'✅':'⬜'} ${esc(m.name)}</button>${guide(m)}${m!==n&&!S.done[m.id]?`<button class="mission-marker" data-upto="${m.id}">I'm on this one</button>`:''}</li>`).join('')}</ol>
 <p class="mute">Missable details come from fan guides, not Rockstar, and some conflict. Check each item's note and sources.</p>`},
home(){const p=L.progress(rs,S),m=L.missable(rs,S),fresh=rs.filter(r=>S.seen.length&&!S.seen.includes(r.id));
 const rec=L.adventure(rs,S,'Completely random',60,()=>.5),next=L.follow(rs,S,S.chapter).next,treasures=rs.filter(r=>r.file==='treasures'&&S.done[r.id]).length,cars=rs.filter(r=>r.file==='vehicles'&&S.done[r.id]).length,owned=Object.keys(S.owned).filter(k=>S.owned[k]).length;
 return `<section class="hero"><div class="hero-copy"><span class="hero-overline">KORNDOG GAMING / FIELD COMPANION</span><h1>The Leonida<br><em>Files.</em></h1><p>Explore everything. Leave nothing behind.</p><div class="hero-actions"><button class="on" data-tab="follow">Follow my missions <span aria-hidden="true">→</span></button><button data-act="explore">Explore my region</button></div></div></section>
 <section class="dashboard-grid"><div class="card save-card"><div class="card-top"><span class="eyebrow">YOUR SAVE</span><span class="chapter-label">Chapter ${S.chapter} · PS5</span></div><h2>${esc(S.lastMission||'No mission entered')}</h2><p class="mute">Last mission · ${esc(S.region)}</p><div class="progress-head"><span>Companion checklist</span><strong>${p.pct}%</strong></div><progress aria-label="Companion checklist progress" max="${p.total||1}" value="${p.done}"></progress><div class="progress-foot"><span>${p.done} of ${p.total} tracked</span><span>Game: ${S.official===''?'not entered':esc(S.official)+'%'}</span></div><button class="text-button" data-tab="progress">View progress →</button></div>
 <div class="card mission-card"><div class="card-top"><span class="eyebrow">MISSION TRACKER</span><span class="chapter-label">Ch. ${S.chapter}</span></div><h2>${next?esc(next.name):'Chapter complete'}</h2><p class="mute">${next?'Up next · Story mission':'All listed story missions here are checked off.'}</p><button class="on" data-tab="follow">Open mission guide →</button></div>
 ${m.length?`<div class="card warn alert-card"><div><strong><span aria-hidden="true">!</span> ${m.length} missable item${m.length===1?'':'s'} still open</strong><p>Fan-guide warning: check these before the reported point of no return, <b>${esc(L.PNR[S.chapter].mission)}</b>.</p></div><button data-act="missables">Review missables →</button></div>`:''}</section>
 <div class="stats-grid">${stat(p.done,'Completed')}${stat(p.left,'Remaining')}${stat(m.length,'Missable now')}${stat(treasures,'Treasures')}${stat(cars,'Rare cars found')}${stat(owned,'Vehicles owned')}</div>
 <div class="home-columns"><section class="home-recommend">${sectionHead('Try next')}${list(rec)}<button class="wide-btn" data-act="tonight">Plan tonight’s adventure →</button>${fresh.length?`${sectionHead('Newly added ('+fresh.length+')')}${list(fresh.slice(0,10))}<button data-act="seen">Mark as seen</button>`:''}</section>
 <section class="home-recent">${sectionHead('Recent activity')}<div class="card recent-card">${S.recent.map(r=>`<div class="activity-row"><span>${esc(r.text)}</span><small>${esc(r.at)}</small></div>`).join('')||'<p class="mute">Your completed discoveries and journal activity will appear here.</p>'}</div><div class="card quick-card"><h2>Your toolkit</h2><button data-tab="map">Atlas & pins <span>→</span></button><button data-tab="discover">Discover everything <span>→</span></button><button data-tab="more">Field journal & backups <span>→</span></button></div></section></div>
 <p class="app-foot">Unofficial companion. Checklist progress is independent of Rockstar’s game completion. Fan-guide claims may be unconfirmed; use the linked sources.</p>`},
map(){return `${pageHead('Atlas','Bring your own game map, mark places and find nearby discoveries.')}${finder()}${atlas()}
 <label>I am currently in<select data-set="region">${opts(db.regions.map(r=>[r.name,r.name]),S.region)}</select></label>
 ${db.regions.map(g=>{const here=rs.filter(r=>r.region===g.name&&L.TRACKED.includes(r.file)&&L.statusOf(r,S)!=='disproven'),d=here.filter(r=>S.done[r.id]).length,places=db.locations.filter(l=>l.region===g.name).map(l=>l.name);
 return `<div class="card"><b>${esc(g.name)}</b> ${g.name===S.region?'📍':''}<br><span class="mute">${d}/${here.length} done${places.length?' · '+esc(places.join(', ')):''}</span><progress max="${here.length||1}" value="${d}"></progress><button data-region="${esc(g.name)}">Explore</button></div>`}).join('')}`},
discover(){return `${pageHead('Discover','Search missions, codes, vehicles, collectibles and more.')}<div class="search-panel"><label for="q" class="search-label">Search the database</label><input id="q" type="search" placeholder="Names, codes, places, cars…" value="${esc(F.q)}">
 <div class="grid filters">${[['file','All types',Object.entries(NAMES)],['region','All regions',db.regions.map(r=>[r.name,r.name])],['chapter','Any chapter',[1,2,3,4,5].map(n=>[n,'Chapter '+n])],['status','Any verification',Object.entries(L.STATES)],['done','Any completion',[['done','Completed'],['todo','Incomplete']]],['value','Any value',[['1','Known cash value']]],['fav','All entries',[['1','Favorites only']]]].map(([k,a,o])=>`<select aria-label="${a}" data-filter="${k}">${opts(o,F[k],a)}</select>`).join('')}<button data-act="clear">Clear filters</button></div>${F.missables?'<p class="active-filter">Showing open missables from your current chapter.</p>':''}</div><div id="results">${results()}</div>`},
progress(){const p=L.progress(rs,S),n=f=>rs.filter(r=>f(r)&&S.done[r.id]).length;
 const A=[['Leave No Stone Unturned',p.done,p.total],['King of the Keys',n(r=>r.region==='Leonida Keys'),10],['Swamp Thing',n(r=>r.region==='Grassrivers'),3],['Deep Sea Payday',n(r=>r.id==='lead-belpoint'),1],['Garage Goblin',n(r=>r.file==='vehicles'),5],['Vice City Night Owl',n(r=>r.id==='egg-tmnt'||r.id.startsWith('eas-elevator')),2],['Vinyl Tourist',Object.keys(S.fav).filter(k=>S.fav[k]&&k.startsWith('rad-')).length,5],['Millionaire in the Making',n(r=>r.file==='treasures'),25],['The Scenic Route',S.journal.filter(j=>j.kind==='Scenic spot').length,5],['Leonida Local',p.done,100]];
 return `${pageHead('Progress','Your checklist, vehicle collection and unofficial KornDog badges.')}<label>Official game completion % (from the pause menu)<input type="number" min="0" max="100" data-set="official" value="${esc(S.official)}"></label>
 ${L.TRACKED.map(f=>{const q=L.progress(rs.filter(r=>r.file===f),S);return `<div class="card">${NAMES[f]}: <b>${q.done}/${q.total}</b><progress max="${q.total||1}" value="${q.done}"></progress></div>`}).join('')}
 <div class="card">Personal discoveries in journal: <b>${S.journal.length}</b></div><h2>KornDog badges (unofficial, not PlayStation trophies)</h2>${A.map(([t,v,g])=>`<div class="card">${v>=g?'🏆 ':''}${t} <span class="mute">${Math.min(v,g)}/${g}</span></div>`).join('')}`},
more(){return `${pageHead('Your files','Plan a session, update your save, keep a journal and export a backup.')}
 <div class="card" id="tonight"><b>What are we doing tonight?</b><label>Mood<select data-ui="mood">${opts(Object.keys(L.MOODS).map(m=>[m,m]),mood)}</select></label><label>Time<select data-ui="mins">${opts([[15,'15 minutes'],[30,'30 minutes'],[60,'1 hour'],[120,'2 hours'],[0,'No limit']],mins)}</select></label><p><button class="on" data-act="plan">${plan?'Shuffle adventure':'Make a plan'}</button></p><p class="mute">Uses incomplete entries, your chapter and region (${esc(S.region)}). If an entry shows no chapter, I don't know that you can reach it yet. Stop count is a rough guess at session length.</p>${plan?list(plan.map(id=>rs.find(r=>r.id===id))):''}</div>
 <div class="card"><b>My save</b><label>Chapter<select data-set="chapter">${opts([1,2,3,4,5].map(n=>[n,'Chapter '+n]),S.chapter)}</select></label><label>Last mission<input data-set="lastMission" value="${esc(S.lastMission)}"></label></div>
 <div class="card"><b>Field journal</b><form id="jform"><label>Title<input name="title" required></label><label>Type<select name="kind">${opts(['Discovery','Safe code','Custom location','NPC encounter','Scenic spot','Unusual event','Mystery to solve','Song heard'].map(x=>[x,x]),'Discovery')}</select></label><label>Notes<textarea name="text"></textarea></label><label>Screenshot (optional)<input type="file" name="shot" accept="image/*"></label><p><button class="on">Add entry</button></p></form>
 ${S.journal.map(j=>`<div class="card"><span class="tag">${esc(j.kind)} ${esc(j.date)}</span><br><b>${esc(j.title)}</b><p>${esc(j.text)}</p>${/^data:image\//.test(j.img||'')?`<img src="${esc(j.img)}" alt="">`:''}<br><button data-del="${esc(j.id)}">Delete</button></div>`).join('')}</div>
 <div class="card"><b>Backup</b><p class="mute">Your save lives only on this device. Export often. Importing replaces the current save, and old v1 backups work.</p><div class="row"><button data-act="export">Export everything</button><label class="btn">Import backup<input id="import" type="file" accept=".json,application/json" class="visually-hidden"></label></div><p>${esc(note)}</p></div>
 <p class="mute">Unofficial fan companion. Not affiliated with Rockstar Games. Database ${esc(meta.version)}: ${rs.length} records. Safe code data includes the <a href="https://gta6safecode.com/" target="_blank" rel="noopener">GTA6SafeCode</a> dataset (CC BY 4.0), summarised and regrouped here.</p>`}
};
// Photo guide. The photo stays in memory only; nothing is uploaded or saved.
function finder(){
 const near=here?L.nearest(rs,S,M.AREAS,here,M.POSTER):[];
 return `<div class="card finder-card" id="finder"><b>Find me on the map</b><p class="mute">Take a photo of your PS5 map, then show the app the same spot.</p>
 <div class="row"><label class="btn">${shot?'New photo':'Take or choose photo'}<input id="shotfile" type="file" accept="image/*" class="visually-hidden"></label>${mapURL&&posterOK?`<button data-act="locate" class="${locating?'on':''}">${locating?'Now tap your spot on the map below':'Tap my spot on the map'}</button>`:''}</div>
 ${shot?`<img src="${shot}" alt="Your photo of the PS5 map">`:''}
 <label>Or pick the area name you see<select data-ui="here">${opts(Object.keys(M.AREAS).sort().map(n=>[n,n]),'','Choose an area')}</select></label>
 ${here?`<h2>Closest to you</h2>${mapURL&&posterOK?'<button data-act="pinhere">📍 Save this spot as a pin</button>':''}${near.map(a=>`<p><b>${esc(a.name)}</b> <span class="tag">${a.dir}</span><br><span class="mute">${esc(a.items.slice(0,3).map(r=>r.name).join(', '))}${a.items.length>3?' +'+(a.items.length-3)+' more':''}</span><br><button data-area="${esc(a.name)}">Show these</button></p>`).join('')||'<p class="mute">Nothing open nearby.</p>'}<p class="mute">Directions are approximate, to the area and not the exact spot.</p>`:''}</div>`}
function atlas(){
 if(!mapURL)return `<div class="card"><b>Add your map</b><p class="mute">Download the Leonida map from <a href="https://www.rockstargames.com/VI" target="_blank" rel="noopener">Rockstar's GTA VI site</a>, then pick it here. It stays on this phone.</p><label class="btn">Import my map<input id="mapfile" type="file" accept="image/*" class="visually-hidden"></label></div><div id="arealist">${area?`<h2>${esc(area)}</h2>${list(L.inArea(rs,S,area))}`:''}</div>`;
 const shown=S.pins.filter(p=>!pinKind||p.kind===pinKind);
 const marks=showAreas&&posterOK?Object.entries(M.AREAS).map(([n,[x,y]])=>[n,x,y,L.inArea(rs,S,n).length]).filter(a=>a[3]):[];
 return `<div class="row map-tools"><button data-act="areas" class="${showAreas?'on':''}">Area markers</button><button data-act="addpin" class="${adding?'on':''}">${adding?'Tap the map…':'+ Pin'}</button><button data-act="zin" aria-label="Zoom in">＋</button><button data-act="zout" aria-label="Zoom out">－</button><label class="btn">Change map<input id="mapfile" type="file" accept="image/*" class="visually-hidden"></label></div>
 <div id="mapbox" class="${locating?'locating':''}"><div class="stage"><img alt="Your Leonida map" draggable="false">${shown.map(p=>`<button class="pin ${p.done?'done':''}" style="left:${p.x*100}%;top:${p.y*100}%" data-pin="${esc(p.id)}" aria-label="${esc(p.title)}"></button>`).join('')}${marks.map(([n,x,y,k])=>`<button class="area" style="left:${x*100}%;top:${y*100}%" data-area="${esc(n)}" aria-label="${esc(n)}: ${k} open">${k}</button>`).join('')}${here&&posterOK?`<span class="location-here" style="left:${here[0]*100}%;top:${here[1]*100}%" role="img" aria-label="You are here"></span>`:''}</div></div>
 ${showAreas&&!posterOK?'<p class="mute">Area markers need the full Leonida poster map; this image has a different shape.</p>':''}
 ${marks.length?'<p class="mute">Blue numbers are open items in an area, not exact spots. Tap one.</p>':''}
 <div id="arealist">${area?`<h2>${esc(area)}</h2>${list(L.inArea(rs,S,area))}`:''}</div>
 <label>Show pins<select data-ui="pins">${opts(M.KINDS.map(k=>[k,k]),pinKind,'All kinds')}</select></label>
 ${shown.map(p=>`<div class="card" id="p-${esc(p.id)}"><b>${p.done?'✅ ':''}${esc(p.title)}</b> <span class="tag">${esc(p.kind)}</span><div class="row"><button data-pindone="${esc(p.id)}">${p.done?'Not done':'Done'}</button><button data-pindel="${esc(p.id)}">Delete</button></div></div>`).join('')||'<p class="mute">No pins yet. Tap + Pin, then tap the spot.</p>'}`}
function results(){const allowed=F.missables?new Set(L.missable(rs,S).map(r=>r.id)):null;const a=L.filter(rs,S,F).filter(r=>!allowed||allowed.has(r.id));return `<p class="result-count" role="status">${a.length} result${a.length===1?'':'s'}</p>${list(a.slice(0,limit))}${a.length>limit?'<button data-act="more">Show more</button>':''}`}
function render(){$('#view').innerHTML=views[tab]();zoomer=null;
 if(tab==='map'&&mapURL)zoomer=M.mount($('#mapbox'),mapURL,S.pins,(x,y)=>{if(locating){locating=false;here=[x,y];const k=scrollY;render();scrollTo(0,k);$('#finder').scrollIntoView();return}if(!adding)return;$('#pinx').value=x;$('#piny').value=y;$('#pinform').reset();$('#pinx').value=x;$('#piny').value=y;$('#pindlg').showModal()});$('#view').dataset.page=tab;$('#nav').innerHTML='<span class="nav-heading">WORKSPACE</span>'+[['home','Home','⌂'],['follow','Follow','›'],['map','Atlas','◇'],['discover','Discover','⌕'],['progress','Progress','▥'],['more','More','⋯']].map(([k,t,i])=>`<button data-tab="${k}" class="${k===tab?'on':''}" ${k===tab?'aria-current="page"':''}><span class="nav-icon" aria-hidden="true">${i}</span><span>${t}</span></button>`).join('')+'<div class="nav-footer"><b>KORNDOG GAMING</b><small>Unofficial field companion</small><small>Studio release 1.1.0</small></div>'}
function go(t){tab=t;limit=30;render();scrollTo(0,0);$('#view').focus({preventScroll:true})}
const shape=async f=>{const b=await createImageBitmap(f);posterOK=Math.abs(b.width/b.height-M.POSTER)<.015;b.close()};
const shrink=async file=>{const b=await createImageBitmap(file),k=Math.min(1,1280/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.75)};
document.addEventListener('click',e=>{const b=e.target.closest('button,summary');if(!b)return;
 if(b.tagName==='SUMMARY'){const d=b.parentElement;d.open?open.delete(d.dataset.id):open.add(d.dataset.id);return}
 const{tab:t,act,region,del,pin,pindone,pindel,mdone,upto,area:spot}=b.dataset;
 const redraw=()=>{const y=scrollY;render();scrollTo(0,y)};
 if(mdone){S.done[mdone]=!S.done[mdone];const m=rs.find(x=>x.id===mdone);if(S.done[mdone]){S.lastMission=m.name;S.chapter=Math.max(S.chapter,m.chapter)}log(`${m.name}: ${S.done[mdone]?'done':'not done'}`);save();redraw();return}
 if(upto){const m=rs.find(x=>x.id===upto),a=L.follow(rs,S,m.chapter).story.filter(x=>x.order<m.order&&!S.done[x.id]);if(a.length&&confirm(`Tick ${a.length} earlier story mission(s) as done?`)){a.forEach(x=>S.done[x.id]=true);S.lastMission=a.at(-1).name;log('Caught up to '+m.name);save();redraw()}return}
 if(spot){area=spot;redraw();document.getElementById('arealist').scrollIntoView();return}
 if(act==='areas'){showAreas=!showAreas;area='';redraw();return}
 if(pin){document.getElementById('p-'+pin)?.scrollIntoView({block:'center'});return}
 if(pindone){const p=S.pins.find(p=>p.id===pindone);p.done=!p.done;save();const y=scrollY;render();scrollTo(0,y);return}
 if(pindel){if(confirm('Delete this pin?')){S.pins=S.pins.filter(p=>p.id!==pindel);save();render()}return}
 if(act==='locate'){locating=!locating;adding=false;redraw();if(locating)$('#mapbox').scrollIntoView();return}
 if(act==='pinhere'){$('#pinform').reset();$('#pinx').value=here[0];$('#piny').value=here[1];$('#pindlg').showModal();return}
 if(act==='addpin'){adding=!adding;locating=false;render();return}
 if(act==='zin'||act==='zout'){zoomer?.zoom(act==='zin'?1.5:1/1.5);return}
 if(act==='pincancel'){$('#pindlg').close();return}
 if(t)return go(t);
 if(region){F={region};return go('discover')}
 if(del){if(confirm('Delete this journal entry?')){S.journal=S.journal.filter(j=>j.id!==del);save();render()}return}
 const id=b.closest('details')?.dataset.id,r=id&&rs.find(x=>x.id===id);
 if(r&&['done','fav','owned','personal','disproven'].includes(act)){
  if(act==='personal'||act==='disproven')S.verdict[id]=S.verdict[id]===act?undefined:act;else S[act][id]=!S[act][id];
  log(`${r.name}: ${act} ${act==='personal'||act==='disproven'?(S.verdict[id]?'set':'cleared'):(S[act][id]?'on':'off')}`);save();const y=scrollY;render();scrollTo(0,y);return}
 if(act==='missables'){F={missables:true,chapter:S.chapter,done:'todo'};go('discover')}
 else if(act==='explore'){F={done:'todo',region:S.region};go('discover')}
 else if(act==='tonight')go('more');
 else if(act==='clear'){F={};go('discover')}
 else if(act==='more'){limit+=50;$('#results').innerHTML=results()}
 else if(act==='seen'){S.seen=rs.map(x=>x.id);save();render()}
 else if(act==='plan'){plan=L.adventure(rs,S,mood,mins).map(x=>x.id);render()}
 else if(act==='export'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='leonida-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
});
document.addEventListener('input',e=>{const t=e.target;
 if(t.id==='q'){F.q=t.value;limit=30;$('#results').innerHTML=results()}
 else if('note'in t.dataset){S.notes[t.closest('details').dataset.id]=t.value;save()}});
document.addEventListener('change',async e=>{const t=e.target,{filter,set,ui}=t.dataset;
 if(filter){F[filter]=t.value;limit=30;$('#results').innerHTML=results()}
 else if(set){S[set]=set==='chapter'?+t.value:set==='official'&&t.value!==''?Math.min(100,Math.max(0,+t.value)):t.value;plan=null;save();if(set!=='lastMission')render()}
 else if(ui==='chap'){chap=+t.value;render()}
 else if(ui==='pins'){pinKind=t.value;render()}
 else if(ui==='here'&&t.value){here=M.AREAS[t.value];locating=false;render();$('#finder').scrollIntoView()}
 else if(t.id==='shotfile'&&t.files[0]){if(shot)URL.revokeObjectURL(shot);shot=URL.createObjectURL(t.files[0]);here=null;render()}
 else if(t.id==='mapfile'&&t.files[0]){const f=t.files[0];try{(await createImageBitmap(f)).close();await dbRun('readwrite',o=>o.put(f,'map'));if(mapURL)URL.revokeObjectURL(mapURL);mapURL=URL.createObjectURL(f);await shape(f);render()}catch{alert('Could not open or store that image. Try the smaller (non-print) map.')}}
 else if(ui){if(ui==='mood')mood=t.value;else mins=+t.value;plan=null;render()}
 else if(t.id==='import'&&t.files[0]){try{const next=L.restore(JSON.parse(await t.files[0].text()));if(!confirm('Replace your current save with this backup?'))return;next.seen=S.seen;S=next;await save();note='Backup restored.'}catch(err){note='Import failed: '+err.message}render()}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,v=new FormData(f),shot=v.get('shot');
 if(f.id==='whereform'){const m=rs.find(x=>x.id===v.get('mission')),early=rs.filter(x=>x.file==='missions'&&x.type==='story'&&(x.chapter<m.chapter||(x.chapter===m.chapter&&x.order<m.order)));
  const fresh=early.filter(x=>!S.done[x.id]).length,undo=early.filter(x=>S.done[x.id]).length;
  if(!confirm(`Set your place to "${m.name}"? This ticks ${fresh} story mission(s) before it as done.`))return;
  early.forEach(x=>S.done[x.id]=true);S.chapter=m.chapter;S.lastMission=early.length?early.at(-1).name:S.lastMission;chap=m.chapter;
  let img='';try{if(shot?.size)img=await shrink(shot)}catch{}
  if(img)S.journal.unshift({id:'j-'+Date.now(),title:'Check-in: '+m.name,kind:'Discovery',text:'Current mission set to '+m.name+'.',img,date:new Date().toLocaleDateString()});
  log('Place set: '+m.name);await save();render();scrollTo(0,0);return}
 if(f.id==='pinform'){S.pins.push({id:'pin-'+Date.now(),x:+v.get('x'),y:+v.get('y'),title:v.get('title'),kind:v.get('kind'),done:false});log('Pin: '+v.get('title'));adding=false;pinKind='';$('#pindlg').close();await save();render();return}let img='';
 try{if(shot?.size)img=await shrink(shot)}catch{alert('That image could not be read; entry saved without it.')}
 S.journal.unshift({id:'j-'+Date.now(),title:v.get('title'),kind:v.get('kind'),text:v.get('text'),img,date:new Date().toLocaleDateString()});log('Journal: '+v.get('title'));await save();render()});
try{
 const get=async n=>(await fetch(`data/${n}.json`)).json();meta=await get('manifest');GD=await get('guide').catch(()=>({}));
 db=Object.fromEntries(await Promise.all(meta.files.map(async f=>[f,await get(f)])));
 rs=meta.files.flatMap(f=>db[f].map(r=>({...r,file:f})));
 const old=await dbRun('readonly',o=>o.get('state'));S=old?{...L.fresh(),...old}:L.fresh();
 if(!old)S.seen=rs.map(r=>r.id);
 // The lost-drugs run already ticked in this save is the same task as the new missable entry.
 if(S.done['mis-user-lost-drugs']&&S.done['col-lostdrugs']===undefined)S.done['col-lostdrugs']=true;
 await save();
 const pic=await dbRun('readonly',o=>o.get('map'));if(pic){mapURL=URL.createObjectURL(pic);await shape(pic).catch(()=>{})}
 $('#pinkind').innerHTML=opts(M.KINDS.map(k=>[k,k]),'Other');
 navigator.storage?.persist?.();render();
}catch(err){$('#view').textContent='Could not load: '+err.message}
if('serviceWorker'in navigator){const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js').then(reg=>{const offer=w=>{$('#update').hidden=false;$('#reload').onclick=()=>w.postMessage('skip')};if(reg.waiting&&had)offer(reg.waiting);reg.onupdatefound=()=>{const w=reg.installing;w.onstatechange=()=>{if(w.state==='installed'&&had)offer(w)}}});let r=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!r){r=true;location.reload()}})}
