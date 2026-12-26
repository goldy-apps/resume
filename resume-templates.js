(()=>{'use strict';
// Stable template IDs and categories. Layouts differ in structure, not just
// palette: header composition, section title, column geometry and ordering.
const styles=[
 ['gold','经典','#A17A38','#F7F1E3','ribbon',{header:'ribbon',heading:'band',body:'single',facts:2,margin:43,bodySize:19,order:['education','experience','skills','certificates','advantages','summary']}],
 ['navy','商务','#243C5A','#E9EFF5','business-side',{header:'sidebar',heading:'solid',body:'sidebar',columnSide:'left',secondary:['skills','certificates'],sideWidth:203,margin:39,bodySize:20,order:['summary','experience','education','advantages','skills','certificates']}],
 ['charcoal','简约','#383C42','#F1F2F3','minimal',{header:'minimal',heading:'text',body:'single',facts:2,margin:62,bodySize:21,order:['summary','experience','education','advantages','skills','certificates']}],
 ['jade','高端','#315C54','#EAF3EE','executive-band',{header:'banner',heading:'pale',body:'single',facts:2,margin:51,bodySize:20,order:['summary','advantages','experience','education','skills','certificates']}],
 ['rose','创意','#9F5D57','#FAEFEC','creative-right',{header:'centered',heading:'tag',body:'sidebar',columnSide:'right',secondary:['education','certificates'],sideWidth:216,margin:47,bodySize:20,order:['summary','advantages','experience','skills','education','certificates']}],
 ['blue','时尚','#3D647D','#E9F2F7','split-profile',{header:'split',heading:'accent',body:'single',facts:2,margin:43,bodySize:20,order:['experience','summary','advantages','skills','education','certificates']}],
 ['school','学生','#5B6589','#F0F1FA','academic-columns',{header:'academic',heading:'outlined',body:'columns',columnSide:'left',secondary:['education','skills','certificates'],sideWidth:284,margin:41,bodySize:19,order:['education','experience','skills','certificates','summary','advantages']}],
 ['ink','商务','#242B38','#E8E9ED','panel-executive',{header:'dark',heading:'solid',body:'single',facts:2,margin:53,bodySize:20,order:['experience','advantages','summary','education','certificates','skills']}],
 ['sand','高端','#94734E','#F6EFE5','label-led',{header:'label',heading:'label',body:'indented',facts:2,margin:48,bodySize:20,order:['summary','experience','advantages','education','skills','certificates']}],
 ['lilac','创意','#735E8A','#F3EEF8','editorial-left',{header:'editorial',heading:'text',body:'sidebar',columnSide:'left',secondary:['advantages','skills','certificates'],sideWidth:249,margin:44,bodySize:20,order:['summary','experience','education','advantages','skills','certificates']}],
 ['olive','简约','#576A43','#EEF2E8','timeline',{header:'minimal',heading:'accent',body:'timeline',facts:2,margin:52,bodySize:20,order:['experience','education','summary','advantages','skills','certificates']}],
 ['copper','时尚','#A45C3C','#FBF0E7','modern-columns',{header:'masthead',heading:'band',body:'columns',columnSide:'right',secondary:['advantages','skills','certificates'],sideWidth:255,margin:43,bodySize:19,order:['summary','experience','education','advantages','skills','certificates']}],
 ['emerald','商务','#204C42','#EBF3F0','emerald-arch',{signature:'emerald',header:'dark',heading:'accent',body:'columns',facts:2,columnSide:'left',secondary:['education','skills','certificates'],sideWidth:232,margin:42,bodySize:19,order:['summary','experience','advantages','education','skills','certificates']}],
 ['onyx','高端','#222320','#F6F1E7','onyx-gold',{signature:'onyx',header:'dark',heading:'text',body:'sidebar',facts:2,columnSide:'left',secondary:['education','skills','certificates'],sideWidth:238,margin:42,bodySize:19,order:['summary','experience','advantages','education','skills','certificates']}],
].map(([id,category,color,pale,layout,descriptor])=>({id,category,color,pale,layout,descriptor}));
const get=id=>styles.find(s=>s.id===id)||styles[0];
const scalar=v=>typeof v==='string'?v.trim():'';
const list=v=>Array.isArray(v)?v.filter(x=>typeof x==='string').map(x=>window.ResumeData?.plainListItem?.(x)??x.trim()).filter(Boolean):[];
const fields=['name','role','contact','age','educationLevel','yearsExperience','location','targetSalary','availability'];
const sectionKeys=['summary','advantages','experience','education','skills','certificates'];
const labels={
 zh:{name:'姓名',role:'求职意向',basic:'基本信息',contact:'联系方式',age:'年龄',educationLevel:'学历',yearsExperience:'工作年限',location:'意向城市',targetSalary:'期望薪资',availability:'到岗时间',summary:'个人简介',advantages:'个人优势',experience:'工作经历',education:'教育背景',skills:'专业技能',certificates:'资格证书'},
 en:{name:'Name',role:'Target role',basic:'Basic information',contact:'Contact',age:'Age',educationLevel:'Education level',yearsExperience:'Years of experience',location:'Location',targetSalary:'Expected salary',availability:'Availability',summary:'Profile',advantages:'Strengths',experience:'Experience',education:'Education',skills:'Skills',certificates:'Certificates'}
};
const hiddenSet=o=>new Set(Array.isArray(o?.hiddenSections)?o.hiddenSections:[]);
const has=p=>!!p&&(fields.some(k=>scalar(p[k]))||sectionKeys.some(k=>k==='summary'?scalar(p[k]):list(p[k]).length));
function sectionEntries(p={},options={}){
 const l=labels[p.language==='en'?'en':'zh'],hidden=hiddenSet(options);
 return sectionKeys.filter(k=>!hidden.has(k)).map(key=>({key,label:(typeof options?.titles?.[key]==='string'?options.titles[key].trim().slice(0,40):'')||l[key],items:key==='summary'?(scalar(p.summary)?[scalar(p.summary)]:[]):list(p[key])}));
}
function sections(p,options){return sectionEntries(p,options).map(({label,items})=>[label,items])}
const fontFamily="system-ui, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif";
const W=794,H=1123,BOTTOM=1072;
function mix(hex,white=.90){const i=parseInt(hex.slice(1),16);return '#'+[i>>16,(i>>8)&255,i&255].map(v=>Math.round(v+(255-v)*white).toString(16).padStart(2,'0')).join('')}
function lum(hex){const i=parseInt(hex.slice(1),16);return [i>>16,(i>>8)&255,i&255].map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)}
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function foreground(accent){return contrast(accent,'#FFFFFF')>=4.5?accent:'#26323B'}
function onColor(accent){return contrast(accent,'#FFFFFF')>=4.5?'#FFFFFF':'#151D23'}
function pages(p={},id,placeholder=false,options={}){
 // Optional options object may be supplied as the third argument by a future
 // caller; existing boolean signature remains supported.
 if(placeholder&&typeof placeholder==='object'){options=placeholder;placeholder=false}
 const t=get(id),d=t.descriptor,l=labels[p.language==='en'?'en':'zh'],en=p.language==='en';
 const color=/^#[0-9a-f]{6}$/i.test(options?.color||'')?options.color:t.color,pale=color===t.color?t.pale:mix(color,.89),ink=foreground(color),paper='#FFFFFF',bodyInk='#252D35';
 const luxe=d.signature==='onyx',green=d.signature==='emerald',gold='#AA8446';
 const hidden=hiddenSet(options),entries=sectionEntries(p,options),ordered=d.order.map(k=>entries.find(e=>e.key===k)).filter(e=>e&&(e.items.length||placeholder));
 const sideKeys=new Set(d.secondary||[]),secondary=ordered.filter(e=>sideKeys.has(e.key)),primary=ordered.filter(e=>!sideKeys.has(e.key));
 const split=Boolean(secondary.length&&primary.length&&['sidebar','columns'].includes(d.body));
 const margin=d.margin,gap=22,full={x:margin,w:W-2*margin};
 const small={x:d.columnSide==='right'?W-margin-d.sideWidth:margin,w:d.sideWidth};
 const large={x:d.columnSide==='right'?margin:margin+d.sideWidth+gap,w:full.w-d.sideWidth-gap};
 const tracks=split?[[large,primary,false],[small,secondary,true]]:[[full,ordered,false]];
 const ps=[],measureCanvas=document.createElement('canvas'),measure=measureCanvas.getContext('2d');
 function font(size,weight){return weight+' '+size+'px '+fontFamily}
 function width(text,size,weight=400){measure.font=font(size,weight);return measure.measureText(text).width}
 // Prefer natural word wrapping; CJK and unusually long words are safely
 // broken at grapheme boundaries, with explicit newline boundaries retained.
 function graphemes(s){if(typeof Intl!=='undefined'&&Intl.Segmenter){try{return [...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s)].map(x=>x.segment)}catch{}}return Array.from(s)}
 // Resolve punctuation after measuring each line, before the page break calculation.
 const closing=/^[，。、；：？！,.;:!?）〕】》〉」』”’％%…·)\]}]/u;
 const opening=/[（〔【《〈「『“‘(\[{]$/u;
 function balance(rows,w,size,weight){
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i];if(!a||!b)continue;
   const must=closing.test(b)||opening.test(a);
   if(!must&&!/[\p{Script=Han}]$/u.test(a))continue;
   if(!must&&!(i===rows.length-1&&/[\p{Script=Han}]/u.test(b)&&graphemes(b).length<=2))continue;
   const units=graphemes(a);
   let choice;
   for(let cut=units.length-1;cut>0;cut--){
    const left=units.slice(0,cut).join('').trimEnd();
    const tail=units.slice(cut).join('');
    const gap=/\s$/.test(units[cut-1])?' ':''; 
    const right=(tail+b).trimStart();
    if(width(right,size,weight)>w)break;
    if(!left||closing.test(right)||opening.test(left)||/\w$/.test(left)&&/^\w/.test(tail)&&!gap)continue;
    choice=[left,right];
    if(graphemes(right).length>=Math.min(4,units.length-1))break
   }
   if(choice){[rows[i-1],rows[i]]=choice}
  }
  return rows
 }
 function wrap(str,w,size,weight=400){
  const out=[];
  for(const paragraph of String(str).replace(/\r\n?/g,'\n').replace(/([^\s])\n[ \t]*([，。、；：？！）】》」』”’]+)(?=\n|$)/gu,'$1$2').split('\n')){
   if(!paragraph){out.push('');continue}
   const start=out.length;
   const tokens=paragraph.match(/\s+|[\p{L}\p{N}\p{M}_@.+'’\/-]+|[^\s]/gu)||[],parts=[];
   for(const token of tokens){
    // Han strings and any oversized token may wrap within the word.
    if(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(token)||width(token,size,weight)>w)parts.push(...graphemes(token));else parts.push(token);
   }
   let line='';
   for(const unit of parts){
    if(!line&&/^\s+$/.test(unit))continue;
    if(line&&width(line+unit,size,weight)>w){
     // Keep a closing mark attached even when the following line would be full.
     const parts=graphemes(line.trimEnd());let carry=unit;
     while(parts.length>1&&(opening.test(parts.at(-1))||closing.test(carry))){
      const trial=parts.at(-1)+carry;
      if(width(trial,size,weight)>w)break;
      carry=trial;parts.pop()
     }
     out.push(parts.join('').trimEnd());line=carry.trimStart()
    }else line+=unit;
   }
   if(line||!out.length)out.push(line.trimEnd());
   const paragraphRows=out.splice(start);
   out.push(...balance(paragraphRows,w,size,weight));
  }
  return out;
 }
 function sheet(i){
  while(ps.length<=i){
   const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
   canvas._resumeSections=[];canvas._resumeHeaderFields=[];canvas._resumePhoto=null;
   ps.push({canvas,base:[],ops:[]});
   const s=ps[ps.length-1];s.base.push(['rect',paper,0,0,W,H]);
   // Distinct, purposeful surfaces: full rail provides column identity,
   // never a detached ornamental short line.
   if(split&&d.body==='sidebar'){
    const x=d.columnSide==='left'?0:small.x-12;
    const end=d.columnSide==='left'?small.x+small.w+12:W;
    s.base.push(['rect',pale,x,0,end-x,H]);
   }
  }
  return ps[i];
 }
 function rect(s,col,x,y,w,h){s.ops.push(['rect',col,x,y,w,h])}
 function text(s,str,x,y,size=20,col=bodyInk,weight=400){if(str)s.ops.push(['text',str,x,y,size,col,weight])}
 function outline(s,col,x,y,w,h){rect(s,col,x,y,w,1);rect(s,col,x,y+h-1,w,1);rect(s,col,x,y,1,h);rect(s,col,x+w-1,y,1,h)}
 // Header flows across pages even if a supplied name/role/contact contains
 // several paragraphs. Never drop or truncate a user's factual data.
 let hi=0,hy=margin,headerFirstY=hy,headerStart=hy,photo=null,headerMeta=[];
 const loadedPhoto=options?.photo&&Number(options.photo.naturalWidth||options.photo.videoWidth||options.photo.width)>0&&Number(options.photo.naturalHeight||options.photo.videoHeight||options.photo.height)>0?options.photo:null;
 const reservePhoto=!!(loadedPhoto||options?.editor);
 if(reservePhoto){
  photo={x:green?W-margin-102:margin,y:hy,w:102,h:102};sheet(0).canvas._resumePhoto={...photo};
  if(loadedPhoto)sheet(0).ops.push(['photo',loadedPhoto,photo]);
 }
 const headX=reservePhoto&&!green?margin+120:margin,headW=W-margin-headX-(green&&reservePhoto?120:0)-(options.editor?146:0);
 const headerType=d.header;
 const headerColor=headerType==='dark'?onColor(color):ink;
 const headerSub=headerType==='dark'?onColor(color):'#384500';
 const isCenter=['centered','academic'].includes(headerType);
 const identitySize=headerType==='editorial'?43:headerType==='ribbon'?35:headerType==='academic'?36:40;
 const addHeaderMeta=(from,to,pageIndex=hi)=>{const s=sheet(pageIndex),box={key:'basic',x:margin,y:from,w:W-2*margin,h:Math.max(24,to-from)};s.canvas._resumeHeaderFields.push(box);headerMeta.push(box)};
 function finishHeaderPage(){
  const s=sheet(hi),last=Math.max(hy,hi===0&&photo?photo.y+photo.h:0);
  if(headerType==='dark')s.base.push(['rect',color,0,0,W,Math.min(BOTTOM,last+14)]);
  else if(['banner','academic','split','masthead'].includes(headerType))s.base.push(['rect',pale,0,0,W,Math.min(BOTTOM,last+12)]);
  if(d.signature){
   const edge=Math.min(BOTTOM,last+14);
   s.base.push(['rect',gold,0,edge-3,W,3]);
   if(luxe)s.base.push(['rect',gold,margin,19,W-2*margin,1]);
   if(hi===0&&photo)outline(s,'#D7BB82',photo.x-4,photo.y-4,110,110);
   if(green&&split&&hi===0)s.base.push(['rect','#CCDCD5',small.x+small.w+10,edge+14,1,Math.max(0,BOTTOM-edge-14)]);
   if(luxe||green)s.base.push(['ornament',edge]);
  }
  // The primary editor control aligns with the actual basic heading below.
  return last;
 }
 function nextHeader(){finishHeaderPage();hi++;hy=margin;headerStart=hy;sheet(hi)}
 function headLines(str,x,w,size,weight,col,center=false){
  for(const q of wrap(str,w,size,weight)){
   const height=Math.ceil(size*1.30);
   if(hy+height>BOTTOM)nextHeader();
   const px=center?x+Math.max(0,(w-width(q,size,weight))/2):x;
   text(sheet(hi),q,px,hy+size,size,col,weight);hy+=height;
  }
 }
 sheet(0);
 const name=scalar(p.name)||(placeholder?(en?'Your name':'你的姓名'):'');
 const role=scalar(p.role)||(placeholder?(en?'Target role':'目标职位'):'');
 if(name)headLines(name,headX,headW,identitySize,700,headerColor,isCenter);
 if(options.editor){
  // The first-page palette is independent of basic fields and section anchors.
  const y=photo.y+Math.min(55,Math.max(0,hy-photo.y-6));
  sheet(0).canvas._resumePalette={x:headX+headW+10,y,w:136,h:48};
 }
 if(role)headLines(role,headX,headW,headerType==='label'?25:26,500,d.signature&&color===t.color?"#EAD19F":headerSub,isCenter);
 if(!name&&!role&&options?.editor){hy+=27}
 if(reservePhoto&&hi===0)hy=Math.max(hy,photo.y+photo.h);
 const facts=hidden.has('basic')?[]:fields.filter(k=>!['name','role'].includes(k)).map(k=>({key:k,value:scalar(p[k])})).filter(o=>o.value);
 if(facts.length||options?.editor||placeholder){
  hy+=name||role||reservePhoto?10:0;
  const headH=headerType==='ribbon'?30:28;
  if(hy+headH+25>BOTTOM)nextHeader();
  const basicY=hy,hs=sheet(hi),basicColor=headerType==='dark'?headerColor:ink;
  if(headerType==='ribbon'){rect(hs,color,margin,hy,W-2*margin,headH);text(hs,l.basic,margin+9,hy+22,20,onColor(color),600)}
  else if(headerType==='dark'){text(hs,l.basic,margin,hy+20,19,basicColor,600)}
  else if(headerType==='label'){rect(hs,pale,margin,hy,128,headH);text(hs,l.basic,margin+8,hy+20,18,basicColor,600)}
  else{text(hs,l.basic,margin,hy+20,19,basicColor,600)}
  addHeaderMeta(basicY,basicY+headH);hy+=headH+7;
  const factSize=18,factLine=25;
  // Facts are independent key/value fields. Compact two-column rows are
  // permitted only when each fits; long values use the full width.
  const ncols=d.facts===2||['sidebar','editorial','centered','split','masthead','academic'].includes(headerType)?2:1;
  const factCol=(W-2*margin-(ncols-1)*18)/ncols;
  for(let i=0;i<facts.length;){
   const f=facts[i],next=facts[i+1];
   const a=l[f.key]+(en?': ':'：')+f.value;
   const b=next?l[next.key]+(en?': ':'：')+next.value:'';
   if(ncols===2&&next&&width(a,factSize)<=factCol&&width(b,factSize)<=factCol){
    if(hy+factLine>BOTTOM)nextHeader();
    text(sheet(hi),a,margin,hy+factSize,factSize,headerSub);text(sheet(hi),b,margin+factCol+18,hy+factSize,factSize,headerSub);hy+=factLine;i+=2;
   }else{
    headLines(a,margin,W-2*margin,factSize,400,headerSub);i++;
   }
  }
 }
 if(options?.editor&&!headerMeta.length)addHeaderMeta(headerFirstY,Math.max(headerFirstY+28,hy),0);
 hy=finishHeaderPage()+15;
 const bodyStart={page:hi,y:hy};
 function headingLines(entry,region,smallTrack,continued){
  let sz=smallTrack?(region.w<230?17:19):22;
  const title=entry.label;
  const inset=['solid','band','pale','outlined','tag'].includes(d.heading)?9:0;
  const editorReserve=100; // leave room on the right for app DOM controls, never paint controls on exported canvas
  const usable=Math.max(38,region.w-inset*2-editorReserve-(d.heading==='accent'?11:0));
  if(!en&&title.length<=5)while(sz>14&&width(title,sz,600)>usable)sz--;
  const lines=wrap(title,usable,sz,600);
  const hh=Math.max(30,lines.length*Math.ceil(sz*1.22)+8);
  return {sz,lines,hh,inset};
 }
 function drawHeading(s,entry,region,y,smallTrack,continued){
  const {sz,lines,hh,inset}=headingLines(entry,region,smallTrack,continued);
  let col=ink,x=region.x;
  if(['solid','band'].includes(d.heading)){rect(s,color,x,y,region.w,hh);col=onColor(color)}
  else if(d.heading==='pale'){rect(s,pale,x,y,region.w,hh)}
  else if(d.heading==='outlined'){outline(s,color,x,y,region.w,hh)}
  else if(d.heading==='tag'){rect(s,pale,x,y,Math.min(region.w,Math.max(70,...lines.map(v=>width(v,sz,600)+18))),hh)}
  else if(d.heading==='accent'){rect(s,green?gold:color,x,y,4,hh);x+=11}
  else if(d.heading==='label'){rect(s,pale,x,y,Math.min(region.w,Math.max(128,...lines.map(v=>width(v,sz,600)+16))),hh);x+=7}
  if(luxe){
   rect(s,gold,x,y+hh-2,smallTrack?45:region.w,1);
   if(!smallTrack&&!options.editor&&lines.every(v=>width(v,sz,600)<region.w-36))text(s,String((split?primary:ordered).indexOf(entry)+1).padStart(2,'0'),x+region.w-28,y+sz+3,17,gold,500);
  }
  lines.forEach((v,j)=>text(s,v,x+inset,y+sz+4+j*Math.ceil(sz*1.22),sz,col,600));
  // Metadata is visual A4 geometry only, with no private content.
  s.canvas._resumeSections.push({key:entry.key,x:region.x,y,w:region.w,h:hh});
  return hh+7;
 }
 function renderTrack(region,groups,smallTrack){
  let pi=bodyStart.page,y=bodyStart.y;
  const newPage=()=>{pi++;y=margin;sheet(pi)};
  const size=smallTrack?Math.min(18,d.bodySize):d.bodySize,lh=Math.ceil(size*1.40),itemGap=4,sectionGap=8;
  let indent=0;
  if(d.body==='indented')indent=46;
  else if(d.body==='timeline')indent=18;
  const bullet=smallTrack||d.body==='timeline'||d.header==='ribbon'||d.body==='columns';
  for(const entry of groups){
   const items=entry.items,contentX=region.x+indent+(bullet&&entry.key!=='summary'?13:0),contentW=region.w-(contentX-region.x);
   const rows=items.map(item=>wrap(item,contentW,size,400));
   const firstCount=rows.length?Math.min(2,rows[0].length):1;
   const hh=headingLines(entry,region,smallTrack,false).hh;
   // Keep each heading with at least one or two content lines; a full
   // paragraph may cross pages instead of being clipped or discarded.
   const blockHeight=hh+7+rows.reduce((sum,r)=>sum+r.length*lh+itemGap,0)-itemGap;
   if(entry.key==='skills'&&rows.length&&y+blockHeight>BOTTOM&&margin+blockHeight<=BOTTOM)newPage();
   if(y+hh+7+firstCount*lh+(rows.length?0:9)>BOTTOM)newPage();
   y+=drawHeading(sheet(pi),entry,region,y,smallTrack,false);
   if(!items.length){y+=lh+8;continue}
   for(let j=0;j<rows.length;j++){
    const r=rows[j];
    const freeLines=Math.floor((BOTTOM-y)/lh),capacity=Math.floor((BOTTOM-margin-hh-7)/lh);
    if(j>0&&r.length>freeLines&&r.length<=capacity&&(freeLines<=1||r.length<=4||r.length-freeLines===1)){
     newPage();y+=drawHeading(sheet(pi),entry,region,y,smallTrack,true)
    }
    for(let k=0;k<r.length;k++){
     if(r.length-k===3&&k>=2&&y+2*lh<=BOTTOM&&y+3*lh>BOTTOM){newPage();y+=drawHeading(sheet(pi),entry,region,y,smallTrack,true)}
     if(y+lh>BOTTOM){newPage();y+=drawHeading(sheet(pi),entry,region,y,smallTrack,true)}
     const s=sheet(pi);
     if(k===0&&bullet&&entry.key!=='summary')text(s,'•',contentX-12,y+size,size-2,ink,600);
     // Timeline markers are tied to actual entries, not decoration.
     if(d.body==='timeline'&&entry.key!=='summary'&&k===0)rect(s,color,region.x,y+5,4,Math.max(7,size-5));
     text(s,r[k],contentX,y+size,size);y+=lh;
    }
    y+=itemGap;
   }
   y+=sectionGap;
  }
 }
 for(const [region,groups,smallTrack] of tracks)renderTrack(region,groups,smallTrack);
 for(let i=0;i<ps.length;i++){
  const s=ps[i],c=s.canvas.getContext('2d');
  s.canvas._lines=[];
  const paintText=op=>{
   const str=String(op[1]);c.font=font(op[4],op[6]);c.fillStyle=op[5];
   if(options.textLayer)s.canvas._lines.push([...op.slice(0,1),str,...op.slice(2),width(str,op[4],op[6])]);
   else c.fillText(str,op[2],op[3])
  };
  for(const op of [...s.base,...s.ops]){
   if(op[0]==='ornament'&&c.bezierCurveTo){
    c.save();c.beginPath();c.rect(0,0,W,op[1]);c.clip();c.lineWidth=.8;c.strokeStyle='rgba(230,198,133,.24)';
    for(let j=0;j<24;j++){c.beginPath();if(luxe){c.moveTo(W*.53+j*9,op[1]);c.bezierCurveTo(W*.9,op[1]*.72-j*4,W*.78,24+j*3,W,30+j*4)}else{c.ellipse(W-70,55,130+j*6,76+j*3,-.55,0,Math.PI*2)}c.stroke()}c.restore();
   }
   if(op[0]==='rect'){c.fillStyle=op[1];c.fillRect(op[2],op[3],op[4],op[5])}
   else if(op[0]==='text'){paintText(op)}
   else if(op[0]==='photo'&&typeof c.drawImage==='function'){
    const src=op[1],b=op[2],iw=Number(src.naturalWidth||src.videoWidth||src.width),ih=Number(src.naturalHeight||src.videoHeight||src.height),side=Math.min(iw,ih);
    try{c.drawImage(src,(iw-side)/2,(ih-side)/2,side,side,b.x,b.y,b.w,b.h)}catch{/* An unreadable image must not block the resume. */}
   }
  }
  if(luxe){c.fillStyle=color;c.fillRect(0,H-49,W,49)}
  c.font=font(13,400);c.fillStyle=luxe?onColor(color):'#626C75';c.textAlign='center';if(options.textLayer)paintText(['text',String(i+1),(W-width(String(i+1),13))/2,H-31,13,luxe?onColor(color):'#626C75',400]);else c.fillText(String(i+1),W/2,H-31);
  const factual=fields.filter(k=>!hidden.has('basic')||['name','role'].includes(k)).map(k=>scalar(p[k])).filter(Boolean);
  s.canvas.setAttribute('role','img');
  s.canvas.setAttribute('aria-label',factual.length||ordered.some(e=>e.items.length)?[...factual,...ordered.filter(e=>e.items.length).map(e=>e.label+' '+e.items.join('；'))].join('；'):(en?'Blank resume template':'空白简历模板'));
 }
 return ps.map(s=>s.canvas);
}
function vector(c){
 const ns='http://www.w3.org/2000/svg',view=document.createElementNS(ns,'svg');
 view.setAttribute('viewBox','0 0 '+c.width+' '+c.height);
 view.style.cssText='display:block;width:100%;height:auto;max-width:794px;margin:auto;user-select:text;-webkit-user-select:text;touch-action:pan-y pinch-zoom';
 const bg=document.createElementNS(ns,'image');bg.setAttribute('href',c.toDataURL('image/png'));bg.setAttribute('width',c.width);bg.setAttribute('height',c.height);bg.style.pointerEvents='none';view.append(bg);
 for(const [,str,x,y,size,color,weight,len] of c._lines){
  const t=document.createElementNS(ns,'text');t.textContent=str;t.style.whiteSpace='pre';
  for(const [k,v] of Object.entries({x,y,fill:color,'font-size':size,'font-family':fontFamily,'font-weight':weight,textLength:len,lengthAdjust:'spacingAndGlyphs'}))t.setAttribute(k,v);
  view.append(t)
 }
 return view
}
window.ResumeTemplates={vector,styles,get,has,pages,sections,sectionEntries};
})();
