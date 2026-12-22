import {ensureExpeditions,RELICS} from './expeditions.js';
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const badge=(v)=>'<span class="pill">'+esc(v)+'</span>';
const title=p=>({gathering:'Assembling party',travel:'Traveling to site',fighting:'Fighting chamber '+p.round,between:'Preparing next chamber'}[p.stage]);
export function expeditionPanel(s){
 const e=ensureExpeditions(s),sites=s.buildings.filter(b=>b.type==='ruin'||b.type==='cave'),lodges=s.buildings.filter(b=>b.type==='lodge');
 return '<section class="card"><small>REGIONAL ADVENTURE</small><h2>Expeditions</h2><p>Groups of three travel together, explore three combat chambers and decide whether to retreat or press deeper. Each trainer reserves one tonic. Injuries persist and rare relics can strengthen a Feral permanently.</p><button data-action="expedition-toggle" class="wide">'+(e.enabled?'Pause new expeditions':'Resume expeditions')+'</button><small>'+lodges.length+' lodges · '+sites.length+' sites · '+e.parties.length+' active parties</small></section>'+
 (!lodges.length||!sites.length?'<section class="card"><h3>Build your expedition network</h3><p>Place a Ranger Lodge and an Ancient ruin or Crystal cave on connected land. Trainers need two badges, a well-trained team and a tonic.</p></section>':'')+
 e.parties.map(p=>'<section class="card"><h3>'+esc(s.buildings.find(b=>b.id===p.siteId)?.name||'Expedition')+'</h3>'+badge(title(p))+'<p>'+p.members.map(id=>esc(s.trainers.find(t=>t.id===id)?.name)).join(' · ')+' ('+p.members.length+'/3)</p><progress max="3" value="'+p.cleared+'"></progress><small> Chambers cleared '+p.cleared+'/3</small><div>'+p.results.map(r=>badge((s.trainers.find(t=>t.id===r.trainerId)?.name||'Trainer')+(r.won?' · won':' · lost'))).join(' ')+'</div>'+p.notes.map(n=>'<p>'+esc(n)+'</p>').join('')+'</section>').join('')+
 '<section class="card"><h3>Expedition sites</h3>'+sites.map(b=>'<div><strong>'+esc(b.name)+'</strong> '+badge('Lv '+b.expedition.level)+'<p>'+b.expedition.clears+' clears / '+b.expedition.attempts+' attempts · '+(b.expedition.enabled?'Open':'Closed')+'</p></div>').join('')+'</section>'+
 '<section class="card"><h3>Recent journeys</h3>'+(!e.history.length?'<p>No completed expeditions yet.</p>':e.history.slice(0,12).map(p=>'<details><summary>'+esc(p.site)+' · '+esc(p.outcome)+' · '+p.cleared+'/3</summary><p>'+p.members.map(esc).join(' · ')+'</p>'+[...p.notes,...p.loot].map(n=>'<p>'+esc(n)+'</p>').join('')+'</details>').join(''))+'</section>';
}
export function expeditionBuildingPanel(s,b){
 ensureExpeditions(s);
 if(b.type==='lodge')return '<section class="card"><h3>Ranger parties</h3><p>Trainers assemble here before walking to their expedition destination.</p><button class="wide" data-action="panel" data-tab="expeditions">View expeditions</button></section>';
 if(!b.expedition)return '';
 let q=b.expedition;return '<section class="card"><h3>Expedition settings</h3><label>Site name <input id="expeditionName" maxlength="45" value="'+esc(b.name)+'"></label><label>Recommended level <input id="expeditionLevel" type="number" min="8" max="65" value="'+q.level+'"></label><label><input id="expeditionEnabled" type="checkbox" '+(q.enabled?'checked':'')+'> Open to ranger parties</label><button class="wide" data-action="expedition-site-save">Save expedition settings</button><p>'+q.clears+' clears from '+q.attempts+' attempts. Guardians grow stronger as parties push deeper.</p></section>';
}
export function expeditionTrainerPanel(s,t){
 const e=ensureExpeditions(s),p=e.parties.find(p=>p.id===t.expeditionId),gear=t.team.concat(t.storage).filter(f=>f.relic&&RELICS[f.relic]);
 return '<section class="card"><h3>Expeditions & relics</h3>'+(p?'<p>'+esc(title(p))+' at '+esc(s.buildings.find(b=>b.id===p.siteId)?.name)+'</p>':'<p>'+(t.expeditionReadyAt>s.time?'Recovering from last expedition.':'Available when trained to the site level and ready with supplies.')+'</p>')+gear.map(f=>'<p><strong>'+esc(f.species)+': '+esc(RELICS[f.relic].name)+'</strong><br>'+esc(RELICS[f.relic].text)+'</p>').join('')+'</section>';
}
