import {SPECIES,encounterWeight} from './data.js';
import {W,candidates,connectedLand,invalidate} from './world.js';

const DAY=240, MAX_LOG=32, MAX_EVENTS=3, ratio=(n,d)=>n/Math.max(1,d);
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const integer=(n,max=1e9)=>Number.isInteger(n)&&n>=0&&n<=max;
const key=(a)=>a.id;
function rng(e){e.seed=(Math.imul(e.seed,1664525)+1013904223)>>>0;return e.seed/4294967296;}
function choose(e,list){return list[Math.floor(rng(e)*list.length)];}
function push(e,entry){e.history.unshift(entry);e.history=e.history.slice(0,MAX_LOG);}
function capacity(area,f){return clamp(Math.round(Math.sqrt(Math.max(1,area.cells.length))*9/Math.sqrt(Math.max(1,f.rarity))),5,100);}
function records(s,area){const e=s.ecology, id=key(area);let r=Object.hasOwn(e.habitats,id)?e.habitats[id]:null;if(!r){r={pop:{},seen:0,caught:0,migrations:0};Object.defineProperty(e.habitats,id,{value:r,writable:true,enumerable:true,configurable:true});}
 for(let f of candidates(s,area.biome,area)){const n=capacity(area,f);r.pop[f.name]??={count:n,seen:0,caught:0,moved:0};r.pop[f.name].count=Math.min(n*2,r.pop[f.name].count);}
 const active=new Set(candidates(s,area.biome,area).map(f=>f.name));for(let n of Object.keys(r.pop))if(!active.has(n))delete r.pop[n];return r;}
export function ensureEcology(s){
 if(!s.ecology)s.ecology={version:1,enabled:true,seed:((s.seed||81777)^0x9e3779b9)>>>0,nextDay:(Math.floor(s.time/DAY)+1)*DAY,nextEvent:s.time+4*DAY,habitats:Object.create(null),events:[],history:[],migrations:0};
 const e=s.ecology;if(s._ecologyNav!==s.navVersion){s._ecologyNav=s.navVersion;for(let a of s.areas||[])records(s,a);let valid=new Set((s.areas||[]).map(a=>a.id));for(let id of Object.keys(e.habitats))if(!valid.has(id))delete e.habitats[id];e.events=e.events.filter(v=>valid.has(v.areaId)&&(s.areas||[]).some(a=>a.id===v.areaId&&a.open)&&e.habitats[v.areaId]?.pop[v.species]);}
 return e;
}
export function ecologyWeight(s,area,f){
 const e=ensureEcology(s),w=encounterWeight(area,f);if(!e.enabled||!w)return w;
 const p=e.habitats[area.id]?.pop[f.name],n=capacity(area,f),base=p?clamp(p.count/n,.18,1.6):1;
 const event=e.events.find(v=>v.areaId===area.id&&v.species===f.name&&s.time<v.endsAt);
 return w*base*(event?event.multiplier:1);
}
export function ecologyEncounter(s,area,f){const e=ensureEcology(s);if(!e.enabled)return;let r=e.habitats[area.id],p=r?.pop[f.species];if(!p)return;p.seen++;r.seen++;const v=e.events.find(v=>v.areaId===area.id&&v.species===f.species&&s.time<v.endsAt);if(v)v.seen++;}
export function ecologyCapture(s,areaId,f){const e=ensureEcology(s);if(!e.enabled)return;let area=s.areas.find(a=>a.id===areaId),r=e.habitats[areaId],p=r?.pop[f.species];if(!p||!area)return;
 p.count=Math.max(1, p.count-1);p.caught++;r.caught++;const v=e.events.find(v=>v.areaId===areaId&&v.species===f.species&&s.time<v.endsAt);if(v){v.caught++;if(v.kind==='legendary')v.endsAt=s.time;}}
function areaInfo(s,a,labels){let good=a.cells.filter(i=>labels[i]),components=new Set(good.map(i=>labels[i]));if(!good.length)return null;let x=good.reduce((n,i)=>n+i%W,0)/good.length,y=good.reduce((n,i)=>n+Math.floor(i/W),0)/good.length;return {a,components,x,y};}
function migrate(s,e){const labels=connectedLand(s),areas=(s.areas||[]).map(a=>areaInfo(s,a,labels)).filter(Boolean),possible=[];
 for(let from of areas){let r=e.habitats[from.a.id];for(let to of areas){if(from===to||Math.hypot(from.x-to.x,from.y-to.y)>34||![...from.components].some(x=>to.components.has(x)))continue;let q=e.habitats[to.a.id];
 for(let name of Object.keys(r.pop)){let f=SPECIES[name],p=r.pop[name],d=q.pop[name];if(!d)continue;const source=capacity(from.a,f),dest=capacity(to.a,f);if(p.count>Math.max(4,source*.65)&&ratio(p.count,source)-ratio(d.count,dest)>.22&&d.count<dest){possible.push({from:from.a,to:to.a,name,p,d});}}
 }}
 if(!possible.length)return null;const m=choose(e,possible);m.p.count--;m.d.count++;m.d.moved++;e.habitats[m.to.id].migrations++;e.migrations++;const message=m.name+' migrated from '+m.from.name+' to '+m.to.name;
 push(e,{time:s.time,kind:'migration',text:message});return message;
}
function makeEvent(s,e){let eligible=[];for(let a of s.areas||[]){if(!a.open||!a.cells.length)continue;for(let f of candidates(s,a.biome,a)){if(f.rarity>=2&&!e.events.some(v=>v.areaId===a.id&&v.species===f.name))eligible.push({a,f});}}
 if(!eligible.length)return null;let legendary=eligible.filter(v=>v.f.rarity>=5);let rare=legendary.length&&rng(e)<.28;let {a,f}=choose(e,rare?legendary:eligible.filter(v=>v.f.rarity<5).length?eligible.filter(v=>v.f.rarity<5):eligible);
 let kind=rare||f.rarity>=5?'legendary':'outbreak',v={areaId:a.id,species:f.name,kind,startsAt:s.time,endsAt:s.time+(kind==='legendary'?2:3)*DAY,multiplier:kind==='legendary'?9:4,seen:0,caught:0};e.events.push(v);
 let message=kind==='legendary'?'Rare Feral sighting: '+f.name+' in '+a.name+'!':f.name+' outbreak in '+a.name+'!';
 push(e,{time:s.time,kind,text:message});return message;}
