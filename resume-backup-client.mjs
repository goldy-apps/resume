/* Candidate adapter, no default endpoint or automatic transfer. */
export const SCOPE='resume-documents-v1';
const MAX=20*1024*1024,TOTAL=64*1024*1024;
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');
const error=code=>Object.assign(Error(code),{code});
const safeId=x=>typeof x==='string'&&/^[a-z0-9-]{1,80}$/i.test(x);
const pick=(x,keys)=>Object.fromEntries(keys.filter(k=>Object.prototype.hasOwnProperty.call(x||{},k)).map(k=>[k,x[k]]));
function validateRestore(s,files,data){if(!s||typeof s!=='object'||Array.isArray(s)||!Number.isSafeInteger(s.revision)||s.revision<0)throw error('restore_invalid');const out={profile:data.normalize(s.profile),revision:s.revision};for(const k of ['selected','removed','trash','hidden']){if(!Array.isArray(s[k])||s[k].length>256||s[k].some(x=>!safeId(x)))throw error('restore_invalid');out[k]=[...new Set(s[k])]}if(!Array.isArray(s.finals)||s.finals.length>255||!Array.isArray(s.archivedTrash)||s.archivedTrash.length>256)throw error('restore_invalid');const ids=new Set(),expected=new Set(['profile.json']);out.finals=s.finals.map(f=>{if(!safeId(f.id)||!safeId(f.template)||ids.has(f.id)||!Array.isArray(f.attachments))throw error('restore_invalid');ids.add(f.id);const r={...pick(f,['id','template','title','createdAt','updatedAt','finalisedAt','hidden','trashed']),profile:data.normalize(f.profile),attachments:[]};if(typeof r.title!=="string")delete r.title;else r.title=r.title.slice(0,50);for(const a of f.attachments){if(!safeId(a.id)||typeof a.name!=='string'||a.name.length>512||typeof a.type!=='string'||a.type.length>128||!Number.isSafeInteger(a.size)||a.size<0)throw error('restore_invalid');const key='files/'+f.id+'/'+a.id,b=files.get(key);if(expected.has(key)||!(b instanceof Blob)||b.size!==a.size)throw error('restore_file_missing');expected.add(key);r.attachments.push(pick(a,['id','name','type','size']))}const p=f.presentation||{},photo=p.photoId;if(photo){const key='files/'+f.id+'/'+photo;if(!safeId(photo)||expected.has(key)||!(files.get(key) instanceof Blob))throw error('restore_photo_missing');expected.add(key)}r.presentation={color:typeof p.color==='string'&&/^#[a-f0-9]{6}$/i.test(p.color)?p.color:null,hiddenSections:Array.isArray(p.hiddenSections)?p.hiddenSections.filter(x=>['summary','advantages','experience','education','skills','certificates'].includes(x)):[],photoId:photo||null};const titles={};for(const k of ['summary','advantages','experience','education','skills','certificates']){const v=p.titles?.[k];if(typeof v==='string'&&v.trim())titles[k]=v.trim().slice(0,40)}if(Object.keys(titles).length)r.presentation.titles=titles;return r});out.archivedTrash=s.archivedTrash.map(a=>{if(!safeId(a.id)||!Array.isArray(a.templates)||a.templates.some(x=>!safeId(x))||!Number.isFinite(a.ts))throw error('restore_invalid');return {id:a.id,profile:data.normalize(a.profile),templates:a.templates,ts:a.ts}});if(files.size!==expected.size||[...files.keys()].some(k=>!expected.has(k)))throw error('restore_unreferenced_object');return out}
export function createResumeBackup({account,data,attachments,transport,storage,devicePreference=()=>true}){
 let generation=0,controller=new AbortController(),syncBusy=false;const cancel=()=>{generation++;controller.abort();controller=new AbortController()};
 function context(){const a=account();if(!a?.uid||a.emailVerified!==true||data.owner()!=='uid:'+a.uid)throw error('account_required');return {uid:a.uid,owner:'uid:'+a.uid,generation,signal:controller.signal}}
 function guard(c){if(c.generation!==generation||account()?.uid!==c.uid||account()?.emailVerified!==true||data.owner()!==c.owner)throw error('account_changed')}
 async function call(c,op,input){guard(c);const v=await transport(op,input,c.uid,c.signal);guard(c);return v}
 async function collect(c){guard(c);const s=data.read(c.owner),entries=[],objects=new Map();
 async function add(key,blob){guard(c);if(!(blob instanceof Blob)||blob.size>MAX)throw error('backup_file_unavailable');const hash=await sha(blob);guard(c);entries.push({key,hash,size:blob.size});objects.set(key,blob)}
 const meta=pick(s,['profile','selected','removed','trash','hidden','revision','finals','archivedTrash']);meta.profile=data.normalize(meta.profile);if(!Array.isArray(meta.finals)||meta.finals.length>255)throw error('backup_profile_invalid');
 meta.finals=meta.finals.map(f=>({...pick(f,['id','template','title','createdAt','updatedAt','finalisedAt','hidden','trashed','presentation','attachments']),profile:data.normalize(f.profile)}));
 for(const f of meta.finals){if(!safeId(f.id)||!Array.isArray(f.attachments))throw error('backup_profile_invalid');const ids=new Set();for(const a of f.attachments){if(!safeId(a.id)||ids.has(a.id))throw error('backup_attachment_invalid');ids.add(a.id);const b=await attachments.get(c.owner,f.id,a.id);if(!b||b.size!==a.size)throw error('backup_attachment_missing');await add('files/'+f.id+'/'+a.id,b)}const photo=f.presentation?.photoId;if(photo){if(!safeId(photo)||ids.has(photo))throw error('backup_photo_invalid');await add('files/'+f.id+'/'+photo,await attachments.get(c.owner,f.id,photo))}}
 await add('profile.json',new Blob([JSON.stringify(meta)],{type:'application/json'}));if(entries.length>256||entries.reduce((n,e)=>n+e.size,0)>TOTAL)throw error('backup_quota');if(data.read(c.owner).revision!==s.revision)throw error('local_changed');return {entries:entries.sort((a,b)=>a.key.localeCompare(b.key)),objects,localRevision:s.revision}}
 const receiptKey=c=>'goldy.resume.backup.receipt.v1:'+c.uid;
 function loadReceipt(c){try{return JSON.parse(storage.getItem(receiptKey(c))||'null')}catch{return null}}
 async function status(){const c=context();return call(c,'status',{})}
 async function consent(active,explicit){const c=context();if(explicit!==true||typeof active!=='boolean')throw error('explicit_consent_required');if(!active)cancel();const now=context();return call(now,'consent',{scope:SCOPE,active})}
 async function syncImpl(){const c=context();if(!devicePreference(c.uid))throw error('backup_disabled');const st=await call(c,'status',{});if(st.ready!==true||st.consented!==true)throw error('backup_not_ready');const snapshot=await collect(c);if(snapshot.entries.length>24)throw error('backup_quota');const old=loadReceipt(c),remote=await call(c,'head',{});const base=remote.head?.revision||0;
 const same=remote.head&&JSON.stringify(remote.head.entries)===JSON.stringify(snapshot.entries);if(base!==0&&(!old||old.revision!==base)){if(same&&old?.pending?.base===base-1&&old.pending.entries===JSON.stringify(snapshot.entries)){const r=await call(c,'commit',{base:old.pending.base,operation:old.pending.operation,entries:snapshot.entries});if(r.revision!==base||r.replayed!==true)throw error('bad_receipt');storage.setItem(receiptKey(c),JSON.stringify({revision:r.revision,checksum:r.checksum,localRevision:snapshot.localRevision}));return r}throw error('remote_conflict')}if(same)return {revision:base,unchanged:true};const plan=await call(c,'plan',{entries:snapshot.entries});if(plan.revision!==base)throw error('remote_conflict');for(const key of plan.missing){if(!devicePreference(c.uid))throw error('backup_disabled');const e=snapshot.entries.find(x=>x.key===key),b=snapshot.objects.get(key);if(!e||!b)throw error('bad_plan');const r=await call(c,'put',{hash:e.hash,body:b});if(r.hash!==e.hash||r.size!==e.size)throw error('bad_receipt')}
 if(!devicePreference(c.uid)||data.read(c.owner).revision!==snapshot.localRevision)throw error('local_changed');const pending=JSON.stringify(snapshot.entries),operation=old?.pending?.base===base&&old.pending?.entries===pending?old.pending.operation:crypto.randomUUID();storage.setItem(receiptKey(c),JSON.stringify({...old,pending:{base,entries:pending,operation}}));const r=await call(c,'commit',{base,operation,entries:snapshot.entries});if(r.revision!==base+1||typeof r.checksum!=='string')throw error('bad_receipt');storage.setItem(receiptKey(c),JSON.stringify({revision:r.revision,checksum:r.checksum,localRevision:snapshot.localRevision}));return r}
 async function sync(){if(syncBusy)throw error('sync_busy');syncBusy=true;try{return await syncImpl()}finally{syncBusy=false}}
 async function stageRestore(revision){const c=context(),remote=await call(c,'head',{});if(!remote.head||remote.head.revision!==revision)throw error('revision_unavailable');const files=new Map();for(const e of remote.head.entries){const b=await call(c,'get',{revision,key:e.key});if(!(b instanceof Blob)||b.size!==e.size||await sha(b)!==e.hash)throw error('object_corrupt');guard(c);files.set(e.key,b)}const profile=JSON.parse(await files.get('profile.json').text());guard(c);return {owner:c.owner,revision,profile,files,localRevision:data.read(c.owner).revision}; /* Staging never writes to local profile or attachments. */}
 async function applyRestore(staged,{explicit=false,portable=false}={}){const c=context();if(!explicit||staged?.owner!==c.owner||!data.isPristine(c.owner))throw error('restore_requires_pristine_account');if(!staged||!(staged.files instanceof Map))throw error('restore_invalid');const raw=staged.files.get('profile.json');if(!(raw instanceof Blob))throw error('restore_invalid');const source=JSON.parse(await raw.text());guard(c);const meta=validateRestore(source,staged.files,data);for(const [key,blob] of staged.files){if(key==='profile.json')continue;guard(c);const [,fid,aid]=key.split('/');const existing=await attachments.get(c.owner,fid,aid);guard(c);if(existing){if(existing.size!==blob.size||await sha(existing)!==await sha(blob))throw error('restore_file_conflict')}else {const f=meta.finals.find(x=>x.id===fid),a=f?.attachments.find(x=>x.id===aid);const content=a?new File([blob],a.name,{type:a.type}):new Blob([blob],{type:'image/jpeg'});await attachments.add(c.owner,fid,aid,content)}guard(c)}if(!data.isPristine(c.owner))throw error('local_changed');guard(c);if(!portable&&!devicePreference(c.uid))throw error("backup_disabled");data.restorePristine(meta,c.owner,{localOnly:portable});if(!portable&&Number.isSafeInteger(staged.revision)){try{storage.setItem(receiptKey(c),JSON.stringify({revision:staged.revision,localRevision:data.read(c.owner).revision}))}catch{/* Local restore has already completed; a later sync must reconcile conservatively. */}}return {restored:true,owner:c.owner,files:staged.files.size-1};}
 async function reconcile(){
  if(syncBusy)throw error('sync_busy');
  syncBusy=true;
  try{
   const c=context(),check=()=>{guard(c);if(!devicePreference(c.uid))throw error('backup_disabled')};
   check();const st=await call(c,'status',{});check();
   if(st.ready!==true||st.consented!==true)throw error('backup_not_ready');
   const {head}=await call(c,'head',{});check();
   if(!head){if(data.isPristine(c.owner))return {empty:true};return await syncImpl()}
   const old=loadReceipt(c);
   if(!data.isPristine(c.owner)&&old?.revision===head.revision)return await syncImpl();
   const staged=await stageRestore(head.revision);check();
   if(data.isPristine(c.owner)){
    await applyRestore(staged,{explicit:true});check();return {revision:head.revision,restored:true}
   }
   const remote=validateRestore(staged.profile,staged.files,data),local=data.read(c.owner);
   const before=JSON.stringify(local),merged=structuredClone(local);
   const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
   const same=(a,b)=>canonical(a)===canonical(b);
   const has=p=>Object.entries(p).some(([k,v])=>k!=='language'&&(Array.isArray(v)?v.length:v));
   const stable=async obj=>'copy-'+await sha(new Blob([canonical(obj)]));
   const tasks=[];
   for(const f of remote.finals){
    const files=[...staged.files].filter(([key])=>key.startsWith('files/'+f.id+'/'));
    const prior=merged.finals.find(x=>x.id===f.id);
    let id=f.id;
    if(prior){
     const hashes=[];let equal=true;
     for(const [key,blob] of files){
      const digest=await sha(blob);hashes.push(digest);
      const existing=await attachments.get(c.owner,id,key.split('/')[2]);check();
      if(!existing||await sha(existing)!==digest)equal=false
     }
     const normalizeFinal=x=>({...x,hidden:!!x.hidden,trashed:!!x.trashed,presentation:{color:null,hiddenSections:[],photoId:null,...x.presentation}});
     if(equal&&same(normalizeFinal(prior),normalizeFinal(f)))continue;
     id=await stable([f,hashes]);
     if(merged.finals.some(x=>x.id===id))continue;
    }
    merged.finals.push({...f,id});
    for(const [key,blob] of files)tasks.push({id,aid:key.split('/')[2],blob})
   }
   if(has(remote.profile)&&!same(remote.profile,local.profile)){
    if(!has(local.profile))merged.profile=remote.profile;
    else{
     const id=await stable(remote.profile);
     if(!merged.finals.some(f=>f.id===id||same(f.profile,remote.profile)))merged.finals.push({id,profile:remote.profile,title:remote.profile.language==='en'?'Cloud draft':'云端草稿',createdAt:Date.now(),template:'gold',attachments:[]})
    }
   }
   for(const a of remote.archivedTrash){
    if(merged.archivedTrash.some(b=>same(a,b)))continue;
    const id=merged.archivedTrash.some(b=>a.id===b.id)?await stable(a):a.id;
    if(!merged.archivedTrash.some(b=>b.id===id))merged.archivedTrash.push({...a,id})
   }
   for(const k of ['selected','hidden','removed','trash'])merged[k]=[...new Set([...merged[k],...remote[k]])];
   if(merged.finals.length>255||merged.archivedTrash.length>256)throw error('backup_quota');
   for(const {id,aid,blob} of tasks){
    check();const prior=await attachments.get(c.owner,id,aid);check();
    if(prior){if(await sha(prior)!==await sha(blob))throw error('restore_file_conflict')}
    else await attachments.add(c.owner,id,aid,blob)
   }
   check();
   if(JSON.stringify(data.read(c.owner))!==before)throw error('local_changed');
   if(!same(merged,local))data.mutate(s=>Object.assign(s,merged),c.owner);
   check();
   storage.setItem(receiptKey(c),JSON.stringify({revision:head.revision,localRevision:data.read(c.owner).revision,merged:true}));
   return await syncImpl()
  }finally{syncBusy=false}
 }
 return {status,consent,sync,reconcile,stageRestore,applyRestore,collect:()=>collect(context()),cancel};
}
/* Real transport wiring, feature off until deployment-approved exact origin. */
export function createTransport({origin='',account,fetcher=fetch}){let url;try{url=new URL(origin);if(url.protocol!=='https:'||url.origin!==origin)throw Error()}catch{url=null}return async(op,input,uid,signal)=>{if(!url)throw error('backup_unavailable');const u=account();if(u?.uid!==uid||!u.emailVerified)throw error('account_changed');const token=await u.getIdToken();if(account()?.uid!==uid||!account()?.emailVerified)throw error('account_changed');const isPut=op==='put',target=new URL('/resume/backup/'+op,url);let wire;if(isPut){target.searchParams.set('sha256',input.hash);wire=await input.body.arrayBuffer();if(wire.byteLength!==input.body.size||signal?.aborted||account()?.uid!==uid||!account()?.emailVerified)throw error('account_changed')}else wire=JSON.stringify(input);const ctrl=new AbortController(),abort=()=>ctrl.abort();if(signal?.aborted)throw error('account_changed');signal?.addEventListener('abort',abort,{once:true});const timeout=setTimeout(abort,60000);let response;try{response=await fetcher(target,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':isPut?'application/octet-stream':'application/json'},body:wire,cache:'no-store',credentials:'omit',redirect:'error',signal:ctrl.signal});if(signal?.aborted)throw error('account_changed');if(!response.ok){let code='backup_failed';try{code=(await response.json()).code||code}catch{}throw error(code)}if(op==='get')return await response.blob();return await response.json()}catch(e){if(e?.code)throw e;throw error(signal?.aborted?'account_changed':'backup_unavailable')}finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort)}}}
