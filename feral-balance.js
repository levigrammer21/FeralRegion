// Each family has a distinct combat identity; progression is deliberate, not roster-order derived.
// HP, attack, defense, speed. Evolutions add measured stats rather than rerolling the base.
const families=[
 [['Cinderkit','Pyrelynx','Sunmane'],'Pouncer',[37,16,11,19],['Cinder Pounce','Pyre Claw','Solar Pounce']],
 [['Mossprig','Bramblehare','Thornwarden'],'Mender',[42,13,12,15],['Seed Stitch','Briar Remedy','Ancient Grove']],
 [['Rillfin','Brooktail','Tidewarden'],'Skirmisher',[39,14,12,18],['Ripple Dash','Brook Charge','Tidal Riposte']],
 [['Pebblit','Bastionhorn'],'Bulwark',[46,12,16,9],['Pebble Ward','Bastion Charge']],
 [['Gravahound','Titanblood Gravahound'],'Juggernaut',[51,21,17,14],['Gravity Fang','Titanblood Rupture']],
 [['Abysscoil'],'Controller',[56,22,17,19],['Pressure Lance']],
 [['Sparkip','Voltjack'],'Skirmisher',[35,15,11,23],['Static Scurry','Lightning Leap']],
 [['Duskmoth','Moonveil'],'Controller',[37,14,12,18],['Dusk Powder','Midnight Shroud']],
 [['Frostip','Glacierfox'],'Controller',[38,15,11,19],['Snow Drift','Glacial Snare']],
 [['Gustlet','Skyrake'],'Pouncer',[35,16,10,23],['Gust Dive','Razor Gale']],
 [['Glimmerbug','Dawnscarab'],'Bulwark',[40,13,17,11],['Glow Shell','Dawn Aegis']],
 [['Runeimp','Glyphsage'],'Mender',[37,15,12,16],['Rune Balm','Glyph Renewal']],
 [['Coalback','Furnashell'],'Bulwark',[45,13,18,8],['Coal Shield','Furnace Rampart']],
 [['Bogbud','Marshmaw'],'Juggernaut',[42,15,13,11],['Bog Slam','Marsh Ambush']],
 [['Snowcap'],'Bulwark',[49,18,18,10],['Avalanche Coat']],
 [['Wishling'],'Mender',[47,18,15,20],['Wish Blossom']],
 [['Cragwing'],'Pouncer',[40,17,13,22],['Cliff Dive']],
 [['Stormjaw'],'Juggernaut',[49,22,15,19],['Thunder Roar']],
 [['Lanternelk'],'Mender',[52,18,17,17],['Lantern Blessing']],
 [['Emberasp'],'Controller',[40,18,12,20],['Ember Coil']],
 [['Sproutusk','Boughboar','Verdantusk'],'Juggernaut',[42,15,14,11],['Root Tusk','Bough Rush','Verdant Stampede']],
 [['Petalamb','Bloomwool','Floraram'],'Mender',[43,12,14,15],['Petal Shelter','Wool Mend','Blossom Sanctuary']],
 [['Twigmite','Barkmantis','Canopyreaper'],'Pouncer',[36,16,11,22],['Twig Slice','Bark Scissor','Canopy Cleave']],
 [['Acornip','Oaknut','Grovetitan'],'Bulwark',[46,12,18,8],['Acorn Guard','Oak Rampart','Ancient Timber']],
 [['Sootlet','Cinderbat','Pyrowing'],'Skirmisher',[35,14,11,23],['Soot Dart','Cinder Swoop','Pyre Spiral']],
 [['Flintchick','Flarehen','Crownblaze'],'Juggernaut',[39,16,12,17],['Flint Peck','Flare Cry','Crown Eruption']],
 [['Magmole','Cinderdig','Calderamole'],'Bulwark',[43,15,16,9],['Magma Burrow','Cinder Tunnel','Caldera Rampart']],
 [['Wickit','Waxling','Candelord'],'Mender',[39,14,13,15],['Wick Glow','Wax Mend','Candle Communion']],
 [['Bubblit','Coralcrab','Reefclaw'],'Bulwark',[43,13,18,10],['Bubble Buckler','Coral Clasp','Reef Bastion']],
 [['Puddlepup','Wavewhisk','Harborseal'],'Mender',[42,13,14,16],['Puddle Splash','Whisker Balm','Harbor Shelter']],
 [['Inklet','Quillquid','Scriptide'],'Controller',[37,15,12,20],['Ink Cloud','Quill Bind','Script Current']],
 [['Finlet','Sailfin','Reefdrake'],'Skirmisher',[37,15,11,22],['Fin Flick','Sail Dash','Reef Surge']],
 [['Flintoad','Quartzoad','Geocroak'],'Juggernaut',[43,16,13,12],['Flint Croak','Quartz Crash','Geoquake']],
 [['Duneling','Sandspike','Dunescourge'],'Controller',[37,15,13,19],['Sand Prick','Spine Sting','Dune Snare']],
 [['Oreling','Ferradon','Ironcolossus'],'Bulwark',[45,13,18,8],['Ore Plating','Ferric Guard','Iron Citadel']],
 [['Buzzlet','Coilbee','Thunderhive'],'Skirmisher',[35,15,10,24],['Buzz Dash','Coil Flash','Hive Tempest']],
 [['Ziptail','Arcscale','Stormsail'],'Controller',[38,16,11,21],['Zip Shock','Arc Snare','Sail Lightning']],
 [['Flurrit','Rimeowl','Aurorowl'],'Pouncer',[37,16,11,22],['Snow Talon','Rime Dive','Aurora Strike']],
 [['Chillpin','Icecrest','Frostemperor'],'Bulwark',[43,13,17,12],['Chill Guard','Icecrest Wall','Emperor Ice']],
 [['Shadelet','Gloomweb','Nightweaver'],'Controller',[36,16,13,20],['Shade Thread','Gloom Web','Nightfall Trap']],
 [['Lumipup','Halohound','Solarguard'],'Juggernaut',[41,16,13,16],['Lumi Fang','Halo Charge','Solar Verdict']],
 [['Prismite','Facetfly','Prismarch'],'Skirmisher',[35,15,11,23],['Prism Flick','Facet Dash','Prismatic Rush']],
 [['Breezeling','Cloudray','Tempestray'],'Controller',[40,14,13,20],['Breeze Curl','Cloud Bind','Tempest Net']],
 [['Driftling','Kitecrest','Zephyrwyrm'],'Pouncer',[39,16,12,20],['Drift Lash','Kite Dive','Zephyr Rend']]
];
const ROLES={
 Pouncer:{key:'ambush',name:'Opening Instinct',text:'Deals 15% extra damage on its first strike.',growth:[7,4,2,2],effect:'pierce'},
 Mender:{key:'renew',name:'Second Wind',text:'Once per battle, restores 10% max HP after falling below 35%.',growth:[10,3,3,1],effect:'drain'},
 Skirmisher:{key:'tempo',name:'Quickstep',text:'Deals 8% extra damage when faster than its opponent.',growth:[7,3,2,3],effect:'pierce'},
 Bulwark:{key:'ward',name:'Ironhide',text:'Reduces its first incoming strike by 20%.',growth:[10,3,5,1],effect:'guard'},
 Juggernaut:{key:'fury',name:'Last Stand',text:'Deals 12% extra damage below half HP.',growth:[9,5,2,1],effect:'crush'},
 Controller:{key:'focus',name:'Patient Hunter',text:'Deals 10% extra damage to slowed or burned opponents.',growth:[8,3,3,2],effect:'slow'}
};
const EFFECT_TEXT={pierce:'Pierces part of guard.',drain:'Restores HP equal to 22% of damage dealt.',guard:'Raises guard after attacking.',crush:'Deals 15% extra damage to guarded opponents.',slow:'Has a 45% chance to slow the enemy.'};
export function applyBalance(species,moves){
 for(const [names,role,base,signatures] of families){
  const profile=ROLES[role];
  names.forEach((name,i)=>{
   const f=species[name];if(!f)throw Error('Missing species '+name);
   const [hp,attack,defense,speed]=base.map((n,j)=>n+profile.growth[j]*i);
   const signature=signatures[i],effect=profile.effect;
   const elementMoves=Object.keys(moves).filter(k=>moves[k].type===f.type&&!moves[k].signature).sort((a,b)=>moves[a].power-moves[b].power);
   const utility=role==='Mender'?'Recover':role==='Bulwark'?'Guard':'Tackle';
   Object.assign(f,{hp,attack,defense,speed,role,signature,ability:{key:profile.key,name:profile.name,text:profile.text},learnset:[{level:1,move:'Tackle'},{level:1,move:signature},{level:12,move:elementMoves[0]},{level:21,move:utility==='Tackle'?elementMoves[1]:utility},{level:32,move:elementMoves.at(-1)}]});
   // A signature is a choice, not universally optimal; utility is traded for raw power.
   moves[signature]={type:f.type,power:43+i*7,effect,signature:true,description:EFFECT_TEXT[effect]};
  });
 }
 // Preserve the previously established exceptional book characters.
 Object.assign(species.Bastionhorn,{hp:60,defense:25,attack:15,speed:10});
 Object.assign(species['Titanblood Gravahound'],{hp:68,attack:27,defense:21,speed:15});
}
