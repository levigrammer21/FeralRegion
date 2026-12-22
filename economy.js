import {connected,door,dist} from './world.js';
import {serviceOpen,businessReceipt} from './businesses.js';

export const GOODS={
 fiber:{name:'Wild fiber',base:3,reserve:5,scope:'materials'},
 shell:{name:'Shell fragments',base:4,reserve:4,scope:'materials'},
 essence:{name:'Feral essence',base:4,reserve:5,scope:'materials'},
 herb:{name:'Healing herbs',base:3,reserve:5,scope:'materials'},
 gel:{name:'Restorative gel',base:4,reserve:4,scope:'materials'},
 core:{name:'Elemental cores',base:18,reserve:2,scope:'materials'},
 orbs:{name:'Binding orbs',base:7,reserve:4},
 potions:{name:'Healing tonics',base:9,reserve:3},
 cures:{name:'Status cures',base:12,reserve:1},
 elemental:{name:'Elemental charges',base:22,reserve:2},
 kits:{name:'Team recovery kits',base:32,reserve:1},
};
export const SPECIALTIES={general:'General workshop',orbs:'Orb foundry',brewing:'Apothecary',advanced:'Artificer'};
const allowed=(t)=> !['battle','elite','climbing','queued','gymwait'].includes(t.state)&&!t.battleId&&!t.tournamentId;
const amount=(t,k)=>GOODS[k]?.scope==='materials'?(t.craft?.materials?.[k]||0):(t[k]||0);
function adjust(t,k,n){if(GOODS[k].scope==='materials')t.craft.materials[k]+=n;else t[k]=(t[k]||0)+n;}
const reserve=(t,k)=>GOODS[k].reserve+(t.craft?.plan?.recipe&&['fiber','shell','essence','herb','gel','core'].includes(k)?2:0);
const markets=s=>s.buildings.filter(b=>b.type==='shop'&&serviceOpen(b));
const initializedEconomies=new WeakSet();
export function ensureEconomy(s){
 if(s.market&&initializedEconomies.has(s.market))return s.market;
 if(!s.market)s.market={version:1,enabled:true,tax:5,nextUpdate:0,trades:0,volume:0,taxCollected:0,commissions:0,history:[],stats:{},rates:{},shortages:{}};
 const q=s.market;for(const k of Object.keys(GOODS)){q.stats[k]??={units:0,gold:0};q.rates[k]??=GOODS[k].base;q.shortages[k]??=0;}initializedEconomies.add(q);return q;
}
export function setMarketPolicy(s,{enabled,tax}){if(typeof enabled!=='boolean'||!Number.isInteger(tax)||tax<0||tax>20)throw Error('Choose a trade tax from 0–20%.');Object.assign(ensureEconomy(s),{enabled,tax,nextUpdate:0});}
export function setWorkshopSpecialty(s,id,specialty){const b=s.buildings.find(b=>b.id===id&&b.type==='shop');if(!b||!Object.hasOwn(SPECIALTIES,specialty))throw Error('Choose a valid workshop specialty.');b.marketSpecialty=specialty;}
export function workshopSpecialty(s,b){if(b?.type!=='shop')return 'general';if(b.marketSpecialty)return b.marketSpecialty;const owner=s.trainers.find(t=>t.id===b.business?.ownerId);if(!owner)return 'general';let xp=owner.craft?.xp||{};let best=['orbs','brewing','advanced'].sort((a,b)=>(xp[b]||0)-(xp[a]||0))[0];return (xp[best]||0)>=48?best:'general';}
export function marketSnapshot(s){let q=ensureEconomy(s),supply={},demand={};for(let k of Object.keys(GOODS)){
 supply[k]=s.trainers.reduce((n,t)=>n+Math.max(0,amount(t,k)-reserve(t,k)),0);
 demand[k]=s.trainers.reduce((n,t)=>n+Math.max(0,Math.min(5,reserve(t,k)-amount(t,k))),0);
 }return {supply,demand,prices:q.rates,shops:markets(s).length};}
export function economyTick(s){const q=ensureEconomy(s);if(q.nextUpdate>s.time)return;q.nextUpdate=s.time+15;const {supply,demand}=marketSnapshot(s);for(const k of Object.keys(GOODS)){
 const ratio=(demand[k]+3)/(supply[k]+3);q.rates[k]=Math.max(1,Math.round(GOODS[k].base*Math.min(2.5,Math.max(.6,Math.sqrt(ratio)))));q.shortages[k]=demand[k]>0&&supply[k]<demand[k]?q.shortages[k]+1:0;
 }}
