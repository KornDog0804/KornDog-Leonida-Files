// Change VERSION on every release so phones pick up the new files.
const VERSION='leonida-2026.12.27.studio.1';
const FILES=['./','index.html','styles.css','assets/hero.webp','app.js','logic.js','mapview.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','data/manifest.json','data/regions.json','data/locations.json','data/treasures.json','data/vehicles.json','data/missions.json','data/activities.json','data/eastereggs.json','data/collectibles.json','data/trophies.json','data/radio.json','data/tips.json','data/guide.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('leonida-')&&x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(caches.open(VERSION).then(c=>c.match(e.request,{ignoreSearch:true}).then(hit=>hit||fetch(e.request))))});
