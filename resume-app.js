(()=>{'use strict';
const D=ResumeData,T=ResumeTemplates,A=ResumeAttachments,E=ResumeExport,P=ResumePresentation;
const I=ResumeI18n,L=I.text,C=I.category;
const outerScreen=document.querySelector('#resume-screen'),dialog=document.querySelector('#resume-dialog'),status=document.querySelector('#resume-status');let screen=outerScreen;
let view=GoldyResumeViewRuntime.route(location.href);document.body.dataset.view=view;const $=s=>document.querySelector(s);const el=(tag,cls,txt)=>{let n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};const button=(txt,fn,cls)=>{const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b};
let category='模板',current=0,categoryScroll=0,finalId=null,lastOwner=null,toastTimer,working=false,meMounted=false;const Lib=ResumeTemplateLibrary.create({owner:D.owner,local:localStorage,session:sessionStorage,ids:T.styles.map(t=>t.id)});let library=null,gridColumns=3,gridDensity=3;const photoCache=new Map();const panes={templates:el('section','resume-cache-pane'),final:el('section','resume-cache-pane'),me:el('section','resume-cache-pane')},panelKeys={};let navigation=null,myMountedOwner=null;const tone=id=>T.get(id).descriptor.signature?T.get(id).color:TEMPLATE_COLOR;const TEMPLATE_COLOR='#A17A38',pendingPane=el('section','resume-cache-pane');pendingPane.hidden=true;outerScreen.append(pendingPane);for(const [k,p] of Object.entries(panes)){p.dataset.cachedView=k;p.hidden=true;outerScreen.append(p)}
function toast(s,undo){status.replaceChildren(document.createTextNode(s));if(undo)status.append(button(L('撤销','Undo'),()=>{undo();status.replaceChildren()},'resume-status-action'));clearTimeout(toastTimer);toastTimer=setTimeout(()=>status.replaceChildren(),undo?5500:3500)}
function safe(fn){return async(...x)=>{if(working)return;working=true;try{await fn(...x)}catch(e){console.error(e);toast(L("操作未完成：","Action could not be completed: ")+(e?.message||L("请重试","Please try again")))}finally{working=false}}}
function mutate(fn){try{D.mutate(fn);return true}catch(e){toast(L("保存未完成，请确认账号或存储空间。","Could not save. Check your account or storage space."));return false}}
function modal(title){dialog.replaceChildren(el('h2','',title));if(!dialog.open)dialog.showModal();return dialog}
function actions(...buttons){const row=el('div','dialog-actions');row.append(...buttons,button(L("关闭","Close"),()=>dialog.close()));dialog.append(row)}
function empty(message,action,label){const n=el('section','empty-resume');n.append(el('p','',message));if(action)n.append(button(label,action));screen.append(n)}
function card(label,key,on){const C=window.GoldyHomeCards;const b=C?C.set(C.create(),{id:key,label,selected:category===key,open:on}):button(label,on);b.setAttribute('aria-current',String(category===key));return b}
function categoryBar(){const bar=el('div','resume-categories'),fixed=el('div','resume-fixed'),scroll=el('div','resume-scroll');for(const key of ['模板','全部','商务','简约','高端','创意','时尚','学生','经典','管理']){const b=card(key==='模板'?L('选模板','Select'):key==='全部'?L('查看','View'):C(key),key,()=>{category=key;current=0;render()});(key==='模板'||key==='全部'?fixed:scroll).append(b)}const trash=button('',()=>{category='模板垃圾箱';current=0;render({force:true})},'resume-template-trash');trash.setAttribute('aria-label',L('模板垃圾箱','Template trash'));trash.title=L('模板垃圾箱','Template trash');trash.setAttribute('aria-current',String(category==='模板垃圾箱'));trash.append(svg('trash'));fixed.append(trash);bar.append(fixed,scroll);screen.append(bar);scroll.scrollLeft=categoryScroll;scroll.addEventListener('scroll',()=>categoryScroll=scroll.scrollLeft,{passive:true})}
// UI controls and draft document headings follow the current language; existing final documents stay unchanged.
const draft=p=>({...p,language:I.lang()});
const active=(s,id)=>s.selected.includes(id)&&!s.removed.includes(id)&&!s.trash.includes(id)&&!Lib.removed(library,id,s.hidden);
function templateName(t){const index=T.styles.filter(x=>x.category===t.category).findIndex(x=>x.id===t.id)+1;return C(t.category)+' '+index}
function libraryOp(owner,fn){if(owner!==D.owner())return false;try{library=fn();render({force:true});return true}catch{toast(L('模板设置未保存，请重试。','Template settings not saved. Try again.'));return false}}
function toggle(s,id,owner){if(owner!==D.owner()||Lib.removed(library,id,s.hidden))return;if(s.trash.includes(id)){toast(L("请先到管理中恢复该次生成的简历。","Restore this generated resume in Manage first."));return}const select=!active(s,id);if(mutate(a=>{if(owner!==D.owner())throw Error('Account changed');if(!select)a.selected=a.selected.filter(x=>x!==id);else{if(!a.selected.includes(id))a.selected.push(id);a.removed=a.removed.filter(x=>x!==id)}})&&select&&owner===D.owner())libraryOp(owner,()=>Lib.noteSelected(owner,id))}
function requestHide(id,owner){if(owner!==D.owner()||!library||Lib.removed(library,id,D.read(owner).hidden))return;modal(L('移除模板','Remove template'));dialog.append(el('p','',templateName(T.get(id))+' · '+L('移入模板垃圾箱，可恢复；已生成的简历不受影响。','Move to template trash; existing resumes are unaffected. You can restore it.')));actions(button(L('移入垃圾箱','Move to trash'),()=>{if(owner!==D.owner())return;dialog.close();libraryOp(owner,()=>Lib.hide(owner,id))}))}
function restoreTemplate(id,owner){if(owner!==D.owner()||!library||library.deleted.includes(id))return;const previous=D.read(owner);if(previous.hidden.includes(id)&&!mutate(a=>{a.hidden=a.hidden.filter(x=>x!==id)}))return;libraryOp(owner,()=>Lib.restore(owner,id))}
function deleteTemplate(id,owner){if(owner!==D.owner()||!Lib.trash(library,T.styles,D.read(owner).hidden).some(t=>t.id===id))return;modal(L('永久删除模板','Permanently remove template'));dialog.append(el('p','',templateName(T.get(id))+' · '+L('将无法从当前账号的模板垃圾箱恢复。已生成的简历及附件、其他账号和官方模板不受影响。','This cannot be restored from your template trash. Existing resumes and attachments, other accounts and official templates are unaffected.')));actions(button(L('确认永久删除','Confirm permanent removal'),()=>{if(owner!==D.owner())return;dialog.close();libraryOp(owner,()=>Lib.permanentlyRemove(owner,id,D.read(owner).hidden))}))}
let gridOffset=0;
// Multi-touch adjusts only the template grid, not the page or an A4 document.
// Normal vertical scrolling is native; movement, second pointer and pinch
// cancel long-press and suppress the synthetic tap after a gesture.
function bindTemplateGestures(g,owner){
 let pressed=null,timer=0,suppress=0,blockedClick=false,pinch=null,multi=false;
 const stop=()=>{clearTimeout(timer);timer=0;pressed=null};
 const quiet=()=>{blockedClick=true;suppress=performance.now()+450};
 const dist=ts=>Math.hypot(ts[0].clientX-ts[1].clientX,ts[0].clientY-ts[1].clientY);
 const zoom=(density,y)=>{gridDensity=Math.max(1,Math.min(5,density));const columns=Math.round(gridDensity);if(columns===gridColumns)return;const box=g.getBoundingClientRect(),anchor=[...g.children].find(n=>{const r=n.getBoundingClientRect();return r.top<=y&&r.bottom>=y});const offset=anchor?anchor.getBoundingClientRect().top-y:0;gridColumns=columns;g.style.setProperty('--resume-template-columns',columns);if(anchor)g.scrollTop+=anchor.getBoundingClientRect().top-y-offset;gridOffset=g.scrollTop};
 g.addEventListener('pointerdown',e=>{const card=e.target.closest('.template-card');if(!card||e.button!==0||!e.isPrimary){stop();quiet();return}if(multi)return;blockedClick=false;suppress=0;stop();pressed={id:e.pointerId,x:e.clientX,y:e.clientY,card};timer=setTimeout(()=>{if(!pressed||pressed.card!==card||!card.isConnected||owner!==D.owner())return;stop();quiet();requestHide(card.dataset.templateId,owner)},570)});
 g.addEventListener('pointermove',e=>{if(pressed&&e.pointerId===pressed.id&&Math.hypot(e.clientX-pressed.x,e.clientY-pressed.y)>10){stop();quiet()}});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])g.addEventListener(type,e=>{if(pressed&&e.pointerId===pressed.id)stop();if(type!=='pointerup')quiet()});
 g.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')stop()});
 g.addEventListener('contextmenu',e=>{if(e.target.closest('.template-card'))e.preventDefault()});
 g.addEventListener('click',e=>{if(e.detail!==0&&(blockedClick||performance.now()<suppress)){blockedClick=false;e.preventDefault();e.stopImmediatePropagation()}},true);
 g.addEventListener('touchstart',e=>{if(e.touches.length>=2){stop();quiet();multi=true;pinch=e.touches.length===2?{distance:dist(e.touches),density:gridDensity,y:(e.touches[0].clientY+e.touches[1].clientY)/2}:null}},{passive:true});
 g.addEventListener('touchmove',e=>{if(!multi)return;stop();quiet();if(e.touches.length!==2||!pinch)return;if(e.cancelable)e.preventDefault();const ratio=dist(e.touches)/Math.max(pinch.distance,1),density=pinch.density/Math.max(.2,ratio);zoom(density,pinch.y)},{passive:false});
 const end=e=>{if(multi){quiet();stop()}if(e.touches.length<2)pinch=null;if(!e.touches.length)multi=false};
 for(const type of ['touchend','touchcancel'])g.addEventListener(type,end,{passive:true});
}
function grid(s){const owner=D.owner(),g=el('div','resume-grid resume-library-grid');g.style.setProperty('--resume-template-columns',gridColumns);
 const count=T.styles.filter(t=>active(s,t.id)).length,guide=el('div','selection-guide'),note=el('span','',count?L('已选 '+count+' 款',count+' selected'):L('勾选喜欢的模板，可多选','Select one or more designs'));
 note.setAttribute('aria-live','polite');guide.append(note);
 if(count)guide.append(button(L('查看已选简历 →','View selected →'),()=>{gridOffset=g.scrollTop;category='全部';current=0;render({force:true})}));screen.append(guide);
 for(const t of Lib.order(library,T.styles,s.hidden)){const b=button('',()=>{if(owner!==D.owner())return;gridOffset=g.scrollTop;toggle(D.read(owner),t.id,owner)},'template-card');b.dataset.templateId=t.id;b.setAttribute('aria-label',C(t.category)+L("模板 "," template ")+(T.styles.indexOf(t)+1));b.setAttribute('aria-pressed',String(active(s,t.id)));b.append(T.pages(draft(s.profile),t.id,true,{color:tone(t.id)})[0],el('span','checkmark','✓'));g.append(b)}
 screen.append(g);g.scrollTop=gridOffset;bindTemplateGestures(g,owner)
}
function management(s,onlyTrash=false){
 const owner=D.owner(),pane=el('div','management resume-template-management');
 function preview(id,profile){const thumb=el('div','resume-management-preview');const first=T.pages(draft(profile),id,true,{color:tone(id)})[0],small=el('canvas');small.width=160;small.height=226;small.setAttribute('role','img');small.setAttribute('aria-label',templateName(T.get(id)));small.getContext('2d').drawImage(first,0,0,160,226);thumb.append(small);return thumb}
 function group(title,ids,content){pane.append(el('h3','',title));if(!ids.length)pane.append(el('p','',L("暂无","None")));for(const id of ids)content(id)}
 function row(id,profile,label,buttons){const r=el('article','resume-template-management-row');r.dataset.templateId=id;const controls=el('div','resume-template-management-controls');controls.append(el('span','',label),...buttons);r.append(preview(id,profile),controls);pane.append(r)}
 const guarded=fn=>()=>{if(owner===D.owner())mutate(fn)};
 if(!onlyTrash){
 group(L("待选简历","Hidden resumes"),s.removed,id=>row(id,s.profile,templateName(T.get(id)),[button(L("恢复显示","Show again"),guarded(a=>{a.removed=a.removed.filter(x=>x!==id);if(!a.selected.includes(id))a.selected.push(id)}))]));
 group(L("垃圾箱 · 本次生成","Trash · Current generation"),s.trash,id=>row(id,s.profile,templateName(T.get(id)),[button(L("恢复","Restore"),guarded(a=>{a.trash=a.trash.filter(x=>x!==id);if(!a.selected.includes(id))a.selected.push(id)}))]));
 group(L("模板管理","Manage templates"),Lib.order(library,T.styles,s.hidden).map(t=>t.id),id=>row(id,s.profile,templateName(T.get(id)),[button(L("移除模板","Hide template"),()=>requestHide(id,owner))]));
 }
 group(L("模板垃圾箱 · 已移除的模板","Template trash · Removed templates"),Lib.trash(library,T.styles,s.hidden).map(t=>t.id),id=>row(id,s.profile,templateName(T.get(id)),[button(L("恢复模板","Restore template"),()=>restoreTemplate(id,owner)),button(L("永久删除","Permanently remove"),()=>deleteTemplate(id,owner))]));
 if(!onlyTrash&&s.archivedTrash?.length){pane.append(el('h3','',L("垃圾箱 · 历次生成","Trash · Previous generations")));for(const item of s.archivedTrash)for(const id of item.templates){row(id,item.profile,(item.profile.name||L("未命名","Untitled"))+' · '+templateName(T.get(id))+' · '+new Date(item.ts).toLocaleDateString(I.lang()),[button(L("恢复为定稿","Restore as final"),guarded(a=>{const row=a.archivedTrash.find(x=>x.id===item.id);if(!row||!row.templates.includes(id))return;a.finals.push({id:crypto.randomUUID(),template:id,profile:D.normalize(row.profile),createdAt:Date.now(),attachments:[]});row.templates=row.templates.filter(x=>x!==id);a.archivedTrash=a.archivedTrash.filter(x=>x.templates.length)}))])}}
 pane.append(el('p','',L("新增模板由后台管理。移除模板仅影响当前账号，不删除模板母版。","New templates are managed by the administrator. Hiding a template affects only this account, not the original template.")));screen.append(pane)
}
// PDF handoff needs a valid user activation. Reuse the exact prepared File
// for native sharing and a real persistent download link; do not fall back
// to a private fragment URL when system sharing fails or is cancelled.
function resumeName(profile,f){
 const clean=x=>String(x||'').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').trim().slice(0,90);
 const custom=clean(f?.title),name=clean(profile?.name);
 if(custom&&!/^(简历|未命名简历|Resume)(\.pdf)?$/i.test(custom))return custom.replace(/\.(?:pdf|docx)$/i,'')||L('简历','Resume');
 if(!name||/^(你的姓名|姓名|请输入姓名|your name|未命名|待填写|待补充|简历|未命名简历|resume)$/i.test(name))return L('简历','Resume');
 return L(name+'的简历',name+"'s Resume")
}
function pdfActions(blob,name,owner){
 const file=new File([blob],name.replace(/[\/\\:*?"<>|\x00-\x1f]/g,'_'),{type:'application/pdf'}),url=URL.createObjectURL(file);
 const download=el('a','resume-file-download',L('下载 PDF','Download PDF'));download.href=url;download.download=file.name;
 let released=false,observer=null;const release=()=>{if(released)return;released=true;observer?.disconnect();dialog.removeEventListener('close',release);setTimeout(()=>URL.revokeObjectURL(url),60000)};
 dialog.addEventListener('close',release,{once:true});observer=new MutationObserver(()=>{if(!download.isConnected||!dialog.open)release()});observer.observe(dialog,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 download.addEventListener('click',e=>{if(owner!==D.owner()){e.preventDefault();dialog.close();return}toast(L('PDF 已交给浏览器下载。','PDF handed to your browser for download.'))});
 let supported=false;try{supported=typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})}catch{}
 let sharing=false;const shareNative=async()=>{if(sharing)return;if(owner!==D.owner()){dialog.close();return}sharing=true;try{await navigator.share({files:[file]});if(download.isConnected&&dialog.open)dialog.close()}catch(e){if(e?.name==='AbortError'){if(download.isConnected&&dialog.open)dialog.close()}else toast(L('系统分享未完成，请下载 PDF 后分享。','File sharing did not finish. Download the PDF and share it instead.'))}finally{sharing=false}};
 const native=button(L('系统分享 PDF','Share PDF via device'),shareNative);
 return {buttons:[download,...(supported?[native]:[])],download,supported,shareNative};
}
function pickDownload(profile,id,f=null){if(!T.has(profile)){toast(L("请先在 Gem填写资料。","Add your details in Gem first."));return}modal(L("下载简历","Download resume"));const attachmentBox=el('p','',f?.attachments.length?L("PDF 将合并 PDF、PNG、JPEG 证书页；其他文件作为 PDF 内嵌附件。Word 将附加图片、保留其他附件名称，可另存原件。","PDF combines PDF, PNG and JPEG certificate pages and embeds other files. Word includes images and lists other attachments; originals can be saved separately."):L("选择文件格式。","Choose a file format."));dialog.append(attachmentBox);const run=(fmt,bundle=false)=>safe(async()=>{const owner=D.owner();const files=[];if(f)for(const meta of f.attachments){const file=await A.get(owner,f.id,meta.id);if(!file)throw Error(L("附件原件缺失：","Missing attachment: ")+meta.name);files.push(new File([file],meta.name,{type:meta.type}))}const opt=f?await P.finalOptions(f,owner,()=>owner===D.owner()):{color:tone(id)};const blob=await E[fmt](profile,id,files,opt);if(owner!==D.owner())throw Error(L("账号已切换","Account changed"));if(!dialog.open||!attachmentBox.isConnected)return;const name=resumeName(profile,profile.name?null:f)+'.'+(fmt==='pdf'?'pdf':'docx');if(fmt==='pdf'){modal(L('PDF 已准备好','PDF is ready'));dialog.append(el('p','',L('下载 PDF，或使用系统分享保存到文件。','Download PDF, or use device sharing to save the file.')));const output=pdfActions(blob,name,owner);actions(...output.buttons);if(navigator.userActivation?.isActive===true)output.download.click();return}if(bundle){const zip=await ResumeZip.bundle(blob,name,files);if(owner!==D.owner())throw Error(L("账号已切换","Account changed"));if(!dialog.open||!attachmentBox.isConnected)return;E.save(zip,name.replace(/\.[^.]+$/,'')+L("-含全部附件.zip","-with-attachments.zip"))}else E.save(blob,name);dialog.close();toast(L("文件生成成功，已交给浏览器下载。","File generated and handed to your browser for download."))});actions(button('PDF',run('pdf')),button('Word',run('word')),...(f?.attachments.length?[button(L("Word＋全部附件 ZIP","Word + all attachments ZIP"),run('word',true))]:[]))}
const readyPDF=new WeakMap();
function share(trigger,profile,id,f=null,override=''){return safe(async()=>{
 const owner=D.owner();
 if(!owner||!T.has(profile))return toast(L('请先确认账号和简历资料','Check your account and resume'));
 const label=trigger.querySelector('span'),set=t=>{label.textContent=t;trigger.setAttribute('aria-label',t)};
 const snapshot=()=>JSON.stringify([owner,D.read().revision,id,profile,f,f?null:tone(id)]);
 const sourceSlide=trigger.closest(".resume-cache-pane")?.querySelector(".resume-slider"),origin=current;
 const key=snapshot(),saved=readyPDF.get(trigger);
 const valid=()=> (!sourceSlide||origin===current)&&trigger.isConnected&&!trigger.closest('[hidden]')&&owner===D.owner()&&key===snapshot();
 const retry=saved&&saved.key===key&&Date.now()<saved.expiry;
 const base=override||resumeName(profile,null);
 if(!retry&&!override&&/^(简历|Resume)$/.test(base)){
  const bar=trigger.parentElement;
  if(bar.querySelector('form'))return;
  const form=el('form'),input=el('input');
  input.placeholder=L('这份简历缺少姓名，请填写文件署名','Missing name for this file');
  input.maxLength=48;input.setAttribute('aria-label',input.placeholder);
  form.style.cssText='position:absolute;bottom:100%;left:0;right:0;background:Canvas;color:CanvasText;display:flex;padding:10px;gap:8px';
  input.style.cssText='flex:1;min-width:0;font-size:16px';
  const next=button(L('继续','Continue'),null);next.type='submit';
  form.append(input,next,button(L('取消','Cancel'),()=>form.remove()));
  form.onsubmit=e=>{e.preventDefault();if(!valid()){form.remove();return}
   const name=resumeName({name:input.value});if(/^(简历|Resume)$/.test(name)){input.focus();return}
   form.remove();share(trigger,profile,id,f,name)};
  bar.style.setProperty('overflow','visible','important');bar.append(form);input.focus();return
 }
 readyPDF.delete(trigger);
 set(L('准备中','Preparing'));
 let pending=false;
 try{
  let file=retry?saved.file:null;
  if(!file){
   const opt=f?await P.finalOptions(f,owner,()=>owner===D.owner()):{color:tone(id)};
   const blob=await E.pdf(profile,id,[],opt);
   file=new File([blob],base+'.pdf',{type:'application/pdf'})
  }
  if(!valid())return;
  const payload={files:[file]};
  if(!navigator.share||(navigator.canShare&&!navigator.canShare(payload))){
   E.save(file,file.name);toast(L('此设备不支持直接分享文件，已转为下载 PDF','File sharing unavailable. Downloading PDF.'));return
  }
  try{
   if(navigator.userActivation?.isActive===false&&!retry)throw {name:'NotAllowedError'};
   await navigator.share(payload)
  }catch(e){
   if(e?.name==='AbortError'||!valid())return;
   if(e?.name!=='NotAllowedError'||retry)return toast(L('分享未完成，请用下载按钮保存 PDF','Use Download to save the PDF'));
   pending=true;
   const entry={file,key,expiry:Date.now()+60000};readyPDF.set(trigger,entry);
   set(L('点此发送','Send PDF'));toast(L('PDF 已生成，请再点一次发送','PDF ready. Tap again to send.'));
   setTimeout(()=>{if(readyPDF.get(trigger)===entry){readyPDF.delete(trigger);set(L('分享','Share'))}},60000)
  }
 }finally{if(!pending)set(L('分享','Share'))}
})()}
function finalize(profile,id){if(!T.has(profile)){toast(L("先在 Gem输入资料再定稿。","Enter your details in Gem before finalising."));return}if(mutate(s=>s.finals.push({id:crypto.randomUUID(),template:id,profile:D.normalize(profile),createdAt:Date.now(),attachments:[],presentation:{color:tone(id),hiddenSections:[],photoId:null}})))navigation?.navigate('final')}
const paths={preview:'<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',finalize:'<path d="M6 12l4 4 9-9M5 3h14v18H5z"/>',share:'<path d="M12 15V3m-4 4 4-4 4 4M8 10H5v11h14V10h-3"/>',hide:'<path d="M5 12h14"/>',trash:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',attachment:'<path d="m8 12 6-6a4 4 0 0 1 6 6l-9 9a6 6 0 0 1-8-8l9-9a2 2 0 0 1 3 3l-9 9a1 1 0 0 0 2 2l8-8"/>',edit:'<path d="m4 16 12-12 4 4-12 12H4zM14 6l4 4"/>',photo:'<rect x="3" y="6" width="18" height="15" rx="2"/><circle cx="12" cy="13" r="3"/><path d="M8 6l2-3h4l2 3"/>'};
function svg(k){const n=document.createElementNS('http://www.w3.org/2000/svg','svg');n.setAttribute('viewBox','0 0 24 24');n.setAttribute('aria-hidden','true');n.setAttribute('fill','none');n.setAttribute('stroke','currentColor');n.setAttribute('stroke-width','1.7');n.setAttribute('stroke-linecap','round');n.setAttribute('stroke-linejoin','round');n.innerHTML=paths[k]||'';return n}
function toolbar(items){const bar=el('div','resume-actions');bar.style.setProperty('--actions-count',items.length);bar.setAttribute('role','group');bar.setAttribute('aria-label',L('简历操作','Resume actions'));for(const [id,label,fn] of items){const b=button('',fn);b.dataset.resumeAction=id;b.title=label;b.setAttribute('aria-label',label);b.append(svg(id),el('span','',label));bar.append(b)}screen.append(bar);return bar}
function bindSlides(slides,count,number){
 let start;
 const go=index=>{
  if(index<0||index>=count||!slides.clientWidth)return;
  slides.parentElement?.querySelector(".resume-actions form")?.remove();current=index;slides.scrollLeft=index*slides.clientWidth;number()
 };
 const listen=(name,fn)=>slides.addEventListener(name,fn,{passive:true});
 const zoom=()=>window.visualViewport?.scale>1.01;
 slides.style.setProperty('touch-action','pan-y pinch-zoom','important');
 listen('touchstart',e=>{
  const t=e.touches[0];start=e.touches.length===1&&!zoom()?{x:t.clientX,y:t.clientY,i:current}:null
 });
 listen('touchmove',e=>{if(e.touches.length!==1||zoom())start=null});
 listen('touchcancel',()=>start=null);
 listen('touchend',e=>{
  const a=start;start=null;
  if(!a||e.touches.length||zoom()||!e.changedTouches.length)return;
  const t=e.changedTouches[0],dx=t.clientX-a.x,dy=t.clientY-a.y;
  if(Math.abs(dx)>=36&&Math.abs(dx)>Math.abs(dy)*1.35)go(a.i+(dx<0?1:-1))
 });
 return go
}
function slider(s){const ids=Lib.order(library,T.styles,s.hidden).filter(t=>active(s,t.id)&&(category==='全部'||t.category===category)).map(t=>t.id);if(!ids.length){empty(L("还没有勾选显示的简历。","No resumes selected for display."),()=>{category='模板';render()},L("选择模板","Choose templates"));return}current=Math.min(current,ids.length-1);const slides=el('div','resume-slider');for(const id of ids){const sl=el('article','resume-slide');sl.append(...T.pages(draft(s.profile),id,true,{color:tone(id),textLayer:true}).map(T.vector));slides.append(sl)}screen.append(slides);slides.scrollLeft=current*slides.clientWidth;const tip=el('div','preview-guide'),indicator=el('b'),back=button(L('‹ 继续选','‹ Select'),()=>{category='模板';render()});
 tip.append(back,indicator,el('span','',ids.length>1?L('左右换模板 · 上下看内容','Swipe ↔ · Scroll ↕'):L('上下看内容','Scroll ↕')));screen.append(tip);
 function number(){indicator.textContent=L('第 '+(current+1)+' / '+ids.length+' 款',(current+1)+' / '+ids.length)}
 const go=bindSlides(slides,ids.length,number);
 if(ids.length>1){
 const pager=el('div');indicator.replaceWith(pager);
 pager.style.cssText='display:flex;align-items:center;white-space:nowrap';
 const arrow=(sign,delta,title)=>{const b=button(sign,()=>go(current+delta));b.setAttribute('aria-label',title);b.style.cssText='min-width:28px;padding:0;font-size:20px';return b};
 pager.append(arrow('‹',-1,L('上一款','Previous')),indicator,arrow('›',1,L('下一款','Next')));
 tip.lastElementChild.textContent=L('左右滑动','Swipe')
 }
 number();slides.addEventListener('scroll',()=>{if(!slides.clientWidth)return;current=Math.min(ids.length-1,Math.max(0,Math.round(slides.scrollLeft/slides.clientWidth)));number()},{passive:true});
  toolbar([['download',L('下载','Download'),()=>pickDownload(draft(D.read().profile),ids[current])],['finalize',L('定稿','Finalise'),()=>finalize(draft(D.read().profile),ids[current])],['share',L('分享','Share'),e=>share(e.currentTarget,draft(D.read().profile),ids[current])],['hide',L('移除','Hide'),()=>mutate(a=>{const id=ids[current];if(!a.removed.includes(id))a.removed.push(id)})],['trash',L('删除','Delete'),()=>mutate(a=>{const id=ids[current];if(!a.trash.includes(id))a.trash.push(id);a.removed=a.removed.filter(x=>x!==id)})]])}
const labels={name:['姓名','Name'],role:['目标职位','Target role'],contact:['联系方式','Contact details'],age:['年龄','Age'],educationLevel:['学历','Education level'],yearsExperience:['工作年限','Years of experience'],location:['期望地点','Location'],targetSalary:['期望薪资','Desired salary'],availability:['到岗时间','Availability'],summary:['个人简介','Summary'],advantages:['个人优势','Strengths'],experience:['工作经历','Work experience'],education:['教育背景','Education'],skills:['职业专业技能','Professional skills'],certificates:['资格证书','Certificates']};
const labelFor=k=>L(...(labels[k]||[k,k]));const basicKeys=['name','role','contact','age','educationLevel','yearsExperience','location','targetSalary','availability'];
function currentFinal(id,owner=D.owner()){if(!owner||owner!==D.owner())return null;return D.read(owner).finals.find(q=>q.id===id)||null}
function editSection(f,key){const owner=D.owner();modal(key==='basic'?L('编辑基本信息','Edit basic information'):L('编辑','Edit')+' · '+labelFor(key));const controls={};let titleInput=null;
 if(P.keys.includes(key)){
 const label=el('label','',L('栏目标题','Section heading'));titleInput=el('input');titleInput.maxLength=40;
 const defaultLabel=T.sectionEntries(f.profile).find(e=>e.key===key)?.label||labelFor(key);
 titleInput.placeholder=defaultLabel;titleInput.value=f.presentation?.titles?.[key]||defaultLabel;
 label.append(titleInput);dialog.append(label)
 }
 const arrays=new Set(['advantages','experience','education','skills','certificates']);const fields=key==='basic'?basicKeys:[key];for(const k of fields){const value=f.profile[k],row=el('label','',labelFor(k)),input=el(arrays.has(k)||k==='summary'?'textarea':'input');if(arrays.has(k))input.rows=7;else if(k==='summary')input.rows=6;input.value=Array.isArray(value)?value.join('\n'):value||'';row.append(input);dialog.append(row);controls[k]=input}if(key==='basic'){const row=el('label','',L('简历标题语言','Resume headings language')),select=el('select');for(const [k,t] of [['zh','简体中文'],['en','English']]){const option=el('option','',t);option.value=k;option.selected=f.profile.language===k;select.append(option)}row.append(select);dialog.append(row);controls.language=select;const hidden=P.normalize(f.presentation).hiddenSections;if(hidden.length){const box=el('section','resume-final-restore',L('恢复已移除模块','Restore hidden sections'));for(const k of hidden)box.append(button(labelFor(k),()=>{if(owner!==D.owner()){dialog.close();return}mutate(s=>{const q=s.finals.find(x=>x.id===f.id);q.presentation={...P.normalize(q.presentation),hiddenSections:P.normalize(q.presentation).hiddenSections.filter(x=>x!==k)}});dialog.close()}));dialog.append(box)}const available=P.keys.filter(k=>!hidden.includes(k)&&!(typeof f.profile[k]==='string'?f.profile[k].trim():f.profile[k]?.length));if(available.length){const box=el('section','resume-final-restore',L('添加模块','Add section'));for(const k of available)box.append(button(labelFor(k),()=>editSection(f,k)));dialog.append(box)}}actions(button(L('保存','Save'),()=>{if(owner!==D.owner()){dialog.close();return}if(mutate(s=>{const row=s.finals.find(q=>q.id===f.id);if(!row)throw Error('not found');const p={...row.profile};for(const k in controls)p[k]=arrays.has(k)?controls[k].value.split('\n'):controls[k].value;if(titleInput){
 const opt=P.normalize(row.presentation),titles={...opt.titles},name=titleInput.value.trim();
 if(name&&name!==titleInput.placeholder)titles[key]=name;else delete titles[key];
 row.presentation=P.normalize({...opt,titles})
 }
 row.profile=D.normalize(p);row.updatedAt=Date.now()}))dialog.close()}))}
function hideSection(f,key){if(!P.keys.includes(key))return;const owner=D.owner();if(!mutate(s=>{const q=s.finals.find(x=>x.id===f.id);if(!q)throw Error('not found');const v=P.normalize(q.presentation);q.presentation={...v,hiddenSections:[...new Set([...v.hiddenSections,key])]}}))return;toast(L('模块已移除，可恢复','Section hidden; can be restored'),()=>{if(owner!==D.owner())return;mutate(s=>{const q=s.finals.find(x=>x.id===f.id);if(q)q.presentation={...P.normalize(q.presentation),hiddenSections:P.normalize(q.presentation).hiddenSections.filter(x=>x!==key)}})})}
function setColor(f,value){const color=P.colorValue(value);if(!color)return;mutate(s=>{const q=s.finals.find(x=>x.id===f.id);if(!q)throw Error('not found');q.presentation={...P.normalize(q.presentation),color}})}
function uploadPhoto(f){const owner=D.owner();if(!owner)return;const input=el('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.hidden=true;document.body.append(input);input.addEventListener('cancel',()=>input.remove(),{once:true});input.onchange=safe(async()=>{const src=input.files[0];if(!src){input.remove();return}let blob;try{blob=await P.preparePhoto(src)}finally{input.remove()}const live=currentFinal(f.id,owner);if(!live)throw Error(L('账号已切换或简历不存在','Account changed or resume unavailable'));const old=P.normalize(live.presentation).photoId,id=crypto.randomUUID();await A.put(owner,f.id,id,blob);try{if(!currentFinal(f.id,owner))throw Error('Account changed');D.mutate(s=>{const q=s.finals.find(x=>x.id===f.id);if(!q)throw Error('not found');q.presentation={...P.normalize(q.presentation),photoId:id}},owner)}catch(e){await A.remove(owner,f.id,id);throw e}if(old&&old!==id)await A.remove(owner,f.id,old);toast(L('头像已保存在本机','Portrait saved locally'))});input.click()}
function removePhoto(f){const owner=D.owner(),live=currentFinal(f.id,owner);if(!live)return;const id=P.normalize(live.presentation).photoId;if(!id)return;try{D.mutate(s=>{const q=s.finals.find(x=>x.id===f.id);q.presentation={...P.normalize(q.presentation),photoId:null}},owner);void A.remove(owner,f.id,id).catch(()=>{});toast(L('头像已移除','Portrait removed'))}catch{toast(L('保存未完成','Could not save'))}}
function iconButton(k,label,fn){const b=button('',fn,'resume-edit-icon');b.append(svg(k));b.title=label;b.setAttribute('aria-label',label);return b}
function editorPage(canvas,f,opt){const page=el('div','resume-editor-page');page.style.setProperty('--resume-edit-ink',opt.color||T.get(f.template).color);page.append(T.vector(canvas));const W=canvas.width,H=canvas.height;function attachBox(r,anchor){if(!r||![r.x,r.y,r.w,r.h].every(Number.isFinite))return;anchor.style.left=100*(r.x+r.w)/W+'%';anchor.style.top=100*(r.y+r.h/2)/H+'%';page.append(anchor)}
 for(const r of canvas._resumeSections||[]){if(!P.keys.includes(r.key))continue;const row=el('div','resume-edit-anchor');row.dataset.section=r.key;const hide=iconButton('hide',L('移除模块','Hide section')+' '+labelFor(r.key),()=>{
 if(hide.dataset.armed==='yes'){hideSection(f,r.key);return}
 hide.dataset.armed='yes';const mark=el('span','cv-confirm',L('再点隐藏','Tap again'));hide.append(mark);
 setTimeout(()=>{mark.remove();delete hide.dataset.armed},2600)
 });row.append(hide,iconButton('edit',L('编辑','Edit')+' '+labelFor(r.key),()=>editSection(f,r.key)));attachBox(r,row)}
 const head=(canvas._resumeHeaderFields||[]).find(r=>r.key==='basic');if(head){const row=el('div','resume-edit-anchor');row.dataset.section='basic';row.append(iconButton('edit',L('编辑基本信息','Edit basic information'),()=>editSection(f,'basic')));attachBox(head,row)}
 const slot=canvas._resumePalette;
 if(slot){const color=el('label','resume-color-control',L('颜色','Color')),input=el('input');input.type='color';input.value=opt.color||T.get(f.template).color;input.setAttribute('aria-label',L('简历颜色','Resume color'));input.onchange=()=>setColor(f,input.value);color.style.setProperty('--swatch',input.value);color.append(input);attachBox(slot,color)}
 const r=canvas._resumePhoto;if(r&&[r.x,r.y,r.w,r.h].every(Number.isFinite)){const box=el('div','resume-photo-box');box.style.cssText=`left:${100*r.x/W}%;top:${100*r.y/H}%;width:${100*r.w/W}%;height:${100*r.h/H}%`;box.dataset.loaded=String(!!opt.photo);const b=button('',()=>uploadPhoto(f),'resume-photo-select');b.setAttribute('aria-label',opt.photo?L('更换头像','Change portrait'):L('上传可选头像','Upload optional portrait'));if(!opt.photo)b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><circle cx="12" cy="7.5" r="4.2"/><path d="M4 21v-1a8 7 0 0 1 16 0v1"/></svg>';
 box.append(b);if(opt.photoId){const remove=button('×',()=>removePhoto(f),'resume-photo-remove');remove.setAttribute('aria-label',L('移除头像','Remove portrait'));box.append(remove)}page.append(box)}return page}
function renderOptions(f){const owner=D.owner(),opt=P.normalize(f.presentation);let photo=null;if(opt.photoId){const key=JSON.stringify([owner,f.id,opt.photoId]),entry=photoCache.get(key);photo=entry?.photo||null;if(!entry){const mark={};photoCache.set(key,mark);P.finalOptions(f,owner,()=>owner===D.owner()&&currentFinal(f.id,owner)?.presentation?.photoId===opt.photoId).then(v=>{if(photoCache.get(key)!==mark)return;mark.photo=v.photo;if(view==='final'&&finalId===f.id&&owner===D.owner())render({force:true})}).catch(()=>{mark.failed=true;if(owner===D.owner()&&finalId===f.id)toast(L('头像暂不可读取，原件保留','Portrait unavailable; original retained'))})}}return {...opt,photo,editor:true}}
function showAttachments(id,owner=D.owner()){const f=currentFinal(id,owner);if(!f){dialog.close();return}modal(L('证书及附件','Certificates and attachments'));const file=el('input');file.type='file';file.multiple=true;file.accept='.pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.txt,.zip';file.hidden=true;dialog.append(button(L('＋ 上传附件','+ Upload attachments'),()=>file.click()),file);file.onchange=safe(async()=>{for(const src of Array.from(file.files)){if(src.size>20*1024*1024)throw Error(L('单个附件不能超过 20MB','Each attachment must be 20 MB or less'));if(!currentFinal(id,owner))throw Error('Account changed');const aid=crypto.randomUUID();await A.put(owner,id,aid,src);try{D.mutate(s=>{const ff=s.finals.find(q=>q.id===id);if(!ff)throw Error('Resume removed');ff.attachments.push({id:aid,name:src.name,type:src.type,size:src.size})},owner)}catch(e){await A.remove(owner,id,aid);throw e}}if(owner===D.owner())showAttachments(id,owner);toast(L('附件已保存到本机。','Attachments saved on this device.'))});const list=el('section','resume-attachment-list');for(const meta of f.attachments||[]){const row=el('div','attachment');row.append(el('span','',meta.name+' · '+Math.ceil(meta.size/1024)+'KB'),button(L('原件','Original'),safe(async()=>{const blob=await A.get(owner,id,meta.id);if(!blob||owner!==D.owner())throw Error('Attachment unavailable');E.save(blob,meta.name)})),button(L('移除','Remove'),()=>{modal(L('移除附件？','Remove attachment?'));dialog.append(el('p','',meta.name));actions(button(L('确认移除','Confirm removal'),safe(async()=>{D.mutate(s=>{const q=s.finals.find(x=>x.id===id);if(!q)throw Error('not found');q.attachments=q.attachments.filter(x=>x.id!==meta.id)},owner);await A.remove(owner,id,meta.id);showAttachments(id,owner)})),button(L('返回','Back'),()=>showAttachments(id,owner)))}));list.append(row)}if(!f.attachments?.length)list.append(el('p','',L('可添加证书、证明及相关文件。','Add certificates, credentials and supporting files.')));dialog.append(list);actions()}
function hideFinal(f,trash=false){const owner=D.owner();if(!mutate(s=>{const row=s.finals.find(x=>x.id===f.id);if(!row)throw Error('not found');if(trash){row.trashed=true;row.hidden=false}else row.hidden=true}))return;finalId=null;window.__resumeListBack=true;render();toast(trash?L('已移入简历垃圾箱','Resume moved to trash'):L('已移除显示','Resume hidden'),()=>{if(owner!==D.owner())return;mutate(s=>{const row=s.finals.find(x=>x.id===f.id);if(row){row.hidden=false;row.trashed=false}})})}
let previewId=null;
function finalDetail(f){
 const preview=previewId===f.id,opt=renderOptions(f),pane=el('article','final-detail');
 pane.dataset.finalId=f.id;pane.dataset.preview=String(preview);
 for(const c of T.pages(f.profile,f.template,false,{...opt,editor:!preview,textLayer:true})){
  if(preview){const page=el('div','resume-editor-page');page.append(T.vector(c));pane.append(page)}
  else pane.append(editorPage(c,f,opt))
 }
 screen.append(pane);
 const download=['download',L('下载','Download'),()=>pickDownload(f.profile,f.template,f)];
 const toggle=[preview?'edit':'preview',preview?L('返回编辑','Edit'):L('预览','Preview'),()=>{previewId=preview?null:f.id;render({force:true});const fresh=screen.querySelector('.final-detail');if(fresh)fresh.scrollTop=0}];
 if(preview){toolbar([download,toggle,['share',L('分享','Share'),e=>share(e.currentTarget,f.profile,f.template,f)]]);return}
 toolbar([download,toggle,['share',L('分享','Share'),e=>share(e.currentTarget,f.profile,f.template,f)],['hide',L('移除','Hide'),()=>hideFinal(f)],['trash',L('删除','Delete'),()=>hideFinal(f,true)],['attachment',L('附件','Attach'),()=>showAttachments(f.id)]])}
let shelf='all',query='',order='recent';
function finalList(s){
 const uid=D.owner(),all=s.finals,active=all.filter(f=>!f.trashed&&!f.hidden);
 const label=f=>{const n=all.indexOf(f)+1;return f.title||L('简历'+('〇一二三四五六七八九十'[n]||n),'Resume '+n)};
 const when=f=>f.updatedAt||f.finalisedAt||f.createdAt||0;
 const show=(id=null,mode='all')=>{if(uid!==D.owner())return;previewId=id&&previewId&&finalId===previewId?id:null;finalId=id;shelf=mode;render({force:true})};
 const bar=el('nav','cv-tabs');screen.append(bar);
 function tab(name,id=null,m='all'){
  const b=button(name,()=>show(id,m));b.setAttribute('aria-pressed',String(id===finalId&&m===shelf));bar.append(b)
 }
 if(!active.some(f=>f.id===finalId))finalId=null;
 tab(L('全部简历','All'));active.forEach(f=>tab(label(f),f.id));
 if(all.some(f=>f.hidden&&!f.trashed)||shelf==='hidden')tab(L('已移除','Hidden'),null,'hidden');
 tab(L('垃圾箱','Trash'),null,'trash');
 requestAnimationFrame(()=>{const b=bar.querySelector('[aria-pressed=true]');if(b)bar.scrollLeft=Math.max(0,b.offsetLeft-(bar.clientWidth-b.offsetWidth)/2)});
 if(finalId){
  const i=active.findIndex(f=>f.id===finalId);finalDetail(active[i]);
  const detail=screen.querySelector('.final-detail');let start;
  detail.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null};
  detail.ontouchend=e=>{if(!start||e.touches.length||window.visualViewport?.scale>1)return;const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;start=null;const next=active[i+(dx<0?1:-1)];if(next&&Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.6)show(next.id)};
  return
 }
 if(!all.length&&shelf==='all'){noFinals(s);return}
 const pane=el('section','final-list cv-index'),tools=el('div','cv-tools'),search=el('input'),sort=el('select'),rows=el('div');
 search.type='search';search.placeholder=L('搜索简历或职位','Search resumes');search.value=query;
 for(const [k,n] of [['recent',L('最新修改','Recently edited')],['name',L('按名称','Name')],['old',L('最早创建','Created first')]])sort.add(new Option(n,k));
 sort.value=order;sort.setAttribute('aria-label',L('排序','Sort'));tools.append(search,sort);pane.append(tools);
 if(uid?.startsWith('uid:')){const sync=el('small','cv-sync',window.GoldyResumeBackupUI?.officialStatus?.()||L('核对云端状态中','Checking cloud'));sync.dataset.cloudIndicator='';pane.append(sync)}
 pane.append(rows);screen.append(pane);
 function actions(f){
  if(uid!==D.owner())return;
  const box=modal(label(f)),field=el('input');field.maxLength=50;field.value=label(f);
  box.append(field,button(L('重命名','Rename'),()=>{if(uid!==D.owner()||!field.value.trim())return;dialog.close();mutate(a=>Object.assign(a.finals.find(x=>x.id===f.id),{title:field.value.trim(),updatedAt:Date.now()}))}),
  button(L('复制正文与版式','Copy text and layout'),()=>{if(uid!==D.owner())return;dialog.close();mutate(a=>a.finals.push({id:crypto.randomUUID(),title:(label(f).slice(0,43)+L(' 副本',' copy')),profile:f.profile,template:f.template,presentation:{...f.presentation,photoId:null},createdAt:Date.now(),attachments:[]}))}),
  button(L('移入垃圾箱','Move to trash'),()=>{dialog.close();if(uid===D.owner())hideFinal(f,true)}),button(L('取消','Cancel'),()=>dialog.close()))
 }
 function draw(){
  rows.replaceChildren();const items=all.filter(f=>(shelf==='trash'?f.trashed:shelf==='hidden'?f.hidden&&!f.trashed:active.includes(f))&&[label(f),f.profile.role,f.profile.name].join(' ').toLowerCase().includes(query.toLowerCase())).sort((a,b)=>order==='name'?label(a).localeCompare(label(b),I.lang(),{numeric:true}):order==='old'?a.createdAt-b.createdAt:when(b)-when(a));
  if(!items.length)rows.append(el('p','',L('暂无简历','No resumes')));
  for(const f of items){
   const row=el('div','cv-line'),main=button('',()=>{if(shelf==='all')show(f.id);else if(uid===D.owner())mutate(a=>Object.assign(a.finals.find(x=>x.id===f.id),{hidden:false,trashed:false}))},'cv-open');
   const thumb=el('div','cv-thumb'),info=el('div'),paint=opt=>{if(uid!==D.owner())return;const first=T.pages(f.profile,f.template,false,opt)[0],small=el('canvas');small.width=160;small.height=226;small.getContext('2d').drawImage(first,0,0,160,226);thumb.replaceChildren(small)};
   const load=()=>{paint(P.normalize(f.presentation));if(f.presentation?.photoId)P.finalOptions(f,uid,()=>uid===D.owner()&&row.isConnected).then(opt=>{if(row.isConnected)paint(opt)}).catch(()=>{})};
   if(window.IntersectionObserver){const observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){observer.disconnect();load()}});observer.observe(row)}else load();
   info.append(el('b','',f.title||f.profile.role||label(f)),el('small','',(f.title?f.profile.role:label(f))+' · '+(f.template==='onyx'?L('曜黑鎏金','Onyx'):f.template==='emerald'?L('翡翠商务','Emerald'):C(T.get(f.template).category))),el('small','',new Date(when(f)).toLocaleString(I.lang(),{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})));
   main.append(thumb,info);row.append(main);
   if(shelf==='all'){const more=button('•••',()=>actions(f));more.setAttribute('aria-label',L('管理','Manage')+label(f));row.append(more);let x;row.ontouchstart=e=>x=e.touches[0];row.ontouchend=e=>{const y=e.changedTouches[0];if(x&&x.clientX-y.clientX>55&&Math.abs(x.clientY-y.clientY)<28)actions(f);x=null}}
   else main.append(el('span','',L('恢复','Restore')));
   rows.append(row)
  }
 }
 search.oninput=()=>{query=search.value;draw()};sort.onchange=()=>{order=sort.value;draw()};draw()
}
function noFinals(s){if(!s.finals.length){const o=D.owner();if(o?.startsWith('guest:'))empty(L('当前是未登录临时会话。若曾保存简历，请登录原 Goldy Account 查看该账号在本机的资料。','This is a temporary guest session. Sign in to your original Goldy Account to see that account’s local records.'),()=>{if(typeof window.GoldyOnboarding?.openAccount==='function')window.GoldyOnboarding.openAccount();else navigation?.navigate('me')},L('登录原账号','Sign in to original account'));else if(!T.has(s.profile))empty(L('当前账号本机尚无定稿。若曾保存，请确认原账号及原安装入口，或在我的→备份→迁移核对本会话资料。','No final resume on this device for the current account. If previously saved, check the original account/installation or Me → Backup → Migration.'),()=>navigation?.navigate('templates'),L('查看模板','View templates'));else empty(L('尚未定稿。请在模板里选择效果并点击「定稿」。','No final resume yet. Choose a template and select Finalise.'),()=>navigation?.navigate('templates'),L('查看模板','View templates'));return}}
function drawPendingPublicTemplates(){const g=el('div','resume-grid');g.setAttribute('aria-busy','true');const lang=I.lang();for(const t of T.styles){const b=button('',()=>{},'template-card');b.disabled=true;b.setAttribute('aria-label',C(t.category)+L('模板 ',' template ')+(T.styles.indexOf(t)+1));const img=el('img','resume-public-preview');img.src='template-previews/'+lang+'-'+t.id+'.webp?v='+document.body.dataset.version;img.alt='';img.decoding='async';b.append(img);g.append(b)}screen.append(g);categoryBar();for(const b of screen.querySelectorAll('.resume-categories button'))b.disabled=true;const err=window.GoldyAccount?.diagnostics?.().error;const note=el('p','resume-auth-status',err?L('账号恢复暂不可用；本机原资料未读取或覆盖。','Account restoration unavailable; local originals not read or overwritten.'):L('正在核对 Goldy Account…','Checking Goldy Account…'));note.setAttribute('role','status');screen.append(note)}
function render(event={}){I.sync();const auth=event.auth||GoldyResumeViewRuntime.account(window),owner=auth.ready?auth.owner:null,sameOwner=lastOwner===owner,previous=panes.final.querySelector('.final-detail'),oldY=previous?.scrollTop||0,oldId=previous?.dataset.finalId;if(!sameOwner){library=null;gridColumns=3;gridDensity=3;previewId=null;gridOffset=0;query="";shelf="all";lastOwner=owner;current=0;finalId=null;window.__resumeListBack=false;photoCache.clear();for(const k of ['templates','final']){panes[k].replaceChildren();delete panelKeys[k]}if(dialog.open)dialog.close();if(meMounted&&owner&&myMountedOwner!==owner){window.ResumeMe?.refresh?.();myMountedOwner=owner}}
 for(const [k,p] of Object.entries(panes))p.hidden=k!==view;pendingPane.hidden=true;screen=panes[view];
 if(view==='me'){if(!owner){panes.me.hidden=true;pendingPane.hidden=false;screen=pendingPane;screen.replaceChildren();empty(L('正在核对 Goldy Account…','Checking Goldy Account…'));return}if(!meMounted){screen.replaceChildren();meMounted=true;myMountedOwner=owner;window.ResumeMe.mount(screen)}return}
 if(!owner){const key='public:'+I.lang()+':'+(auth.error||'');if(panelKeys[view]===key)return;screen.replaceChildren();if(view==='templates')drawPendingPublicTemplates();else empty(L('正在核对 Goldy Account…','Checking Goldy Account…'),()=>navigation?.refresh(),L('重试','Retry'));panelKeys[view]=key;return}
 let data;try{data=D.read(owner)}catch{screen.replaceChildren();empty(L('本机简历暂时无法读取，未覆盖原数据。','Unable to read local resumes. Your data has not been overwritten.'));return}if(view==='templates'){try{library=Lib.read(owner)}catch{library=null;screen.replaceChildren();empty(L('模板设置暂时无法读取，原简历未覆盖。','Template settings could not be read. Existing resumes are untouched.'));categoryBar();return}}
 const stamp=JSON.stringify([owner,data.revision,library?.revision||0,I.lang(),view,view==='templates'?category:finalId,view==='final'?!!window.__resumeListBack:false]);if(!event.force&&panelKeys[view]===stamp&&screen.childElementCount)return;screen.replaceChildren();if(view==='final'){finalList(data);const fresh=screen.querySelector('.final-detail');if(sameOwner&&oldId&&fresh?.dataset.finalId===oldId)fresh.scrollTop=oldY}else{if(category==='模板')grid(data);else if(category==='管理'||category==='模板垃圾箱')management(data,category==='模板垃圾箱');else slider(data);categoryBar()}panelKeys[view]=JSON.stringify([owner,data.revision,library?.revision||0,I.lang(),view,view==='templates'?category:finalId,view==='final'?!!window.__resumeListBack:false]);}
navigation=GoldyResumeViewRuntime.install(window,{initialView:view,canNavigate:()=>!working&&!dialog.open,onView({view:next,previous,auth,accountChanged}){view=next;render({auth,accountChanged,reason:'view'})},onRefresh({auth,accountChanged,reason}){render({auth,accountChanged,reason})}});window.GoldyResumeNavigation=navigation;window.addEventListener('storage',e=>{const o=D.owner();if(o&&e.key===Lib.key(o))render({force:true})});
})();
