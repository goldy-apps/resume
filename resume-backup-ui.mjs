import {createResumeBackup,createTransport} from './resume-backup-client.mjs?v=20261227-0835';
import {portableExport,portableImport} from './resume-backup-portable.mjs?v=20261227-0835';
const L=(z,e)=>document.documentElement.lang.startsWith('en')?e:z;
const account=()=>window.GoldyAccount?.diagnostics?.().ready===true?window.GoldyAccount.state():null;
const owner=()=>{const a=account();return a?.emailVerified&&window.ResumeData?.owner?.()==='uid:'+a.uid?a.uid:null};
// Check service availability and account authorization before transferring any documents.
const origin='https://goldy-resume-backup.442599013.workers.dev',scope='resume-documents-v1';
const key=u=>'goldy.resume.backup.opt-in.v1:'+u;
const preference=u=>{try{return JSON.parse(localStorage.getItem('goldy.profile.v1.resume.'+u)||'{}').official!==false}catch{return false}};
const holdKey=u=>'goldy.resume.backup.recovery-hold.v1:'+u;const paused=new Set();const opted=u=>{if(paused.has(u))return false;try{return localStorage.getItem(holdKey(u))!=='1'&&localStorage.getItem(key(u))===scope}catch{return false}};
const saveOpt=(u,on)=>{if(owner()!==u)throw Error('Account changed');if(!on)paused.add(u);try{if(on){localStorage.setItem(key(u),scope);localStorage.removeItem(holdKey(u));paused.delete(u)}else localStorage.setItem(key(u),'paused');return true}catch{return false}};
let client=null,seenOwner=null,mounted=null,state=null,timer=null,autoBusy=false,pendingAuto=false;
const getClient=()=>client??=createResumeBackup({account,data:window.ResumeData,attachments:window.ResumeAttachments,storage:localStorage,devicePreference:preference,transport:createTransport({origin,account})});
const element=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
function updateStatus(u,v){if(owner()===u){state={uid:u,...v};document.querySelectorAll('[data-cloud-indicator]').forEach(x=>x.textContent=window.GoldyResumeBackupUI?.officialStatus()||'');window.dispatchEvent(new Event('goldy:resume-backup-status'))}}
function cancel(){clearTimeout(timer);timer=null;client?.cancel();mounted?.remove();mounted=null;state=null;seenOwner=null}
let retries=0;
function allowed(u){try{return !!u&&owner()===u&&preference(u)&&!paused.has(u)&&localStorage.getItem(holdKey(u))!=='1'&&localStorage.getItem(key(u))!=='paused'}catch{return false}}
function accountChanged(){const u=owner();if(u!==seenOwner){cancel();seenOwner=u;retries=0}if(allowed(u))schedule()}
function schedule(delay=900){
 const u=owner();if(!allowed(u))return;
 if(autoBusy){pendingAuto=true;updateStatus(u,{pending:true});return}
 clearTimeout(timer);
 updateStatus(u,{pending:true});
 if(navigator.onLine===false)return;
 timer=setTimeout(async()=>{
  timer=null;if(!allowed(u))return;
  if(autoBusy){pendingAuto=true;return}
  autoBusy=true;
  let backoff=0;
  try{
   const c=getClient();
   if(!opted(u)){
    const s=await c.status();
    if(!allowed(u))return;
    if(!s.ready)throw Error('unavailable');
    if(s.consented!==true){updateStatus(u,{needsConsent:true});return}
    if(!saveOpt(u,true))throw Error('device')
   }
   const r=await c.reconcile();
   if(!allowed(u))return;
   retries=0;updateStatus(u,r.empty?{empty:true}:{ready:true,revision:r.revision,confirmed:!pendingAuto,pending:pendingAuto});
  }catch(e){
   if(allowed(u)){updateStatus(u,{ready:false,error:e.code||'unconfirmed'});if(!/quota|conflict|corrupt|missing|invalid|disabled/.test(e.code||''))backoff=Math.min(300000,5000*2**Math.min(6,retries++))}
  }finally{
   autoBusy=false;const more=pendingAuto;pendingAuto=false;
   if(more)schedule();else if(backoff&&allowed(u))schedule(backoff)
  }
 },typeof delay==='number'?delay:900)
}
window.addEventListener('storage',e=>{const u=owner();if(u&&e.key==='goldy.resume.profile.v1:uid:'+u)schedule()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')accountChanged();else if(timer&&!autoBusy)schedule(0)});
window.addEventListener('goldy:account-state',accountChanged);window.addEventListener('goldy:account-settled',accountChanged);window.addEventListener('goldy:resume-change',e=>{if(e.detail?.localOnly!==true)schedule()});window.addEventListener('goldy:resume-recovery-hold',()=>{clearTimeout(timer);pendingAuto=false;client?.cancel();state=null});window.addEventListener('online',schedule);window.addEventListener('pageshow',accountChanged);window.addEventListener('pagehide',()=>{clearTimeout(timer);timer=null;pendingAuto=false;client?.cancel();seenOwner=null});
window.addEventListener('storage',e=>{const u=owner();if(u&&(e.key===key(u)||e.key===holdKey(u)||e.key==='goldy.profile.v1.resume.'+u)&&(!opted(u)||!preference(u))){clearTimeout(timer);client?.cancel();state=null}});
document.addEventListener('change',e=>{if(!e.target?.matches?.('.gp-switch')||!['Goldy 官方云端','Goldy cloud'].includes(e.target.getAttribute('aria-label')))return;const u0=owner();setTimeout(()=>{const u=owner();if(!u||u!==u0)return;if(!preference(u)){clearTimeout(timer);pendingAuto=false;client?.cancel();state=null}else if(allowed(u))schedule()},0)},true);
function message(e){switch(e?.code){case 'restore_requires_pristine_account':return L('本机已有记录，不覆盖；请先导出并处理冲突。','Local records exist; no overwrite. Export and resolve conflict first.');case 'remote_conflict':return L('发现云端不同版本，未覆盖。','Different cloud version found; nothing overwritten.');case 'backup_unavailable':case 'backup_not_ready':case 'pilot_unavailable':return L('官方云端暂未开放或无法确认，本机原资料保留；没有确认云端备份。','Official cloud unavailable or not confirmed. Local originals kept; no confirmed cloud backup.');case 'consent_required':return L('官方备份授权未确认，请核对并授权。','Official backup consent not confirmed. Check and authorise.');case 'backup_quota':case 'quota_exceeded':case 'version_limit':case 'daily_quota':return L('超出试点限额，已停止本次云备份；本机原资料保留。','Pilot limit reached. Cloud backup stopped; local originals kept.');case 'sync_busy':return L('同一账号已有备份正在核对。','Backup for this account is already in progress.');default:return L('操作未完成，原资料保留。','Operation not completed; originals kept.')}}
function mount(host,mode='sync'){const u=owner(),c=getClient();if(seenOwner===null&&u)seenOwner=u;mounted?.remove();const box=element('section');box.className='memory-inline-setting';mounted=box;host.append(box);const title=element('h3',L('简历备份与恢复','Resume backup & restore')),status=element('p');status.setAttribute('role','status');box.append(title,status);
 const disclosure=element('p',L('官方备份仅包括简历正文、定稿、归档、头像及已添加的证书和附件。您明确同意并启用后，当前账号在本业务页修改时会增量备份；关闭偏好或撤销授权停止新备份。不会上传Gem对话、录音、密钥或其他APP数据。Goldy官方备份使用独立私有 Cloudflare R2 免费额度试点；后台免费余量未确认或超限时暂停，不自动升级收费方案。独立个人云盘自动备份尚未接通；可手动导出ZIP。','Official backup includes resume text, finals, archives, portrait and attached certificates/files. After you explicitly enable it, changes for this account on the business page are backed up incrementally; disabling the preference or revoking consent stops new backups. Gem chats, recordings, keys and other apps are excluded. Goldy official backup uses private Cloudflare R2 in a free-allowance pilot. If free headroom is unconfirmed or limits are reached, it pauses without upgrading to a paid plan. Independent personal-cloud automatic backup is not connected; manual ZIP export remains available.'));box.append(disclosure);
 const indicator=element('p',window.GoldyResumeBackupUI.officialStatus());indicator.dataset.cloudIndicator='';box.append(indicator);
 const active=()=>mounted===box&&box.isConnected&&owner()===u;const tell=s=>{if(active())status.textContent=s};const controls=element('div');box.append(controls);
 const button=(label,fn,parent=box)=>{const b=element('button',label);b.type='button';b.addEventListener('click',async()=>{b.disabled=true;try{await fn()}catch(e){tell(message(e))}finally{if(active())b.disabled=false}});parent.append(b);return b};
 const verified=r=>{updateStatus(u,{ready:true,consented:true,revision:r.revision,confirmed:true});tell(L('官方云端版本已确认：','Official cloud revision confirmed: ')+r.revision)};
 const revoke=async()=>{const savedLocally=saveOpt(u,false);clearTimeout(timer);pendingAuto=false;c.cancel();updateStatus(u,{ready:false,confirmed:false});try{const r=await c.consent(false,true);if(r.consented!==false)throw Error('not confirmed');tell(L('授权已撤销；本机及已有云副本未删除。','Consent revoked; local and existing cloud copies kept.'))}catch{tell(savedLocally?L('本机自动备份已暂停；服务端撤销未确认，原资料保留。','Local automatic backup paused; server revocation unconfirmed. Originals kept.'):L('本次会话已暂停，但本机偏好写入和服务端撤销未确认；请关闭备份偏好。','This session paused, but local preference persistence and server revocation are unconfirmed. Turn off backup preference.'))}controls.replaceChildren()};
 const preview=(staged,portable)=>{if(!active())return;const info=element('p',L('备份包含简历：','Backup contains resumes: ')+staged.profile.finals.length+' · '+L('文件：','Files: ')+(staged.files.size-1));controls.append(info);button(L('恢复到当前空白设备（不覆盖任何已有数据）','Restore to current empty device (no existing data overwritten)'),async()=>{const r=await c.applyRestore(staged,{explicit:true,portable});if(r.restored)tell(L('已恢复并保存在本机。','Restored and saved locally.'))},controls)};
 const check=async()=>{if(!u){tell(L('登录已验证Goldy Account后可管理备份。','Sign in to a verified Goldy Account.'));return}controls.replaceChildren();let s;try{s=await c.status()}catch(e){updateStatus(u,{ready:false,confirmed:false});tell(message(e));return}if(!active())return;if(s.ready!==true){tell(L('官方服务暂未开放；本机继续保存。','Official service unavailable; local saving continues.'));return}updateStatus(u,{ready:true,consented:s.consented===true,revision:s.revision,confirmed:s.consented===true&&s.revision>0});
 if(s.consented!==true){tell(L('官方服务可用，尚未授权；未上传资料。','Official service available, not authorised; nothing uploaded.'));button(L('同意上述范围并启用官方备份','Agree and enable official backup'),async()=>{if(!preference(u))throw Object.assign(Error('disabled'),{code:'backup_disabled'});const r=await c.consent(true,true);if(r.consented!==true)throw Error('consent unconfirmed');if(!saveOpt(u,true))throw Error('local preference unavailable');{const result=await c.reconcile();if(result.empty)tell(L("已启用，暂无内容。","Enabled. No documents yet."));else verified(result)};},controls)}
 else{tell(L('官方授权已核对；等待实际备份或恢复操作。','Official consent verified; awaiting backup or restore.'));button(L('同步并启用后续官方备份','Sync and enable subsequent official backups'),async()=>{if(!preference(u))throw Error('backup disabled');if(!saveOpt(u,true))throw Error('local preference unavailable');{const result=await c.reconcile();if(result.empty)tell(L("已启用，暂无内容。","Enabled. No documents yet."));else verified(result)}},controls);if(s.revision>0)button(L('预览最新官方备份','Preview latest official backup'),async()=>preview(await c.stageRestore(s.revision),false),controls)}
 button(L('撤销官方备份授权','Revoke official backup consent'),revoke,controls)};
 tell(u?L('授权后自动备份和恢复。可在此核对官方云端状态。','Backup and recovery run automatically after authorization.'):L('登录已验证Goldy Account后可管理备份。','Sign in to a verified Goldy Account.'));
 if(u){button(L('核对官方备份服务','Check official backup service'),check);if(opted(u))button(L('暂停并撤销官方备份','Pause and revoke official backup'),revoke);button(L('导出简历及附件 ZIP（手动保存）','Export resume and attachments ZIP (manual save)'),async()=>{const snap=await c.collect(),zip=await portableExport(snap,window.ResumeZip);if(!active())return;window.ResumeExport.save(zip,'Goldy-Resume-Backup.zip');tell(L('ZIP已交给浏览器，您可自行保存。','ZIP handed to browser; save it where you choose.'))});const picker=element('input');picker.type='file';picker.accept='.zip,application/zip';picker.hidden=true;box.append(picker);button(L('选择本地备份ZIP','Choose local backup ZIP'),()=>picker.click());picker.onchange=async()=>{try{const f=picker.files?.[0],o=window.ResumeData.owner();if(f&&o){const staged=await portableImport(f);if(owner()!==u||o!==window.ResumeData.owner()||!active())return;controls.replaceChildren();preview({...staged,owner:o},true)}}catch{tell(L('备份文件无效，未恢复。','Invalid backup file; nothing restored.'))}finally{picker.value=''}}}
 return box}
async function exportLocal(expected){if(!expected||owner()!==expected||!window.ResumeZip||!window.ResumeExport?.save)throw Error('Account changed or backup unavailable');const c=getClient();const snap=await c.collect();if(owner()!==expected)throw Error('Account changed');const zip=await portableExport(snap,window.ResumeZip);if(owner()!==expected)throw Error('Account changed');window.ResumeExport.save(zip,'Goldy-Resume-Backup.zip')}
window.GoldyResumeBackupUI=Object.freeze({mount,cancel,exportLocal,officialStatus:()=>{const u=owner();if(u&&!allowed(u))return L('仅本机 · 官方备份已暂停','Local only · backup paused');if(state?.uid===u&&state.needsConsent)return L('仅本机 · 在我的 → 备份中授权','Local only · authorize in Me → Backup');if(state?.uid===u&&state.pending)return L('正在核对官方云端','Checking cloud');if(state?.uid===u&&state.empty)return L('云端暂无简历','No cloud documents');if(state?.uid===u&&state.confirmed)return L('已核对官方版本 ','Confirmed revision ')+state.revision;if(state?.uid===u&&state.ready===false)return /quota|missing|invalid|conflict|corrupt/.test(state.error||'')?L('云端未同步 · 请核对容量及附件','Not synced · check quota and files'):L('云端未确认 · 请保留本机数据','Cloud unconfirmed · keep local data');return L('官方备份待授权及核对','Official backup pending authorisation and verification')}});
// A new installation may inherit an existing server-confirmed account authorization.
accountChanged();
