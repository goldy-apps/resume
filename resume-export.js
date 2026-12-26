(()=>{'use strict';
const T=window.ResumeTemplates;
const bytes=async b=>new Uint8Array(await b.arrayBuffer());
// Type 3 outline fonts with a Unicode mapping. Only used glyphs enter the PDF.
async function writeResume(d,canvases,w,h){
 const {PDFName}=PDFLib,ctx=d.context;
 const chars=[...new Set(canvases.flatMap(c=>c._lines.flatMap(l=>Array.from(l[1]))))];
 const blocks=[...new Set(chars.map(ch=>ch.codePointAt(0)>>11))],glyphs=new Map();
 for(let i=0;i<blocks.length;i+=4)await Promise.all(blocks.slice(i,i+4).map(async block=>{
  const url=new URL('font-resume/'+block+'.bin?v=2106',document.baseURI);
  const res=await fetch(url,{cache:'force-cache',credentials:'omit'});
  if(!res.ok)throw Error('PDF 字库加载失败，请检查网络或使用 Word');
  const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json();
  for(const ch of chars){const cp=ch.codePointAt(0);if(data[cp])glyphs.set(ch,data[cp])}
 }));
 const hex=v=>v.toString(16).padStart(2,'0'),utf=s=>s.split('').map(c=>c.charCodeAt(0).toString(16).padStart(4,'0')).join('');
 const fonts={},codes=new Map();
 for(let i=0;i<chars.length;i+=220){
  const chunk=chars.slice(i,i+220),key='GR'+i,procs={},widths=[],names=[1],map=[];
  chunk.forEach((ch,j)=>{
   const glyph=glyphs.get(ch);
   if(!glyph)throw Error('PDF 暂不支持字符「'+ch+'」，可先导出 Word');
   const [advance,paths]=glyph,code=j+1,name='g'+code;
   let start=true,stream=advance+' 0 -1200 -1200 2400 2400 d1\n';
   for(const pt of paths){stream+=pt.length?pt.join(' ')+(pt.length===6?' c\n':start?' m\n':' l\n'):'h\n';start=!pt.length}
   procs[name]=ctx.register(ctx.flateStream(stream+'f\n'));names.push(name);widths.push(advance);
   map.push('<'+hex(code)+'> <'+utf(ch)+'>');codes.set(ch,{key,advance,code:hex(code)})
  });
  let cmap='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /GoldyUTF def\n/CMapType 2 def\n1 begincodespacerange\n<00> <FF>\nendcodespacerange\n';
  for(let j=0;j<map.length;j+=100){const lines=map.slice(j,j+100);cmap+=lines.length+' beginbfchar\n'+lines.join('\n')+'\nendbfchar\n'}
  const unicode=ctx.register(ctx.flateStream(cmap+'endcmap\nCMapName currentdict /CMap defineresource pop\nend end'));
  fonts[key]=ctx.register(ctx.obj({Type:'Font',Subtype:'Type3',Name:key,FontBBox:[-1200,-1200,2400,2400],FontMatrix:[.001,0,0,.001,0,0],Resources:{},CharProcs:procs,Encoding:{Type:'Encoding',Differences:names},FirstChar:1,LastChar:chunk.length,Widths:widths,ToUnicode:unicode}))
 }
 for(const c of canvases){
  const page=d.addPage([w,h]),sx=w/c.width,sy=h/c.height;
  for(const key in fonts)page.node.setFontDictionary(PDFName.of(key),fonts[key]);
  // Only decoration and portrait remain in the background. No text pixels.
  const bg=await d.embedPng(await bytes(await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Background unavailable')),'image/png'))));
  page.drawImage(bg,{x:0,y:0,width:w,height:h});
  let body='q\n';
  for(const [,str,x,y,size,ink,weight,len] of c._lines){
   const items=Array.from(str,ch=>codes.get(ch)),natural=items.reduce((a,b)=>a+b.advance,0)*size/1000;
   if(!natural)continue;
   const color=ink.replace('#','').match(/../g).map(v=>(parseInt(v,16)/255).toFixed(4)).join(' ');
   const scale=sx*len/natural,px=x*sx,py=h-y*sy;
   const runs=[];for(const item of items){if(runs.at(-1)?.key!==item.key)runs.push({key:item.key,data:''});runs.at(-1).data+=item.code}
   {
    body+=color+' rg BT '+scale.toFixed(6)+' 0 0 '+sy.toFixed(6)+' '+px.toFixed(3)+' '+py.toFixed(3)+' Tm ';
    for(const r of runs)body+='/'+r.key+' '+size+' Tf <'+r.data+'> Tj ';
    body+='ET\n'
   }
  }
  page.node.addContentStream(ctx.register(ctx.flateStream(body+'Q\n')))
 }
}

async function pdf(p,id,attachments=[],options={}){const d=await PDFLib.PDFDocument.create();const [w,h]=[595.28,841.89];await writeResume(d,T.pages(p,id,false,{...options,editor:false,textLayer:true}),w,h);for(const f of attachments){if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){const source=await PDFLib.PDFDocument.load(await f.arrayBuffer());for(const page of await d.copyPages(source,source.getPageIndices()))d.addPage(page)}else if(/image\/(jpeg|png)/.test(f.type)){const img=await (f.type==='image/png'?d.embedPng(await bytes(f)):d.embedJpg(await bytes(f)));const size=img.scaleToFit(w-60,h-60);d.addPage([w,h]).drawImage(img,{x:(w-size.width)/2,y:(h-size.height)/2,width:size.width,height:size.height})}else await d.attach(await bytes(f),f.name,{mimeType:f.type||'application/octet-stream'})}return new Blob([await d.save({useObjectStreams:false})],{type:'application/pdf'})}
async function word(p,id,attachments=[],options={}){const {Document,Packer,Paragraph,TextRun,HeadingLevel,ImageRun,PageBreak,Table,TableRow,TableCell,WidthType,AlignmentType,BorderStyle,ShadingType,TableLayoutType,VerticalAlign}=window.docx;const t=T.get(id),d=t.descriptor||{},color=(ResumePresentation.colorValue(options.color)||t.color).slice(1).toUpperCase(),pale=t.pale.slice(1).toUpperCase(),en=p.language==='en',children=[];const width=11906,margin=Math.max(500,Math.round((d.margin||48)*width/794)),usable=width-2*margin;const hidden=new Set(options.hiddenSections||[]);
 const noBorder={style:BorderStyle.NONE,size:0,color:'FFFFFF'},borders={top:noBorder,bottom:noBorder,left:noBorder,right:noBorder,insideHorizontal:noBorder,insideVertical:noBorder};const shade=fill=>({type:ShadingType.CLEAR,fill,color:'auto'});
 const para=(text,opt={},layout={})=>new Paragraph({spacing:{after:110},...layout,children:[new TextRun({text:String(text),...opt})]});
 const name=String(p.name||'').trim(),role=String(p.role||'').trim(),facts=[];if(!hidden.has('basic')){if(p.contact)facts.push(String(p.contact));for(const [k,z,e] of [['age','年龄','Age'],['educationLevel','学历','Education level'],['yearsExperience','工作年限','Years of experience'],['location','期望地点','Location'],['targetSalary','期望薪资','Desired salary'],['availability','到岗时间','Availability']])if(p[k])facts.push((en?e:z)+': '+p[k])}
 const dark=['banner','dark'].includes(d.header),align=d.header==='centered'?AlignmentType.CENTER:AlignmentType.LEFT,header=[];if(name)header.push(para(name,{bold:true,size:54,color:dark?'FFFFFF':color},{alignment:align,keepNext:!!role||facts.length>0}));if(role)header.push(para(role,{size:32,color:dark?'FFFFFF':'333333'},{alignment:align,keepNext:facts.length>0}));const factGroup=d.facts===2?2:1;for(let i=0;i<facts.length;i+=factGroup)header.push(para(facts.slice(i,i+factGroup).join('    ·    '),{size:20,color:dark?'FFFFFF':'444444'},{alignment:align}));if(dark&&!options.photo){for(const q of [header[0]])if(!q)header.push(para('',{size:18}));children.push(new Table({width:{size:usable,type:WidthType.DXA},borders,rows:[new TableRow({children:[new TableCell({shading:shade(color),margins:{top:150,bottom:150,left:160,right:160},children:header.length?header:[para('')]})]})]}))}else if(options.photo){const pic=ResumePresentation.canvasPhoto(options.photo,256),blob=await new Promise((r,j)=>pic.toBlob(b=>b?r(b):j(Error('Portrait unavailable')),'image/jpeg',.9));const picPara=new Paragraph({children:[new ImageRun({type:'jpg',data:await bytes(blob),transformation:{width:86,height:86}})]});children.push(new Table({width:{size:usable,type:WidthType.DXA},layout:TableLayoutType.FIXED,columnWidths:[1450,usable-1450],borders,rows:[new TableRow({children:[new TableCell({width:{size:1450,type:WidthType.DXA},verticalAlign:VerticalAlign.CENTER,children:[picPara]}),new TableCell({width:{size:usable-1450,type:WidthType.DXA},...(dark?{shading:shade(color)}:{}),children:header.length?header:[para('')]})]})]}))}else children.push(...header);
 const entries=T.sectionEntries?T.sectionEntries(p,options):T.sections(p,options).map(([label,items])=>({key:label,label,items}));const ordered=(d.order||entries.map(x=>x.key)).map(k=>entries.find(x=>x.key===k)).filter(x=>x?.items.length);for(const x of entries)if(x.items.length&&!ordered.includes(x))ordered.push(x);
 function block(entry){const band=['band','solid','label'].includes(d.heading),soft=['pale','tag','outlined'].includes(d.heading);const title=new Paragraph({heading:HeadingLevel.HEADING_2,keepNext:true,spacing:{before:160,after:80},...(band?{shading:shade(color)}:soft?{shading:shade(pale)}:{}),...(d.heading==='accent'?{border:{bottom:{style:BorderStyle.SINGLE,size:5,color,space:1}}}:{}),children:[new TextRun({text:entry.label,bold:true,color:band?'FFFFFF':color,size:27})]});const paragraphs=entry.items.map(v=>para(String(v),{size:Math.max(20,Math.round((d.bodySize||20)*1.15))},{...(d.body==='indented'?{indent:{left:330}}:d.body==='timeline'?{indent:{left:220}}:{})}));return [title,...paragraphs]}
 if(['sidebar','columns'].includes(d.body)&&Array.isArray(d.secondary)&&d.secondary.length){const first=ordered.filter(e=>!d.secondary.includes(e.key)),second=ordered.filter(e=>d.secondary.includes(e.key));if(first.length&&second.length){const sw=Math.min(Math.round(usable*.43),Math.max(2300,Math.round(usable*(d.sideWidth||230)/(794-2*(d.margin||48))))),pw=usable-sw;const primary=new TableCell({width:{size:pw,type:WidthType.DXA},margins:{left:100,right:100,top:0,bottom:0},children:first.flatMap(block)}),side=new TableCell({width:{size:sw,type:WidthType.DXA},margins:{left:100,right:100,top:0,bottom:0},...(d.body==='sidebar'?{shading:shade(pale)}:{}),children:second.flatMap(block)});const left=d.columnSide==='left';children.push(new Table({width:{size:usable,type:WidthType.DXA},columnWidths:left?[sw,pw]:[pw,sw],layout:TableLayoutType.FIXED,borders,rows:[new TableRow({children:left?[side,primary]:[primary,side]})]}))}else children.push(...ordered.flatMap(block))}else children.push(...ordered.flatMap(block));
 for(const f of attachments){if(/image\/(jpeg|png)/.test(f.type)){const bmp=await createImageBitmap(f);const ratio=Math.min(510/bmp.width,650/bmp.height,1);children.push(new Paragraph({children:[new PageBreak()]}),para(f.name,{size:22}),new Paragraph({children:[new ImageRun({type:f.type==='image/png'?'png':'jpg',data:await bytes(f),transformation:{width:Math.round(bmp.width*ratio),height:Math.round(bmp.height*ratio)}})]}));bmp.close()}else children.push(para('附件 / Attachment: '+f.name,{size:22}))}
 return Packer.toBlob(new Document({sections:[{properties:{page:{size:{width,height:16838},margin:{top:margin,left:margin,right:margin,bottom:margin}}},children:children.length?children:[para('')]}]}))}
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
window.ResumeExport={pdf,word,save};
})();
