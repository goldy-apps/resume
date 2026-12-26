/* Resume UI language only: never changes the persisted profile or final document. */
(()=>{'use strict';
const KEY='goldy.resume.interface-language';
const lang=()=>{try{return localStorage.getItem(KEY)==='en'?'en':'zh'}catch{return 'zh'}};
const text=(zh,en)=>lang()==='en'?en:zh;
const categories={'模板':'Gallery','全部':'All','商务':'Business','简约':'Simple','高端':'Premium','创意':'Creative','时尚':'Fashion','学生':'Student','经典':'Classic','管理':'Manage'};
const category=key=>text(key,categories[key]||key);
function sync(){const value=lang();document.documentElement.lang=value==='en'?'en':'zh-CN';const nav=document.getElementById('resume-nav');if(nav){nav.setAttribute('aria-label',text('主菜单','Main menu'));const gem=nav.querySelector(':scope > a[href="resume-gem.html"] > span:last-child');if(gem)gem.textContent='Gem';for(const [id,z,e] of [['templates','模板','Templates'],['final','简历','Resume'],['me','我的','Me']]){const label=nav.querySelector(':scope > a[data-view="'+id+'"] > span:last-child');if(label)label.textContent=text(z,e)}}const gemNav=document.getElementById('goldy-nav');if(gemNav){gemNav.setAttribute('aria-label',text('主导航','Main navigation'));const gem=gemNav.querySelector(':scope > a[data-english-nav=gem] > span:last-child');if(gem)gem.textContent='Gem';for(const [id,z,e] of [['home','模板','Templates'],['final','简历','Resume'],['me','我的','Me']]){const label=gemNav.querySelector(':scope > a[data-english-nav="'+id+'"] > span:last-child');if(label)label.textContent=text(z,e)}const me=document.querySelector('.gem-drawer-nav [data-english-nav=me]');if(me)me.textContent=text('我的','Me')}syncManifest()}
// The common header may put its registry revision back on this app's manifest after
// language/share/guide redraw. Only normalize this same-app link to Resume's release;
// retain both manifest identities, active language and canonical header behavior.
let observedManifest=null;const manifestObserver=new MutationObserver(()=>syncManifest());
function syncManifest(){const manifest=document.querySelector('link[rel=manifest]');if(!manifest)return;if(observedManifest!==manifest){manifestObserver.disconnect();observedManifest=manifest;manifestObserver.observe(manifest,{attributes:true,attributeFilter:['href']})}const href='manifest-'+lang()+'.webmanifest?v=20261226-2230';if(new URL(href,document.baseURI).href!==manifest.href)manifest.setAttribute('href',href)}
let last=lang();function notify(){sync();if(last!==lang()){last=lang();window.dispatchEvent(new Event('goldy:resume-language'))}}
function set(value,explicit=false){if(!['zh','en'].includes(value))return false;try{localStorage.setItem(KEY,value);if(explicit)localStorage.setItem(KEY+'.explicit-choice','1')}catch{return false}notify();return true}
window.ResumeI18n=Object.freeze({lang,text,category,set,sync});
window.addEventListener('goldy:brand-languagechange',e=>{if(e.detail?.app==='resume'&&['zh','en'].includes(e.detail.lang))set(e.detail.lang,true)});
window.addEventListener('storage',e=>{if(e.key===KEY)notify()});window.addEventListener('pageshow',notify);
document.addEventListener('DOMContentLoaded',sync);sync();
})();
