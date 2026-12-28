(()=>{
 const el=id=>document.getElementById(id);
 if(el('beginLink')){
  el('beginLink').onsubmit=async e=>{
   e.preventDefault();
   const btn=e.target.querySelector('button');
   btn.disabled=true;el('error').textContent='';
   try{
    const r=await fetch('https://bokrrjnfwifpqvftllrk.supabase.co/rest/v1/rpc/nw_register',{method:'POST',headers:{apikey:'sb_publishable_9P5f1MAWkna_KY9SnVc5kw_dVWOhEOt','Content-Type':'application/json'},body:JSON.stringify({rsn:el('character').value.trim()}),signal:AbortSignal.timeout(15000)});
    const data=await r.json();
    if(!r.ok){el('error').textContent=data.code==='P0001'?data.message:'Unable to check the roster. Try again.';return}
    el('matched').textContent=data.name+' · '+data.rank;
    el('privateCode').textContent=data.code.match(/.{4}/g).join('-');
    el('expires').textContent='Valid until '+new Date(data.expires).toLocaleTimeString()+' local time. Keep this page open until you send both messages.';
    e.target.hidden=true;el('proofPanel').hidden=false;
   }catch{el('error').textContent='Could not reach the clan roster. Try again.'}finally{btn.disabled=false}
  };return;
 }
 const list=el('linkList');
 function render(items){
  list.textContent=items.length?'':'No linked accounts yet.';
  for(const item of items){
   const line=add(list,'p',item.name+' · '+(item.rank||'Unranked')+' · '+item.uid+' · '+item.status+' ');
   if(!item.revoked)add(line,'button','Unlink').onclick=async e=>{
    if(!confirm('Unlink '+item.name+' and remove the synced rank?'))return;
    e.target.disabled=true;
    try{render(await rpc('nw_links',{action:'unlink',discord_id:item.uid}))}catch(err){say(err.message);e.target.disabled=false}
   };
  }
 }
 document.querySelector('[data-id=linksPane]').addEventListener('click',async()=>{
  if(!token||busy)return;
  list.textContent='Loading…';
  try{render(await rpc('nw_links'))}catch(err){say(err.message)}
 });
 handle('linkForm','submit',async()=>{
  const rsn=el('senderRS').value.trim(),discord_id=el('senderID').value.trim(),proof=el('senderCode').value.trim();
  if(!confirm('I verified the same code from '+rsn+' in RuneScape and Discord user '+discord_id+'. Link them?'))return;
  render(await rpc('nw_links',{action:'approve',rsn,discord_id,proof}));
  el('linkForm').reset();say('Linked. Check the sync status below.');
 });
 el('logout').addEventListener('click',()=>{el('linkForm').reset();list.replaceChildren()});
})();
