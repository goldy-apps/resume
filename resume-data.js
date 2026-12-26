(()=>{'use strict';
const KEY='goldy.resume.profile.v1:';
const blank=()=>({name:'',role:'',contact:'',summary:'',experience:[],education:[],skills:[],certificates:[],language:'zh'});
const text=(v,max=3000)=>typeof v==='string'?v.trim().slice(0,max):'';
const list=v=>Array.isArray(v)?v.filter(x=>typeof x==='string').map(x=>text(x)).filter(Boolean).slice(0,80):[];
function normalize(x){const d=blank();if(!x||typeof x!=='object')return d;for(const k of ['name','role','contact','summary'])d[k]=text(x[k]);for(const k of ['experience','education','skills','certificates'])d[k]=list(x[k]);d.language=x.language==='en'?'en':'zh';return d}
const empty=()=>({profile:blank(),selected:[],removed:[],trash:[],hidden:[],revision:0,finals:[],archivedTrash:[]});
const owner=()=>{const a=window.GoldyAccount;if(!a?.diagnostics?.().ready)return null;if(a.state()?.uid)return 'uid:'+a.state().uid;let id=sessionStorage.getItem('goldy.resume.guest.owner');if(!id){id=crypto.randomUUID();sessionStorage.setItem('goldy.resume.guest.owner',id)}return 'guest:'+id};
function storeFor(o){if(!o)throw Error('Account not ready');return o.startsWith('guest:')?sessionStorage:localStorage}
function read(o=owner()){if(!o)return empty();const raw=storeFor(o).getItem(KEY+o);if(!raw)return empty();const s=JSON.parse(raw);if(!s||typeof s!=='object'||!s.profile)throw Error('Invalid saved resume');return {...empty(),...s,profile:normalize(s.profile)}}
function mutate(fn,o=owner()){if(!o||o!==owner())throw Error('Account changed');const s=read(o),previous=normalize(s.profile);fn(s);if(JSON.stringify(previous)!==JSON.stringify(s.profile)&&s.trash.length){s.archivedTrash.push({id:crypto.randomUUID(),profile:previous,templates:[...s.trash],ts:Date.now()});s.trash=[]}s.revision++;storeFor(o).setItem(KEY+o,JSON.stringify(s));window.dispatchEvent(new Event('goldy:resume-change'));return s}
const keys={姓名:'name',名字:'name',name:'name','full name':'name',求职意向:'role',求职方向:'role',目标职位:'role',职位:'role',应聘岗位:'role',role:'role','job title':'role','objective':'role',联系方式:'contact',联系电话:'contact',邮箱:'contact',电话:'contact',手机:'contact',contact:'contact',email:'contact',phone:'contact',个人简介:'summary',自我评价:'summary',个人总结:'summary',职业概述:'summary',summary:'summary','professional summary':'summary','profile':'summary',工作经历:'experience',工作经验:'experience',实习经历:'experience',项目经历:'experience',experience:'experience','work experience':'experience','employment history':'experience',教育背景:'education',教育经历:'education',学历:'education',education:'education',专业技能:'skills',技能:'skills','skills':'skills','technical skills':'skills',证书:'certificates',资格证书:'certificates',荣誉证书:'certificates',certificates:'certificates',certifications:'certificates'};
const unique=a=>[...new Set(a)];
const labels={name:'姓名',role:'求职方向',contact:'联系方式',summary:'个人简介',experience:'工作经历',education:'教育背景',skills:'技能',certificates:'证书'};
function parse(raw,old,opts={}){
 const input=String(raw).trim().replace(/\r/g,'').replace(/([\p{Script=Han}])[ \t]+(?=[\p{Script=Han}])/gu,'$1');const d=normalize(old);let changed=new Set(),unknown=[],conflicts=[],section=null;
 const set=(k,v,replace=false)=>{v=String(v||'').trim().replace(/^[•●▪◆·\-]\s*/,'');if(!v)return;
 if(Array.isArray(d[k])){const next=v.split(k==='skills'?/[、；;，,\n]/:/[；;\n]/).map(x=>x.trim()).filter(Boolean);d[k]=replace?unique(next):unique([...d[k],...next]);}
 else if(k==='contact'&&d.contact&&!replace){d.contact=unique([...d.contact.split(' · '),v]).join(' · ')}
 else if(opts.imported&&d[k]&&d[k]!==v&&!replace){conflicts.push(labels[k]+'：'+v);return}
 else if(k==='summary'&&d.summary&&section==='summary'&&!replace){d.summary=unique([d.summary,v]).join('\n')}
 else d[k]=v;
 changed.add(k)};
 const escaped=Object.keys(keys).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
 const marker=new RegExp('([。；;，,])\\s*(?=(?:'+escaped+')\\s*[:：])','gi');
 const source=input.replace(marker,'\n');
 for(let line of source.split(/\n|[。；;]/).map(x=>x.trim()).filter(Boolean)){
  if(/^(?:个人简历|简历|个人资料|基本信息|Resume|Curriculum Vitae|CV)$/i.test(line)){section=null;continue}
  const m=line.match(/^(修改|改为|替换|补充|添加)?\s*([^:：]{1,35})\s*[:：]\s*(.*)$/);
  const key=m&&keys[m[2].trim().toLowerCase()];
  if(key){section=key;const replace=/修改|替换|改为/.test(m[1]||'');if(m[3]){set(key,m[3],replace);if(['name','role','contact'].includes(key))section=null}continue}
  const header=keys[line.replace(/[:：]\s*$/,'').trim().toLowerCase()];
  if(header){section=header;continue}
  let a=line.match(/^(?:我叫|我的名字叫|我的姓名是|my name is\s+)([^，,。；]+)(?:[，,](.*))?$/i);
  if(a){section=null;set('name',a[1]);line=a[2]||'';if(!line)continue}
  a=line.match(/(?:我想找|我想应聘|求职方向是|目标职位是|想做)([^，,。]+)/);
  if(a){section=null;set('role',a[1]);line=line.replace(a[0],'').replace(/^[，, ]+|[，, ]+$/g,'');if(!line)continue}
  if(section&&['experience','education','skills','certificates','summary'].includes(section)){set(section,line);continue}
  if(section&&['name','role','contact'].includes(section)){set(section,line);section=null;continue}
  for(const p of line.split(/[，,]/).map(x=>x.trim()).filter(Boolean)){
   let a=p.match(/(?:邮箱(?:是|为)?\s*)?([\w.+-]+@[\w.-]+\.[A-Za-z]{2,})/);
   if(a){set('contact',a[1]);continue}
   a=p.match(/(?:电话|手机|联系电话)(?:是|为)?\s*([+\d][\d ()-]{6,20})/);
   if(a){set('contact',a[1]);continue}
   if(/^(?:擅长|熟悉|精通|会使用|掌握|能熟练使用)/.test(p)){set('skills',p.replace(/^(?:擅长|熟悉|精通|会使用|掌握|能熟练使用)/,''));continue}
   if(/毕业|大学|学院|硕士|本科|博士|学历|学位|在读/.test(p)&&!/工作|担任|任职/.test(p)){set('education',p);continue}
   if(/^(?:获得|持有|取得|拥有).*(?:证书|资格证|执照)/.test(p)){set('certificates',p);continue}
   if(/工作|担任|任职|负责|创业|管理|经验|销售|实习|曾任/.test(p)){set('experience',p);continue}
   unknown.push(p)
  }
 }
 return {profile:normalize(d),changed:[...changed],unknown,conflicts};
}
// Conservative local language rules: never add achievements, numbers or qualifications.
function polishLine(v){return v.trim().replace(/^我(?:曾经|之前)?(?:在)/,'曾在').replace(/^我(?:主要)?负责/,'负责').replace(/^我(?:还)?参与/,'参与').replace(/^我(?:比较)?熟悉/,'熟悉').replace(/^我会使用/,'会使用').replace(/^主要就是负责/,'负责').replace(/^I was responsible for /i,'Responsible for ').replace(/^I helped with /i,'Assisted with ').replace(/^I worked as /i,'Worked as ').replace(/[ \t]+/g,' ')}
function polish(profile){const p=normalize(profile);for(const k of ['experience','education','skills','certificates'])p[k]=p[k].map(polishLine);p.summary=polishLine(p.summary);return p}
function localReply(raw,o){const input=String(raw).trim();const s=read(o);if(/^(?:查看|显示|预览)(?:我的)?简历[。！!]?$/u.test(input))return {ok:true,text:'请打开「模板」查看当前模板效果。'};
 if(/^(?:你好|嗨|hello|hi)[！!。 ]*$/i.test(input))return {ok:true,text:'你好！请告诉我你的姓名、求职方向、工作经历、学历和技能。我会将能准确识别的内容填入简历。'};
 if(/^(?:请|帮我|请帮我)?(?:润色|优化)(?:一下)?(?:我的|现有)?(?:简历|内容)?[。！!]?$/u.test(input)){const next=polish(s.profile);if(JSON.stringify(next)===JSON.stringify(s.profile))return {ok:true,text:'目前没有可安全改写的表达。你可以补充具体职责或成果，我不会虚构经历。'};mutate(a=>a.profile=next,o);return {ok:true,actionResult:{committed:true},text:'已优化现有简历表达，保留原有事实。所有模板已更新。'}}
 const p=parse(input,s.profile);if(!p.changed.length)return {ok:false,text:'这段内容暂时无法准确分类，未修改简历。请补充具体资料，例如「工作经历：2020年至今，某公司，销售经理」。Gem 本地模式不会猜测。'};
 mutate(a=>a.profile=polish(p.profile),o);
 const labels={name:'姓名',role:'求职方向',contact:'联系方式',summary:'个人简介',experience:'工作经历',education:'教育背景',skills:'技能',certificates:'证书'};
 return {ok:true,actionResult:{committed:true},text:'已保存并填充：'+p.changed.map(k=>labels[k]).join('、')+'。打开「模板」可查看所有模板。'+(p.unknown.length?'\n未能确认分类：'+p.unknown.join('；')+'。请说明这些内容属于哪一项。':'')};
}
function importLocal(raw,o){if(!o||o!==owner())throw Error('账号已切换');const p=parse(raw,read(o).profile,{imported:true});if(p.changed.length)mutate(s=>s.profile=polish(p.profile),o);return {ok:!!p.changed.length,text:(p.changed.length?'已在本机填写：'+p.changed.map(k=>labels[k]).join('、')+'。打开「模板」查看。':'没有可确认的新字段，未改动简历。')+(p.conflicts.length?'\n已有资料不同，未覆盖：'+p.conflicts.join('；'):'')+(p.unknown.length?'\n请确认以下内容的分类：'+p.unknown.join('；'):'')};}
window.ResumeData={blank,normalize,owner,read,mutate,parse,polish,localReply,importLocal};
})();
