import {BUILDINGS,SPECIES,clamp} from './data.js';
import {door,connected,dist} from './world.js';
import {feral,stats,startBattle,random,uid,gainXP} from './battle.js';
import {creditTrainer} from './trainer-jobs.js';
import {addMaterials} from './crafting.js';
import {recordDex,ownsVariant} from './collection.js';
import {assessChallenge,teamHealth} from './trainer-ai.js';
Object.assign(BUILDINGS,{
 lodge:{name:'Ranger Lodge',cost:1150,color:'#647c50',width:4,height:3,fee:0,upkeep:4},
 ruin:{name:'Ancient ruin',cost:1650,color:'#9b8a72',width:5,height:4,fee:0,upkeep:2},
 cave:{name:'Crystal cave',cost:1900,color:'#7394a4',width:5,height:4,fee:0,upkeep:2}
});
export const RELICS={
 'ruin-heart':{name:'Ruin Heart',text:'+10% maximum HP'},
 'cave-lens':{name:'Cave Lens',text:'+8% attack'},
 'trail-charm':{name:'Trail Charm',text:'+8% speed'}
};
const SITE={ruin:{level:18,foes:['Pebblit','Bastionhorn','Gravahound'],relic:'ruin-heart',label:'hollow halls'},cave:{level:27,foes:['Rillfin','Tidewarden','Abysscoil'],relic:'cave-lens',label:'crystal depths'}};
const party=(s,p)=>p.members.map(id=>s.trainers.find(t=>t.id===id)).filter(Boolean);
const site=(s,p)=>s.buildings.find(b=>b.id===p.siteId&&SITE[b.type]);
const lodge=(s,p)=>s.buildings.find(b=>b.id===p.lodgeId&&b.type==='lodge');
export function ensureExpeditions(s){
 s.expeditions??={enabled:true,parties:[],history:[],nextRecruit:0};
 for(const b of s.buildings)if(SITE[b.type])b.expedition??={level:SITE[b.type].level,enabled:true,clears:0,attempts:0};
 return s.expeditions;
}
export function saveExpeditionSite(s,b,{level,enabled,name}){
 ensureExpeditions(s);
 if(!b||!SITE[b.type]||!Number.isInteger(level)||level<8||level>65||!String(name).trim()||String(name).length>45)throw Error('Choose a site name and level from 8 to 65.');
 if(s.expeditions.parties.some(p=>p.siteId===b.id))throw Error('Wait until the current party returns before editing this site.');
 Object.assign(b.expedition,{level,enabled:!!enabled});b.name=String(name).trim();
}
export function toggleExpeditions(s){const e=ensureExpeditions(s);e.enabled=!e.enabled;return e.enabled;}
function available(s,t,b,l){
 if(!b||!l)return false;
 let level=Math.max(0,...t.team.map(f=>f.level));return !t.expeditionId&&!t.battleId&&!t.tournamentId&&!t.duelArea&&!s.elites.includes(t.id)&&s.challenge?.trainerId!==t.id&&!s.queue.includes(t.id)&&!['battle','starter','elite','climbing','queued','gymwait'].includes(t.state)&&!['gym','elite','gymwait'].includes(t.goal?.state)&&t.badges.length>=2&&level>=Math.ceil(b.expedition.level*.8)&&t.potions>=1&&teamHealth(t)>=.75&&(t.expeditionReadyAt||0)<=s.time&&connected(s,t,door(l))&&connected(s,door(l),door(b))&&!assessChallenge(s,t).ready;
}
function seasonSoon(s){return s.tournaments?.some(e=>e.rules?.season&&['registration','running'].includes(e.status))||s.season?.enabled&&s.buildings.some(b=>b.type==='arena')&&s.season.nextAt-s.time<200;}
export function expeditionDecision(s,t,h){
 if(t.expeditionId)return true;
 if(!s.buildings.some(b=>b.type==='lodge')||!s.buildings.some(b=>SITE[b.type]))return false;
 const e=ensureExpeditions(s);
 if(!e.enabled||seasonSoon(s))return false;
 let p=e.parties.find(p=>p.stage==='gathering'&&p.members.length<3&&site(s,p)?.expedition.enabled&&available(s,t,site(s,p),lodge(s,p)));
 if(!p){
   if(s.time<e.nextRecruit||e.parties.length>=3)return false;
   let options=s.buildings.filter(b=>SITE[b.type]&&b.expedition?.enabled&&!e.parties.some(p=>p.siteId===b.id)).flatMap(b=>s.buildings.filter(l=>l.type==='lodge'&&available(s,t,b,l)).map(l=>({b,l}))).sort((a,b)=>dist(t,door(a.l))+dist(door(a.l),door(a.b))-dist(t,door(b.l))-dist(door(b.l),door(b.b)));
   for(let {b,l} of options){
     if(s.trainers.filter(q=>available(s,q,b,l)).length<3)continue;
     p={id:uid(s,'expedition'),siteId:b.id,lodgeId:l.id,members:[],arrived:[],stage:'gathering',deadline:s.time+120,round:0,cleared:0,results:[],reserved:[],notes:[],siteLevel:b.expedition.level};e.parties.push(p);e.nextRecruit=s.time+30;break;
   }
 }
 if(!p)return false;
 const l=lodge(s,p);if(!l||!h.goBuilding(s,t,l,'expedition-assembly'))return false;
 p.members.push(t.id);t.expeditionId=p.id;t.intent='Joining the expedition to '+site(s,p).name;
 h.journal(s,t.name+' joined the expedition party ('+p.members.length+'/3).','expedition',t.id);
 return true;
}
export function expeditionArrive(s,t,b,state){
 if(!['expedition-assembly','expedition-site'].includes(state))return false;
 let p=ensureExpeditions(s).parties.find(p=>p.id===t.expeditionId);
 if(!p){t.expeditionId=null;t.state='idle';t.wait=1;return true;}
 if(!p.arrived.includes(t.id))p.arrived.push(t.id);
 t.state='expedition';t.wait=0;t.intent=state==='expedition-assembly'?'Waiting for expedition teammates':'Exploring '+(b?.name||'the ruins');
 return true;
}
function note(p,msg){p.notes.push(msg);p.notes=p.notes.slice(-9);}
function finish(s,p,outcome,h){
 const e=ensureExpeditions(s),b=site(s,p),members=party(s,p);
 // Never interrupt a live battle except on deleted site: copy current injuries back and retire battle.
 for(let fight of s.battles.filter(f=>f.expeditionId===p.id&&!f.done)){let t=members.find(t=>t.id===fight.a.id);if(t)for(let f of t.team){let copy=fight.a.team.find(x=>x.id===f.id);if(copy)f.hp=copy.hp;}fight.done=true;fight.applied=true;fight.winner='b';fight.timer=0;}
 let grade=p.cleared;
 if(b&&outcome==='cleared')b.expedition.clears++;
 let loot=[];
 for(let t of members){
   // A reserved tonic is returned only if it was never consumed.
   if(p.reserved.includes(t.id))t.potions++;
   if(grade){
      let gold=grade*(8+Math.floor(p.siteLevel*.65))+(outcome==='cleared'?30:0);
      creditTrainer(s,t,gold,'Recovered expedition treasure');addMaterials(t,{essence:grade*2,shell:grade,core:grade>=2?1:0});loot.push(t.name+' +' +gold+' gold');
      if(outcome==='cleared'){
        let f=t.team.find(f=>!f.relic&&f.hp>0);
        if(f&&random(s)<.14){f.relic=SITE[b?.type]?.relic||'trail-charm';loot.push(t.name+' found '+RELICS[f.relic].name+'!');h.journal(s,t.name+' recovered the '+RELICS[f.relic].name+' for '+f.species+'!','expedition',t.id);}
        else if(f&&random(s)<.12){f.relic='trail-charm';loot.push(t.name+' found a Trail Charm!');}
        // A rare rescued guardian joins a trainer only once as an individual Feral.
        if(b&&random(s)<.045){let species=SITE[b.type].foes[2],f=feral(s,species,Math.min(75,p.siteLevel));if(!ownsVariant(t,f)){t.storage.push(f);recordDex(t);loot.push(t.name+' rescued '+species+'!');}}
      }
   }
   t.expeditionId=null;t.battleId=null;t.goal=null;t.route=null;t.state='idle';t.wait=4;t.expeditionReadyAt=s.time+(grade?360:90);t.intent=grade?'Returned from expedition; regrouping':'Expedition ended; resuming training';
 }
 e.history.unshift({id:p.id,site:b?.name||'Removed site',members:members.map(t=>t.name),cleared:grade,outcome,time:s.time,notes:[...p.notes],loot});e.history=e.history.slice(0,40);e.parties=e.parties.filter(q=>q.id!==p.id);
 h.journal(s,(b?.name||'Expedition')+': '+outcome+' after '+grade+' chamber'+(grade!==1?'s':'')+'. '+(loot.length?loot.join(' · '):'No salvage.'),'expedition');
}
function launchRound(s,p,h){
 const b=site(s,p);if(!b)return finish(s,p,'site removed',h);
 p.stage='fighting';p.round++;p.results=[];let pnt=door(b);
 for(let [i,t] of party(s,p).entries()){
   if(!t.team.some(f=>f.hp>0)){p.results.push({trainerId:t.id,won:false});continue;}
   let pool=SITE[b.type].foes,enemy=feral(s,pool[Math.min(2,p.round-1)],clamp(p.siteLevel+(p.round-1)*3+(i%2),1,75));
   let fight=startBattle(s,{a:t,b:{name:p.round===3?'Guardian':'Chamber '+p.round,team:[enemy]},type:'expedition',target:b.id,x:pnt.x+(i-1)*.7,y:pnt.y});
   fight.expeditionId=p.id;fight.expeditionRound=p.round;t.battleId=fight.id;t.state='battle';t.intent='Chamber '+p.round+' / 3';
 }
 h.journal(s,b.name+' party enters chamber '+p.round+' of 3.','expedition');
}
export function finishExpeditionBattle(s,b,h){
 if(b.applied)return;
 b.applied=true;let p=ensureExpeditions(s).parties.find(q=>q.id===b.expeditionId),t=s.trainers.find(t=>t.id===b.a.id);
 if(!p||!t)return;
 let won=b.winner==='a';p.results.push({trainerId:t.id,won});
 for(const f of t.team){let q=b.a.team.find(v=>v.id===f.id);if(q)f.hp=q.hp;if(b.used.a.includes(f.id))gainXP(f,Math.round((won?12:3)+p.siteLevel*(won?3:1)),next=>!t.team.concat(t.storage).some(q=>q!==f&&q.species===next&&q.shiny===f.shiny));}
 recordDex(t);t[won?'wins':'losses']++;s.stats.battles++;t.battleId=null;t.state='expedition';
 if(teamHealth(t)<.55&&p.reserved.includes(t.id)){let f=t.team.filter(f=>f.hp>0&&f.hp<stats(f).hp).sort((a,b)=>a.hp/stats(a).hp-b.hp/stats(b).hp)[0];if(f){p.reserved=p.reserved.filter(id=>id!==t.id);f.hp=Math.min(stats(f).hp,f.hp+stats(f).hp*.5);note(p,t.name+' used their reserved tonic.');}}
 t.intent=won?'Chamber cleared; waiting for allies':'Injured; waiting for allies';
}
export function expeditionTick(s,h){
 if(!s.expeditions&&!s.buildings.some(b=>b.type==='lodge'||SITE[b.type]))return;
 let e=ensureExpeditions(s);
 for(let p of [...e.parties]){
   let b=site(s,p),l=lodge(s,p),members=party(s,p);
   if(!b||!l||members.length!==p.members.length){finish(s,p,'site removed',h);continue;}
   if(p.stage==='gathering'){
      if(!e.enabled||seasonSoon(s)||s.time>p.deadline){finish(s,p,'recalled',h);continue;}
      if(p.members.length===3&&p.arrived.length===3){
         if(!members.every(t=>t.potions>0)||!connected(s,door(l),door(b))){finish(s,p,'supplies or route unavailable',h);continue;}
         b.expedition.attempts++;p.stage='travel';p.arrived=[];p.deadline=s.time+150;
         for(let t of members){t.potions--;p.reserved.push(t.id);h.goBuilding(s,t,b,'expedition-site');t.intent='Traveling with the party to '+b.name;}
      }
   }else if(p.stage==='travel'){
      if(!e.enabled||seasonSoon(s)||s.time>p.deadline){finish(s,p,'recalled',h);continue;}
      if(p.arrived.length===3)launchRound(s,p,h);
   }else if(p.stage==='fighting'&&p.results.length===3){
      let wins=p.results.filter(r=>r.won).length;note(p,'Chamber '+p.round+': '+wins+'/3 victories');
      if(wins<2){finish(s,p,'retreated wounded',h);continue;}
      p.cleared++;
      if(p.round===3){finish(s,p,'cleared',h);continue;}
      let health=members.reduce((n,t)=>n+teamHealth(t),0)/3;
      let threshold=members.some(t=>t.trait==='Patient')?.62:members.every(t=>t.trait==='Bold')?.4:.5;
      if(!e.enabled||seasonSoon(s)||health<threshold||members.filter(t=>t.team.some(f=>f.hp>0)).length<2){finish(s,p,'returned safely',h);continue;}
      p.stage='between';p.deadline=s.time+5;note(p,'Party chose to press deeper.');
   }else if(p.stage==='between'&&s.time>=p.deadline){if(!e.enabled||seasonSoon(s))finish(s,p,'returned safely',h);else launchRound(s,p,h);}
 }
}
export function validateExpeditions(s){
 const e=ensureExpeditions(s);if(typeof e.enabled!=='boolean'||!Array.isArray(e.parties)||e.parties.length>3||!Array.isArray(e.history)||e.history.length>40||!Number.isFinite(e.nextRecruit))throw Error('Invalid expedition records.');
 let ids=new Set(),claimed=new Set();
 for(let p of e.parties){
  if(typeof p.id!=='string'||ids.has(p.id)||!['gathering','travel','fighting','between'].includes(p.stage)||!Array.isArray(p.members)||p.members.length<1||p.members.length>3||p.stage!=='gathering'&&p.members.length!==3||new Set(p.members).size!==p.members.length||!Array.isArray(p.arrived)||!p.arrived.every(id=>p.members.includes(id))||new Set(p.arrived).size!==p.arrived.length||!Array.isArray(p.reserved)||!p.reserved.every(id=>p.members.includes(id))||new Set(p.reserved).size!==p.reserved.length||!Array.isArray(p.results)||p.results.some(r=>!p.members.includes(r.trainerId)||typeof r.won!=='boolean')||new Set(p.results.map(r=>r.trainerId)).size!==p.results.length||p.results.length>3||!Number.isFinite(p.deadline)||!Number.isInteger(p.round)||p.round<0||p.round>3||!Number.isInteger(p.cleared)||p.cleared<0||p.cleared>p.round||!Number.isInteger(p.siteLevel)||p.siteLevel<8||p.siteLevel>65||!Array.isArray(p.notes)||p.notes.length>9)throw Error('Invalid expedition party.');
  ids.add(p.id);for(let t of party(s,p)){if(claimed.has(t.id)||t.expeditionId!==p.id||t.tournamentId||s.elites.includes(t.id)||s.queue.includes(t.id))throw Error('Conflicting expedition membership.');claimed.add(t.id);}if(party(s,p).length!==p.members.length)throw Error('Missing expedition trainer.');
 }
 for(let t of s.trainers){if(t.expeditionId&&!claimed.has(t.id))throw Error('Missing expedition party.');for(let f of [...t.team,...t.storage])if(f.relic&&!RELICS[f.relic])throw Error('Unknown held relic.');}
 for(let b of s.buildings.filter(b=>SITE[b.type]))if(!Number.isInteger(b.expedition.level)||b.expedition.level<8||b.expedition.level>65||typeof b.expedition.enabled!=='boolean'||!Number.isInteger(b.expedition.clears)||!Number.isInteger(b.expedition.attempts)||b.expedition.clears<0||b.expedition.attempts<b.expedition.clears)throw Error('Invalid expedition site.');
}
