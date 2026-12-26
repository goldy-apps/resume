(()=>{'use strict';
const FORMAT='goldy-resume-bytes-v1';
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('goldy-resume-attachments-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||Error('Local attachment storage unavailable'))})}
async function run(mode,action){const d=await db();try{return await new Promise((resolve,reject)=>{const tx=d.transaction('files',mode),s=tx.objectStore('files'),r=action(s);let requestError=null;r.onerror=()=>{requestError=r.error};tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(requestError||tx.error||Error('Local attachment storage unavailable'));tx.onabort=()=>reject(requestError||tx.error||Error('Local attachment transaction aborted'))})}finally{d.close()}}
const key=(owner,id,a)=>[owner,id,a].join('|');
// Same database, keys and transaction semantics. WebKit may reject native Blob/File
// serialization; store newly selected files as typed byte records, never localStorage.
async function write(owner,id,a,file,addOnly=false){if(!(file instanceof Blob))throw Error('Invalid attachment');const bytes=await file.arrayBuffer();if(bytes.byteLength!==file.size)throw Error('Incomplete attachment');return run('readwrite',s=>s[addOnly?'add':'put']({format:FORMAT,type:file.type,bytes},key(owner,id,a)))}
async function get(owner,id,a){const record=await run('readonly',s=>s.get(key(owner,id,a)));if(record==null||record instanceof Blob)return record;if(record.format!==FORMAT||!(record.bytes instanceof ArrayBuffer)||typeof record.type!=='string')throw Error('Unknown local attachment record');return new Blob([record.bytes],{type:record.type})}
window.ResumeAttachments={put:(o,id,a,f)=>write(o,id,a,f),add:(o,id,a,f)=>write(o,id,a,f,true),get,remove:(owner,id,a)=>run('readwrite',s=>s.delete(key(owner,id,a)))};
})();
