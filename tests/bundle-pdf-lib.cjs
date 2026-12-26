const fs=require('fs'),path=require('path'),{createRequire}=require('module');
const modules=[], ids=new Map();
function add(file){if(ids.has(file))return ids.get(file);const id=modules.length;ids.set(file,id);modules.push('');let src=fs.readFileSync(file,'utf8'), req=createRequire(file);
if(file.endsWith('.json'))src='module.exports='+src;
else src=src.replace(/\brequire\((['"])([^'"]+)\1\)/g,(m,q,n)=>{const resolved=req.resolve(n);if(!path.isAbsolute(resolved))return 'require('+JSON.stringify(resolved)+')';return 'require('+add(resolved)+')'});
modules[id]='function(module,exports,require){\n'+src+'\n}';return id;}
const top=add(require.resolve('pdf-lib'));
fs.writeFileSync(require('path').join(__dirname,'..','vendor','pdf-lib.js'),'/* pdf-lib 1.x browser bundle; bundled installed CJS modules. */\n(function(){var m=['+modules.join(',\n')+'],c={};function r(i){if(typeof i!=="number")throw Error("Unsupported node module: "+i);if(c[i])return c[i].exports;var x=c[i]={exports:{}};m[i](x,x.exports,r);return x.exports}window.PDFLib=r('+top+');})();');
