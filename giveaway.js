(()=>{
 const get=id=>document.getElementById(id),code=n=>'BINGO'[Math.floor((n-1)/15)]+n;
 let d,offset=0;
 const left=()=>Date.parse(d.reveal)-Date.now()-offset;
 const note=()=>d.ball?code(d.ball)+' · '+d.names[d.ball-1]+' wins $50':d.reveal?'Drawing…':d.names.length+' published entries';
 if(get('bingo')){
  const names=get('bNames');
  let timer;
  function controls(){
   const locked=!d||!!d.reveal;
   names.disabled=locked;
   get('bSave').disabled=locked||!names.value.trim();
   get('bDraw').disabled=locked||!d.names.length||names.value!==d.names.join('\n');
   get('bNext').hidden=!d?.ball;
   get('drawNote').textContent=d?'Round '+d.id+' · '+note():'Loading…';
  }
  function showDraw(data){
   clearTimeout(timer);d=data;names.value=d.names.join('\n');controls();
   if(d.reveal&&!d.ball)timer=setTimeout(loadAdmin,1200);
  }
  async function loadAdmin(){
   if(!token||get('bingo').hidden)return;
   try{showDraw(await rpc('nw_bingo'))}catch{get('drawNote').textContent='Reopen the tab to reload the draw.'}
  }
  document.querySelector('[data-id=bingo]').addEventListener('click',()=>{
   if(busy)return;
   clearTimeout(timer);d=null;controls();loadAdmin();
  });
  names.oninput=controls;
  for(const [id,op,msg] of [['bSave','save','Publish these names and their assigned numbers?'],['bDraw','draw','Lock this list and draw the official $50 winner? This cannot be repeated.'],['bNext','next','Open an empty round? Previous winners stay in history.']]){
   handle(id,'click',async()=>{
    if(!d||!confirm(msg))return;
    const entries=names.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    names.readOnly=true;
    try{showDraw(await rpc('nw_bingo_manage',{op,round_id:d.id,expected:d.rev,entries:op==='save'?entries:null}))}
    finally{names.readOnly=false;setTimeout(controls,0)}
   });
  }
  return;
 }
 const colors=['#86cbff','#f89793','#d3a3ff','#88e2c1','#ffd179'];
 function ball(parent,n){
  const b=document.createElement('b');b.textContent=code(n);b.style.setProperty('--tint',colors[Math.floor((n-1)/15)]);parent.append(b);return b;
 }
 function roster(){
  if(!d)return;
  const q=get('findBall').value.trim().toLowerCase(),box=get('entries');box.replaceChildren();
  d.names.forEach((name,i)=>{
   if(!name.toLowerCase().includes(q)&&!code(i+1).toLowerCase().includes(q))return;
   const row=document.createElement('div');ball(row,i+1);row.append(name);
   if(d.ball===i+1)row.className='winner';
   box.append(row);
  });
  if(!box.childElementCount)box.textContent=d.names.length?'No matching entries.':'Leadership hasn’t published the entry list yet.';
 }
 function render(){
  const rolling=d.reveal&&!d.ball;
  get('roundNo').textContent='Round '+String(d.id).padStart(2,'0')+' · '+(d.ball?'Final':rolling?'Live draw':'$50 prize');
  get('count').textContent='Bingo balls · '+d.names.length;
  get('result').textContent=d.ball?d.names[d.ball-1]:rolling?'Drawing a winner…':d.names.length?'Ready for the draw':'Waiting for entries';
  get('detail').textContent=d.ball?code(d.ball)+' wins $50':rolling?'The balls are spinning':d.names.length+' of 75 balls assigned';
  get('ball').textContent=d.ball?code(d.ball):rolling?'…':'$50';
  const orb=document.querySelector('.orb');orb.classList.toggle('rolling',!!rolling);orb.classList.toggle('won',!!d.ball);
  const ring=get('cage');ring.replaceChildren();
  for(let i=0;i<12;i++){
   const n=d.names.length?1+Math.floor(i*d.names.length/12):1+6*i;
   if(d.names.length&&i>=d.names.length)break;
   const b=ball(ring,d.names.length<12&&d.names.length?i+1:n),a=2*Math.PI*i/Math.min(12,d.names.length||12);
   b.style.left=42.5+39*Math.sin(a)+'%';b.style.top=42.5-39*Math.cos(a)+'%';
  }
  roster();
  const past=get('past');past.replaceChildren();
  for(const w of d.history){
   const row=document.createElement('div');row.className='note';
   const who=document.createElement('strong'),when=document.createElement('em');
   who.textContent='Round '+w.id+' · '+code(w.ball)+' · '+w.winner;
   when.textContent=new Date(w.reveal).toUTCString();row.append(who,when);past.append(row);
  }
  if(!d.history.length)past.textContent='The first winner will appear here.';
 }
 get('findBall').oninput=roster;
 async function sync(){
  try{
   const r=await fetch('https://bokrrjnfwifpqvftllrk.supabase.co/rest/v1/rpc/nw_bingo',{method:'POST',headers:{apikey:'sb_publishable_9P5f1MAWkna_KY9SnVc5kw_dVWOhEOt','Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(8000)});
   if(!r.ok)throw Error();
   const data=await r.json(),changed=!d||data.rev!==d.rev||data.id!==d.id||data.ball!==d.ball;
   d=data;offset=Date.parse(d.now)-Date.now();if(changed)render();
   get('signal').textContent='● Live · Updates automatically';
  }catch{get('signal').textContent='Connection delayed · Retrying…'}
  setTimeout(sync,d?.reveal&&!d.ball?700:3000);
 }
 setInterval(()=>{if(d?.reveal&&!d.ball)get('ball').textContent=Math.max(0,Math.ceil(left()/1000))||'…'},200);
 sync();
})();
