'use strict';
let site,base,revision,started='',dirtyHome=false,dirtyDraw=false,expiry;
const rpc=(name,data={})=>post('rest/v1/rpc/'+name,data);
const wheelAction=(action_name,changes=null)=>rpc('nw_wheel_manage',{action_name,expected:base||null,changes});
const gp=n=>Number(n).toLocaleString('en-US')+' GP';
const labels=['Announcement','Clan motto','First activity title','First activity details','Second activity title','Second activity details','Third activity title','Third activity details','Rank introduction','Raffle introduction','Joining instructions','Discord invite code'];
for(const [i,k] of Object.keys(originalHome).entries()){
 const field=add(add($('fields'),'label',labels[i]),['discord','motto'].includes(k)||k.endsWith('Title')?'input':'textarea','');
 field.id='home_'+k;field.required=k!=='notice';field.maxLength=k==='discord'?100:k.endsWith('Title')?45:k==='motto'?120:450;
 if(k==='discord')field.pattern='[a-zA-Z0-9_\\-]+';
}
function show(id){
 for(const pane of document.querySelectorAll('.pane'))pane.hidden=pane.id!==id;
 for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.id===id);
 say('');
}
for(const b of $('tabs').children)b.onclick=()=>{if(!busy)show(b.dataset.id)};
function resetPanel(){
 regularOdds.reset();mysteryOdds.reset();
 clearTimeout(expiry);expiry=null;site=base=null;started='';dirtyHome=dirtyDraw=false;
 for(const id of ['results','metrics','versions','queue','user','total','updated','reason'])$(id).replaceChildren();
 $('settings').reset();$('publish').reset();$('find').value='';$('filter').selectedIndex=0;
}
function metrics(){
 const pending=rows.filter(r=>r.used_at&&!r.paid_at);
 $('metrics').replaceChildren();$('queue').replaceChildren();
 if(!base)return;
 for(const [title,value,target] of [['Draw date',base.draw_date,'draws'],['Draw prize',gp(base.prize),'draws'],['Unused codes',rows.filter(r=>!r.used_at&&!r.revoked_at).length,'ledger'],['Awaiting trade',pending.length,'ledger']]){
  const b=add($('metrics'),'button',title);add(b,'strong',value);
  b.onclick=()=>{if(busy)return;show(target);if(target==='ledger'){$('filter').value=title==='Unused codes'?'Available':title;render()}};
 }
 for(const r of pending)record('queue',r.player,r.prize,r.ref);
 if(!pending.length)add($('queue'),'p','All redeemed prizes have been delivered.');
}
function record(id,...items){
 const row=add($(id),'div','');row.className='entry';
 items.forEach(t=>add(row,'div',t));
}
function results(){
 $('results').replaceChildren();
 for(const r of site.history)if((r.winner+' '+r.date).toLowerCase().includes($('find').value.toLowerCase().trim()))record('results',r.date,r.winner,gp(r.prize));
 if(!$('results').children.length)add($('results'),'p','No matching draws.');
}
$('find').oninput=results;
function draft(values){
 for(const k in originalHome)$('home_'+k).value=values[k]??originalHome[k];
}
function readSite(data){
 site=data;revision=site.versions[0]?.revision||0;
 $('versions').replaceChildren();
 for(const v of site.versions)add($('versions'),'option','Revision '+v.revision+' · '+new Date(v.published).toLocaleString());
 add($('versions'),'option','Original homepage');
 draft(site.versions[0]?.content||{});dirtyHome=false;results();
}
function setBase(data){
 base=data;$('roster').value=base.participants||'';$('day').value=base.draw_date;$('safe').checked=base.practice_mode;$('gp').value=base.prize;
 dirtyDraw=false;drawState();
}
function drawState(){
 if(!base)return;
 let n=0;
 for(const line of $('roster').value.split('\n').map(s=>s.trim()).filter(Boolean)){
  const [name,count='1',extra]=line.split('|');
  if(!name.trim()||extra!==undefined||!/^\d+$/.test(count.trim())||Number(count)<1){n=NaN;break}
  n+=Number(count);
 }
 const valid=n>0&&n<=2000;
 $('total').textContent=valid?n+' tickets':'Enter 1 to 2,000 valid tickets.';
 $('roster').setCustomValidity(valid?'':'Check the participant list.');
 const reason=dirtyDraw?'Save changes before drawing.':base.practice_mode?'Practice mode is on.':!valid?'Add players first.':started===base.draw_date||site.history.some(r=>r.date===base.draw_date)?'This draw has already been recorded.':'';
 $('reason').textContent=reason||'Ready for an official draw. Open Watch live before starting.';
 $('live').disabled=!!reason;
}
async function loadPanel(){
 const [config,data,odds,mystery]=await Promise.all([wheelAction('read'),rpc('nw_site_manage'),rpc('nw_prizes'),rpc('nw_mystery_odds')]);
 if(!token)throw Error('Sign in again.');
 regularOdds.load(odds);mysteryOdds.load(mystery);readSite(data);setBase(config);metrics();show('overview');
 $('updated').textContent='Last refresh · '+new Date().toLocaleTimeString();
 $('user').textContent=$('email').value;
 if(!expiry)expiry=setTimeout(()=>{lock();say('Session ended. Sign in again.')},55*60000);
}
$('publish').oninput=()=>dirtyHome=true;
$('settings').oninput=()=>{dirtyDraw=true;drawState()};
$('restore').onclick=()=>{
 if(busy||dirtyHome&&!confirm('Replace your unsaved homepage draft?'))return;
 draft(site.versions[$('versions').selectedIndex]?.content||{});dirtyHome=true;say('Draft loaded. Review before publishing.');
};
handle('publish','submit',async()=>{
 const content=Object.fromEntries(Object.keys(originalHome).map(k=>[k,$('home_'+k).value.trim()]));
 if(Object.keys(content).some(k=>k!=='notice'&&!content[k]))throw Error('Fill in all fields except the optional announcement.');
 if(!confirm('Publish these changes to northernwarriors.net?'))return;
 $('fields').inert=true;
 try{readSite(await rpc('nw_site_manage',{expected:revision,draft:content}));say('Homepage published.')}finally{$('fields').inert=false}
});
handle('settings','submit',async()=>{
 const changes={draw_date:$('day').value,prize:Number($('gp').value),participants:$('roster').value.trim(),practice_mode:$('safe').checked};
 $('settings').inert=true;
 try{await wheelAction('save',changes);setBase(await wheelAction('read'));metrics();say('Draw settings saved.')}finally{$('settings').inert=false}
});
handle('live','click',async()=>{
 if(dirtyDraw||base.practice_mode||!confirm('Record one official winner for '+base.draw_date+' and award '+gp(base.prize)+'? This starts the public draw and cannot be undone.'))return;
 started=base.draw_date;
 try{await wheelAction('draw');say('Draw started. Refresh all after 20 seconds for the result.')}
 catch{if(token)say('Could not confirm the draw. Refresh and check the Hall of Fame before retrying.')}
});
handle('sync','click',async()=>{
 if((dirtyDraw||dirtyHome||regularOdds.dirty||mysteryOdds.dirty)&&!confirm('Discard unsaved edits and refresh?'))return;
 await refresh();await loadPanel();started='';say('Records refreshed.');
});
$('backup').onclick=()=>{
 if(!token||busy)return;
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify({exported:new Date(),settings:base,...site,codes:rows},null,2)],{type:'application/json'}));
 a.download='Northern-Warriors-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
