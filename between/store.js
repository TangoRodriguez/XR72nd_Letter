/* Local preview and encrypted capability-based sync. No keys or photos are bundled in public code. */
(function(root){'use strict';
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
let dbPromise;
function db(){return dbPromise??=new Promise((resolve,reject)=>{const req=indexedDB.open('between-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('records');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function access(mode,fn){const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction('records',mode),s=tx.objectStore('records'),r=fn(s);tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}
const get=k=>access('readonly',s=>s.get(k)),put=(k,v)=>access('readwrite',s=>s.put(v,k)),del=k=>access('readwrite',s=>s.delete(k));
const utf=new TextEncoder(),decoder=new TextDecoder();
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',utf.encode(s))),v=>v.toString(16).padStart(2,'0')).join('');
async function encrypt(key,data,context){const k=await crypto.subtle.importKey('raw',unb64(key),'AES-GCM',false,['encrypt']),iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode(context)},k,utf.encode(JSON.stringify(data)));return b64(iv)+'.'+b64(new Uint8Array(ct))}
async function decrypt(key,payload,context){const [iv,ct]=payload.split('.'),k=await crypto.subtle.importKey('raw',unb64(key),'AES-GCM',false,['decrypt']);const p=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv),additionalData:utf.encode(context)},k,unb64(ct));return JSON.parse(decoder.decode(p))}
function parse(){const p=new URLSearchParams(location.hash.slice(1));if(p.get('demo')==='1')return {demo:true,group:'demo',slot:p.get('slot')==='b'?'b':'a',write:p.get('view')!=='1'};
 const group=p.get('g'),slot=p.get('s'),token=p.get('t'),key=p.get('k'),writeClaim=p.get('w')==='1';
 if(!group||!slot||!token||!key||!/^[a-f0-9-]{36}$/.test(group)||!['a','b'].includes(slot)||!/^[A-Za-z0-9_-]{43}$/.test(token)||!/^[A-Za-z0-9_-]{43}$/.test(key))return null;
 return {group,slot,token,key,write:writeClaim,reader:p.get('r')}
}
class Store {
 constructor(session){this.s=session;this.local=session.demo;this.base='between:'+session.group+':';this.config=root.BETWEEN_CONFIG}
 async draft(){const k=this.base+'draft:'+this.s.slot;if(this.local)return get(k);const p=await get(k);return p?decrypt(this.s.key,p,k):null}
 async saveDraft(v){const k=this.base+'draft:'+this.s.slot;return put(k,this.local?v:await encrypt(this.s.key,v,k))}
 async request(path,method='GET',body,prefer){if(!this.config?.url||!this.config?.key)throw Error('同期サーバーが未設定です');const headers={apikey:this.config.key,'Content-Type':'application/json','x-client-info':this.s.token};if(prefer)headers.Prefer=prefer;const r=await fetch(this.config.url+'/rest/v1/'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('同期に失敗しました ('+r.status+')');const t=await r.text();return t?JSON.parse(t):null}
 async authorize(){if(this.local)return;const rows=await this.request('between_capabilities?select=group_id,slot,can_write');if(rows.length!==1||rows[0].group_id!==this.s.group||rows[0].slot!==this.s.slot||rows[0].can_write!==this.s.write)throw Error('無効な専用リンクです');}
 async list({photos=true}={}){
  if(this.local)return ((await get(this.base+'docs'))||[]).filter(r=>(photos||r.kind!=='photo')&&(this.s.write||r.kind==='photo'||r.kind==='profile'||r.owner!==this.s.slot));
  const base='between_documents?group_id=eq.'+this.s.group,filter=photos?'':'&kind=neq.photo',rows=[];
  // Fetch only lightweight revision metadata, paging beyond the REST default limit.
  for(let offset=0;;offset+=200){const batch=await this.request(base+filter+'&select=id,owner,kind,revision,updated_at&order=owner.asc,id.asc&limit=200&offset='+offset);rows.push(...batch);if(batch.length<200)break}
  this.memo??=new Map();const results=new Array(rows.length);let cursor=0;
  const work=async()=>{while(cursor<rows.length){const i=cursor++,r=rows[i],key=this.base+'cache:'+this.s.slot+':'+r.owner+':'+r.id;
    const mem=this.memo.get(key);if(mem?.revision===r.revision){results[i]=mem;continue}
    let cached;try{cached=await get(key)}catch{}
    if(cached?.revision!==r.revision){const full=await this.request(base+'&id=eq.'+encodeURIComponent(r.id)+'&owner=eq.'+r.owner+'&select=id,owner,kind,revision,payload,updated_at');if(!full?.length)continue;cached=full[0];try{await put(key,cached)}catch{}}
    const data=await decrypt(this.s.key,cached.payload,this.s.group+':'+r.id+':'+r.owner+':'+r.kind);
    const item={id:r.id,owner:r.owner,kind:r.kind,revision:cached.revision,updated_at:cached.updated_at,data};this.memo.set(key,item);results[i]=item;
  }};
  await Promise.all(Array.from({length:Math.min(4,rows.length)},work));
  const current=new Set(rows.map(r=>this.base+'cache:'+this.s.slot+':'+r.owner+':'+r.id));for(const [k,v] of this.memo)if((photos||v.kind!=='photo')&&!current.has(k)){this.memo.delete(k);del(k).catch(()=>{})}
  return results.filter(Boolean);
 }

 async save(id,kind,data,revision=null){
  if(!this.s.write)throw Error('閲覧リンクでは編集できません');
  const row={id,group_id:this.s.group,owner:this.s.slot,kind,revision:revision===null?1:revision+1,updated_at:new Date().toISOString()};
  if(this.local){const all=(await get(this.base+'docs'))||[],old=all.find(v=>v.id===id&&v.owner===row.owner);if(old&&old.revision!==revision)throw Error('別の端末で変更されています。更新してからやり直してください。');const next={...row,data};await put(this.base+'docs',all.filter(v=>v.id!==id||v.owner!==row.owner).concat(next));return next}
  row.payload=await encrypt(this.s.key,data,this.s.group+':'+id+':'+row.owner+':'+kind);
  let result;
  if(revision===null){result=await this.request('between_documents','POST',row,'return=representation')}
  else result=await this.request('between_documents?group_id=eq.'+row.group_id+'&id=eq.'+encodeURIComponent(id)+'&owner=eq.'+row.owner+'&revision=eq.'+revision,'PATCH',{payload:row.payload,revision:row.revision,updated_at:row.updated_at},'return=representation');
  if(!result?.length)throw Error('変更が競合したか、編集権限がありません。最新の内容を読み込んでください。');return {...row,data}
 }
 async remove(row){if(!this.s.write||row.owner!==this.s.slot)throw Error('自分が追加した写真だけ削除できます');
  if(this.local){const all=(await get(this.base+'docs'))||[];await put(this.base+'docs',all.filter(v=>v.id!==row.id||v.owner!==row.owner));return}
  const result=await this.request('between_documents?group_id=eq.'+this.s.group+'&id=eq.'+encodeURIComponent(row.id)+'&owner=eq.'+row.owner+'&revision=eq.'+row.revision,'DELETE',undefined,'return=representation');if(!result?.length)throw Error('削除に失敗しました。最新の状態を読み込んでください。')
 }
}
root.BetweenStore={Store,parse,encrypt,decrypt,sha,b64,unb64,get,put,del};
})(window);

