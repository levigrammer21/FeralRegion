import assert from 'node:assert/strict';
import {newState,addTrainer,tick} from './simulation.js';
import {makeBuilding,invalidate,door} from './world.js';
import {heal,stats} from './battle.js';
import {ensureExpeditions,validateExpeditions,expeditionDecision,expeditionArrive,expeditionTick,finishExpeditionBattle,RELICS,saveExpeditionSite} from './expeditions.js';
import {expeditionPanel,expeditionBuildingPanel} from './expeditions-ui.js';
import {serialize,validateState} from './save.js';
const make=()=>{
 const s=newState('Expedition tests');s.settings.admissions=false;s.season.enabled=false;s.cash=30000;s.plots=[0,1,2,3,4,5];
 const lab=makeBuilding('lab',3,3),lodge=makeBuilding('lodge',12,3),ruin=makeBuilding('ruin',22,7);
 s.buildings=[lab,lodge,ruin];invalidate(s);ensureExpeditions(s);saveExpeditionSite(s,ruin,{level:8,name:'Hollow Tower',enabled:true});
 const trainers=[0,1,2].map(i=>{let t=addTrainer(s,{name:'Ranger '+i,species:'Titanblood Gravahound',level:30});t.state='idle';t.badges=[1,2];t.potions=3;t.wait=0;return t;});
 const h={journal(){},goBuilding(s,t,b,state){t.goal={...door(b),building:b.id,state};t.state='walk';return true;}};
 return {s,trainers,h,lodge,ruin};
};
let {s,trainers,h,lodge,ruin}=make();
assert(expeditionDecision(s,trainers[0],h));assert(expeditionDecision(s,trainers[1],h));assert(expeditionDecision(s,trainers[2],h));
const p=s.expeditions.parties[0];assert.equal(p.members.length,3);
trainers.forEach(t=>expeditionArrive(s,t,lodge,'expedition-assembly'));expeditionTick(s,h);
assert.equal(p.stage,'travel');assert(trainers.every(t=>t.potions===2));
trainers.forEach(t=>expeditionArrive(s,t,ruin,'expedition-site'));expeditionTick(s,h);
assert.equal(p.stage,'fighting');assert.equal(s.battles.length,3);assert(s.battles.every(b=>b.type==='expedition'));
validateExpeditions(s);assert.equal(validateState(serialize(s)).expeditions.parties.length,1);
assert(expeditionPanel(s).includes('Hollow Tower'));assert(expeditionBuildingPanel(s,ruin).includes('expeditionLevel'));
for(let round=1;round<=3;round++){
 const active=s.battles.filter(b=>b.expeditionRound===round);
 assert.equal(active.length,3);
 for(const b of active){b.done=true;b.winner='a';b.used.a=[b.a.team[0].id];finishExpeditionBattle(s,b,h);finishExpeditionBattle(s,b,h);}
 expeditionTick(s,h);
 if(round<3){assert.equal(p.stage,'between');s.time+=6;expeditionTick(s,h);}
}
assert.equal(s.expeditions.parties.length,0);assert.equal(ruin.expedition.clears,1);
assert(trainers.every(t=>!t.expeditionId&&t.potions===3&&t.money>160));
assert.equal(s.expeditions.history.length,1);validateExpeditions(s);
console.log('PASS complete three-member expedition, three actual rounds, single awards and supplies returned');
({s,trainers,h,lodge,ruin}=make());for(let t of trainers){expeditionDecision(s,t,h);expeditionArrive(s,t,lodge,'expedition-assembly');}expeditionTick(s,h);
s.buildings=s.buildings.filter(b=>b.id!==ruin.id);expeditionTick(s,h);assert.equal(s.expeditions.parties.length,0);assert(trainers.every(t=>!t.expeditionId&&t.potions===3));
console.log('PASS removed site releases party and refunds held supplies');
({s,trainers,h,lodge,ruin}=make());
for(let t of trainers){expeditionDecision(s,t,h);expeditionArrive(s,t,lodge,'expedition-assembly');}expeditionTick(s,h);
for(let t of trainers)expeditionArrive(s,t,ruin,'expedition-site');expeditionTick(s,h);
for(let b of s.battles){b.done=true;b.winner='b';finishExpeditionBattle(s,b,h);}
expeditionTick(s,h);assert.equal(s.expeditions.history[0].outcome,'retreated wounded');assert.equal(ruin.expedition.clears,0);assert(trainers.every(t=>t.money===160));
console.log('PASS losing groups retreat without treasure or free recovery');
({s,trainers,h,lodge,ruin}=make());s.seed=62;
for(let t of trainers){t.wait=0;t.badges=[1,2,3,4,5,6,7,8];}
for(let i=0;i<6000&&!s.expeditions.history.length;i++)tick(s,.25);
assert(s.expeditions.history.length>0,'AI must spontaneously recruit and complete an expedition without manual movement');
assert.equal(s.expeditions.history[0].outcome,'cleared');
assert.equal(s.expeditions.history[0].cleared,3);
validateState(serialize(s));
console.log('PASS autonomous live tick recruits, walks and fights through all chambers; save roundtrip');
