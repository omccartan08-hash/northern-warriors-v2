(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const hero=document.querySelector('#home .motion')?.parentElement;
 const sky=document.createElement('div');
 sky.id='nw-snow';
 sky.setAttribute('aria-hidden','true');
 sky.style.cssText='position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:4;user-select:none;contain:strict';
 const random=(a,b)=>a+(b-a)*Math.random();
 function fill(){
  const count=Math.max(28,Math.min(130,Math.round(innerWidth*innerHeight/11700)));
  if(sky.childElementCount===count)return;
  sky.replaceChildren();
  for(let i=0;i<count;i++){
   const flake=document.createElement('span'),crystal=i%4===0;
   const depth=Math.random(),size=crystal?10+depth*11:1.4+depth*2.8;
   const x=random(0,100),wind=random(-4,4),sway=random(1,3);
   const duration=1000*random(12,20)/(0.7+depth*.8);
   const alpha=(.32+depth*.55)*(x>30&&x<70 ? .69 : 1);
   flake.style.cssText='position:absolute;top:0;left:'+x+'%;color:#effaff;pointer-events:none;';
   if(crystal){
    flake.textContent='❄︎';
    flake.style.cssText+='font:'+size+'px/1 "DejaVu Sans",sans-serif;text-shadow:0 0 5px #89d8ff99';
   }else flake.style.cssText+='width:'+size+'px;height:'+size+'px;border-radius:100%;background:#e4f7ff;box-shadow:0 0 4px #a0dfff88';
   sky.append(flake);
   const start=random(0,360),spin=random(-140,140);
   flake.animate(Array.from({length:13},(_,j)=>{
    const t=j/12;
    return {transform:'translate3d('+(wind*t+sway*Math.sin(3*Math.PI*t+i))+'vw,calc('+t*100+'dvh - '+(1-t)*28+'px),0) rotate('+(start+t*spin)+'deg)',opacity:alpha*Math.min(1,j,12-j)};
   }),{duration,delay:-Math.random()*duration,iterations:Infinity});
  }
 }
 function sync(){
  if(reduced.matches||hero?.classList.contains('still')){
   sky.remove();sky.replaceChildren();return;
  }
  if(!sky.isConnected)document.body.append(sky);
  fill();
 }
 reduced.addEventListener('change',sync);
 if(hero)new MutationObserver(sync).observe(hero,{attributes:true,attributeFilter:['class']});
 let timer;
 window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(sync,200)});
 sync();
})();
