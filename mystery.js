'use strict';
const $=id=>document.getElementById(id);
const say=text=>$('feedback').textContent=text;
function add(parent,tag,text){
 const el=document.createElement(tag);
 el.textContent=text;
 parent.append(el);
 return el;
}
let token='',rows=[],busy=false;
async function post(path,data){
 const headers={apikey:'sb_publishable_9P5f1MAWkna_KY9SnVc5kw_dVWOhEOt','Content-Type':'application/json'};
 if(token) headers.Authorization='Bearer '+token;
 const response=await fetch('https://bokrrjnfwifpqvftllrk.supabase.co/'+path,{method:'POST',headers,body:JSON.stringify(data),signal:AbortSignal.timeout(18000)});
 if(!response.ok){
  if(token && [401,403].includes(response.status)) lock();
  if(path.includes('nw_mystery_spin') && response.status===400) throw Error('Invalid or revoked code. Check with leadership.');
  if(path.includes('token?')) throw Error('Sign-in failed. Check your email and password.');
  if([401,403].includes(response.status)) throw Error('Sign in with an authorized leadership account.');
  if($('tabs')&&response.status===400){const err=await response.json();throw Error(err.code==='P0001'?err.message:'Check your entries and try again.')}throw Error($('disc')?'Could not confirm the result. Retry with the same code.':'Request failed. Refresh the history before trying again.');
 }
 return response.status===204?null:response.json();
}
function handle(id,event,fn){
 $(id).addEventListener(event,async e=>{
  e.preventDefault();
  if(busy)return;
  busy=true;say('');
  const btn=e.currentTarget.querySelector('button')||e.currentTarget;
  btn.disabled=true;
  try{await fn()}catch(error){say(error.name==='Error'?error.message:$('disc')?'Connection interrupted. Retry with the same code.':'Connection interrupted. Check the history before retrying.')}
  finally{busy=false;btn.disabled=false;if($('tabs')&&token)drawState()}
 });
}
function wheel(){

 const disc=$('disc'),ctx=disc.getContext('2d');
 disc.insertAdjacentHTML('afterend','<div class="gems" aria-hidden="true"><i class="dragon-eye"></i><i style="left:32.316%;top:10.268%;width:4.134%;background-size:2322.222%;background-position:30.750% 6.750%;animation-delay:0.0s"></i><i style="left:67.378%;top:10.268%;width:4.134%;background-size:2322.222%;background-position:68.917% 6.750%;animation-delay:-0.4s"></i><i style="left:89.732%;top:34.306%;width:3.981%;background-size:2411.538%;background-position:93.178% 32.945%;animation-delay:-0.8s"></i><i style="left:89.426%;top:66.689%;width:4.134%;background-size:2322.222%;background-position:92.917% 68.167%;animation-delay:-1.2000000000000002s"></i><i style="left:72.507%;top:85.751%;width:4.134%;background-size:2322.222%;background-position:74.500% 88.917%;animation-delay:-1.6s"></i><i style="left:26.880%;top:86.440%;width:3.981%;background-size:2411.538%;background-position:24.875% 89.601%;animation-delay:-2.0s"></i><i style="left:10.115%;top:64.852%;width:3.828%;background-size:2508.000%;background-position:6.728% 66.113%;animation-delay:-2.4000000000000004s"></i><i style="left:10.191%;top:34.383%;width:3.981%;background-size:2411.538%;background-position:6.739% 33.028%;animation-delay:-2.8000000000000003s"></i></div>');
 ctx.translate(480,480);
 function paint(slot=-1,prize=''){
 ctx.clearRect(-480,-480,960,960);
 const step=Math.PI/4;
 for(let i=0;i<8;i++){
  ctx.save();ctx.rotate(step*i);
  const a=-Math.PI/2-step/2,b=a+step;
  ctx.beginPath();ctx.arc(0,0,365,a,b);ctx.arc(0,0,155,b,a,true);ctx.closePath();
  const g=ctx.createRadialGradient(0,0,155,0,0,365);
  g.addColorStop(0,'#100d23');g.addColorStop(.58,i===slot?'#ac5610':i%2?'#54248b':'#23336f');g.addColorStop(1,'#090a20');
  ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#e2ac5e';ctx.lineWidth=4;ctx.stroke();
  ctx.textAlign='center';ctx.shadowColor='#ebaaff';ctx.shadowBlur=14;
  ctx.font='bold 30px Georgia';ctx.fillStyle='#e9c58c';ctx.fillText('✦',0,-194);
  ctx.font=i===slot?'bold 42px Georgia':'bold 106px Georgia';
  ctx.fillStyle='#fff0c2';ctx.fillText(i===slot?prize:'?',0,i===slot?-252:-231,163);
  ctx.restore();
 }
 }
 paint();
 let angle=0;
 handle('redeem','submit',async()=>{
  $('receipt').hidden=true;paint();
  const code=$('code').value.trim().toUpperCase();
  if(!/^MW-[A-F0-9]{32}$/.test(code))return say('Enter a Mystery Wheel code starting with MW-.');
  const request=reveal=>post('rest/v1/rpc/nw_mystery_spin',{spin_code:code,reveal});
  $('code').readOnly=true;
  try{
   say('Checking your code…');
   const start=await request(false),i=start.slot,began=performance.now();
   const end=angle+1800+(360-i*360/8-angle%360)%360;
   say(start.previous?'Retrieving your prize…':'Spinning…');
   const turn=n=>'rotate('+n+'deg)';
   if(start.wait&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   {
    const lights=disc.parentElement.getAnimations({subtree:true}).filter(a=>a.animationName==='prism');
    const spin=disc.animate([{transform:turn(angle)},{transform:turn(end)}],{duration:start.wait,easing:'cubic-bezier(.12,.58,.14,1)'});
    let frame;
    function shimmer(){
     const t=Math.min(1,spin.currentTime/start.wait);
     for(const light of lights)light.updatePlaybackRate(1+3.4*(1-t)**3);
     frame=requestAnimationFrame(shimmer);
    }
    shimmer();
    try{await spin.finished}finally{
     cancelAnimationFrame(frame);
     for(const light of lights)light.updatePlaybackRate(1);
    }
   }
   if(i>=0){angle=end%360;disc.style.transform=turn(angle)}
   let r;
   if(start.wait)await new Promise(resolve=>setTimeout(resolve,Math.max(0,start.wait-(performance.now()-began))));
   say('Opening your prize…');
   do{
    r=await request(true);
    if(r.wait)await new Promise(resolve=>setTimeout(resolve,r.wait));
   }while(r.wait);
   paint(i,r.prize);
   say('');$('code').value='';
   $('resultType').textContent=start.previous?'Previously recorded prize':'You won';
   $('won').textContent=r.prize;
   $('person').textContent=r.player+' · '+r.ref;
   $('claim').textContent=r.paid?'Delivered in game.':'Save this reference and contact leadership to collect your prize on '+r.player+'.';
   $('receipt').hidden=false;
  }finally{$('code').readOnly=false}
 });
}
const codes=(op='list',value='')=>post('rest/v1/rpc/nw_mystery_codes',{op,value});
function clearSecret(){
 $('secret').value='';$('issued').hidden=true;$('assigned').textContent='';
}
function lock(){
 if($('tabs')&&token)resetPanel();token='';rows=[];clearSecret();$('entries').replaceChildren();$('desk').hidden=true;$('access').hidden=false;
 $('login').reset();$('issue').reset();$('access').append($('feedback'));say('');
}
function render(){
 $('entries').replaceChildren();
 for(const r of rows){
  const state=r.revoked_at?'Revoked':r.paid_at?'Delivered':r.used_at?'Awaiting trade':'Available';
  if($('filter').selectedIndex && $('filter').value!==state)continue;
  const row=add($('entries'),'div','');row.className='entry';
  const who=add(row,'div',r.player);
  add(who,'span',r.ref);add(who,'span',new Date(r.issued).toLocaleString());
  add(add(row,'div',r.prize||'—'),'span',state);
  if(r.revoked_at||r.paid_at||r.used_at&&!r.prize)continue;
  const btn=add(row,'button',r.used_at?'Mark delivered':'Revoke');
  btn.onclick=async()=>{
   if(busy||!confirm((r.used_at?'Confirm delivery of '+r.prize+' to ':'Revoke the unused code for ')+r.player+' ('+r.ref+')?'))return;
   busy=true;
   try{
    await codes(r.used_at?'paid':'revoke',r.ref);
    if($('issued').dataset.ref===String(r.ref))clearSecret();
    await refresh();
   }catch{alert('Could not confirm the change. Refresh the history.')}
   finally{busy=false}
  };
 }
 if(!$('entries').children.length)add($('entries'),'p','No matching codes.');
}
async function refresh(){rows=await codes();render();if($('tabs'))metrics()}
function admin(){
 lock();
 handle('login','submit',async()=>{
  const credentials={email:$('email').value.trim(),password:$('password').value};
  $('password').value='';
  token=(await post('auth/v1/token?grant_type=password',credentials)).access_token;
  try{await refresh();if($('tabs'))await loadPanel()}catch(e){lock();throw e}
  $('access').hidden=true;$('desk').hidden=false;if($('tabs'))$('statusSlot').append($('feedback'));else $('issue').after($('feedback'));
 });
 handle('issue','submit',async()=>{
  const name=$('name').value.trim();
  if(!/^[a-zA-Z0-9 _-]{1,12}$/.test(name))return say('Enter a valid RuneScape name.');
  if(!$('issued').hidden&&!confirm('Replace the displayed code? Copy it first if you still need it.'))return;
  const r=await codes('issue',name);
  $('issued').dataset.ref=r.ref;$('assigned').textContent=r.player+' · '+r.ref;
  $('secret').value=r.code;$('issued').hidden=false;$('name').value='';
  $('filter').selectedIndex=0;await refresh();
 });
 handle('copy','click',async()=>{
  $('secret').select();
  try{await navigator.clipboard.writeText($('secret').value);say('Code copied.')}catch{say('Press Ctrl+C to copy the selected code.')}
 });
 handle('logout','click',async()=>{const request=post('auth/v1/logout?scope=local',{});lock();await request});
 handle('refresh','click',refresh);
 $('filter').onchange=render;
 window.addEventListener('pagehide',lock);
}
if($('disc'))wheel();else admin();
