import {bestCombatant} from './combat-ai.js';
import {captureAttempt} from './insights.js';
import {wantsCatch} from './collection.js';
import {SPECIES,MOVES,TYPES,defaultMoves,effectiveness,clamp} from './data.js';
export function random(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
export function choose(s,a){return a[Math.floor(random(s)*a.length)];}
export function uid(s,p='id'){s.serial=(s.serial||0)+1;return p+s.serial;}
export function stats(f){let p=SPECIES[f.species],iv=f.iv||1;return {hp:Math.round((p.hp+f.level*5)*iv*(f.relic==='ruin-heart'?1.1:1)),attack:(p.attack+f.level*2.5)*iv*(f.relic==='cave-lens'?1.08:1),defense:(p.defense+f.level*2)*iv,speed:(p.speed+f.level*.7)*(f.status==='slow'?.65:1)*(f.relic==='trail-charm'?1.08:1)};}
export function feral(s,species,level=5,moves=[]){let f={id:uid(s,'f'),species,level:clamp(level,1,75),xp:0,shiny:false,iv:.9+random(s)*.2,moves:moves.length?[...moves]:defaultMoves(species,level),customMoves:moves.length>0,hp:0,caughtDay:Math.floor(s.time/240)+1,wins:0};f.hp=stats(f).hp;return f;}
export function migrateFeral(f){if(!f.customMoves)f.moves=defaultMoves(f.species,f.level);if(Number.isFinite(f.hp))f.hp=Math.min(stats(f).hp,f.hp);return f;}
export function heal(team){for(let f of team){f.hp=stats(f).hp;f.status=null;f.guard=false;}}
export const xpToNext=level=>Math.round(60+18*level+level*level);
export function gainXP(f,amount,canEvolve=()=>true){migrateFeral(f);f.xp+=amount;let events=[];const evolve=()=>{let p=SPECIES[f.species];while(p.evo&&f.level>=p.evoLevel&&canEvolve(p.evo)){let old=f.species,hpBefore=stats(f).hp;f.species=p.evo;if(f.hp>0)f.hp=Math.min(stats(f).hp,f.hp+Math.max(0,stats(f).hp-hpBefore));events.push(`${old} evolved into ${f.species}!`);p=SPECIES[f.species];if(!f.customMoves)f.moves=defaultMoves(f.species,f.level);}};evolve();while(f.level<75&&f.xp>=xpToNext(f.level)){f.xp-=xpToNext(f.level);f.level++;f.hp=Math.min(stats(f).hp,f.hp+5);let p=SPECIES[f.species];if(p.evo&&f.level>=p.evoLevel&&canEvolve(p.evo)){let old=f.species,hpBefore=stats(f).hp;f.species=p.evo;if(f.hp>0)f.hp=Math.min(stats(f).hp,f.hp+Math.max(0,stats(f).hp-hpBefore));events.push(`${old} evolved into ${f.species}!`);}if(!f.customMoves)f.moves=defaultMoves(f.species,f.level);}if(f.level>=75)f.xp=0;return events;}
export function startBattle(s,{a,b,type='wild',target=null,x=0,y=0}){let battle={id:uid(s,'fight'),type,target,x,y,elapsed:0,timer:1.8,turn:0,round:0,a:{id:a.id,name:a.name,team:structuredClone(a.team)},b:{id:b.id||null,name:b.name,team:structuredClone(b.team)},ai:0,bi:0,log:[],last:null,done:false,winner:null,used:{a:[],b:[]},potions:0,catchTries:0};for(let side of ['a','b']){battle[side].team.forEach(f=>{migrateFeral(f);f.guard=false;f.status=null;f.openingUsed=false;f.wardUsed=false;f.renewUsed=false;});battle[side+'i']=Math.max(0,battle[side].team.findIndex(f=>f.hp>0));}battle.ai=bestCombatant(battle.a.team,battle.b.team[battle.bi],stats,{training:type==='wild',manual:!!a.manualTeam});battle.bi=bestCombatant(battle.b.team,battle.a.team[battle.ai],stats,{manual:!!b.manualTeam});s.battles.push(battle);return battle;}
export function active(b,side){return b[side].team[b[side+'i']];}
function log(b,text){b.log.unshift(text);b.log=b.log.slice(0,14);}
function conclude(b,winner){b.done=true;b.winner=winner;b.timer=3;log(b,winner==='capture'?`${b.a.name} made a catch!`:`${b[winner].name} wins!`);}
export function battleTick(s,b,dt){if(b.done)return;b.elapsed+=dt;b.timer-=dt;if(b.timer>0)return;b.timer=1.8;let af=active(b,'a'),bf=active(b,'b');if(!af||!bf){conclude(b,!af?'b':'a');return;}
 const trainer=s.trainers.find(t=>t.id===b.a.id);
 if(b.turn%2===0){b.first=stats(af).speed===stats(bf).speed?(random(s)<.5?'a':'b'):stats(af).speed>stats(bf).speed?'a':'b';b.round++;}
 let side=b.turn%2===0?b.first:b.first==='a'?'b':'a',other=side==='a'?'b':'a',f=active(b,side),enemy=active(b,other);b.used[side].push(f.id);b.used[side]=[...new Set(b.used[side])];
 if(side==='a'&&trainer&&b.type==='wild'&&trainer.orbs>0&&b.catchTries<1&&bf.hp/stats(bf).hp<.4&&wantsCatch(trainer,bf)){trainer.orbs--;b.catchTries++;captureAttempt(s,bf);let enhanced=(trainer.elemental||0)>0;if(enhanced)trainer.elemental--;let rarity=SPECIES[bf.species].rarity,skill=Math.max(...trainer.team.map(f=>f.level)),chance=clamp(.14+(1-bf.hp/stats(bf).hp)*.1-rarity*.026+clamp((skill-bf.level)*.003,-.06,.03)+(bf.status?.02:0)+(enhanced?.12:0),.025,enhanced?.38:.22);b.last={side:'a',kind:'capture',type:'Arcane',at:b.elapsed,text:enhanced?'Elemental binding orb':'Binding orb'};if(random(s)<chance){b.captured=structuredClone(bf);conclude(b,'capture');return;}captureAttempt(s,bf,true);log(b,`${bf.species} broke free. No second orb this encounter.`);b.turn++;return;}
 let owner=s.trainers.find(t=>t.id===b[side].id);if(b.type!=='tournament'&&f.status&&(owner?.cures||0)>0){owner.cures--;f.status=null;log(b,owner.name+' used a crafted status cure.');}
 let choices=f.moves.filter(k=>MOVES[k]);if(!choices.length)choices=['Tackle'];
 const fs=stats(f),es=stats(enemy),role=SPECIES[f.species].ability.key,enemyRole=SPECIES[enemy.species].ability.key;
 const strike=m=>{let guard=enemy.guard?(m.effect==='pierce'?.85:.6):1;
  let bonus=(role==='ambush'&&!f.openingUsed?1.15:role==='tempo'&&fs.speed>es.speed?1.08:role==='fury'&&f.hp<fs.hp*.5?1.12:role==='focus'&&enemy.status?1.1:1)*(enemyRole==='ward'&&!enemy.wardUsed?.8:1);
  if(m.effect==='crush'&&enemy.guard)bonus*=1.15;
  return (5+f.level*.9)*(m.power/40)*(fs.attack/es.defense)*(m.type===SPECIES[f.species].type?1.2:1)*effectiveness(m.type,SPECIES[enemy.species].type)*guard*bonus;};
 let moveName=choices.map(k=>{let m=MOVES[k],n=strike(m),v=Math.min(enemy.hp,n);if(n>=enemy.hp&&m.power)v+=20;
  const missing=fs.hp-f.hp,threat=Math.max(3,(5+enemy.level*.9)*es.attack/fs.defense);
  if(m.effect==='heal')v=f.hp/fs.hp<.45?Math.min(missing,fs.hp*.25)*.7:0;
  if(m.effect==='drain')v+=Math.min(missing,n*.22)*.8;
  if(m.effect==='guard'&&!f.guard)v+=Math.min(threat*.4,f.hp*.3)*(m.power?1:.65);
  if(m.effect==='slow'&&!enemy.status&&es.speed>=fs.speed)v+=Math.min(9,n*.2);
  if(m.effect==='burn'&&!enemy.status)v+=Math.min(10,es.hp*.04);
  return {k,v:v*(.94+random(s)*.12)};}).sort((a,c)=>c.v-a.v)[0].k;
 let m=MOVES[moveName],damage=0,critical=random(s)<.07;
 if(m.effect==='heal'){f.hp=Math.min(fs.hp,f.hp+Math.round(fs.hp*.25));}
 else if(m.power){
  damage=Math.max(2,Math.round(strike(m)*(critical?1.45:1)*(.9+random(s)*.2)));
  f.openingUsed=true;enemy.wardUsed=true;
  if(b.type==='wild'&&side==='a'&&trainer?.orbs>0&&b.catchTries===0&&wantsCatch(trainer,enemy)&&enemy.hp/es.hp>=.4){damage=Math.min(damage,Math.max(1,enemy.hp-Math.ceil(es.hp*.25)));}
  damage=Math.min(enemy.hp,damage);enemy.hp=Math.max(0,enemy.hp-damage);enemy.guard=false;
  if(m.effect==='drain')f.hp=Math.min(fs.hp,f.hp+Math.ceil(damage*.22));
  if(m.effect==='burn'&&random(s)<.2)enemy.status='burn';
  if(m.effect==='slow'&&random(s)<(m.signature?.45:.3))enemy.status='slow';
  if(enemy.hp>0&&enemy.hp/es.hp<.35&&enemyRole==='renew'&&!enemy.renewUsed){enemy.renewUsed=true;enemy.hp=Math.min(es.hp,enemy.hp+Math.ceil(es.hp*.1));log(b,enemy.species+' · Second Wind restored HP!');}
 }
 if(m.effect==='guard')f.guard=true;log(b,`${f.species} · ${moveName}${damage?` −${damage}${critical?'!':''}`:''}`);b.last={side,kind:m.effect==='heal'?'heal':'attack',type:m.type,at:b.elapsed,text:moveName,damage,critical};
 if(f.status==='burn')f.hp=Math.max(0,f.hp-Math.max(1,Math.round(stats(f).hp*.025)));
 for(let which of ['a','b']){let now=active(b,which);if(now.hp<=0){log(b,`${now.species} fainted.`);let hasNext=b[which].team.some(q=>q.hp>0);if(!hasNext){conclude(b,which==='a'?'b':'a');return;}let next=bestCombatant(b[which].team,active(b,which==='a'?'b':'a'),stats);b[which+'i']=next;log(b,`${b[which].name} sends ${active(b,which).species}!`);}}
 b.turn++;if(b.round>=150){let score=side=>b[side].team.reduce((n,f)=>n+f.hp/stats(f).hp,0)/b[side].team.length;let hA=score('a'),hB=score('b');conclude(b,hA===hB?(random(s)<.5?'a':'b'):hA>hB?'a':'b');log(b,'Time limit: remaining team health decides.');}
}

export function postBattleRecovery(t){let used=0;if((t.kits||0)>0&&t.team.filter(f=>f.hp/stats(f).hp<.5).length>=3){t.kits--;for(let f of t.team)f.hp=Math.min(stats(f).hp,f.hp+stats(f).hp*.65);}for(let f of t.team){if(t.potions<=0||f.hp/stats(f).hp>=.5)continue;t.potions--;used++;f.hp=Math.min(stats(f).hp,f.hp+stats(f).hp*.5);}return used;}
