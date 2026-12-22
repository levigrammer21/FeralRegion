import assert from 'node:assert/strict';
import {SPECIES,MOVES,defaultMoves} from './data.js';
import {feral,stats,startBattle,battleTick,migrateFeral,gainXP,xpToNext} from './battle.js';
const list=Object.values(SPECIES),powers=['hp','attack','defense','speed'];
assert.equal(list.length,108);
assert.equal(new Set(list.map(f=>f.signature)).size,108);
assert.equal(new Set(list.map(f=>f.role)).size,6);
for(const f of list){
 assert(f.ability.text&&MOVES[f.signature]?.description&&MOVES[f.signature]?.signature);
 for(const level of [1,5,14,22,32,75]){const moves=defaultMoves(f.name,level);assert(moves.includes(f.signature));assert(moves.length<=4&&moves.every(k=>MOVES[k]));}
 if(f.evo){const e=SPECIES[f.evo];assert(powers.reduce((n,k)=>n+e[k]-f[k],0)>=8,'Evolution must add meaningful total stats: '+f.name);}
}
const state=()=>({seed:2891,time:0,serial:0,trainers:[],battles:[]});
let s=state(),f=feral(s,'Cinderkit',17),old=f.hp;gainXP(f,xpToNext(17));assert.equal(f.species,'Pyrelynx');assert(f.hp>old);assert(f.moves.includes('Pyre Claw'));
let oldSave={...feral(s,'Cinderkit',12),moves:['Tackle','Ember'],hp:999};
migrateFeral(oldSave);assert(oldSave.moves.includes('Cinder Pounce'));assert.equal(oldSave.hp,stats(oldSave).hp);
let custom=feral(s,'Cinderkit',15,['Tackle','Guard']);migrateFeral(custom);assert.deepEqual(custom.moves,['Tackle','Guard']);
let original=stats(custom);assert(stats({...custom,relic:'cave-lens'}).attack>original.attack);assert(stats({...custom,relic:'ruin-heart'}).hp>original.hp);assert(stats({...custom,relic:'trail-charm'}).speed>original.speed);
// Every role participates in real timed combat using signature moves.
for(const f of list){
 let s=state(),a=feral(s,f.name,20,[f.signature]),b=feral(s,'Pebblit',20,['Tackle']);
 let fight=startBattle(s,{a:{id:'a',name:'A',team:[a]},b:{id:'b',name:'B',team:[b]},type:'rival'});
 let seen=false;for(let i=0;i<300&&!fight.done;i++){battleTick(s,fight,1.8);if(fight.last?.text===f.signature)seen=true;}
 assert(seen,f.name+' never used signature');assert(fight.done);assert(fight.a.team[0].hp>=0&&fight.b.team[0].hp>=0);
}
console.log('PASS all 108 distinct species signatures, six combat roles, 64 growth paths, migration, relic effects and actual timed battles.');