export function ecologyTick(s,{journal=()=>{}}={}){
 const e=ensureEcology(s);if(!e.enabled)return;if(e.events.some(v=>v.endsAt<=s.time)){for(let v of e.events.filter(v=>v.endsAt<=s.time)){push(e,{time:s.time,kind:'ended',text:v.species+' '+(v.kind==='legendary'?'sighting':'outbreak')+' ended'+(v.caught?' after '+v.caught+' catch'+(v.caught===1?'':'es'):'')+'.'});}e.events=e.events.filter(v=>v.endsAt>s.time);}
 if(s.time>=e.nextDay){e.nextDay=(Math.floor(s.time/DAY)+1)*DAY;for(let a of s.areas||[]){let r=records(s,a);for(let [name,p] of Object.entries(r.pop)){let cap=capacity(a,SPECIES[name]),growth=Math.max(1,Math.ceil((cap-p.count)*(a.open?.075:.25)));if(p.count<cap)p.count=Math.min(cap,p.count+growth);else if(p.count>cap)p.count--;}}
 let migration=migrate(s,e);if(migration&&rng(e)<.22)journal(s,migration+'.','ecology');}
 if(s.time>=e.nextEvent){e.nextEvent=s.time+(3+Math.floor(rng(e)*4))*DAY;if(e.events.length<MAX_EVENTS){let message=makeEvent(s,e);if(message)journal(s,message,'ecology');}}
}
export function ecologyAreaScore(s,t,area){const e=ensureEcology(s);if(!e.enabled)return 0;const v=e.events.find(x=>x.areaId===area.id&&x.endsAt>s.time&&![...t.team,...t.storage].some(f=>f.species===x.species));if(!v)return 0;return (t.trait==='Collector'||t.mindset==='collect'?12:5)+(v.kind==='legendary'?4:0);}
export function ecologyStatus(s,area){const e=ensureEcology(s),r=e.habitats[area.id]||{pop:{},seen:0,caught:0,migrations:0};return {...r,species:Object.entries(r.pop).map(([name,p])=>({...p,name,capacity:capacity(area,SPECIES[name]),ratio:ratio(p.count,capacity(area,SPECIES[name]))})).sort((a,b)=>a.ratio-b.ratio||a.name.localeCompare(b.name)),events:e.events.filter(v=>v.areaId===area.id&&v.endsAt>s.time)};}
export function togglePreserve(s,areaId){const a=s.areas.find(v=>v.id===areaId);if(!a)return false;a.open=!a.open;invalidate(s);return !a.open;}
export function toggleEcology(s){let e=ensureEcology(s);e.enabled=!e.enabled;if(e.enabled){e.nextDay=(Math.floor(s.time/DAY)+1)*DAY;e.nextEvent=s.time+3*DAY;}else e.events=[];return e.enabled;}
export function validateEcology(s){if(!s.ecology){ensureEcology(s);return;}let e=s.ecology;
 if(e.version!==1||typeof e.enabled!=='boolean'||!integer(e.seed,4294967295)||!Number.isFinite(e.nextDay)||e.nextDay<0||!Number.isFinite(e.nextEvent)||e.nextEvent<0||!e.habitats||typeof e.habitats!=='object'||Object.keys(e.habitats).length>40||!Array.isArray(e.events)||e.events.length>MAX_EVENTS||!Array.isArray(e.history)||e.history.length>MAX_LOG||!integer(e.migrations))throw Error('Invalid ecology data.');
 for(let r of Object.values(e.habitats)){if(!r.pop||Object.keys(r.pop).length>108||!['seen','caught','migrations'].every(k=>integer(r[k])))throw Error('Invalid habitat records.');for(let [n,p]of Object.entries(r.pop)){if(!SPECIES[n]||!integer(p.count,200)||p.count<1||!['seen','caught','moved'].every(k=>integer(p[k])))throw Error('Invalid Feral population.');}}
 for(let v of e.events){if(!SPECIES[v.species]||typeof v.areaId!=='string'||!['legendary','outbreak'].includes(v.kind)||!Number.isFinite(v.startsAt)||!Number.isFinite(v.endsAt)||v.endsAt<v.startsAt||![4,9].includes(v.multiplier)||!integer(v.seen)||!integer(v.caught))throw Error('Invalid ecology event.');}
 for(let h of e.history)if(!Number.isFinite(h.time)||!['legendary','outbreak','migration','ended'].includes(h.kind)||typeof h.text!=='string'||h.text.length>250)throw Error('Invalid ecology history.');delete s._ecologyNav;ensureEcology(s);
}
