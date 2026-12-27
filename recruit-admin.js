(()=>{
const member=$('recruitName'),by=$('recruiterName'),save=$('creditSave');
let list=[];
const selected=()=>list.find(m=>m.name===member.value);
function changed(){
 const m=selected();
 save.disabled=!m||by.value===(m.recruiter||'');
 save.textContent=by.value?'Save recruiter':'Clear credit';
}
function choose(){
 const m=selected();
 by.replaceChildren(new Option(m?.complete?'Complete · no credit':'Pending · no credit',''));
 for(const r of [...list].sort((a,b)=>a.name.localeCompare(b.name)))if(r.name!==member.value)by.add(new Option(r.name+(r.active?'':' (former)'),r.name));
 by.value=m?.recruiter||'';
 $('currentRecruiter').textContent=m?'Current recruiter · '+(m.recruiter||(m.complete?'Complete':'Pending')):'';
 changed();
}
function populate(data,name){
 list=data.members;
 member.replaceChildren(new Option('Select a clanmate',''));
 for(const r of list)member.add(new Option(r.name+' · '+(r.recruiter||(r.complete?'Complete':'Pending')),r.name));
 member.value=name||'';choose();
 $('recStatus').textContent=list.filter(r=>!r.recruiter&&!r.complete).length+' pending · '+list.length+' records';
}
async function refreshList(){
 const auth=token;
 if(!auth)return;
 $('recStatus').textContent='Loading roster…';
 const data=await rpc('nw_recruitment');
 if(token===auth)populate(data,member.value);
}
member.onchange=choose;by.onchange=changed;
document.querySelector('[data-id=recruit]').addEventListener('click',()=>{
 if(!busy)refreshList().catch(()=>{$('recStatus').textContent='Unable to load the roster. Try Refresh roster.'});
});
handle('reloadRecruit','click',refreshList);
$('creditForm').onsubmit=async e=>{
 e.preventDefault();
 const m=selected(),recruiter=by.value||null;
 if(!token||busy||!m||save.disabled||!confirm(recruiter?'Credit '+recruiter+' for recruiting '+m.name+'?':'Clear the recruitment credit for '+m.name+'?'))return;
 busy=true;$('creditForm').inert=true;
 try{
  const data=await rpc('nw_credit_recruit',{recruit:m.name,recruiter,expected:m.revision});
  if(token){populate(data,m.name);say('Recruitment credit updated.')}
 }catch(err){say(err.message)}
 finally{busy=false;$('creditForm').inert=false}
};
})();
