/* Live homepage projection. Canonical DOM, CSS and marked runtime scripts come from English index.html. */
(async()=>{'use strict';
const app='memory';if(window.parent===window||parent.location.origin!==location.origin||!parent.location.pathname.startsWith('/resume/')){document.getElementById('shared-status').textContent='Shared home requires an authorized app host.';return}
if(app==='website'){try{if(parent.location.origin!==location.origin||!['/','/index.html'].includes(parent.location.pathname))throw Error('Unauthorized website host')}catch{document.getElementById('shared-status').textContent='Unauthorized website host.';return}}
if(app==='drive'){try{if(parent.location.origin!==location.origin||!['/drive/','/drive/index.html'].includes(parent.location.pathname))throw Error('Unauthorized Drive host')}catch{document.getElementById('shared-status').textContent='Unauthorized Drive host.';return}}
const context=Object.freeze(app==='drive'?{app,companionsKey:'goldy.drive.companions.v1',outfitKey:'goldy.drive.outfits.v1',legacyOutfitKey:'goldy.drive.outfit.v1',jackKey:'goldy.drive.jack.head.v1',languageKey:'goldy.drive.interface-language'}:app==='memory'?{app:'resume',companionsKey:'goldy.resume.companions.v1',outfitKey:'goldy.resume.outfits.v1',legacyOutfitKey:'goldy.resume.outfit.v1',jackKey:'goldy.resume.jack.head.v1',languageKey:'goldy.resume.interface-language'}:app==='website'?{app,companionsKey:'goldy.website.companions.v1',outfitKey:'goldy.website.outfits.v1',legacyOutfitKey:'goldy.website.outfit.v1',jackKey:'goldy.website.jack.head.v1',languageKey:'goldy.website.interface-language'}:{app,companionsKey:'goldy.destiny.companions.v1',outfitKey:'goldy.destiny.cal.outfits.v2',legacyOutfitKey:'goldy.destiny.cal.outfit.v1',jackKey:'goldy.destiny.jack.head.v1',languageKey:'goldy.destiny.interface-language'});window.GoldyHomeContext=context;
if(app==='memory'){try{if(!localStorage.getItem(context.companionsKey)){const actor=localStorage.getItem('goldy.resume.actor')||'cal_angel',scene=localStorage.getItem('goldy.resume.scene')||'forest-stairs';localStorage.setItem(context.companionsKey,JSON.stringify({scene,slots:[actor]}))}if(localStorage.getItem(context.jackKey)==='jack_angel_new')localStorage.removeItem(context.jackKey)}catch{}}
const post=data=>parent.postMessage(data,location.origin);
try{
 const response=await fetch('/english/index.html',{cache:'no-store'});if(!response.ok)throw Error('Home source unavailable');
 const source=new DOMParser().parseFromString(await response.text(),'text/html'),main=source.querySelector('#home-stage');if(!main)throw Error('Home source missing');
 // Resolve dynamically-created relative wardrobe and runtime URLs against the canonical English home, not /resume/.
 const homeBase=new URL(response.url);if(homeBase.origin!==location.origin||homeBase.pathname!=='/english/index.html')throw Error('Unexpected home source');const canonicalBase=document.createElement('base');canonicalBase.href=new URL('./',homeBase).href;document.head.prepend(canonicalBase);
 const version=source.querySelector('meta[name=wordmatch-version]')?.content||'current';const assetUrl=n=>{const u=new URL(n,response.url);if(u.origin===location.origin&&u.pathname.includes('/current/'))u.searchParams.set('goldy-rev',version);return u.href};
 document.body.dataset.goldySharedHome=app;document.body.dataset.goldyResumeProjection='1';document.body.dataset.goldyEnglishSurface='home';document.body.dataset.goldyPageBg='preserve';
 const scripts=[...source.querySelectorAll('script[data-goldy-home-shared][src]')].filter(n=>!n.dataset.goldyHomeShared||n.dataset.goldyHomeShared.split(/\s+/).includes(['website','drive'].includes(app)?'memory':app));if(!scripts.length)throw Error('Shared runtime unavailable');
 // Website projection only: overlap public script downloads with CSS, retain ordered execution below.
 // These styles belong to host-owned account, guide, share, profile and lesson progress surfaces.
 // Keep all other canonical styles; only the website projection excludes these exact reviewed paths.
 const websiteHostOnlyStyles=new Set(['/english/shared/onboarding/20261215-1324/goldy-first-guide.css','/english/shared/onboarding/20261215-1324/goldy-account.css','/english/shared/onboarding/20261215-1324/goldy-share-menu.css','/english/shared/profile/current/goldy-personal-center.css','/english/wm-cefr-progress.css']);
 const links=[...source.querySelectorAll('link[rel=stylesheet]')].filter(n=>!['website','drive'].includes(app)||!websiteHostOnlyStyles.has(new URL(n.getAttribute('href'),response.url).pathname));const cssReady=Promise.all(links.map(n=>new Promise((resolve,reject)=>{const l=document.createElement('link');l.rel='stylesheet';l.href=assetUrl(n.getAttribute('href'));l.onload=resolve;l.onerror=()=>reject(Error('Stylesheet unavailable: '+l.href));document.head.append(l)})));
 if(['website','drive'].includes(app)){const urls=new Set();for(const n of scripts){const href=assetUrl(n.getAttribute('src'));if(urls.has(href))continue;urls.add(href);const preload=document.createElement('link');preload.rel='preload';preload.as='script';preload.href=href;document.head.append(preload)}}
 await cssReady;
 const style=document.createElement('style');style.textContent=`
html,body,#home-stage,#home-stage .v48-scroll,#home-stage .v48-world,#home-stage #home-view,#home-stage .home-platform{background:transparent!important;background-image:none!important}
html[data-goldy-english-palette]:has(body[data-goldy-shared-home]),html[data-goldy-english-palette] body[data-goldy-shared-home],html[data-goldy-english-palette] body[data-goldy-shared-home] #home-stage,html[data-goldy-english-palette] body[data-goldy-shared-home] #home-stage :is(.v48-scroll,.v48-world,#home-view,.home-platform){background:transparent!important;background-image:none!important;}
/* The host owns the scene image; prevent the common theme from painting an opaque iframe canvas. */
body[data-goldy-shared-home] #home-stage{position:relative!important;inset:auto!important;width:100%!important;height:auto!important;min-height:0!important;overflow:visible!important}
body[data-goldy-shared-home] #home-stage .v48-scroll{position:relative!important;inset:auto!important;overflow:visible!important;padding:0!important;scroll-padding:0!important}
body[data-goldy-shared-home] #home-stage .v48-world{min-height:0!important}
html[data-goldy-english-palette] body[data-goldy-shared-home] #home-stage #home-view .v48-stats{top:var(--go-stats-top,79.3%)!important}
body[data-goldy-shared-home] #home-stage #home-view #goldy-home-skills{pointer-events:auto}
/* Resume has one secondary menu. Retain English's hidden measuring anchor so
   the shared angel/egg geometry stays intact; its duplicate buttons are inert. */
body[data-goldy-resume-projection] #home-stage .side-tools{visibility:hidden!important;pointer-events:none!important}
body[data-goldy-resume-projection] #home-stage .v48-stats{display:none!important}
body[data-goldy-resume-projection] #home-stage #home-view #goldy-home-skills{top:calc(var(--go-skill-top,79%) - 44px)!important}

body[data-goldy-shared-home] :is(.journey-title,.bottom-nav,.level-badge,#primary-cat,.v57-voice-button,.goldy-nav-space,#goldy-release-version,[data-goldy-header-anchor]){display:none!important}
`;document.head.append(style);
 document.body.replaceChildren(document.importNode(main,true));
 let earlySceneSent=false;try{const group=parent.GoldySharedHomeMenu?.activeGroup;if(group)sessionStorage.setItem('goldy.resume.orbit.selection',group)}catch{}
 for(const n of scripts){
  await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=assetUrl(n.getAttribute('src'));s.async=false;s.onload=resolve;s.onerror=()=>reject(Error('Runtime unavailable: '+s.src));document.body.append(s)});
  // Reuse the canonical scene resolver as soon as it is ready, without waiting for remaining runtime scripts.
  if(['website','drive'].includes(app)&&!earlySceneSent&&window.WMCompanions?.read&&window.WMCompanions?.sceneFile){
   try{const C=window.WMCompanions,scene=C.read().scene,image=new URL(C.sceneFile(scene),response.url).pathname;post({type:'goldy-shared-home-scene',scene,image,version});earlySceneSent=true}catch{}
  }
 }
 window.GoldyCalDress?.installWardrobe(window.WMCompanions);
 const world=document.querySelector('#home-stage .v48-world'),extra=document.querySelector('#home-stage .go-overflow'),menu=parent.GoldySharedHomeMenu;if(!world||!window.WMCompanions||!menu||!document.getElementById('goldy-home-skills')||!document.getElementById('goldy-home-orbit'))throw Error('Shared home runtime did not mount');
 // Use the shared card renderer, with live Resume groups instead of the
 // English runtime's one-time captured shortcut list. No second row is mounted.
 const tools=document.querySelector('#home-stage .side-tools');if(tools){tools.inert=true;tools.setAttribute('aria-hidden','true');}
 const lower=document.getElementById('goldy-home-skills');
 let lowerStamp='';
 function renderLower(){
   const en=localStorage.getItem(context.languageKey)==='en',rows=menu.lowerRows||[],stamp=JSON.stringify([en,menu.activeGroup,menu.selectedSub,rows]);
   if(stamp===lowerStamp)return;lowerStamp=stamp;
   lower.replaceChildren();lower.toggleAttribute('data-go-en',en);
   for(const row of rows){const card=window.GoldyHomeCards.create('a');window.GoldyHomeCards.set(card,{id:row[0],label:en?row[2]:row[1],icon:menu.icons?.[row[0]],href:'#',selected:menu.selectedSub===row[0],open:e=>{e?.preventDefault?.();menu.open(row[0]);}});lower.append(card)}
   lower.setAttribute('aria-label',en?'Shortcuts':'快捷入口');
 }
 addEventListener('goldy:memory-menu',()=>{renderLower();requestAnimationFrame(publish)});
 addEventListener('goldy:languagechange',renderLower);
 renderLower();
 const stats=document.querySelector('#home-stage .v48-stats');let summaryStamp='';if(stats){stats.hidden=true;stats.setAttribute('aria-hidden','true');stats.replaceChildren()}function renderSummary(){if(document.body.dataset.goldyResumeProjection||!stats||!menu.summary)return;const en=localStorage.getItem(context.languageKey)==='en',items=menu.summary();const stamp=JSON.stringify([en,items]);if(stamp===summaryStamp)return;summaryStamp=stamp;stats.setAttribute('aria-label',en?'Overview':'概览');stats.replaceChildren(...items.map((item,i)=>{const col=document.createElement('div');col.className='v57-stat '+['v57-level','v57-score','v57-ability'][i];const title=document.createElement('b');title.textContent=en?item[1]:item[0];const value=document.createElement('strong');value.className='v57-value';value.textContent=String(en?item[3]??item[2]:item[2]);col.append(title,value);if(app==='drive'){col.setAttribute('role','button');col.tabIndex=0;col.dataset.driveCloudAction=['profile','account','settings'][i];}return col}));window.dispatchEvent(new Event('goldy:home-summary-rendered'));}
 if(app==='drive'){stats.addEventListener('click',e=>{const card=e.target.closest('[data-drive-cloud-action]');if(card)menu.open(card.dataset.driveCloudAction)});stats.addEventListener('keydown',e=>{const card=e.target.closest('[data-drive-cloud-action]');if(card&&['Enter',' '].includes(e.key)){e.preventDefault();menu.open(card.dataset.driveCloudAction)}})}
 function publish(){const C=window.WMCompanions;if(!C||!world)return;renderSummary();const scene=C.read().scene;const image=new URL(C.sceneFile(scene),response.url).pathname;post({type:'goldy-shared-home-scene',scene,image,version,palette:window.GoldyEnglishTheme?.read?.()});const worldHeight=world.getBoundingClientRect().height,height=Math.ceil(worldHeight+(extra?.offsetHeight||0));if(height>0){const img=world.querySelector('#home-companions>.slot-0 img'),w=world.getBoundingClientRect(),r=img?.getBoundingClientRect();const top=r?r.top-w.top:height*.35,ih=r?.height||height*.5;post({type:'goldy-shared-home-size',height,version,head:Math.max(0,top+ih*.10),mouth:Math.max(0,top+ih*.23),chest:Math.max(0,top+ih*.43),feet:Math.min(height,top+ih*.93)})}}
 function language(lang){if(!['zh','en'].includes(lang))return;document.documentElement.lang=lang==='zh'?'zh-Hans':'en';localStorage.setItem(context.languageKey,lang);window.dispatchEvent(new Event('goldy:languagechange'))}
 addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent)return;if(['goldy-destiny-language','goldy-shared-home-language'].includes(e.data?.type))language(e.data.lang);if(['goldy-destiny-scene-request','goldy-shared-home-request'].includes(e.data?.type))publish()});
 let queued=false,modalState;function scheduledPublish(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;publish()})}
 const publishLater=['website','drive'].includes(app)?scheduledPublish:publish;
 addEventListener('wm-companions-change',publishLater);addEventListener('goldy:home-geometry',()=>['website','drive'].includes(app)?scheduledPublish():requestAnimationFrame(publish));const sizeObserver=new ResizeObserver(publishLater);sizeObserver.observe(world);if(extra)sizeObserver.observe(extra);new MutationObserver(()=>{if(['website','drive'].includes(app))scheduledPublish();else requestAnimationFrame(publish);const open=!!document.querySelector('dialog[open]');if(!['website','drive'].includes(app)||modalState!==open){modalState=open;post({type:'goldy-shared-home-modal',open})}}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','data-goldy-outfit']});language(localStorage.getItem(context.languageKey)||'zh');window.dispatchEvent(new Event('wm-companions-change'));publish();post({type:'goldy-shared-home-ready',version});
}catch(error){document.body.replaceChildren(Object.assign(document.createElement('p'),{textContent:'Shared homepage could not load. Please refresh.'}));console.error(error);post({type:'goldy-shared-home-error',reason:String(error?.message||error)})}
})();
