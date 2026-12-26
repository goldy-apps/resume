(()=>{'use strict';
const KEY='goldy.resume.profile.v1:';
const blank=()=>({name:'',role:'',contact:'',age:'',educationLevel:'',yearsExperience:'',location:'',targetSalary:'',availability:'',summary:'',advantages:[],experience:[],education:[],skills:[],certificates:[],language:'zh'});
const facts=['age','educationLevel','yearsExperience','location','targetSalary','availability'];
const scalarFields=['name','role','contact',...facts,'summary'],listFields=['advantages','experience','education','skills','certificates'];
const text=(v,max=3000)=>typeof v==='string'?v.trim().slice(0,max):'';
const list=v=>Array.isArray(v)?v.filter(x=>typeof x==='string').map(x=>text(x)).filter(Boolean).slice(0,80):[];
function normalize(x){const d=blank();if(!x||typeof x!=='object')return d;for(const k of scalarFields)d[k]=text(x[k],facts.includes(k)?180:3000);for(const k of listFields)d[k]=list(x[k]);d.language=x.language==='en'?'en':'zh';return d}
const empty=()=>({profile:blank(),selected:[],removed:[],trash:[],hidden:[],revision:0,finals:[],archivedTrash:[]});
const owner=()=>{const a=window.GoldyAccount;if(!a?.diagnostics?.().ready)return null;if(a.state()?.uid)return 'uid:'+a.state().uid;let id=sessionStorage.getItem('goldy.resume.guest.owner');if(!id){id=crypto.randomUUID();sessionStorage.setItem('goldy.resume.guest.owner',id)}return 'guest:'+id};
function storeFor(o){if(!o)throw Error('Account not ready');return o.startsWith('guest:')?sessionStorage:localStorage}
function read(o=owner()){if(!o)return empty();const raw=storeFor(o).getItem(KEY+o);if(!raw)return empty();const s=JSON.parse(raw);if(!s||typeof s!=='object'||!s.profile)throw Error('Invalid saved resume');return {...empty(),...s,profile:normalize(s.profile)}}
function mutate(fn,o=owner()){if(!o||o!==owner())throw Error('Account changed');const s=read(o),previous=normalize(s.profile);fn(s);if(JSON.stringify(previous)!==JSON.stringify(s.profile)&&s.trash.length){s.archivedTrash.push({id:crypto.randomUUID(),profile:previous,templates:[...s.trash],ts:Date.now()});s.trash=[]}s.revision++;storeFor(o).setItem(KEY+o,JSON.stringify(s));window.dispatchEvent(new Event('goldy:resume-change'));return s}
const keys={姓名:'name',名字:'name',name:'name','full name':'name',求职意向:'role',求职方向:'role',目标职位:'role',职位:'role',应聘岗位:'role',role:'role','job title':'role',objective:'role','target role':'role','career objective':'role',联系方式:'contact',联系电话:'contact',邮箱:'contact',电话:'contact',手机:'contact',contact:'contact',email:'contact',phone:'contact',年龄:'age',age:'age',学历:'educationLevel',最高学历:'educationLevel','education level':'educationLevel','highest education':'educationLevel','degree level':'educationLevel',工龄:'yearsExperience',工作年限:'yearsExperience',工作年资:'yearsExperience','years of experience':'yearsExperience','years experience':'yearsExperience','experience years':'yearsExperience',期望地点:'location',期望城市:'location',目标地点:'location',求职地点:'location','desired location':'location','preferred location':'location','target location':'location',期望薪资:'targetSalary',期望工资:'targetSalary','desired salary':'targetSalary','expected salary':'targetSalary','target salary':'targetSalary',到岗时间:'availability',求职状态:'availability',到职时间:'availability',availability:'availability','available from':'availability','job status':'availability',个人简介:'summary',自我评价:'summary',个人总结:'summary',职业概述:'summary',summary:'summary','professional summary':'summary',profile:'summary',个人优势:'advantages',优势:'advantages',个人特长:'advantages',strengths:'advantages','personal strengths':'advantages','key strengths':'advantages',工作经历:'experience',工作经验:'experience',实习经历:'experience',项目经历:'experience',experience:'experience','work experience':'experience','employment history':'experience','professional experience':'experience',教育背景:'education',教育经历:'education',教育:'education',education:'education','educational background':'education','education history':'education',专业技能:'skills',职业专业技能:'skills',核心职业能力:'skills',职业技能:'skills',技能:'skills',skills:'skills','technical skills':'skills','professional skills':'skills','core competencies':'skills',证书:'certificates',资格证书:'certificates',荣誉证书:'certificates',职业资格:'certificates',certificates:'certificates',certifications:'certificates','qualifications and certificates':'certificates'};
const unique=a=>[...new Set(a)];
const labels={name:'姓名',role:'求职方向',contact:'联系方式',age:'年龄',educationLevel:'学历',yearsExperience:'工作年限',location:'期望地点',targetSalary:'期望薪资',availability:'到岗时间',summary:'个人简介',advantages:'个人优势',experience:'工作经历',education:'教育背景',skills:'技能',certificates:'证书'};
// Strip only structural Markdown marks, not facts or arbitrary literal characters.
function markdown(v){return String(v||'').trim().replace(/^\s*(?:#{1,6}\s+|(?:[-*+•●▪◆·]|\d{1,3}[.)、])\s+)/,'').replace(/\*\*([^*\n]+)\*\*/g,'$1').replace(/__([^_\n]+)__/g,'$1').replace(/(?<!\w)\*([^*\n]+)\*(?!\w)/g,'$1').trim()}
const degreePat=/(?:初中|高中|中专|职高|技校|大专|专科|本科|学士(?:学位)?|硕士(?:学位)?|研究生|博士(?:学位)?|associate(?: degree)?|diploma|high school|bachelor(?:'s)?(?: degree)?|master(?:'s)?(?: degree)?|doctorate|ph\.?d\.?)/i;
const isDegree=x=>{const m=String(x).trim().match(degreePat);return !!m&&m[0].length===String(x).trim().length};
const durationPat=/^(?:拥有|具有|工作(?:经验|年限)?[：:\s]*)?\s*(?:约|近|超过|逾)?\s*\d+(?:\.\d+)?\s*(?:[-–—~至]\s*\d+(?:\.\d+)?\s*)?(?:(?:\+|以上)?\s*年(?:以上|左右)?(?:\s*(?:工作)?经验)?|(?:\+\s*)?years?(?:\s*\+)?(?:\s+of\s+(?:work\s+)?experience)?)$/i;
const agePat=/^(?:年龄[：:\s]*)?\s*\d{1,3}\s*(?:岁|years? old|yrs? old)$/i;
const genericTitle=/^(?:个人简历|简历|个人资料|基本信息|基本资料|Resume|Curriculum Vitae|CV|Personal details|Personal information)$/i;
function possibleName(line){return /^(?:[\p{Script=Han}]{2,6}|[A-Za-z][A-Za-z.'’-]*(?:[ \t]+[A-Za-z][A-Za-z.'’-]*){1,4})$/u.test(line)&&!/(?:简历|求职|技能|工作|学历|证书|优势|经验|职位|销售|客户|负责|市场|项目|resume|experience|summary|skills|certificates)/i.test(line)}
const pendingCert=/(?:待(?:本人)?(?:补充|确认|核实)|待核实|尚未|未取得|未持有|暂无|无证书|没有证书|可以询问|建议(?:补充|考取|询问)|是否持有|实际持有|不能凭|不确定|to be (?:confirmed|verified|added)|not (?:held|verified|confirmed)|none|no certificates|pending|suggested)/i;
const compare=x=>markdown(x).replace(/[\s，,。；;！!：:、.]/g,'').toLowerCase();
function parse(raw,old,opts={}){
 const input=String(raw||'').trim().replace(/\r/g,'').replace(/([\p{Script=Han}])[ \t]+(?=[\p{Script=Han}])/gu,'$1');const d=normalize(old),prior=normalize(old);let changed=new Set(),unknown=[],conflicts=[],section=null,certificatePending=false,documentStart=true;
 // ChatGPT writing blocks have advisory prose outside. Only the explicitly
 // enclosed resume document is imported; never treat suggested certificates as held.
 const wrapped=/^\s*:::\s*writing(?:\{|\s*$)/mi.test(input);let inside=!wrapped;
 const set=(k,v,replace=false,splitSkills=true)=>{v=markdown(v);if(!v)return;
  if(k==='certificates'&&(certificatePending||pendingCert.test(v))){unknown.push(v);certificatePending=true;return}
  // “学历：某大学本科” is a genuine education detail, not merely a level.
  if(facts.includes(k)&&(/^(?:未知|未提供|待(?:补充|确认|核实)|不知道|unknown|not provided|to be confirmed|n\/?a)$/i.test(v)||/[?？]$/.test(v))){unknown.push(v);return}
  if(k==='educationLevel'&&!isDegree(v)){const level=v.match(degreePat);if(level&&/(?:大学|学院|学校|university|college|(?:19|20)\d{2})/i.test(v)){set('education',v,replace,false);v=level[0]}}
  if(k==='experience'&&durationPat.test(v)){set('yearsExperience',v,replace);return}
  const before=JSON.stringify(d[k]);
  if(Array.isArray(d[k])){const next=v.split(k==='skills'&&splitSkills?/[、；;，,\n]/:/[；;\n]/).map(markdown).filter(Boolean);d[k]=replace?unique(next):unique([...d[k],...next]);}
  else if(k==='contact'&&d.contact&&!replace)d.contact=unique([...d.contact.split(' · '),v]).join(' · ');
  else if(opts.imported&&d[k]&&d[k]!==v&&!replace){conflicts.push(labels[k]+'：'+v);return}
  else if(k==='summary'&&d.summary&&section==='summary'&&!replace)d.summary=unique([...d.summary.split('\n'),v]).join('\n');
  else d[k]=v;
  if(before!==JSON.stringify(d[k]))changed.add(k)
 };
 const escaped=Object.keys(keys).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
 const marker=new RegExp('([。；;，,｜|])\\s*(?=(?:'+escaped+')\\s*[:：])','gi');
 const basicToken=(value)=>{const v=markdown(value);if(agePat.test(v)){set('age',v);return true}if(isDegree(v)){set('educationLevel',v);return true}if(durationPat.test(v)){set('yearsExperience',v);return true}return false};
 const switchSection=k=>{section=k;certificatePending=false};
 for(const rawLine of input.split('\n')){
  const source=rawLine.trim();if(!source)continue;
  if(/^:::\s*writing(?:\{|\s*$)/i.test(source)){inside=true;switchSection(null);documentStart=true;continue}if(/^:::\s*$/.test(source)){inside=!wrapped;switchSection(null);continue}if(!inside)continue;
  if(/^[-*_]{3,}\s*$/.test(source)){switchSection(null);continue}
  const heading=source.match(/^#{1,6}\s+/)?.[0]?.trim().length||0;
  for(let line of markdown(source).replace(marker,'\n').split('\n').map(markdown).filter(Boolean)){
   if(genericTitle.test(line)){switchSection(null);continue}
   const m=line.match(/^(修改|改为|替换|补充|添加)?\s*([^:：]{1,45})\s*[:：]\s*(.*)$/);const key=m&&keys[m[2].trim().toLowerCase()];
   if(key){switchSection(key);if(m[3]){set(key,m[3],/修改|替换|改为/.test(m[1]||''));if((key!=='summary'&&!listFields.includes(key))||(key==='experience'&&durationPat.test(markdown(m[3]))))switchSection(null)}documentStart=false;continue}
   const header=keys[line.replace(/[:：]\s*$/,'').trim().toLowerCase()];if(header){switchSection(header);documentStart=false;continue}
   // A real first H1 name is a basic field; H2/3 headings inside experience
   // are company/job titles. Unknown top-level headings never extend the prior section.
   if(documentStart&&heading===1&&possibleName(line.replace(/[｜|·]\s*个人简历$/,''))){set('name',line.replace(/[｜|·]\s*个人简历$/,''));switchSection(null);documentStart=false;continue}
   documentStart=false;
   const parts=line.split(/[｜|]/).map(markdown).filter(Boolean);
   if(parts.length>1&&parts.every(p=>agePat.test(p)||isDegree(p)||durationPat.test(p))){parts.forEach(basicToken);switchSection(null);continue}
   if(basicToken(line)){if(section&&!listFields.includes(section))switchSection(null);continue}
   let a=line.match(/^(?:我叫|我的名字叫|我的姓名是|my name is\s+)([^，,。；]+)(?:[，,](.*))?$/i);
   if(a){switchSection(null);set('name',a[1]);line=a[2]||'';if(!line)continue}
   a=line.match(/(?:我想找|我想应聘|求职方向是|目标职位是|想做)([^，,。]+)/);
   if(a&&!section){set('role',a[1]);line=line.replace(a[0],'').replace(/^[，, ]+|[，, ]+$/g,'');if(!line)continue}
   if(heading===1||heading===2){unknown.push(line);switchSection(null);continue}
   if(section&&(section==='summary'||listFields.includes(section))){set(section,line,false,!/^\s*(?:[-*+•●▪◆·]|\d+[.)、])\s+/.test(source));continue}
   if(section&&scalarFields.includes(section)){set(section,line);switchSection(null);continue}
   for(const p of line.split(/[，,]/).map(markdown).filter(Boolean)){
    if(basicToken(p))continue;
    let a=p.match(/(?:邮箱(?:是|为)?\s*)?([\w.+-]+@[\w.-]+\.[A-Za-z]{2,})/);if(a){set('contact',a[1]);continue}
    a=p.match(/(?:电话|手机|联系电话)(?:是|为)?\s*([+\d][\d ()-]{6,20})/);if(a){set('contact',a[1]);continue}
    if(/^(?:擅长|熟悉|精通|会使用|掌握|能熟练使用)/.test(p)){set('skills',p.replace(/^(?:擅长|熟悉|精通|会使用|掌握|能熟练使用)/,''));continue}
    if(/毕业|大学|学院|硕士|本科|博士|学历|学位|在读/.test(p)&&!/工作|担任|任职/.test(p)){set('education',p);continue}
    if(/^(?:获得|持有|取得|拥有).*(?:证书|资格证|执照)/.test(p)&&!pendingCert.test(p)){set('certificates',p);continue}
    if(/(?:在.{1,40}(?:工作|任职)|担任|任职|负责|参与|创业|实习|曾任|(?:19|20)\d{2}.*(?:公司|职位|岗位|至今))/.test(p)){set('experience',p);continue}
    unknown.push(p)
   }
  }
 }
 // De-duplicate only newly entered identical advantage statements versus the
 // summary. Old saved facts and immutable final documents are never removed.
 const summaryLines=new Set(d.summary.split(/\n|[。；;]/).map(compare).filter(Boolean));const existing=new Set(prior.advantages);
 d.advantages=d.advantages.filter(x=>existing.has(x)||!summaryLines.has(compare(x)));if(JSON.stringify(d.advantages)===JSON.stringify(prior.advantages))changed.delete('advantages');
 return {profile:normalize(d),changed:[...changed],unknown:unique(unknown),conflicts:unique(conflicts)};
}
// Conservative local language rules: never add achievements, numbers or qualifications.
function polishLine(v){return v.trim().replace(/^我(?:曾经|之前)?(?:在)/,'曾在').replace(/^我(?:主要)?负责/,'负责').replace(/^我(?:还)?参与/,'参与').replace(/^我(?:比较)?熟悉/,'熟悉').replace(/^我会使用/,'会使用').replace(/^主要就是负责/,'负责').replace(/^I was responsible for /i,'Responsible for ').replace(/^I helped with /i,'Assisted with ').replace(/^I worked as /i,'Worked as ').replace(/[ \t]+/g,' ')}
function polish(profile){const p=normalize(profile);for(const k of listFields)p[k]=p[k].map(polishLine);p.summary=polishLine(p.summary);return p}
function localReply(raw,o){const input=String(raw).trim();const s=read(o);if(/^(?:查看|显示|预览)(?:我的)?简历[。！!]?$/u.test(input))return {ok:true,text:'请打开「模板」查看当前模板效果。'};
 if(/^(?:你好|嗨|hello|hi)[！!。 ]*$/i.test(input))return {ok:true,text:'你好！请告诉我你的姓名、求职方向、工作经历、学历和技能。我会将能准确识别的内容填入简历。'};
 if(/^(?:请|帮我|请帮我)?(?:润色|优化)(?:一下)?(?:我的|现有)?(?:简历|内容)?[。！!]?$/u.test(input)){const next=polish(s.profile);if(JSON.stringify(next)===JSON.stringify(s.profile))return {ok:true,text:'目前没有可安全改写的表达。你可以补充具体职责或成果，我不会虚构经历。'};mutate(a=>a.profile=next,o);return {ok:true,actionResult:{committed:true},text:'已优化现有简历表达，保留原有事实。所有模板已更新。'}}
 const p=parse(input,s.profile);if(!p.changed.length)return {ok:false,text:'这段内容暂时无法准确分类，未修改简历。请补充具体资料，例如「工作经历：2020年至今，某公司，销售经理」。Gem 本地模式不会猜测。'};
 mutate(a=>a.profile=polish(p.profile),o);
 return {ok:true,actionResult:{committed:true},text:'已保存并填充：'+p.changed.map(k=>labels[k]).join('、')+'。打开「模板」可查看所有模板。'+(p.unknown.length?'\n未能确认分类：'+p.unknown.join('；')+'。请说明这些内容属于哪一项。':'')};
}
function importLocal(raw,o){if(!o||o!==owner())throw Error('账号已切换');const p=parse(raw,read(o).profile,{imported:true});if(p.changed.length)mutate(s=>s.profile=polish(p.profile),o);return {ok:!!p.changed.length,text:(p.changed.length?'已在本机填写：'+p.changed.map(k=>labels[k]).join('、')+'。打开「模板」查看。':'没有可确认的新字段，未改动简历。')+(p.conflicts.length?'\n已有资料不同，未覆盖：'+p.conflicts.join('；'):'')+(p.unknown.length?'\n请确认以下内容的分类：'+p.unknown.join('；'):'')};}
function isPristine(o=owner()){if(!o||o!==owner()||!o.startsWith('uid:'))return false;const user=window.GoldyAccount?.state?.();if(!user?.emailVerified||'uid:'+user.uid!==o)return false;try{const raw=storeFor(o).getItem(KEY+o);if(raw===null)return true;const s=read(o);return s.revision===0&&JSON.stringify(s)===JSON.stringify(empty())}catch{return false}}
function restorePristine(s,o=owner()){if(!isPristine(o)||!s||!Number.isSafeInteger(s.revision)||s.revision<0)throw Error('restore_requires_pristine_account');const next={...empty(),...s,profile:normalize(s.profile)};storeFor(o).setItem(KEY+o,JSON.stringify(next));window.dispatchEvent(new Event('goldy:resume-change'));return next}
window.ResumeData={blank,normalize,owner,read,mutate,parse,polish,localReply,importLocal,isPristine,restorePristine};
})();
