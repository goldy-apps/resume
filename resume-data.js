(()=>{'use strict';
const KEY='goldy.resume.profile.v1:';
const blank=()=>({name:'',role:'',contact:'',age:'',educationLevel:'',yearsExperience:'',location:'',targetSalary:'',availability:'',summary:'',advantages:[],experience:[],education:[],skills:[],certificates:[],language:'zh'});
const facts=['age','educationLevel','yearsExperience','location','targetSalary','availability'];
const scalarFields=['name','role','contact',...facts,'summary'],listFields=['advantages','experience','education','skills','certificates'];
const text=(v,max=3000)=>typeof v==='string'?v.trim().slice(0,max):'';
const list=v=>Array.isArray(v)?v.filter(x=>typeof x==='string').map(x=>text(x)).filter(Boolean).slice(0,80):[];
// Rendering and new list input share one conservative rule. Only detached
// unordered list markers at the start of an item are decoration. Keep numbered
// lists, semantic stars, C++, signed numbers and all non-list fields as supplied.
const unorderedPrefix=/^(?:[•●▪◦◆‣∙]\s*|[*·]\s+|[+-](?:[ \t]+)(?![ \t]*\d))/u;
function plainListItem(v){let out=typeof v==='string'?v.trim():'';let previous;do{previous=out;out=out.replace(unorderedPrefix,'').trimStart()}while(out!==previous);return out}
// Explicit new input only. normalize()/read() remain lossless for existing list
// content, so an unrelated write or backup never silently cleans stored source.
function normalizeInput(x){const d=normalize(x);for(const k of listFields)d[k]=[...new Set(d[k].map(plainListItem).filter(Boolean))];return d}

function normalize(x){const d=blank();if(!x||typeof x!=='object')return d;for(const k of scalarFields)d[k]=text(x[k],facts.includes(k)?180:3000);for(const k of listFields)d[k]=list(x[k]);d.language=x.language==='en'?'en':'zh';return d}
const empty=()=>({profile:blank(),selected:[],removed:[],trash:[],hidden:[],revision:0,finals:[],archivedTrash:[]});
const owner=()=>{const a=window.GoldyAccount;if(!a?.diagnostics?.().ready)return null;if(a.state()?.uid)return 'uid:'+a.state().uid;let id=sessionStorage.getItem('goldy.resume.guest.owner');if(!id){id=crypto.randomUUID();sessionStorage.setItem('goldy.resume.guest.owner',id)}return 'guest:'+id};
function storeFor(o){if(!o)throw Error('Account not ready');return o.startsWith('guest:')?sessionStorage:localStorage}
function read(o=owner()){if(!o)return empty();if(o!==owner())throw Error('Account changed');const raw=storeFor(o).getItem(KEY+o);if(!raw)return empty();const s=JSON.parse(raw);if(!s||typeof s!=='object'||!s.profile)throw Error('Invalid saved resume');return {...empty(),...s,profile:normalize(s.profile)}}
const historyKey=o=>'goldy.resume.text-history.v1:'+o;
function versions(o=owner()){
 if(!o||o!==owner()||!o.startsWith('uid:'))return [];
 try{const a=JSON.parse(localStorage.getItem(historyKey(o))||'[]');return Array.isArray(a)?a:[]}catch{return []}
}
function archive(o,prior,s){
 if(!o.startsWith('uid:'))return;
 try{
 const rows=[],add=(p,title,template)=>{if(p&&Object.entries(p).some(([k,v])=>k!=='language'&&v?.length))rows.push({profile:normalize(p),title,template,ts:Date.now()})};
 if(JSON.stringify(prior.profile)!==JSON.stringify(s.profile))add(prior.profile,prior.profile.role,'gold');
 for(const f of prior.finals){const next=s.finals.find(x=>x.id===f.id);if(next&&JSON.stringify(f.profile)!==JSON.stringify(next.profile))add(f.profile,f.title||f.profile.role,f.template)}
 if(!rows.length)return;
 const a=[...rows,...versions(o)].slice(0,10);
 while(a.length&&JSON.stringify(a).length>150000)a.pop();
 if(a.length)localStorage.setItem(historyKey(o),JSON.stringify(a))
 }catch{}
}
function mutate(fn,o=owner()){if(!o||o!==owner())throw Error('Account changed');const s=read(o),prior=JSON.parse(JSON.stringify(s)),previous=normalize(s.profile);fn(s);if(JSON.stringify(previous)!==JSON.stringify(s.profile)&&s.trash.length){s.archivedTrash.push({id:crypto.randomUUID(),profile:previous,templates:[...s.trash],ts:Date.now()});s.trash=[]}s.revision++;try{storeFor(o).setItem(KEY+o,JSON.stringify(s))}catch(e){if(e.name!=='QuotaExceededError'||!o.startsWith('uid:'))throw e;localStorage.removeItem(historyKey(o));storeFor(o).setItem(KEY+o,JSON.stringify(s))}
 archive(o,prior,s);window.dispatchEvent(new Event('goldy:resume-change'));return s}
const keys={姓名:'name',名字:'name',name:'name','full name':'name',求职意向:'role',求职方向:'role',目标职位:'role',职位:'role',应聘岗位:'role',role:'role','job title':'role',objective:'role','target role':'role','career objective':'role',联系方式:'contact',联系电话:'contact',邮箱:'contact',电话:'contact',手机:'contact',contact:'contact',email:'contact',phone:'contact',年龄:'age',age:'age',学历:'educationLevel',最高学历:'educationLevel','education level':'educationLevel','highest education':'educationLevel','degree level':'educationLevel',工龄:'yearsExperience',工作年限:'yearsExperience',工作年资:'yearsExperience','years of experience':'yearsExperience','years experience':'yearsExperience','experience years':'yearsExperience',期望地点:'location',期望城市:'location',目标地点:'location',求职地点:'location','desired location':'location','preferred location':'location','target location':'location',期望薪资:'targetSalary',期望工资:'targetSalary','desired salary':'targetSalary','expected salary':'targetSalary','target salary':'targetSalary',到岗时间:'availability',求职状态:'availability',到职时间:'availability',availability:'availability','available from':'availability','job status':'availability',个人简介:'summary',自我评价:'summary',个人总结:'summary',职业概述:'summary',summary:'summary','professional summary':'summary',profile:'summary',个人优势:'advantages',优势:'advantages',个人特长:'advantages',strengths:'advantages','personal strengths':'advantages','key strengths':'advantages',工作经历:'experience',工作经验:'experience',实习经历:'experience',项目经历:'experience',experience:'experience','work experience':'experience','employment history':'experience','professional experience':'experience',教育背景:'education',教育经历:'education',教育:'education',education:'education','educational background':'education','education history':'education',专业技能:'skills',职业专业技能:'skills',核心职业能力:'skills',职业技能:'skills',技能:'skills',skills:'skills','technical skills':'skills','professional skills':'skills','core competencies':'skills',证书:'certificates',资格证书:'certificates',荣誉证书:'certificates',职业资格:'certificates',certificates:'certificates',certifications:'certificates','qualifications and certificates':'certificates'};
const unique=a=>[...new Set(a)];
const labels={name:'姓名',role:'求职方向',contact:'联系方式',age:'年龄',educationLevel:'学历',yearsExperience:'工作年限',location:'期望地点',targetSalary:'期望薪资',availability:'到岗时间',summary:'个人简介',advantages:'个人优势',experience:'工作经历',education:'教育背景',skills:'技能',certificates:'证书'};
// Strip only structural Markdown marks, not facts or arbitrary literal characters.
function markdown(v,stripMarker=true){let out=String(v||'').trim().replace(/^#{1,6}\s+/,'');if(stripMarker)out=out.replace(unorderedPrefix,'');return out.replace(/\*\*([^*\n]+)\*\*/g,'$1').replace(/__([^_\n]+)__/g,'$1').replace(/(?<!\w)\*([^*\n]+)\*(?!\w)/g,'$1').trim()}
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
 const set=(k,v,replace=false,splitSkills=true)=>{v=markdown(v,listFields.includes(k));if(listFields.includes(k))v=plainListItem(v);if(!v)return;
  if(k==='certificates'&&(certificatePending||pendingCert.test(v))){unknown.push(v);certificatePending=true;return}
  // “学历：某大学本科” is a genuine education detail, not merely a level.
  if(facts.includes(k)&&(/^(?:未知|未提供|待(?:补充|确认|核实)|不知道|unknown|not provided|to be confirmed|n\/?a)$/i.test(v)||/[?？]$/.test(v))){unknown.push(v);return}
  if(k==='educationLevel'&&!isDegree(v)){const level=v.match(degreePat);if(level&&/(?:大学|学院|学校|university|college|(?:19|20)\d{2})/i.test(v)){set('education',v,replace,false);v=level[0]}}
  if(k==='experience'&&durationPat.test(v)){set('yearsExperience',v,replace);return}
  const before=JSON.stringify(d[k]);
  if(Array.isArray(d[k])){const next=unique(v.split(k==='skills'&&splitSkills?/[、；;，,\n]/:/[；;\n]/).map(x=>plainListItem(markdown(x))).filter(Boolean));if(replace)d[k]=next;else{const known=new Set(d[k].map(plainListItem));for(const value of next)if(!known.has(value)){d[k].push(value);known.add(value)}}}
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
  for(let line of markdown(source).replace(marker,'\n').split('\n').map(x=>markdown(x)).filter(Boolean)){
   if(genericTitle.test(line)){switchSection(null);continue}
   const m=line.match(/^(修改|改为|替换|补充|添加)?\s*([^:：]{1,45})\s*[:：]\s*(.*)$/);const key=m&&keys[m[2].trim().toLowerCase()];
   if(key){switchSection(key);if(m[3]){set(key,m[3],/修改|替换|改为/.test(m[1]||''));if((key!=='summary'&&!listFields.includes(key))||(key==='experience'&&durationPat.test(markdown(m[3]))))switchSection(null)}documentStart=false;continue}
   const header=keys[line.replace(/[:：]\s*$/,'').trim().toLowerCase()];if(header){switchSection(header);documentStart=false;continue}
   // A real first H1 name is a basic field; H2/3 headings inside experience
   // are company/job titles. Unknown top-level headings never extend the prior section.
   if(documentStart&&heading===1&&possibleName(line.replace(/[｜|·]\s*个人简历$/,''))){set('name',line.replace(/[｜|·]\s*个人简历$/,''));switchSection(null);documentStart=false;continue}
   documentStart=false;
   const parts=line.split(/[｜|]/).map(x=>markdown(x)).filter(Boolean);
   if(parts.length>1&&parts.every(p=>agePat.test(p)||isDegree(p)||durationPat.test(p))){parts.forEach(basicToken);switchSection(null);continue}
   if(basicToken(line)){if(section&&!listFields.includes(section))switchSection(null);continue}
   let a=line.match(/^(?:我叫|我的名字叫|我的姓名是|my name is\s+)([^，,。；]+)(?:[，,](.*))?$/i);
   if(a){switchSection(null);set('name',a[1]);line=a[2]||'';if(!line)continue}
   a=line.match(/(?:我想找|我想应聘|求职方向是|目标职位是|想做)([^，,。]+)/);
   if(a&&!section){set('role',a[1]);line=line.replace(a[0],'').replace(/^[，, ]+|[，, ]+$/g,'');if(!line)continue}
   if(heading===1||heading===2){unknown.push(line);switchSection(null);continue}
   if(section&&(section==='summary'||listFields.includes(section))){set(section,line,false,!/^\s*(?:[-*+•●▪◆·]|\d+[.)、])\s+/.test(source));continue}
   if(section&&scalarFields.includes(section)){set(section,line);switchSection(null);continue}
   for(const p of line.split(/[，,]/).map(x=>markdown(x)).filter(Boolean)){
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
// Conversation-local draft operations. Never persist pending instructions or execute document text.
let dialogue=null;
function isPlaceholder(v){
 const x=markdown(String(v)).normalize('NFKC').trim().replace(/^[「【\[（(]|[」】\]）)。.!！]+$/gu,'').trim();
 return /^(?:待(?:本人|用户)?(?:补充(?:及核实|完善)?|填写|核实|确认|完善|提供|添加)|暂无资料|尚未填写|未填写|请(?:输入|填写|补充)(?:姓名|联系方式|电话|邮箱|求职意向|证书|学校|工作经历)?|TBD|to be (?:confirmed|completed)|your name|占位符|X{3,}|_{3,})$/i.test(x)
}
const editTargets={...labels,role:'职位',skills:'技能',targetSalary:'期望薪资'};
const coachKey=o=>'goldy.resume.coach.v1.'+o;
function preferences(o){
 try{const v=JSON.parse(storeFor(o).getItem(coachKey(o))||'{}');return {rank:v.rank!==false,aliases:Object.entries(v.aliases||{}).slice(0,20).filter(([a,b])=>/^[一-龥]{2,12}$/.test(a)&&['专业技能','工作经历','个人优势','求职方向'].includes(b))}}
 catch{return {rank:true,aliases:[]}}
}
function coached(raw,o){
 const {aliases}=preferences(o);
 return raw.split('\n').map(line=>{
  const m=line.match(/^\s*([一-龥]{2,12})\s*[:：](.+)$/),pair=m&&aliases.find(([a])=>a===m[1]);
  return pair?pair[1]+'：'+m[2]:line
 }).join('\n')
}
function arrange(p,o){
 const seen=new Set(),groups=[
 [/销售|商务|业务拓展/,/销售|商务|客户|回款|谈判|渠道|签约|拓展/],
 [/法务|风控|催收/,/法务|合同|风险|合规|催收|债务|纠纷/],
 [/电工|电气|施工/,/电气|线路|设备|施工|布线|故障/],
 [/行政|文员/,/办公|档案|文书|会议|Excel|Word/i]
 ].filter(([r])=>r.test(p.role));
 const skills=p.skills.filter(v=>{
  const key=v.trim().replace(/[。；;]+$/,'').trim();
  if(!key||isPlaceholder(v)||seen.has(key))return false;
  seen.add(key);return true
 });
 const score=v=>groups.some(([,r])=>r.test(v));
 if(preferences(o).rank)skills.sort((a,b)=>Number(score(b))-Number(score(a)));
 return {...p,skills}
}
function guide(p){
 if(!p.role)return '想投什么岗位？告诉我求职方向，我可以调整技能顺序。';
 if(!p.summary&&p.skills.length)return '可以说“帮我写一段个人简介”，我会先给你看草稿。';
 if(!p.experience.length)return '最近一份工作主要负责什么？可以从一件具体的事说起。';
 if(!p.experience.some(v=>/[%％]|\d+\s*(?:万|元|位|家|个|单|项)/.test(v)))return /销售|商务/.test(p.role)?'有没有可以核实的客户数、签约量或回款金额？没有也可以跳过。':'能举一个具体的工作成果吗？没有数字也可以描述解决了什么问题。';
 return ''
}
function smartEdit(input,o,thread,s){
 if(!dialogue||dialogue.owner!==o||dialogue.thread!==thread)dialogue={owner:o,thread};
 const d=dialogue,p=s.profile;
 const pending=d.pending;delete d.pending;
 const message=text=>({ok:false,text});
 const commit=(next,text)=>{
  if(JSON.stringify(next)===JSON.stringify(p))return message('草稿已经是这个内容，没有重复写入。');
  const updated=mutate(a=>{if(a.revision!==s.revision)throw Error('draft_changed');a.profile=next},o);
  d.undo={before:p,revision:updated.revision};
  return {ok:true,text:text+'。需要恢复可以说“撤销”。',actionResult:{committed:true}}
 };
 if(!input||input.includes('\n')||input.length>300)return null;
 const cmd=input.normalize('NFKC').replace(/[\s,。!！、;；]/g,'');
 if(/^(?:请|帮我)?(?:撤销|撤回|还原)(?:刚才的?|上一步|上次)?(?:操作|修改|清理)?$/.test(cmd)){
  if(!d.undo||d.undo.revision!==s.revision)return message('没有可直接撤销的操作。你可以到“我的 → 备份 → 历史版本”查看旧稿。');
  const before=d.undo.before;delete d.undo;mutate(a=>a.profile=before,o);
  return {ok:true,text:'已恢复这次修改前的草稿。',actionResult:{committed:true}}
 }
 if(pending&&!/[?？]/.test(input)&&/^(?:是|好|对|可以|确认|是的|没错|执行|就是这个|姓名|是姓名|是我的名字|不是|算了|取消|不用了)$/.test(cmd)){
  if(/^(不是|算了|取消|不用了)$/.test(cmd))return message('好，保留原样。');
  if(pending.revision!==s.revision||Date.now()-pending.ts>180000)return message('这份草稿或操作时间已变化，请重新说一次要修改的内容。');
  return commit(pending.next,pending.text)
 }
 const ask=(text,next,result)=>{d.pending={next,text:result,ts:Date.now(),revision:s.revision};return message(text)};
 if(/^(?:请|帮我|请帮我)?(?:按岗位|根据岗位)?(?:写|生成|起草)(?:一段|一个)?(?:个人简介|自我介绍)$/.test(cmd)){
  const skills=arrange(p,o).skills.filter(x=>x.length<=24&&!/[。！？]/.test(x)).slice(0,3);
  if(!p.role||isPlaceholder(p.role)||!skills.length)return message('请先提供求职方向和至少一项专业技能。');
  const summary='求职方向为'+p.role+'，相关技能包括'+skills.join('、')+'。';
  return ask('建议简介：“'+summary+'” 回复“确认”'+(p.summary?'替换现有简介':'写入草稿')+'。',{...p,summary},'已更新个人简介')
 }
 const prefs=preferences(o);
 if(/^查看(?:我的)?写作偏好$/.test(cmd))return message([prefs.rank?'优先展示岗位相关技能':'保持技能输入顺序',...prefs.aliases.map(a=>a.join(' → '))].join('\n'));
 if(cmd==='清空写作偏好'){storeFor(o).removeItem(coachKey(o));return message('已恢复默认排序并清除本机自定义说法。')}
 const teach=cmd.replace(/[「」“”]/g,'').match(/^记住(?:以后)?我说([一-龥]{2,12})(?:就是|指的是|是指)(专业技能|工作经历|个人优势|求职方向)$/);
 const order=cmd.match(/^(?:记住)?以后(?:专业)?技能(按岗位排序|按求职方向排序|保持原顺序|保留原顺序)$/);
 if(teach||order){
  const aliases=new Map(prefs.aliases);
  if(teach){
   if(keys[teach[1]]||/取消|删除|清空|撤销|修改/.test(teach[1]))return message('请换一个不与现有栏目或操作重名的说法。');
   aliases.set(teach[1],teach[2]);
   if(aliases.size>20)return message('本机最多记住 20 个自定义说法。')
  }
  storeFor(o).setItem(coachKey(o),JSON.stringify({aliases:Object.fromEntries(aliases),rank:order?order[1].startsWith('按'):prefs.rank}));
  return message(teach?'本机已记住。下次可以写“'+teach[1]+'：…” ，我会填入'+teach[2]+'。':'已记住，下一次整理时生效。保留原顺序不会还原此前的排序。')
 }
 if(/^记住/.test(cmd))return message('可以教我栏目别名，例如“记住，以后我说拿手的就是专业技能”。');
 if(/^(?:请|帮我|请帮我)?(?:(?:按|根据)(?:求职|目标)?岗位)?(?:润色|优化|整理)(?:一下)?(?:我的|现有)?(?:简历|内容)?[！!。]?$/.test(cmd)){
  const next=arrange(polish(p),o);
  const result=commit(next,'已整理草稿中的表达和专业技能');
  result.text+='' + guide(next);return result
 }
 if(/^专业技能/.test(cmd)&&/写在一起|合在一起|合并/.test(cmd)&&!/[:：?？]/.test(cmd)){
  const next=arrange(p,o);
  if(!next.skills.length)return message('请先发来专业技能。');
  const combined=next.skills.join('、');
  if(combined.length>500)return message('技能较多，建议保留分项。跨页续标题由排版处理。');
  return ask('把专业技能合为一段“'+combined+'”吗？跨页标题不会加“（续）”。回复“确认”应用。',{...next,skills:[combined]},'已将专业技能合为一段')
 }
 const target=cmd.replace(/站务服|占位服|占位付|站位符|占位浮|站位服|占为符/g,'占位符');
 const alias=target!==cmd;
 const mentions=/占位|待本人补充|待填写|待补充|placeholder/i.test(target);
 const remove=/取消|删掉|删除|清除|清理|去掉|移除|拿掉|删了|清空|去除|不要留|不要(?:这些)?占位|remove|delete|clear/i.test(target);
 const protect=/别|不要(?:再)?(?:删|清|去|取消|移)|不用|保留|不许|不删|不要动|不能|禁止|不想|无需|不必|不要把|不要将|不取消|不去掉|不要.*(?:删除|取消|去掉)|不需要删|don['’]?t|donot|keep/i.test(target);
 const query=/[?？]|怎么|如何|什么意思|为什么|会不会|是否|能不能|可不可以/.test(target)&&!/(?:知道吗|明白吗|懂了吗)[?？]?$/.test(target);
 const fields=Object.keys(labels).filter(k=>[labels[k],editTargets[k],...({role:['求职意向'],skills:['专业技能'],certificates:['资格证书','证书'],summary:['自我介绍'],location:['工作地点'],targetSalary:['薪资','薪水']}[k]||[])].some(t=>target.includes(t)));
 if(mentions&&!/^(工作经历|工作经验|个人简介|项目经历|专业技能|技能)[:：]/.test(input)&&!target.includes(':')){
  if(protect)return message('占位内容已保留，草稿没有改动。');
  if(/定稿|所有简历|全部简历/.test(target))return message('这里可以清理草稿。定稿是独立副本，请在“简历”里选择对应版本编辑。');
  if(/只有|仅|只清|只删|只去|只把/.test(target)&&!fields.length)return message('你想只清理哪一栏？例如“只清理证书里的占位符”。');
  const next=normalize(p),changed=[];let total=0;
  for(const k of fields.length?fields:Object.keys(labels)){
   const list=Array.isArray(p[k]),values=list?p[k]:p[k].split('\n');
   const clean=values.filter(v=>!isPlaceholder(v));
   if(clean.length===values.length)continue;
   changed.push(labels[k]);total+=values.length-clean.length;next[k]=list?clean:clean.join('\n')
  }
  if(!total)return message('草稿里没有找到独立的占位文字。带有实际经历或证书名称的内容我保留了。');
  const result='已从草稿的'+changed.join('、')+'清理 '+total+' 条占位内容';
  if(!remove||query||alias||/不|例子|比如|假如|假设|取消删除|之前|上次|刚才|说过/.test(target)||/除了|以外|除外/.test(target)){
   if(/除了|以外|除外/.test(target))return message('请直接说要清理的栏目，例如“只清理证书里的占位符”。');
   return ask((alias?'你说的是“占位符”吗？':'')+'草稿的'+changed.join('、')+'有 '+total+' 条占位内容，要清理吗？回复“确认”或“取消”。',next,result)
  }
  return commit(next,result)
 }
 const replace=input.match(/^(?:麻烦你|请你|请|帮我|请帮我)?(?:把|将)?(姓名|名字|求职方向|求职意向|职位|年龄|期望薪资|期望地点|到岗时间|个人简介|学历)(?:给我)?(?:改成|改为|换成|修改为|更新为|改到)\s*[:：]?\s*(.+?)\s*[。！!]?$/);
 if(replace){
  const k=keys[replace[1]]||Object.keys(labels).find(k=>labels[k]===replace[1]),v=replace[2].trim();
  if(!k||query||/[,，;；]|然后|顺便|再把|并且/.test(v)||isPlaceholder(v)||k==='age'&&!/^\d{1,3}岁?$/.test(v))return message('请单独说出要换成的内容，例如“把职位改成客户经理”。');
  return commit(k==='role'?arrange({...p,role:v},o):{...p,[k]:v},'草稿的'+labels[k]+'已改为“'+v+'”')
 }
 if(remove&&/^(?:帮我|麻烦|请|把|我想|删除|清空|去掉|取消|删掉|移除|清除)/.test(cmd)&&!cmd.includes(':')){
  const k=fields[0];
  if(protect||query)return message('未修改草稿。请告诉我要保留或删除的具体内容。');
  if(fields.length!==1||!Object.values(labels).includes(labels[k])||!['删除','清空','去掉','取消','删掉','移除','清除'].some(x=>[labels[k],editTargets[k]].some(t=>[x+t,t+x].includes(cmd.replace(/^(?:请)?(?:帮我)?(?:把)?/,'')))))return message('想删哪一项？请说具体栏目，例如“删除个人简介”或“清理占位符”。');
  if(!p[k].length)return message(labels[k]+'已经是空的。');
  return ask('要清空草稿的“'+labels[k]+'”吗？回复“确认”或“取消”。',{...p,[k]:Array.isArray(p[k])?[]:''},'已清空草稿的'+labels[k])
 }
 return null
}
function localReply(raw,o,thread='local'){const input=String(raw).trim();const s=read(o);
 const intent=smartEdit(input,o,thread,s);if(intent)return intent;
 if(/^(?:查看|显示|预览)(?:我的)?简历[。！!]?$/u.test(input))return {ok:true,text:'请打开「模板」查看当前模板效果。'};
 if(/^(?:你好|嗨|hello|hi)[！!。 ]*$/i.test(input))return {ok:true,text:'你好！请告诉我你的姓名、求职方向、工作经历、学历和技能。我会将能准确识别的内容填入简历。'};
 const p=parse(coached(input,o),s.profile);
 const name=p.unknown.find(v=>/^[\p{Script=Han}]{2,4}$/u.test(v)&&possibleName(v)&&/^[赵钱孙李周吴郑王冯陈蒋沈韩杨朱秦许何吕张罗林刘谢徐黄高梁胡马郭宋唐邓曹潘王彭曾肖戴董叶苏钟杜丁薛卢程余夏傅魏]/.test(v));
 if(p.changed.length){
  const next=polish(p.profile);
  const updated=mutate(a=>a.profile=p.changed.some(k=>['role','skills'].includes(k))?arrange(next,o):next,o);
  dialogue.undo={before:s.profile,revision:updated.revision}
 }
 const live=read(o);let suffix='';
 if(name&&!live.profile.name&&input.split(/\r?\n/)[0].trim()===name){
  dialogue.pending={next:{...live.profile,name},ts:Date.now(),revision:live.revision,text:'已将“'+name+'”填入姓名'};
  suffix='“'+name+'”是简历上的姓名吗？回复“是”就可以填入。';
 }
 const rest=p.unknown.filter(v=>!suffix||v!==name);
 if(!p.changed.length&&!suffix)return {ok:false,text:'你想修改哪一项？可以说“把职位改成销售主管”，也可以说“清理占位符”。草稿没有改动。'};
 return {ok:!!p.changed.length,actionResult:{committed:!!p.changed.length},text:[p.changed.length?'已保存：'+p.changed.map(k=>labels[k]).join('、')+'。':'',rest.length?'还有 '+rest.length+' 条资料待核对，例如“'+rest[0].slice(0,45)+'”。':'',suffix,!suffix&&!rest.length&&p.changed.length>1?guide(live.profile):''].filter(Boolean).join('\n')};
}
function importLocal(raw,o){if(!o||o!==owner())throw Error('账号已切换');const p=parse(raw,read(o).profile,{imported:true});if(p.changed.length)mutate(s=>s.profile=arrange(polish(p.profile),o),o);return {ok:!!p.changed.length,text:(p.changed.length?'已在本机填写：'+p.changed.map(k=>labels[k]).join('、')+'。打开「模板」查看。':'没有可确认的新字段，未改动简历。')+(p.conflicts.length?'\n已有资料不同，未覆盖：'+p.conflicts.join('；'):'')+(p.unknown.length?'\n请确认以下内容的分类：'+p.unknown.join('；'):'')};}
function isPristine(o=owner()){if(!o||o!==owner()||!o.startsWith('uid:'))return false;const user=window.GoldyAccount?.state?.();if(!user?.emailVerified||'uid:'+user.uid!==o)return false;try{const raw=storeFor(o).getItem(KEY+o);if(raw===null)return true;const s=read(o);return s.revision===0&&JSON.stringify(s)===JSON.stringify(empty())}catch{return false}}
function restorePristine(s,o=owner(),{localOnly=false}={}){if(!isPristine(o)||!s||!Number.isSafeInteger(s.revision)||s.revision<0)throw Error('restore_requires_pristine_account');const next={...empty(),...s,profile:normalize(s.profile)};if(localOnly){localStorage.setItem('goldy.resume.backup.recovery-hold.v1:'+o.slice(4),'1');window.dispatchEvent(new Event('goldy:resume-recovery-hold'));if(!isPristine(o))throw Error('restore_requires_pristine_account')}storeFor(o).setItem(KEY+o,JSON.stringify(next));window.dispatchEvent(localOnly?new CustomEvent('goldy:resume-change',{detail:{localOnly:true}}):new Event('goldy:resume-change'));return next}
// Only the exact temporary guest ID from this tab session can be inspected. Never enumerate/read another account's storage.
let guestOffer=null,guestBusy=false;
const safeRecoveryId=v=>typeof v==='string'&&/^[a-z0-9-]{1,80}$/i.test(v);
const guestSource=()=>{try{const id=sessionStorage.getItem('goldy.resume.guest.owner');if(!safeRecoveryId(id))return null;const key=KEY+'guest:'+id,raw=sessionStorage.getItem(key);if(raw===null)return null;const x=JSON.parse(raw);if(!x||!x.profile||!Number.isSafeInteger(x.revision)||x.revision<0)return null;const s={...empty(),...x,profile:normalize(x.profile)};if(!Array.isArray(s.finals)||!Array.isArray(s.archivedTrash)||!['selected','removed','trash','hidden'].every(k=>Array.isArray(s[k])))return null;return {id,key,raw,state:s}}catch{return null}};
function summary(s){const hasDraft=Object.entries(normalize(s.profile)).some(([k,v])=>k!=='language'&&(Array.isArray(v)?v.length>0:typeof v==='string'&&v.trim()!==''));return {hasDraft,finals:s.finals.length,archives:s.archivedTrash.length,files:s.finals.reduce((n,f)=>n+(Array.isArray(f?.attachments)?f.attachments.length:0)+(f?.presentation?.photoId?1:0),0),revision:s.revision}}
function localRecoveryStatus(){guestOffer=null;const o=owner(),a=window.GoldyAccount,diag=a?.diagnostics?.();if(!o)return {kind:'restoring',error:diag?.error||''};const guest=o.startsWith('guest:');let local=null;try{const raw=storeFor(o).getItem(KEY+o);if(raw!==null)local=summary(read(o))}catch{return {kind:guest?'guest':'account',localUnreadable:true,local:null}}const result={kind:guest?'guest':'account',local,verified:!guest&&a?.state?.()?.emailVerified===true,guest:null,ticket:null};if(!result.verified)return result;const g=guestSource();if(g){const sm=summary(g.state);if(sm.hasDraft||sm.finals||sm.archives||g.state.selected.length||g.state.trash.length||g.state.removed.length||g.state.hidden.length){result.guest=sm;result.canRecover=isPristine(o);if(result.canRecover){const ticket=crypto.randomUUID();guestOffer={ticket,owner:o,id:g.id,raw:g.raw};result.ticket=ticket}}}return result}
function validatedGuest(s){const out={profile:normalize(s.profile),revision:s.revision};for(const k of ['selected','removed','trash','hidden']){if(s[k].length>256||s[k].some(x=>!safeRecoveryId(x)))throw Error('guest_invalid');out[k]=[...new Set(s[k])]}if(s.finals.length>255||s.archivedTrash.length>256)throw Error('guest_invalid');const ids=new Set(),files=[];out.finals=s.finals.map(f=>{if(!f||!safeRecoveryId(f.id)||!safeRecoveryId(f.template)||ids.has(f.id)||!Array.isArray(f.attachments))throw Error('guest_invalid');ids.add(f.id);const record={id:f.id,template:f.template,profile:normalize(f.profile),attachments:[]};for(const k of ['createdAt','updatedAt','finalisedAt'])if(f[k]!=null){if(!Number.isFinite(f[k]))throw Error('guest_invalid');record[k]=f[k]}for(const k of ['hidden','trashed'])if(f[k]!=null)record[k]=f[k]===true;const used=new Set();for(const a of f.attachments){if(!a||!safeRecoveryId(a.id)||used.has(a.id)||typeof a.name!=='string'||a.name.length>512||typeof a.type!=='string'||a.type.length>128||!Number.isSafeInteger(a.size)||a.size<0)throw Error('guest_invalid');used.add(a.id);record.attachments.push({id:a.id,name:a.name,type:a.type,size:a.size});files.push({fid:f.id,aid:a.id,size:a.size,type:a.type,name:a.name})}if(f.presentation){const p=f.presentation,photo=p.photoId;if(photo&&(!safeRecoveryId(photo)||used.has(photo)))throw Error('guest_invalid');record.presentation={color:typeof p.color==='string'&&/^#[a-f0-9]{6}$/i.test(p.color)?p.color:null,hiddenSections:Array.isArray(p.hiddenSections)?p.hiddenSections.filter(x=>['summary','advantages','experience','education','skills','certificates'].includes(x)):[],photoId:photo||null};if(photo)files.push({fid:f.id,aid:photo,type:'image/jpeg'})}return record});out.archivedTrash=s.archivedTrash.map(a=>{if(!a||!safeRecoveryId(a.id)||!Array.isArray(a.templates)||a.templates.some(t=>!safeRecoveryId(t))||!Number.isFinite(a.ts))throw Error('guest_invalid');return {id:a.id,profile:normalize(a.profile),templates:[...a.templates],ts:a.ts}});if(files.length>255)throw Error('guest_too_large');return {out,files}}
const sameBytes=async(a,b)=>{if(a.size!==b.size)return false;const [x,y]=await Promise.all([crypto.subtle.digest('SHA-256',await a.arrayBuffer()),crypto.subtle.digest('SHA-256',await b.arrayBuffer())]);return new Uint8Array(x).every((v,i)=>v===new Uint8Array(y)[i])};
async function recoverGuest(ticket,explicit=false){if(guestBusy||explicit!==true||!guestOffer||guestOffer.ticket!==ticket)throw Error('guest_confirmation_required');const offer=guestOffer;guestOffer=null;const o=offer.owner;const verify=()=>{if(!isPristine(o))throw Error('restore_requires_pristine_account');const g=guestSource();if(!g||g.id!==offer.id||g.raw!==offer.raw)throw Error('guest_changed');return g};guestBusy=true;try{const g=verify(),{out,files}=validatedGuest(g.state),A=window.ResumeAttachments;if(files.length&&(!A?.get||!A?.add))throw Error('guest_attachment_unavailable');let total=0;const staged=[];for(const f of files){verify();const original=await A.get('guest:'+g.id,f.fid,f.aid);verify();if(!(original instanceof Blob)||f.size!=null&&original.size!==f.size||original.size>20*1024*1024)throw Error('guest_attachment_unavailable');total+=original.size;if(total>64*1024*1024)throw Error('guest_too_large');staged.push({...f,original})}for(const f of staged){verify();const existing=await A.get(o,f.fid,f.aid);verify();if(existing){if(existing.type!==f.type||!(await sameBytes(existing,f.original)))throw Error('guest_attachment_conflict')}else{const blob=f.name!=null?new File([f.original],f.name,{type:f.type}):new Blob([f.original],{type:f.type});await A.add(o,f.fid,f.aid,blob)}verify()}verify();restorePristine(out,o,{localOnly:true});return {restored:true,localOnly:true,files:files.length}}finally{guestBusy=false}}

window.ResumeData={versions,blank,normalize,normalizeInput,plainListItem,owner,read,mutate,parse,polish,localReply,importLocal,isPristine,restorePristine,localRecoveryStatus,recoverGuest};
})();
