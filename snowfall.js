(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const hero=document.querySelector('#home .motion')?.parentElement;
 const sky=document.createElement('div');
 sky.id='nw-ducks';
 sky.setAttribute('aria-hidden','true');
 sky.style.cssText='position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:4;user-select:none;contain:strict';
 const random=(a,b)=>a+(b-a)*Math.random();
 function fill(){
  const count=Math.max(6,Math.min(32,Math.round(innerWidth*innerHeight/68000)));
  if(sky.childElementCount===count)return;
  sky.replaceChildren();
  for(let i=0;i<count;i++){
   const duck=document.createElement('img');
   duck.src='duck.webp';duck.alt='';duck.draggable=false;
   const depth=Math.random(),size=26+depth*24;
   const x=4+92*(i+Math.random())/count,wind=random(-2,2),sway=random(.6,1.6);
   const duration=1000*random(13,20)/(0.85+depth*.35);
   const alpha=(.5+depth*.43)*(x>30&&x<70 ? .65 : 1);
   duck.style.cssText='position:absolute;top:0;left:'+x+'%;height:'+size+'px;width:auto;pointer-events:none';
   sky.append(duck);
   const facing=i%2?-1:1;
   duck.animate(Array.from({length:25},(_,j)=>{
    const t=j/24,drift=Math.sin(4*Math.PI*t+i);
    return {transform:'translate3d('+(wind*t+sway*drift)+'vw,calc('+t*100+'dvh - '+(1-t)*56+'px),0) rotate('+drift*15+'deg) scaleX('+facing+')',opacity:alpha*Math.min(1,j,24-j)};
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
