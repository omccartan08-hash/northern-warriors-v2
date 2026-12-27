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
 const el=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-US');
 const labels={overall:'Overall XP',clan:'Clan XP',gained:'XP gained',daily:'Daily XP gained',weekly:'Weekly XP gained',monthly:'Monthly XP gained'};
 const stamp=s=>new Date(s).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'UTC'})+' UTC';
 const key=s=>s.toLowerCase().replaceAll('_',' ').trim();
 let mode='overall',members=[],failed=false;
 function add(parent,tag,text){
  const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
 }
 function draw(){
  const query=key(el('search').value),list=el('list'),field=mode==='clan'?'clanChecked':'checked';
  list.replaceChildren();
  const sorted=[...members].sort((a,b)=>(b[mode]??-Infinity)-(a[mode]??-Infinity)||a.name.localeCompare(b.name));
  const recent=Math.max(0,...members.map(m=>Date.parse(m[field])||0));
  el('syncTime').textContent=failed?'Update delayed · Retrying in one minute':recent?(Date.now()-recent>180000?'Delayed · ':'Every minute · ')+stamp(recent):'Waiting for the first XP update';
  const best=sorted[0]?.[mode],leaders=sorted.filter(m=>m[mode]===best);
  el('metric').textContent=labels[mode];el('category').textContent=labels[mode]+' · '+members.length+' clanmates';
  el('best').textContent=best==null?'Awaiting scores':leaders.length>1?leaders.length+' tied for first':leaders[0].name;
  el('bestXP').textContent=best==null?'':fmt(best)+' XP';
  const period={daily:'midnight',weekly:'Monday at midnight',monthly:'the first of the month at midnight'}[mode];
  const start=new Date(recent);start.setUTCHours(0,0,0,0);
  if(mode==='weekly')start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
  if(mode==='monthly')start.setUTCDate(1);
  const since=m=>mode==='gained'?m.started:m[mode+'Since'];
  const partial=m=>period&&Date.parse(since(m))>start.getTime();
  el('description').textContent=period?'Overall XP gained since '+period+' UTC.'+(members.some(partial)?' Partial tracking starts at the time shown below each name.':''):{overall:'Total RuneScape XP across all skills, including XP earned before joining.',clan:'XP earned while in Northern Warriors, from the official clan roster.',gained:'Change since each player’s first recorded Hiscores total. Start times appear below each name.'}[mode];
  let previous,rank;
  sorted.forEach((m,i)=>{
   const value=m[mode];
   if(value!==previous)rank=i+1;
   previous=value;
   if(!key(m.name).includes(query))return;
   const row=add(list,'div','');row.className='line'+(rank<=3&&value!=null?' top':'');
   add(row,'span',value==null?'—':'#'+rank);
   const name=add(row,'span',m.name);
   add(name,'em',since(m)?(partial(m)?'Partial · ':'Since ')+stamp(since(m)):m.rank);
   showUpdated(name,m[field]);
   const score=add(row,'b',value==null?'Unavailable':fmt(value));
   if(value!=null&&Date.now()-Date.parse(m[field])>180000)add(score,'em','Last known');
   if(value>0)add(row,'i','').style.width=(value/best*100)+'%';
  });
  if(!list.children.length)add(list,'p','No matching clanmates.');
 }
 async function sync(){
  try{
   const r=await fetch('https://bokrrjnfwifpqvftllrk.supabase.co/rest/v1/rpc/nw_xp',{method:'POST',headers:{apikey:'sb_publishable_9P5f1MAWkna_KY9SnVc5kw_dVWOhEOt','Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error();members=(await r.json()).members;failed=false;
  }catch{failed=true}
  draw();
 }
 for(const b of el('modes').children)b.onclick=()=>{
  mode=b.dataset.mode;for(const other of el('modes').children)other.setAttribute('aria-pressed',other===b);draw()
 };
 el('search').oninput=draw;sync();setInterval(sync,60000);
})();
