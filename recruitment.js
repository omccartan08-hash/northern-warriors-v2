(()=>{
const el=id=>document.getElementById(id);
let members=[];
function add(parent,tag,text=''){
 const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
}
function note(id,label,value){
 const row=add(el(id),'div');row.className='note';add(row,'b',label);add(row,'span',value);
}
function render(){
 const query=el('search').value.trim().toLowerCase().replaceAll('_',' '),box=el('records');
 box.replaceChildren();
 for(const m of members){
  if(![true,m.recruiter,!m.recruiter&&!m.complete,!m.joined,m.complete||m.recruiter][el('filter').selectedIndex]||!(m.name+' '+(m.recruiter||'')).toLowerCase().replaceAll('_',' ').includes(query))continue;
  const row=add(box,'div');row.className='member';
  const name=add(row,'b',m.name);if(!m.active)add(name,'em','Former member');
  add(row,'span',m.recruiter||(m.complete?'Complete':'Pending')).className=m.recruiter||m.complete?'capped':'pending';
  add(row,'span',m.joined?m.joined.slice(0,10):'Original roster');
 }
 if(!box.children.length)add(box,'p','No matching records.');
}
async function load(){
 try{
 const r=await fetch('https://bokrrjnfwifpqvftllrk.supabase.co/rest/v1/rpc/nw_recruitment',{method:'POST',headers:{apikey:'sb_publishable_9P5f1MAWkna_KY9SnVc5kw_dVWOhEOt','Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error();
 const data=await r.json();members=data.members;
 const totals=new Map();
 for(const m of members)if(m.recruiter)totals.set(m.recruiter,(totals.get(m.recruiter)||0)+1);
 el('syncTime').textContent=(Date.now()-Date.parse(data.checked)>180000?'Delayed · ':'')+'Roster checked '+data.checked.slice(0,16).replace('T',' ')+' UTC';
 el('leaders').replaceChildren();el('counts').replaceChildren();
 let rank=0,last=0;
 [...totals].sort(([a,n],[b,m])=>m-n||a.localeCompare(b)).forEach(([name,n],i)=>{
  if(n!==last)rank=i+1;
  last=n;note('leaders','#'+rank+'  '+name,n);
 });
 if(!totals.size)add(el('leaders'),'p','The first confirmed recruiter will appear here.');
 note('counts','Current members',members.filter(m=>m.active).length);
 note('counts','New names since tracking began',members.filter(m=>m.joined).length);
 note('counts','Completed records',members.filter(m=>m.complete||m.recruiter).length);
 note('counts','Confirmed credits',members.filter(m=>m.recruiter).length);
 note('counts','Pending credit',members.filter(m=>!m.recruiter&&!m.complete).length);
 render();
 }catch{el('syncTime').textContent='Refresh delayed · Retrying in one minute'}
}
el('search').oninput=el('filter').onchange=render;
load();setInterval(load,60000);
})();
