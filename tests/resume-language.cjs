/* VM regression: actual i18n + actual resume-app + actual ResumeData. No browser claims. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
class N{
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.attrs={};this.dataset={};this.style={};this._text='';this.hidden=false;this.open=false;}
  append(...n){this.children.push(...n)}
  replaceChildren(...n){this._text='';this.children=n}
  setAttribute(k,v){this.attrs[k]=String(v)}
  getAttribute(k){return this.attrs[k]??null}
  addEventListener(){}
  querySelector(){return null}
  get textContent(){return this._text+this.children.map(c=>c.textContent||'').join('')}
  set textContent(v){this._text=String(v);this.children=[]}
  showModal(){this.open=true}close(){this.open=false}
}
const source=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function boot(view,storage=new Map()){
 const map=new Map(),listeners={},events={};
 const node=k=>{if(!map.has(k))map.set(k,new N());return map.get(k)};
 const nav=node('#resume-nav'),gem=new N('a');gem.label=new N('span');gem.label.textContent='Gem';gem.append(gem.label);const labels=['templates','final','me'].map(id=>{const a=new N('a');a.dataset.view=id;a.label=new N('span');a.append(a.label);return a});nav.append(gem,...labels);
 // Element.querySelector may match a descendant whose ancestor is outside the
 // queried subtree. Reproduce BODY[data-view] here; failing to scope the selector
 // would overwrite the first anchor (Gem) just as it did in the real browser.
 nav.querySelector=s=>{
   if(s===':scope > a[href="resume-gem.html"] > span:last-child')return gem.label;
   const scope=s.startsWith(':scope > a['),id=s.match(/data-view="([^"]+)"/)?.[1];
   if(!scope&&id===doc.body.dataset.view)return gem.label;
   return labels.find(a=>a.dataset.view===id)?.label;
 };
 const doc={documentElement:{lang:'zh-CN'},body:new N('body'),createElement:t=>new N(t),getElementById:s=>s==='goldy-nav'?null:node('#'+s),querySelector:node,querySelectorAll:s=>s==='#resume-nav a'?labels:[],addEventListener:(k,cb)=>(events[k]??=[]).push(cb)};
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))},sessionStorage={getItem:()=>null,setItem(){}};
 const window={GoldyAccount:{diagnostics:()=>({ready:true}),state:()=>({uid:'lang-test'})},addEventListener:(k,cb)=>(listeners[k]??=[]).push(cb),dispatchEvent:e=>{for(const cb of listeners[e.type]||[])cb(e)}};
 const calls=[];const styles=[['gold','经典'],['navy','商务'],['charcoal','简约']].map(([id,category])=>({id,category}));
 const T={styles,has:p=>!!p.name,get:id=>styles.find(t=>t.id===id),pages:(p,id)=>{calls.push({p:{...p},id});return [new N('canvas')]}};
 const ctx=vm.createContext({window,document:doc,localStorage,sessionStorage,URLSearchParams,location:{search:'?view='+view,href:'https://example.org/resume/?view='+view},navigator:{},console,crypto:require('node:crypto').webcrypto,Event,CustomEvent:global.CustomEvent||Event,setTimeout:()=>0,clearTimeout(){},ResumeTemplates:T,ResumeAttachments:{},ResumeExport:{}});
 vm.runInContext(source('resume-data.js'),ctx);ctx.ResumeData=window.ResumeData;
 vm.runInContext(source('resume-i18n.js'),ctx);ctx.ResumeI18n=window.ResumeI18n;
 vm.runInContext(source('resume-app.js'),ctx);
 return {ctx,window,storage,doc,labels,node,calls,gem};
}
let b=boot('templates');let I=b.ctx.ResumeI18n,D=b.ctx.ResumeData;
assert.equal(b.gem.label.textContent,'Gem');assert.equal(b.labels[0].label.textContent,'模板');assert.match(b.node('#resume-screen').textContent,/商务/);
D.mutate(s=>{s.profile.name='张三';s.selected=['gold']});const before=JSON.stringify(D.read());
assert.equal(I.set('en',true),true);assert.equal(b.doc.documentElement.lang,'en');assert.equal(b.gem.label.textContent,'Gem');assert.equal(b.labels[0].label.textContent,'Templates');assert.equal(b.labels[1].label.textContent,'Resume');assert.equal(b.labels[2].label.textContent,'Me');assert.match(b.node('#resume-screen').textContent,/Business/);assert.equal(b.calls.at(-1).p.language,'en');assert.equal(b.calls.at(-1).p.name,'张三');assert.equal(JSON.stringify(D.read()),before);
assert.equal(b.storage.get('goldy.resume.interface-language.explicit-choice'),'1');assert.equal(I.set('zh',true),true);assert.equal(b.labels[0].label.textContent,'模板');assert.equal(b.calls.at(-1).p.language,'zh');assert.equal(JSON.stringify(D.read()),before);
I.set('en',true);let final=boot('final',b.storage);assert.equal(final.gem.label.textContent,'Gem');assert.match(final.node('#resume-screen').textContent,/No final resume yet/);final.ctx.ResumeData.mutate(s=>s.finals.push({id:'fixture',profile:{...s.profile,language:'zh'},template:'gold',attachments:[],createdAt:1}));assert.equal(final.calls.at(-1).p.language,'zh');assert.match(final.node('#resume-screen').textContent,/Certificates and attachments/);assert.match(final.node('#resume-screen').textContent,/Upload attachments/);
for(const v of ['templates','final','me']){
  // My mounts separate UI; exercise only real i18n against a body-view fixture
  // here, with end-to-end actual DOM planned in the Playwright regression.
  b.doc.body.dataset.view=v;
  for(const lang of ['en','zh']){
    I.set(lang,true);I.sync();
    assert.equal(b.gem.label.textContent,'Gem',v+' '+lang);
    assert.deepEqual(b.labels.map(a=>a.label.textContent),lang==='en'?['Templates','Resume','Me']:['模板','简历','我的']);
  }
}
console.log('PASS: live/reload language, translated category/nav/final UI, draft headings language, unchanged source data and final document language');
