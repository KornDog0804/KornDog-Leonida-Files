import fs from 'node:fs';import {validate} from '../logic.js';
const dir=new URL('../data/',import.meta.url),load=n=>JSON.parse(fs.readFileSync(new URL(n+'.json',dir)));
const db=Object.fromEntries(load('manifest').files.map(f=>[f,load(f)]));
const errs=validate(db);errs.forEach(e=>console.error(e));
const c={};Object.values(db).flat().forEach(r=>c[r.status]=(c[r.status]||0)+1);
const G=load('guide'),ids=new Set(db.missions.map(r=>r.id));let ge=0;for(const[k,g]of Object.entries(G)){if(!ids.has(k)||!g.steps?.length||!g.sources?.every(s=>/^https:/.test(s.url))){console.error('guide',k);ge++}}
if(ge)process.exit(1);console.log('guide entries',Object.keys(G).length);
console.log('records',Object.values(db).flat().length,c,'errors',errs.length);process.exit(errs.length?1:0);
