(()=>{'use strict';
const styles=[
['gold','经典','#A17A38','#F7F1E3','rule'],['navy','商务','#243C5A','#E9EFF5','side'],['charcoal','简约','#383C42','#F1F2F3','plain'],['jade','高端','#315C54','#EAF3EE','band'],['rose','创意','#9F5D57','#FAEFEC','side'],['blue','时尚','#3D647D','#E9F2F7','band'],['school','学生','#5B6589','#F0F1FA','rule'],['ink','商务','#242B38','#E8E9ED','band'],['sand','高端','#94734E','#F6EFE5','side'],['lilac','创意','#735E8A','#F3EEF8','rule'],['olive','简约','#576A43','#EEF2E8','plain'],['copper','时尚','#A45C3C','#FBF0E7','band']
].map(([id,category,color,pale,layout])=>({id,category,color,pale,layout}));
const get=id=>styles.find(s=>s.id===id)||styles[0];
const has=p=>!!(p.name||p.role||p.contact||p.summary||p.experience.length||p.education.length||p.skills.length||p.certificates?.length);
function sections(p){return (p.language==='en'?['Profile','Experience','Education','Skills','Certificates']:['个人简介','工作经历','教育背景','专业技能','资格证书']).map((l,i)=>[l,[p.summary?[p.summary]:[],p.experience,p.education,p.skills,p.certificates||[]][i]])}
function pages(p,id,placeholder=false){const t=get(id),w=794,h=1123,ps=[];let c,y,left,wide;const en=p.language==='en';
function fill(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
function line(str,x,y,size=24,col='#282F36',weight=400){c.font=weight+' '+size+"px system-ui, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif";c.fillStyle=col;c.fillText(str,x,y)}
function wrap(str,width,size=23,weight=400){c.font=weight+' '+size+"px system-ui, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif";const out=[];let q='';for(const ch of String(str)){if(ch==='\n'){out.push(q);q='';continue}if(q&&c.measureText(q+ch).width>width){out.push(q);q=ch}else q+=ch;}if(q)out.push(q);return out}
function newPage(first){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;ps.push(canvas);c=canvas.getContext('2d');fill('#FFFFFF',0,0,w,h);left=58;wide=w-116;
if(t.layout==='side'){fill(t.pale,0,0,188,h);fill(t.color,0,0,12,h);left=224;wide=w-left-42;if(first){let sy=100;fill(t.color,32,45,110,5);if(p.contact){line(en?'Contact':'联系方式',32,sy,19,t.color,700);sy+=32;for(const l of wrap(p.contact,125,15).slice(0,10)){line(l,32,sy,15);sy+=24}sy+=18}if(p.skills.length){line(en?'Skills':'技能',32,sy,19,t.color,700);sy+=32;for(const l of p.skills.flatMap(a=>wrap(a,125,15)).slice(0,16)){line(l,32,sy,15);sy+=24}}}}
if(t.layout==='band'){fill(t.pale,0,0,w,first?218:85);fill(t.color,0,0,w,10)}
if(t.layout==='rule'){fill(t.color,58,42,64,5)}
if(t.layout==='plain'){fill(t.color,58,42,w-116,2)}
if(first){let base=95;const name=p.name||(placeholder?(en?'Your name':'你的姓名'):'');
for(const l of wrap(name,wide,44,700)){if(base>h-60){newPage(false);base=y}line(l,left,base,44,t.color,700);base+=52}
for(const l of wrap(p.role||(placeholder?(en?'Target role':'目标职位'):''),wide,26,500)){if(base>h-60){newPage(false);base=y}line(l,left,base,26,'#444D55',500);base+=34}
for(const l of wrap(p.contact,wide,18)){if(base>h-60){newPage(false);base=y}line(l,left,base,18,'#555D65');base+=25}
y=Math.max(base+30,t.layout==='band'?270:240);if(y<h-60)fill(t.color,left,y-43,wide,2);
}else{line(p.name.slice(0,25),left,82,24,t.color,600);y=125}
line(String(ps.length),w-72,h-38,14,'#888888')}
newPage(true);
for(const [label,items] of sections(p)){if(!items.length&&!placeholder)continue;if(y+78>h-60)newPage(false);line(label,left,y,27,t.color,700);y+=17;fill(t.color,left,y,wide,1);y+=31;
if(!items.length){for(let i=0;i<3;i++){fill('#E2E5E6',left,y-12,wide*(i===2?.48:.88-i*.1),3);y+=28}}
for(const item of items){for(const l of wrap(item,wide,23)){if(y>h-65)newPage(false);line(l,left,y,23);y+=34}y+=10}y+=28}
for(const canvas of ps){canvas.setAttribute('role','img');canvas.setAttribute('aria-label',p.name?(p.name+' '+p.role+' '+sections(p).map(([l,x])=>l+' '+x.join('；')).join('；')):'空白简历模板')}
return ps}
window.ResumeTemplates={styles,get,has,pages,sections};
})();