window.addEventListener('beforeunload',e=>{if(dirtyDraw||dirtyHome||regularOdds.dirty||mysteryOdds.dirty){e.preventDefault();e.returnValue=true}});

function oddsEditor(prefix,title,readRpc,saveRpc){
const field=id=>$(prefix+id);
let published=null,dirtyOdds=false;
function populateOdds(cfg){
 published=cfg;
 field('prizeFields').replaceChildren();
 cfg.items.forEach(([label,percent])=>appendPrize(label,percent));
 numberRows();
}
function appendPrize(label,percent){
 const row=add(field('prizeFields'),'div','');row.className='oddsRow';
 add(row,'span','');
 const name=add(row,'input',''),chance=add(row,'input','');
 name.value=label;name.required=true;name.maxLength=36;name.placeholder='Prize and quantity';
 chance.type='number';chance.min=0;chance.max=100;chance.step='0.01';chance.required=true;chance.value=percent;
 const remove=add(row,'button','Remove');remove.type='button';
 remove.onclick=()=>{
  if(busy||field('prizeFields').childElementCount<=1)return;
  row.remove();numberRows();
 };
 return name;
}
function numberRows(){
 const fields=field('prizeFields');
 Array.from(fields.children).forEach((row,i)=>{
  const [number,name,chance,remove]=row.children;
  number.textContent=i+1;
  name.setAttribute('aria-label','Prize '+(i+1));
  chance.setAttribute('aria-label','Chance '+(i+1)+' in percent');
  remove.setAttribute('aria-label','Remove prize '+(i+1));
  remove.disabled=fields.childElementCount===1;
 });
 say('');checkOdds();
}
field('addPrize').onclick=()=>{
 if(busy)return;
 const name=appendPrize('',0);numberRows();name.focus();
};
function checkOdds(){
 const draft=Array.from(field('prizeFields').children,row=>[row.children[1].value.trim(),row.children[2].valueAsNumber]);
 const total=draft.reduce((sum,p)=>sum+Math.round(p[1]*100),0);
 const unique=new Set(draft.map(p=>p[0].toLowerCase())).size===draft.length;
 const valid=draft.length>0&&draft.every(p=>p[0])&&field('prizeForm').checkValidity();
 dirtyOdds=JSON.stringify(draft)!==JSON.stringify(published?.items);
 field('sum').textContent=!valid?'Check all names and percentages.':!unique?'Use a different name for each prize.':'Total '+total/100+'%'+(total===10000?' · Balanced':total<10000?' · Add '+(10000-total)/100+'%':' · Remove '+(total-10000)/100+'%');
 field('saveOdds').disabled=!valid||!unique||total!==10000||!dirtyOdds;
 return draft;
}
field('prizeForm').oninput=()=>{say('');checkOdds()};
handle(prefix+'reloadOdds','click',async()=>{
 if(dirtyOdds&&!confirm('Discard your edits and reload the published list?'))return;
 const cfg=await rpc(readRpc);if(token)populateOdds(cfg);
});
field('prizeForm').onsubmit=async e=>{
 e.preventDefault();
 if(busy||!token)return;
 const draft=checkOdds();
 if(field('saveOdds').disabled||!confirm('Publish these prizes for every unused '+title+' code?\n\n'+draft.map(([label,n])=>label+' — '+n+'%').join('\n')))return;
 busy=true;field('prizeForm').inert=true;
 try{
  const cfg=await rpc(saveRpc,{expected:published.version,draft});
  if(token){populateOdds(cfg);say(title+' updated. The new chances are live.')}
 }catch(err){say(err.name==='Error'?err.message:'Unable to confirm the update. Reload published odds to check.')}
 finally{busy=false;field('prizeForm').inert=false}
};

return {
 load:populateOdds,
 get dirty(){return dirtyOdds},
 reset(){dirtyOdds=false;published=null;field('prizeFields').replaceChildren();field('sum').textContent=''}
};
}
const regularOdds=oddsEditor('','Prize Wheel','nw_prizes','nw_save_prizes');
const mysteryOdds=oddsEditor('mw-','Mystery Wheel','nw_mystery_odds','nw_mystery_odds');