function quote(s,buyer,k,quantity){let q=ensureEconomy(s);if(!q.enabled||!GOODS[k]||quantity<=0||!allowed(buyer)||buyer.money<=25)return null;const price=q.rates[k],market=markets(s).filter(b=>connected(s,buyer,door(b))).sort((a,b)=>dist(buyer,door(a))-dist(buyer,door(b)))[0];if(!market)return null;
 const choice=s.trainers.filter(t=>t!==buyer&&allowed(t)&&connected(s,t,door(market))&&amount(t,k)>reserve(t,k)).sort((a,b)=>(amount(b,k)-reserve(b,k))-(amount(a,k)-reserve(a,k))||dist(a,door(market))-dist(b,door(market)))[0];if(!choice)return null;
 let qty=Math.min(quantity,amount(choice,k)-reserve(choice,k),Math.floor((buyer.money-25)/price),6);return qty>0?{buyerId:buyer.id,sellerId:choice.id,marketId:market.id,good:k,qty,price}:null;}
export function planTrade(s,t,needs,h){const q=ensureEconomy(s);if(!q.enabled||t.marketNext>s.time)return false;
 for(const need of needs){const plan=quote(s,t,need.key,need.need);if(!plan)continue;const b=s.buildings.find(b=>b.id===plan.marketId);t.craft.trade=plan;t.marketNext=s.time+35;h.goBuilding(s,t,b,'craft');t.intent='Visiting '+b.name+' to buy '+plan.qty+' '+GOODS[plan.good].name;return true;}return false;
}
export function executeTrade(s,t,h){let p=t.craft?.trade;if(!p)return false;t.craft.trade=null;const q=ensureEconomy(s),seller=s.trainers.find(v=>v.id===p.sellerId),b=s.buildings.find(v=>v.id===p.marketId&&v.type==='shop'),k=p.good;
 if(!q.enabled||!seller||seller===t||!b||!serviceOpen(b)||!allowed(seller)||!connected(s,seller,door(b))||dist(t,door(b))>1.5||!GOODS[k])return true;
 const qty=Math.min(p.qty,Math.max(0,amount(seller,k)-reserve(seller,k)),Math.floor(Math.max(0,t.money-25)/p.price),99999-amount(t,k));if(qty<=0)return true;
 let total=qty*p.price,tax=Math.floor(total*q.tax/100),commission=b.business?.ownerId&&b.business.ownerId!==seller.id?Math.floor((total-tax)*.05):0;
 adjust(seller,k,-qty);adjust(t,k,qty);t.money-=total;seller.money+=total-tax-commission;
 if(seller.career)seller.career.income+=(total-tax-commission);
 if(tax)h.revenue(s,tax,null,'Market trade tax');if(commission)businessReceipt(b,commission);
 q.trades++;q.volume+=total;q.taxCollected+=tax;q.commissions+=commission;q.stats[k].units+=qty;q.stats[k].gold+=total;
 q.history.unshift({time:s.time,buyer:t.name,seller:seller.name,good:k,qty,price:p.price,tax,commission});q.history=q.history.slice(0,32);
 h.journal(s,t.name+' bought '+qty+' '+GOODS[k].name+' from '+seller.name+' for '+total+' gold.','trade',t.id);return true;
}
export function validateEconomy(s){let q=ensureEconomy(s);if(q.version!==1||typeof q.enabled!=='boolean'||!Number.isInteger(q.tax)||q.tax<0||q.tax>20||!Array.isArray(q.history)||q.history.length>32)throw Error('Invalid market settings.');
 const valid=n=>Number.isFinite(n)&&n>=0;for(let key of ['trades','volume','taxCollected','commissions','nextUpdate'])if(!valid(q[key]))throw Error('Invalid market totals.');
 for(let k of Object.keys(GOODS)){if(!Number.isInteger(q.rates[k])||q.rates[k]<1||q.rates[k]>GOODS[k].base*3||!valid(q.shortages[k])||!valid(q.stats[k].units)||!valid(q.stats[k].gold))throw Error('Invalid market price history.');}
 for(let b of s.buildings)if(b.marketSpecialty&&!Object.hasOwn(SPECIALTIES,b.marketSpecialty))throw Error('Invalid workshop specialty.');
 for(let t of s.trainers){if(t.marketNext!=null&&!valid(t.marketNext))throw Error('Invalid trader clock.');let p=t.craft?.trade;if(p&&(!Object.hasOwn(GOODS,p.good)||p.buyerId!==t.id||typeof p.sellerId!=='string'||p.sellerId===t.id||typeof p.marketId!=='string'||!Number.isInteger(p.qty)||p.qty<1||p.qty>6||!Number.isInteger(p.price)||p.price<1||p.price>GOODS[p.good].base*3))throw Error('Invalid market order.');}
 for(let row of q.history)if(!Object.hasOwn(GOODS,row.good)||!valid(row.time)||!Number.isInteger(row.qty)||row.qty<1||row.qty>6||!Number.isInteger(row.price)||row.price<1||!valid(row.tax)||!valid(row.commission)||typeof row.buyer!=='string'||typeof row.seller!=='string')throw Error('Invalid market ledger.');
}
