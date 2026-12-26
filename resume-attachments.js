(()=>{'use strict';
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('goldy-resume-attachments-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function run(mode,action){const d=await db();try{return await new Promise((resolve,reject)=>{const tx=d.transaction('files',mode),s=tx.objectStore('files'),r=action(s);tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{d.close()}}
const key=(owner,id,a)=>[owner,id,a].join('|');
window.ResumeAttachments={put:(owner,id,a,file)=>run('readwrite',s=>s.put(file,key(owner,id,a))),get:(owner,id,a)=>run('readonly',s=>s.get(key(owner,id,a))),remove:(owner,id,a)=>run('readwrite',s=>s.delete(key(owner,id,a)))};
})();
