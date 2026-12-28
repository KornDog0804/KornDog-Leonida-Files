import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as L from '../logic.js';
import * as M from '../mapview.js';

// Test actual view templates and click/change handlers in a minimal DOM/IDB harness.
// This intentionally does not claim browser layout, map pointer or device persistence QA.
const setup = async () => {
  const elements = new Map(), events = new Map();
  const get = key => {
    if (!elements.has(key)) elements.set(key, {innerHTML:'',textContent:'',dataset:{},value:'',hidden:false,focus(){},scrollIntoView(){},click(){},showModal(){},close(){},reset(){}});
    return elements.get(key);
  };
  const storage = new Map();
  const data = L.fresh();
  storage.set('state',data);
  const connection = {
    transaction() {
      const tx = {};
      tx.objectStore = () => ({
        get(k){const req={result:storage.get(k)};queueMicrotask(()=>tx.oncomplete?.());return req;},
        put(v,k){storage.set(k,structuredClone(v));const req={result:k};queueMicrotask(()=>tx.oncomplete?.());return req;}
      });
      return tx;
    }
  };
  const indexedDB={open(){const q={result:connection};queueMicrotask(()=>q.onsuccess?.());return q;}};
  const document={querySelector:get,getElementById:id=>get('#'+id),addEventListener:(name,fn)=>events.set(name,fn),createElement:()=>get('spare')};
  const context=vm.createContext({document,indexedDB,navigator:{storage:{persist:()=>Promise.resolve(true)}},fetch:async url=>({json:async()=>JSON.parse(fs.readFileSync(url,'utf8'))}),L,M,console,scrollY:0,scrollTo(){},confirm:()=>true,alert:()=>{},Blob,URL,setTimeout,structuredClone});
  let app=fs.readFileSync('app.js','utf8').replace(/^import .*\nimport .*\n/,'');
  // View/interaction helpers are exposed ONLY to this isolated test harness.
  await vm.runInContext(`(async()=>{${app}\nreturn true})()`,context);
  const click=async(dataset,id) => {
    const button={dataset,tagName:'BUTTON',closest:selector=>selector==='details'&&id?{dataset:{id}}:null};
    await events.get('click')({target:{closest:()=>button}});
  };
  const change=async(dataset,value,id='')=>events.get('change')({target:{dataset,value,id}});
  return {get,storage,click,change,events};
};
test('all six production views render and data actions remain connected',async()=>{
 const app=await setup();
 const html=()=>app.get('#view').innerHTML;
 assert.match(html(),/The Leonida<br>/);
 assert.match(html(),/Companion checklist/);
 assert.match(html(),/Follow my missions/);
 assert.equal((app.get('#nav').innerHTML.match(/data-tab=/g)||[]).length,6);
 for(const [tab,txt] of [['follow','Where am I?'],['map','Find me on the map'],['discover','Search the database'],['progress','Official game completion'],['more','Field journal'],['home','MISSION TRACKER']]){
  await app.click({tab});
  assert.match(html(),new RegExp(txt),tab);
  assert.equal(app.get('#view').dataset.page,tab);
 }
 await app.click({act:'missables'});
 assert.match(html(),/Showing open missables/);
 const expected=L.missable(JSON.parse(fs.readFileSync('data/manifest.json')).files.flatMap(f=>JSON.parse(fs.readFileSync('data/'+f+'.json')).map(r=>({...r,file:f}))),app.storage.get('state')).length;
 assert.match(html(),new RegExp(expected+' results?'));
 await app.click({act:'clear'});
 assert.match(html(),/719 results/);
 await app.events.get('input')({target:{id:'q',value:'092319',dataset:{}}});
 assert.match(app.get('#results').innerHTML,/092319/);
 assert.match(app.get('#results').innerHTML,/lead-lento/);
 await app.click({act:'fav'},'lead-lento');
 assert.equal(app.storage.get('state').fav['lead-lento'],true);
 await app.click({act:'done'},'lead-lento');
 assert.equal(app.storage.get('state').done['lead-lento'],true);
 await app.click({tab:'follow'});
 await app.click({mdone:'mis-user-lost-drugs'});
 assert.equal(app.storage.get('state').done['mis-user-lost-drugs'],false);
 await app.click({tab:'map'});
 await app.change({ui:'here'},'Key Lento');
 assert.match(html(),/Closest to you/);
 await app.click({tab:'more'});
 await app.click({act:'plan'});
 assert.match(html(),/Shuffle adventure/);
});
test('new artwork is precached and all app-shell assets exist',()=>{
 const sw=fs.readFileSync('sw.js','utf8');
 const files=JSON.parse(sw.match(/const FILES=(\[[^\n]+\])/)[1].replaceAll("'",'"'));
 assert.ok(files.includes('assets/hero.webp'));
 for(const p of files) assert.ok(fs.existsSync(p),p);
 const css=fs.readFileSync('styles.css','utf8');
 assert.match(css,/\.app-chrome\{display:block;position:sticky;top:0/);
 assert.doesNotMatch(css,/#nav\{[^}]*position:fixed/);
 assert.match(css,/\.mission-marker\{/);
 assert.match(css,/\.location-here\{/);
});
