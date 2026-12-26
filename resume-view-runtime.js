/* Resume business routes keep the genuine GoldyAccount already mounted in this
 * document. No account cache, raw tokens, copied auth state or UID persistence. */
(function(root){
 'use strict';
 const allowed=new Set(['templates','final','me']);
 function route(url){try{const v=new URL(url).searchParams.get('view');return allowed.has(v)?v:'templates'}catch{return 'templates'}}
 function account(win){
  try{
   const a=win.GoldyAccount,diag=a?.diagnostics?.(),error=String(diag?.error||'');
   if(diag?.ready!==true)return {ready:false,owner:null,error};
   // The real provider is the only identity authority. Existing ResumeData
   // determines its current account-scoped guest/UID storage owner.
   const u=a.state?.(),owner=win.ResumeData?.owner?.();
   if(u?.uid?owner!=='uid:'+u.uid:typeof owner!=='string'||!owner.startsWith('guest:'))return {ready:false,owner:null,error:'account/owner-unavailable'};
   return {ready:true,owner,verified:u?.emailVerified===true,error};
  }catch{return {ready:false,owner:null,error:'account/unavailable'}}
 }
 const authKey=x=>x.ready?'ready:'+x.owner+':'+x.verified:'pending:'+x.error;
 // Reuse the established visual-viewport contract only for an actual
 // editing keyboard. Never reposition the fixed nav from a stale viewport.
 function installAccountViewport(win){
  const doc=win.document,root=doc.documentElement,vv=win.visualViewport;
  if(!root?.style||typeof root.toggleAttribute!=='function'||!win.MutationObserver)return;
  const panel=()=>doc.getElementById('goldy-coachmark');
  let observed=null;
  const sync=()=>{
   const p=panel(),shown=!!p&&!p.hidden&&Boolean(p.dataset.accountView)&&!p.hasAttribute('data-inline-profile');
   const unzoomed=!!vv&&Math.abs(vv.scale-1)<.01;
   const a=doc.activeElement,editing=!!shown&&p.contains(a)&&a?.matches?.('input:not([type=button]):not([type=checkbox]):not([type=file]),textarea,[contenteditable=true]');
   const gap=unzoomed?Math.max(win.innerHeight,root.clientHeight)-vv.height:0;
   // A tap can blur the input before the keyboard actually retracts.
   const keyboard=shown&&unzoomed&&gap>120&&(editing||root.hasAttribute('data-resume-account-keyboard'));
   root.toggleAttribute('data-resume-account-keyboard',!!keyboard);
   if(keyboard){root.style.setProperty('--resume-account-vtop',Math.max(0,vv.offsetTop)+'px');root.style.setProperty('--resume-account-vbottom',Math.max(0,vv.offsetTop+vv.height)+'px')}
   else{root.style.removeProperty('--resume-account-vtop');root.style.removeProperty('--resume-account-vbottom')}
  };
  const observer=new win.MutationObserver(sync);
  const bind=()=>{const p=panel();if(p!==observed){observer.disconnect();observed=p;if(p)observer.observe(p,{attributes:true,attributeFilter:['hidden','data-account-view','data-inline-profile']})}sync()};
  for(const event of ['resize','pageshow'])win.addEventListener(event,sync);
  vv?.addEventListener('resize',sync);vv?.addEventListener('scroll',sync);
  doc.addEventListener('focusin',sync);doc.addEventListener('focusout',()=>win.requestAnimationFrame(sync));
  doc.addEventListener('goldy:chrome-ready',bind);bind();
 }
 function install(win,{initialView,onView,onRefresh,canNavigate=()=>true}){
  const doc=win.document,nav=doc.getElementById('resume-nav');
  if(!nav||!allowed.has(initialView)||typeof onView!=='function'||typeof onRefresh!=='function')throw Error('Resume route unavailable');
  let current=initialView,lastAccount=null,readyPromise=null;
  function shell(view){
   doc.body.dataset.view=view;
   // Shared header and its cloned account dialog must use the same canonical
   // layout on every business route. Preserve the app's own white/art canvas.
   doc.body.dataset.goldyCommonShell='';doc.body.dataset.goldyPageBg='preserve';
   const header=doc.getElementById('account-header');if(header)header.hidden=view!=='me';
   for(const a of nav.querySelectorAll('a[data-view]')){if(a.dataset.view===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
  }
  function refresh(reason='refresh',force=false){
   const next=account(win),key=authKey(next),changed=key!==lastAccount;
   if(changed||force){lastAccount=key;onRefresh({reason,view:current,auth:next,accountChanged:changed})}
  }
  function navigate(next,{history='push',reason='nav'}={}){
   if(!allowed.has(next))return false;
   if(next===current)return true; // same menu never regenerates an unchanged page
   if(history==='push'&&canNavigate(next,current)===false)return false;
   if(history==='push'){
    const url=new URL(win.location.href);url.searchParams.set('view',next);
    win.history.pushState({...win.history.state,goldyResumeView:next},'',url.href);
   }else if(history==='replace'){
    const url=new URL(win.location.href);url.searchParams.set('view',next);
    win.history.replaceState({...win.history.state,goldyResumeView:next},'',url.href);
   }else if(history!=='pop')throw Error('Unknown navigation mode');
   const previous=current;current=next;shell(next);
   const auth=account(win),key=authKey(auth),changed=key!==lastAccount;lastAccount=key;
   onView({view:next,previous,reason,auth,accountChanged:changed});
   return true;
  }
  nav.addEventListener('click',e=>{
   const a=e.target.closest?.('a[data-view]');
   if(!a||!nav.contains(a)||!allowed.has(a.dataset.view)||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.download||a.target&&a.target!=='_self')return;
   e.preventDefault();navigate(a.dataset.view);
  });
  win.addEventListener('popstate',()=>navigate(route(win.location.href),{history:'pop',reason:'popstate'}));
  for(const ev of ['goldy:account-state','goldy:account-settled'])win.addEventListener(ev,()=>refresh(ev));
  win.addEventListener('goldy:resume-change',()=>refresh('resume-change',true));
  win.addEventListener('goldy:resume-language',()=>refresh('language',true));
  // A genuine BFCache restoration can reuse the live provider; a new document
  // must still complete authStateReady. Revalidate the current owner/revision.
  win.addEventListener('pageshow',()=>refresh('pageshow',true));
  win.addEventListener('storage',e=>{const a=account(win);if(a.ready&&e.key==='goldy.resume.profile.v1:'+a.owner)refresh('owner-storage-changed',true)});
  function connect(){
   const a=win.GoldyAccount;if(!a?.whenReady||readyPromise)return;
   readyPromise=Promise.resolve().then(()=>a.whenReady()).then(()=>refresh('provider-ready')).catch(()=>refresh('provider-error'));
  }
  doc.addEventListener('goldy:chrome-ready',connect);
  shell(current);installAccountViewport(win);refresh('initial',true);connect();
  return Object.freeze({navigate,refresh:()=>refresh('explicit-refresh',true),view:()=>current,account:()=>account(win)});
 }
 const api=Object.freeze({route,account,authKey,install});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else root.GoldyResumeViewRuntime=api;
})(typeof window!=='undefined'?window:globalThis);
