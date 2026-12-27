for(const [form,field,op] of [['capCheck','capName','confirm'],['resetWeek','capTime','reset']]){
 handle(form,'submit',async()=>{
  if(dirtyDraw)return say('Save your draw edits first.');
  const val=$(field).value.trim()+(op==='reset'?':00Z':'');
  if(!confirm(op==='reset'?'Apply weekly reset starting '+val+'? Check existing tickets after saving.':'Confirm a cap for '+val+' and check their wheel entry?'))return;
  await rpc('nw_activity_admin',{op,val});
  setBase(await wheelAction('read'));metrics();$(form).reset();say('Citadel tracking updated.');
 });
}
