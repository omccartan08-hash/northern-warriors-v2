(()=>{
 function showUpdated(name,reading){
  const line=document.createElement('em'),time=document.createElement('time');
  if(Number.isFinite(Date.parse(reading))){
   time.dateTime=reading;
   time.textContent=new Date(reading).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'UTC'})+' UTC';
   line.append('Updated ',time);
  }else line.textContent='Awaiting XP reading';
  name.append(line);
 }
 const el=id=>document.getElementById(id);
 const names='Attack Defence Strength Constitution Ranged Prayer Magic Cooking Woodcutting Fletching Fishing Firemaking Crafting Smithing Mining Herblore Agility Thieving Slayer Farming Runecrafting Hunter Construction Summoning Dungeoneering Divination Invention Archaeology Necromancy'.split(' ');
 const admin=el('skills'),pick=el(admin?'pickSkill':'preview');
 for(const name of [...names].sort())pick.add(new Option(name,names.indexOf(name)+1));
 let data,offset;
 const active=d=>Date.parse(d.ends)>Date.parse(d.now);
 const date=t=>new Date(t).toUTCString().replace(' GMT',' UTC');
 if(admin){
  function update(d){
   data=d;pick.value=d.skill;
   el('weekState').textContent=d.starts?names[d.skill-1]+(active(d)?' ends ':' ended ')+date(d.ends):'Choose the first competition.';
   el('saveSkill').textContent=active(d)?'Switch skill':'Start seven days';
   el('saveSkill').disabled=false;el('stopSkill').hidden=!active(d);
  }
  document.querySelector('[data-id="skills"]').addEventListener('click',async()=>{
   if(busy||!token)return;
   data=null;el('saveSkill').disabled=true;el('stopSkill').hidden=true;
   el('weekState').textContent='Checking competition…';
   try{update(await rpc('nw_skill'))}catch{el('weekState').textContent='Could not load. Click the tab to retry.'}
  });
  async function save(stop){
   if(!data)return;
   const choice=+pick.value,mode=stop?'stop':active(data)?'switch':'start';
   if(mode==='switch'&&choice===data.skill)return say('Choose a different skill.');
   if(!confirm(stop?'End this competition now and freeze the scores?':mode==='switch'?'Switch to '+names[choice-1]+' for the same week?':'Start seven days of '+names[choice-1]+' now?'))return;
   update(await rpc('nw_skill_manage',{choice,mode,expected:data.rev}));
   say('Competition updated.');
  }
  handle('saveSkill','click',()=>save(false));handle('stopSkill','click',()=>save(true));return;
 }
 const fmt=n=>n==null?'—':n.toLocaleString('en-US');
 function clock(){
  if(!data)return;
  const m=Math.ceil((Date.parse(data.ends)-Date.now()-offset)/60000);
  el('timer').textContent=!data.starts?'Roster preview':m>0?Math.floor(m/1440)+'d '+Math.floor(m%1440/60)+'h '+m%60+'m left':'Final standings';
 }
 function render(){
  if(!data)return;
  const preview=!data.starts,i=(preview?+pick.value:data.skill)-1;
  pick.hidden=!preview;clock();
  el('weekTitle').textContent=names[i];
  el('dates').textContent=preview?'Leadership will choose the first skill. Explore the clan’s current XP below.':date(data.starts)+' — '+date(data.ends);
  const rows=data.players.map(p=>{
   const xp=p.x?.[i],base=p.b?.[i];
   return {...p,xp,gain:xp==null||base==null?null:Math.max(0,xp-base)};
  });
  const metric=p=>preview?p.xp:p.gain;
  rows.sort((a,b)=>(metric(b)??-1)-(metric(a)??-1)||a.player.localeCompare(b.player));
  const first=rows[0],leaders=rows.filter(p=>p.gain===first.gain);
  el('front').textContent=preview?rows.length+' clanmates':first?.gain?(leaders.length>1?leaders.length+' tied':first.player)+' · +'+fmt(first.gain)+' XP':'Waiting for the first gain';
  const list=el('list');list.replaceChildren();
  let rank=0;
  rows.forEach((p,j)=>{
   if(!j||metric(p)!==metric(rows[j-1]))rank=j+1;
   if(!p.player.toLowerCase().includes(el('search').value.trim().toLowerCase()))return;
   const line=document.createElement('div');line.className='line';
   line.innerHTML='<span></span><span></span><b></b>';
   const [num,name,gain]=line.children;
   num.textContent=metric(p)==null?'—':rank;
   if(rank<=3&&p.gain>0){
    line.classList.add('top');
    name.innerHTML='<svg role="img" aria-label="Place '+rank+'" viewBox="0 0 32 32" fill="'+['','#ffd261','#ceddeb','#df915c'][rank]+'"><path d="M7 3h18v3h6q0 12-10 13l-3 2v4h5v4H9v-4h5v-4l-3-2Q1 18 1 6h6zm0 6H4q1 5 5 6zm18 0-2 6q4-1 5-6z" fill-rule="evenodd"/><path fill="#513116" d="m16 6 1.6 3 3.4.5-2.5 2.5.6 3.4-3.1-1.6-3.1 1.6.6-3.4L11 9.5l3.4-.5z"/></svg>';
   }
   const total=document.createElement('em');total.textContent=fmt(p.xp)+' XP';
   if(p.checked){total.title=date(p.checked);if((active(data)||preview)&&Date.parse(data.now)-Date.parse(p.checked)>300000)total.textContent+=' · delayed'}
   name.append(p.player,total);showUpdated(name,p.checked);gain.textContent=(p.gain>0?'+':'')+fmt(p.gain);
   list.append(line);
  });
  if(!list.childElementCount)list.textContent='No matching clanmates.';
 }
 async function load(){
  try{
   const r=await fetch('https://bokrrjnfwifpqvftllrk.supabase.co/rest/v1/rpc/nw_skill',{method:'POST',headers:{apikey:'sb_publishable_9P5f1MAWkna_KY9SnVc5kw_dVWOhEOt','Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error();
   data=await r.json();offset=Date.parse(data.now)-Date.now();
   el('syncTime').textContent='Checked '+date(data.now);render();
  }catch{el('syncTime').textContent='Update delayed. Retrying in one minute.'}
 }
 pick.onchange=el('search').oninput=render;
 load();setInterval(load,60000);setInterval(clock,1000);
})();
