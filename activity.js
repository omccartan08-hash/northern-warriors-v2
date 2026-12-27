(()=>{
const el=id=>document.getElementById(id);
let data;
const stamp=t=>new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'UTC'});
function add(parent,tag,text=''){
 const node=document.createElement(tag);node.textContent=text;parent.append(node);return node
}
function note(id,a,b,sub){
 const row=add(el(id),'div');row.className='note';const name=add(row,'b',a);if(sub)add(name,'em',sub);add(row,'span',b)
}
function visibility(m){
 if(Date.now()-Date.parse(data.tick)>180000)return 2;
 if(m.public===false)return 0;
 return m.public===true && Date.now()-Date.parse(m.checked)<180000?1:2;
}
function roster(){
 if(!data)return;
 const box=el('members');box.replaceChildren();
 const query=el('search').value.toLowerCase().replaceAll('_',' ').trim(),filter=el('filter').selectedIndex;
 for(const m of [...data.members].sort((a,b)=>Number(!!b.cap)-Number(!!a.cap)||Number(!!b.visit)-Number(!!a.visit)||a.name.localeCompare(b.name))){
 const status=visibility(m);
 if(!m.name.toLowerCase().replaceAll('_',' ').includes(query)||![true,m.cap,m.visit,!m.cap&&!m.visit,status===0,status===1,status===2][filter])continue;
 const row=add(box,'div');row.className='member';
 const who=add(row,'b',m.name);
 add(who,'em',m.rank);
 const badge=add(who,'span',['Private or unavailable','Public log','Log unconfirmed'][status]);
 badge.className='visibility state'+status;
 if(m.checked)badge.title='Last readable '+stamp(m.checked)+' UTC';
 const label=add(row,'span',m.cap?'Capped':m.visit?'Visited':'No record');
 if(m.cap)label.className='capped';
 if(m.cap||m.visit)add(label,'em',stamp(m.cap||m.visit));
 const ticket=add(row,'span',m.entry?'Entered':m.cap?'Pending':'—');if(m.entry)add(ticket,'em',m.entry);
 }
 if(!box.children.length)add(box,'p','No matching clanmates.');
}
function countdown(){
 if(!data)return;
 const r=new Date(+new Date(data.week)+604800000),mins=Math.max(0,Math.ceil((r-Date.now())/60000));
 el('reset').textContent='Reset '+stamp(r)+' UTC · '+Math.floor(mins/1440)+'d '+Math.floor(mins%1440/60)+'h '+mins%60+'m';
}
async function sync(){
 try{
 const res=await fetch('https://bokrrjnfwifpqvftllrk.supabase.co/rest/v1/rpc/nw_activity',{method:'POST',headers:{apikey:'sb_publishable_9P5f1MAWkna_KY9SnVc5kw_dVWOhEOt','Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error();
 const d=await res.json(),members=d.members;
 const caps=members.filter(m=>m.cap).length,visits=members.filter(m=>m.visit).length;
 data=d;
 const counts=[0,0,0];
 for(const m of members)counts[visibility(m)]++;
 el('logCounts').textContent=counts[1]+' public · '+counts[0]+' private or unavailable · '+counts[2]+' unconfirmed';
 el('syncTime').textContent=(Date.now()-Date.parse(d.roster)>180000?'Delayed · Last roster ':'Updates every minute · ')+stamp(d.roster)+' UTC';
 for(const id of ['stats','new','news','past'])el(id).replaceChildren();
 for(const [key,n] of [['Members',members.length],['Visited',visits],['Capped',caps],['Participation',Math.round(100*caps/members.length)+'%']]){
 const tile=add(el('stats'),'div');add(tile,'b',n);add(tile,'span',key)
 }
 el('progress').value=100*caps/members.length;
 el('summary').textContent=caps+' of '+members.length+' members capped since '+stamp(d.week)+' UTC. Draw date · '+d.draw+'.';
 const recruits=members.filter(m=>m.joined).sort((a,b)=>Date.parse(b.joined)-Date.parse(a.joined));
 for(const m of recruits.slice(0,5))note('new',m.name,stamp(m.joined),m.rank);
 if(!recruits.length)add(el('new'),'p','New names will appear here after the first roster change. Existing members are listed below.');
 for(const c of d.changes||[])note('news',c.player,stamp(c.at_time),c.kind==='rank'?c.detail:c.kind);
 if(!d.changes?.length)add(el('news'),'p','No changes since tracking began.');
 for(const w of d.past||[])note('past',w.since.slice(0,10),w.caps+' capped');
 countdown();roster();
 }catch{if(data){data.tick='1970-01-01';roster();el('logCounts').textContent='Visibility checks delayed.'}el('syncTime').textContent='Update unavailable · Retrying in one minute'}
}
el('search').oninput=el('filter').onchange=roster;
sync();setInterval(sync,60000);setInterval(countdown,15000);
})();
