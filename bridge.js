'use strict'
const el=id=>document.getElementById(id),statusLine=s=>el('status').textContent=s
const params=new URLSearchParams(location.hash.slice(1))
history.replaceState(null,'',location.pathname)
let key=sessionStorage.bridge||'',queue=[],seen=new Set()
async function rpc(op,credential=key){
 const response=await fetch('https://bokrrjnfwifpqvftllrk.supabase.co/rest/v1/rpc/nw_bridge',{method:'POST',headers:{apikey:'sb_publishable_9P5f1MAWkna_KY9SnVc5kw_dVWOhEOt','Content-Type':'application/json'},body:JSON.stringify({op,credential}),signal:AbortSignal.timeout(12000)})
 if(!response.ok)throw Error()
 return response.json()
}
el('login').onclick=()=>{
 sessionStorage.bridgeState=crypto.randomUUID()
 location.assign('https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:'1587128734383874130',redirect_uri:'https://northernwarriors.net/overlay.html',response_type:'token',scope:'identify',state:sessionStorage.bridgeState}))
}
let panel=null
function closePanel(){
 if(panel&&!panel.closed)panel.close()
 panel=null
 el('tip').textContent=''
}
window.addEventListener('pagehide',closePanel)
function paint(){
 if(!panel||panel.closed)return
 const doc=panel.document,find=id=>doc.getElementById(id)
 if(!find('bodyText'))return
 find('player').textContent=el('name').textContent
 find('bodyText').textContent=el('queue').textContent
 find('skip').disabled=find('copy').disabled=el('next').disabled
 find('info').textContent=el('status').textContent.includes('interrupted')?'Reconnecting…':queue.filter(x=>!seen.has(x.id)).length+' queued  ·  #send-to-game'
}
el('float').onclick=async()=>{
 if(panel&&!panel.closed){panel.focus();return}
 const pip=!!window.documentPictureInPicture
 try{
  panel=pip?await window.documentPictureInPicture.requestWindow({width:400,height:245}):window.open('','_blank','popup,width=400,height=245')
  if(!panel)throw Error()
  if(!key){closePanel();return}
  const doc=panel.document
  doc.title='Northern Warriors · Clan chat'
  const css=doc.createElement('style')
  css.textContent='*{box-sizing:border-box}body{margin:0;background:linear-gradient(125deg,#172942,#080e19);color:#f4f7ff;font:14px/1.45 system-ui;padding:16px;border-top:3px solid #d5a55b;min-height:100vh}header{color:#edc37a;font:bold 18px Georgia}small{color:#9edadd;font-size:12px}p{font-size:16px;overflow-wrap:anywhere;margin:12px 0;user-select:text}button{background:#e8bc75;color:#101824;padding:8px 15px;font-weight:bold;border:0;border-radius:6px;cursor:pointer;margin-right:8px}button+button{background:#263d59;color:white}button:disabled{opacity:.55}button:hover{filter:brightness(1.15)}'
  doc.head.append(css)
  doc.body.innerHTML='<header>⚔ Northern Warriors</header><small id="player"></small> · <small id="info"></small><p id="bodyText"></p><button id="copy">Copy</button><button id="skip">Next / Skip</button>'
  doc.getElementById('skip').onclick=()=>el('next').click()
  doc.getElementById('copy').onclick=async()=>{
   const info=doc.getElementById('info')
   try{await doc.defaultView.navigator.clipboard.writeText(doc.getElementById('bodyText').textContent);info.textContent='Copied'}
   catch{info.textContent='Select the text to copy manually'}
  }
  const current=panel
  panel.addEventListener('pagehide',()=>{if(panel===current){panel=null;el('tip').textContent=''}})
  el('tip').textContent=pip?'Overlay open. Keep this tab open.':'Regular pop-out open. This browser may not keep it on top.'
  paint()
 }catch{closePanel();el('tip').textContent='Allow pop-ups and try again, or use the queue below.'}
}
function draw(){
 const m=queue.find(x=>!seen.has(x.id))
 el('queue').textContent=m?'[Discord] '+m.name+': '+m.body:'Waiting for a tagged message…'
 el('next').disabled=!m
 el('next').onclick=()=>{seen.add(m.id);draw()}
 paint()
}
function clear(){
 closePanel()
 key='';delete sessionStorage.bridge
 el('connected').hidden=el('logout').hidden=true;el('login').hidden=false
 el('code').textContent='';queue=[];draw()
}
function reject(error){
 clear();statusLine(error==='register'?'No approved name found. Complete registration below, then sign in again.':'Please sign in again.')
}
async function refresh(){
 if(!key)return
 const current=key
 try{
 const data=await rpc('feed')
 if(key!==current)return
 if(data.error==='offline')throw Error()
 if(data.error)return reject(data.error)
 el('login').hidden=true;el('connected').hidden=el('logout').hidden=false
 el('name').textContent=data.name;statusLine('Verified · Discord connected')
 queue=data.items;draw()
 }catch{if(key){statusLine('Connection interrupted. Retrying…');queue=[];draw()}}
}
el('logout').onclick=()=>{rpc('logout').catch(()=>{});clear();statusLine('Signed out.')}
el('pair').onclick=async()=>{
 try{const data=await rpc('pair');if(!key)return;if(data.error)return reject(data.error)
 el('code').textContent=data.key;setTimeout(()=>{if(el('code').textContent===data.key)el('code').textContent=''},120000)
 }catch{statusLine('Unable to pair. Try again.')}
}
async function start(){
 if(params.has('access_token')){
 if(!sessionStorage.bridgeState||params.get('state')!==sessionStorage.bridgeState)return reject('login')
 delete sessionStorage.bridgeState
 statusLine('Checking your clan registration…')
 const data=await rpc('login',params.get('access_token'));params.delete('access_token')
 if(data.error)return reject(data.error)
 sessionStorage.bridge=key=data.key
 }
 await refresh();setInterval(refresh,8000)
}
start().catch(()=>statusLine('Could not complete sign-in. Please retry.'))
