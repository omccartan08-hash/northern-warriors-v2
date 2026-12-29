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
function draw(){
 const m=queue.find(x=>!seen.has(x.id))
 el('queue').textContent=m?'[Discord] '+m.name+': '+m.body:'Waiting for a tagged message…'
 el('next').disabled=!m
 el('next').onclick=()=>{seen.add(m.id);draw()}
}
function clear(){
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
 }catch{if(key)statusLine('Connection interrupted. Retrying…')}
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
