const assert=require('assert/strict'),vm=require('vm'),fs=require('fs'),path=require('path');
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const {createWorker}=require('tesseract.js');
const root=path.resolve(__dirname,'..');const mem=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}};
const window={GoldyAccount:{diagnostics:()=>({ready:true}),state:()=>({uid:'a'})},dispatchEvent(){}};
const context=vm.createContext({window,document:{currentScript:{src:'https://goldyai.top/resume/resume-import.js'}},URL,Blob,TextDecoder,DecompressionStream,Uint8Array,DataView,Event,crypto:require('crypto').webcrypto,localStorage:mem(),sessionStorage:mem()});
for(const f of ['resume-data.js','resume-import.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),context);
const D=window.ResumeData,I=window.ResumeImport;
(async()=>{
 const o=D.owner();let result=D.importLocal('姓名：张三\n求职意向：销售经理\n工作经历\n2020-2024 某公司\n负责客户管理\n教育背景\n某大学本科\n技能\nExcel、沟通\n证书\n会计证',o);
 assert(result.ok);assert.equal(D.read().profile.experience.length,2);assert.equal(D.read().profile.certificates[0],'会计证');
 result=D.importLocal('姓名：李四\n技能：Word',o);assert(result.text.includes('未覆盖'));assert.equal(D.read().profile.name,'张三');assert(D.read().profile.skills.includes('Word'));D.mutate(s=>{s.selected=['gold'];s.trash=['gold']});D.localReply('技能：PowerPoint',o);assert.equal(D.read().trash.length,0);assert.equal(D.read().archivedTrash.length,1);assert(D.read().archivedTrash[0].templates.includes('gold'));
 const docx=require('docx');const doc=new docx.Document({sections:[{children:[new docx.Paragraph('姓名：张三'),new docx.Paragraph('工作经历：销售经理')]}]});const buf=await docx.Packer.toBuffer(doc);const xml=await I.documentXml(new Blob([buf]));assert(xml.includes('张三')&&xml.includes('销售经理'));
 const p=await require('pdf-lib').PDFDocument.create();const page=p.addPage();page.drawText('Name: Alice Chen',{x:30,y:750});page.drawText('Skills: Excel',{x:30,y:720});const bytes=await p.save();const P=await import(require.resolve('pdfjs-dist/legacy/build/pdf.mjs'));const task=P.getDocument({data:bytes,useSystemFonts:true,isEvalSupported:false});const pdf=await task.promise;const strings=I.pdfLines((await (await pdf.getPage(1)).getTextContent()).items);assert(strings.includes('Name: Alice Chen')&&strings.includes('Skills: Excel'));await task.destroy();
 GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','NotoSC');
 const c=createCanvas(1200,400),ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1200,400);ctx.font='48px NotoSC';ctx.fillStyle='black';ctx.fillText('姓名：张三',30,100);ctx.fillText('技能：Excel',30,190);ctx.fillText('工作经历：客户服务',30,280);
 const w=await createWorker(['chi_sim','eng'],1,{langPath:path.join(root,'vendor/ocr/lang'),gzip:true,cacheMethod:'none'});try{const r=await w.recognize(c.toBuffer('image/png'));const t=r.data.text.replace(/\s/g,'');console.log('OCR:',JSON.stringify(r.data.text),'confidence:',r.data.confidence);assert(t.includes('姓名'));assert(t.includes('Excel'));assert(t.includes('客户服务'))}finally{await w.terminate()}
 console.log('PASS: native Chinese + English OCR (name review required), DOCX member decompression, PDF text extraction, multi-line fields & import conflicts');
})().catch(e=>{console.error(e);process.exit(1)})
