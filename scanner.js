(()=>{
 const preview=$('cropGame'),share=$('shareGame'),stop=$('endGame'),auto=$('autoCredit'),box=$('matches');
 const note=s=>$('scanNote').textContent=s;
 let stream,worker,video,frame,region,start,timer,generation=0,model;
 const pending=new Map(),handled=new Set();
 const norm=s=>s.toLowerCase().replace(/[_ -]+/g,' ').trim();
 function finish(message='Scanner off'){
  generation++;clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());worker?.terminate();
  if(video)video.srcObject=null;
  video=stream=worker=frame=region=start=null;preview.width=1;preview.hidden=stop.hidden=true;
  share.disabled=auto.checked=false;box.replaceChildren();pending.clear();handled.clear();lastFetch=0;roster=[];note(message);
 }
 stop.onclick=()=>finish();
 window.addEventListener('pagehide',()=>finish());
 new MutationObserver(()=>{if($('desk').hidden)finish()}).observe($('desk'),{attributes:true,attributeFilter:['hidden']});
 function point(e){
  const r=preview.getBoundingClientRect();
  return [Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*preview.width),Math.round(Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*preview.height)];
 }
 preview.onpointerdown=e=>{preview.setPointerCapture(e.pointerId);start=point(e)};
 preview.onpointermove=e=>{
  if(!start)return;
  const [x,y]=point(e),c=preview.getContext('2d');
  c.drawImage(frame,0,0);c.strokeStyle='#42ffcf';c.lineWidth=4;c.strokeRect(...start,x-start[0],y-start[1]);
 };
 preview.onpointerup=async e=>{
  if(!start)return;
  const [x,y]=point(e),[a,b]=start;start=null;
  region=[Math.min(x,a),Math.min(y,b),Math.abs(a-x),Math.abs(b-y)];
  if(region[2]<100||region[3]<16||region[2]*region[3]>1200000)return note('Drag a rectangle around just the chat lines.');
  preview.hidden=true;preview.width=1;frame=null;note('Loading local text recognition…');
  const id=generation;
  try{
   model??=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='tesseract.min.js';script.onload=resolve;script.onerror=reject;document.head.append(script)});
   await model;if(id!==generation)return;
   const ocr=await Tesseract.createWorker('eng',1,{workerBlobURL:false,workerPath:'worker.min.js',corePath:'tesseract-core-lstm.wasm.js',langPath:new URL('.',location.href).href.replace(/\/$/,''),cacheMethod:'none',errorHandler:()=>{if(id===generation)finish('Recognition stopped. Restart sharing to retry.')}});
   if(id!==generation){ocr.terminate();return}
   worker=ocr;await worker.setParameters({tessedit_pageseg_mode:'6'});
   if(id===generation)scan(id);
  }catch{if(id===generation)finish('Could not load the scanner. Refresh and try again.')}
 };
 share.onclick=async()=>{
  if(!token||stream)return;
  const id=++generation;share.disabled=true;
  try{
   const source=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:4},audio:false});
   if(id!==generation||!token){source.getTracks().forEach(t=>t.stop());return}
   stream=source;stop.hidden=false;
   stream.getVideoTracks()[0].onended=()=>{if(id===generation)finish()};
   video=document.createElement('video');video.muted=true;video.srcObject=stream;await video.play();
   if(id!==generation)return;
   previewSize=[video.videoWidth,video.videoHeight];frame=document.createElement('canvas');preview.width=frame.width=video.videoWidth;preview.height=frame.height=video.videoHeight;
   frame.getContext('2d').drawImage(video,0,0);preview.getContext('2d').drawImage(frame,0,0);
   preview.hidden=false;note('Drag over the clan broadcast area in the preview.');
  }catch{if(id===generation)finish('Sharing cancelled or unavailable. Use a desktop browser with window sharing.')}
 };
 function detect(text){
  const lines=text.split('\n').map(s=>s.trim()).filter(Boolean);
  const seen=new Map();
  for(let i=0;i<lines.length;i++){
   const clean=norm(lines.slice(i,i+4).join(' ').replace(/^(?:\[?(?:\d{1,2}:\d\d(?::\d\d)?|clan(?: chat| system)?|northern warriors)\]?\s*)+/i,'').replace(/[\[\]]/g,''));
   const f=clean.match(/^([a-z0-9 ]{1,12}?) has (?:successfully )?recruited ([a-z0-9 ]{1,12}?) (?:to|into) (?:the |our |your )?clan\b(?:[.!]? there are now (\d{1,3}) members? in the clan\b)?/);
   if(!f||f[1]===f[2])continue;
   seen.set(f[1]+'|'+f[2],{recruit:f[2],recruiter:f[1],count:Number(f[3])});
  }
  return seen;
 }
 function suggest(key,m,r){
  if(handled.has(key))return;
  handled.add(key);
  const row=add(box,'div',r.name+' recruited '+m.name+' ');
  const review=add(row,'button','Review'),dismiss=add(row,'button','Dismiss');
  dismiss.onclick=()=>row.remove();
  review.onclick=async()=>{
   if(busy)return;
   $('reloadRecruit').click();
   for(let i=0;i<200&&busy;i++)await new Promise(resolve=>setTimeout(resolve,100));
   if(!token||!row.isConnected)return;
   $('recruitName').value=m.name;$('recruitName').dispatchEvent(new Event('change'));
   $('recruiterName').value=r.name;$('recruiterName').dispatchEvent(new Event('change'));
   $('creditForm').scrollIntoView({block:'center'});
  };
 }
 let roster=[],lastFetch=0;
 async function scan(id){
  if(id!==generation||!token)return;
  try{
   if(video.videoWidth!==previewSize[0]||video.videoHeight!==previewSize[1])return finish('Window size changed. Choose the chat area again.');
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   canvas.width=region[2]*2;canvas.height=region[3]*2;
   ctx.filter='grayscale(1) contrast(175%) invert(1)';ctx.drawImage(video,...region,0,0,canvas.width,canvas.height);
   const {data}=await worker.recognize(canvas);
   if(id!==generation)return;
   const seen=detect(data.text);
   for(const [key,x] of seen){
    const old=pending.get(key);pending.set(key,{...x,time:Date.now(),hits:!auto.checked?0:(old?.count===x.count?old.hits:0)+1});
   }
   for(const [key,x] of pending)if(Date.now()-x.time>900000||!auto.checked&&handled.has(key))pending.delete(key);
   note('Scanning clan chat · '+new Date().toLocaleTimeString());
   if(pending.size&&Date.now()-lastFetch>15000){
    const result=await rpc('nw_recruitment');if(id!==generation)return;roster=result.members;lastFetch=Date.now();
   }
   for(const [key,x] of pending){
    const m=roster.find(n=>n.active&&norm(n.name)===x.recruit),r=roster.find(n=>n.active&&norm(n.name)===x.recruiter);
    if(!r||!m){note('Checking detected names against the next clan roster…');continue}
    if(m.recruiter||m.complete){pending.delete(key);continue}
    const age=Date.now()-Date.parse(m.joined);
    const exact=x.count===roster.filter(n=>n.active).length;
    if(exact&&auto.checked&&x.hits>=2&&m.revision===0&&age>=0&&age<900000&&!busy&&![...pending.values()].some(y=>y.recruit===x.recruit&&y.recruiter!==x.recruiter)){
     pending.delete(key);
     const result=await rpc('nw_credit_recruit',{recruit:m.name,recruiter:r.name,expected:0});
     if(id!==generation)return;
     roster=result.members;handled.add(key);add(box,'div','Saved · '+r.name+' recruited '+m.name);
    }else if(!exact||!auto.checked||!(age>=0&&age<900000)||m.revision)suggest(key,m,r);
   }
  }catch{if(id===generation)note('Scan or roster check failed. Check saved credits. Retrying…')}
  if(id===generation)timer=setTimeout(()=>scan(id),3000);
 }
 let previewSize=[];
 auto.onchange=()=>{pending.clear();lastFetch=0;handled.clear();box.replaceChildren()};
})();