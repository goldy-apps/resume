/* Per-account template library preferences are device-local, separate from
 * business profiles, finals, attachments and official template definitions. */
(function(root){
'use strict';
function create({owner,local,session,ids}){
 const known=new Set(ids),key=o=>'goldy.resume.template-library.v1:'+o;
 const blank=()=>({hidden:[],deleted:[],used:{},revision:0});
 const valid=o=>typeof o==='string'&&/^(?:uid:|guest:).+/.test(o)&&o===owner();
 const store=o=>o.startsWith('guest:')?session:local;
 function scoped(o){if(!valid(o))throw Error('Account changed');return store(o)}
 function clean(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||!Array.isArray(raw.hidden)||!Array.isArray(raw.deleted)||!raw.used||typeof raw.used!=='object')throw Error('Invalid template library');
  const unique=a=>[...new Set(a.filter(id=>known.has(id)))],deleted=unique(raw.deleted),hidden=unique(raw.hidden).filter(id=>!deleted.includes(id)),used={};
  for(const id of known){const count=raw.used[id];if(Number.isSafeInteger(count)&&count>0)used[id]=count}
  return {hidden,deleted,used,revision:Number.isSafeInteger(raw.revision)&&raw.revision>=0?raw.revision:0}
 }
 function read(o=owner()){const storage=scoped(o),raw=storage.getItem(key(o));return raw===null?blank():clean(JSON.parse(raw))}
 function change(o,id,fn){if(!known.has(id))throw Error('Unknown template');const storage=scoped(o),before=read(o),after=clean(fn(before)||before);after.revision=(before.revision+1)%Number.MAX_SAFE_INTEGER;scoped(o);storage.setItem(key(o),JSON.stringify(after));return after}
 function removed(p,id,legacy=[]){return p.deleted.includes(id)||p.hidden.includes(id)||legacy.includes(id)}
 function order(p,templates,legacy=[]){return templates.filter(t=>!removed(p,t.id,legacy)).map((t,i)=>({t,i})).sort((a,b)=>(p.used[b.t.id]||0)-(p.used[a.t.id]||0)||a.i-b.i).map(x=>x.t)}
 function trash(p,templates,legacy=[]){return templates.filter(t=>!p.deleted.includes(t.id)&&(p.hidden.includes(t.id)||legacy.includes(t.id)))}
 return Object.freeze({key,read,removed,order,trash,
  noteSelected(o,id){return change(o,id,p=>{if(!removed(p,id))p.used[id]=Math.min(Number.MAX_SAFE_INTEGER,(p.used[id]||0)+1)})},
  hide(o,id){return change(o,id,p=>{if(!p.deleted.includes(id)&&!p.hidden.includes(id))p.hidden.push(id)})},
  restore(o,id){return change(o,id,p=>{if(p.deleted.includes(id))throw Error('Template permanently removed');p.hidden=p.hidden.filter(x=>x!==id)})},
  permanentlyRemove(o,id,legacy=[]){return change(o,id,p=>{if(p.deleted.includes(id)||!(p.hidden.includes(id)||legacy.includes(id)))throw Error('Template not in trash');p.hidden=p.hidden.filter(x=>x!==id);p.deleted.push(id);delete p.used[id]})}
 })
}
const api=Object.freeze({create});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ResumeTemplateLibrary=api;
})(typeof window!=='undefined'?window:globalThis);
