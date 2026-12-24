'use strict';
(() => {
const $=id=>document.getElementById(id),qa=(s,r=document)=>[...r.querySelectorAll(s)],show=(el,v=true)=>{el.hidden=!v},G=window.BetweenGeometry,S=window.BetweenStore;
const ROWS=14,BASE={margin:16.2,top:20.0,step:4.98,size:3.15,color:'#302c27'};
const dateNow=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const prettyDate=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')?s.replace(/-/g,'.'):'日付未設定';
const copy=v=>JSON.parse(JSON.stringify(v)),id=()=>crypto.randomUUID(),other=s=>s==='a'?'b':'a';
const page=(lines=[],date=dateNow(),layout=BASE)=>({id:id(),date,lines:Array.from({length:ROWS},(_,i)=>lines[i]||''),layout:{...layout}});
let session=S.parse(),store,docs=[],draft,editIndex=0,readIndex=0,previewIndex=0,previewTimer,previewAdvance,previewPages=[],previewRate=1,queue=[],activePhoto,saveTimer,activeTab='inbox',locked=false,writing=false;
const meta=()=>docs.find(d=>d.kind==='profile')?.data||{a:'あなた',b:'相手'};
const myName=()=>meta()[session.slot]||'あなた',partnerName=()=>meta()[other(session.slot)]||'相手';
const sent=()=>docs.find(d=>d.owner===session.slot&&d.kind==='letter'),received=()=>docs.find(d=>d.owner===other(session.slot)&&d.kind==='letter');
function toast(m){$('toast').textContent=m;show($('toast'));clearTimeout(toast.t);toast.t=setTimeout(()=>show($('toast'),false),3600)}
function setSync(s){$('syncState').textContent=s}
function fail(e){setSync(session?.demo?'端末内プレビュー':'同期エラー');toast(e?.message||String(e))}
function setBusy(btn,v){btn.disabled=v;btn.setAttribute('aria-busy',String(v))}
function selectTab(t){if(!session)return;if(['write','settings'].includes(t)&&!session.write)t='inbox';activeTab=t;qa('.panel').forEach(el=>show(el,el.id===t));qa('.tabs button').forEach(b=>{b.classList.toggle('active',b.dataset.tab===t);b.setAttribute('aria-current',b.dataset.tab===t?'page':'false')});if(t==='inbox')renderRead();if(t==='write')renderEdit();if(t==='memories')renderAlbum()}
async function refresh(silent=false){
 try{docs=await store.list();setSync(session.demo?'端末内プレビュー':'同期済み');if(!silent)render();return true}catch(e){fail(e);return false}
}
async function init(){if(!session){show($('locked'));setSync('専用リンク');return}
 store=new S.Store(session);await store.authorize();show($('locked'),false);show($('workspace'));show($('demoSettings'),session.demo);qa('.admin-only').forEach(el=>show(el,session.write));setSync('同期中');
 if(session.demo){const existing=await S.get('between:demo:docs');if(!existing){const a=page(['きみへ','','いつもありがとう。','これからも一緒に、','たくさん思い出を残そうね。']);const b=page(['きみへ','','今日は何を書こうかな。','また会えるのを楽しみにしているよ。']);await S.put('between:demo:docs',[{id:'letter',owner:'a',kind:'letter',revision:1,data:{pages:[a]},updated_at:new Date().toISOString()},{id:'letter',owner:'b',kind:'letter',revision:1,data:{pages:[b]},updated_at:new Date().toISOString()}])}}
 if(!(await refresh(true))){show($('workspace'),false);show($('locked'));$('lockText').textContent='同期できませんでした。再読み込みしてください。';return}
 if(!session.demo&&!session.write&&docs.length===0){show($('workspace'),false);show($('locked'));$('lockText').textContent='リンクが無効、または手紙がまだ登録されていません。';return}
 if(session.write){try{draft=await store.draft()}catch(e){toast('下書きを読み込めませんでした。')}if(!draft)draft=copy(sent()?.data||{pages:[page()]});if(!draft.pages?.length)draft={pages:[page()]};if(!Object.hasOwn(draft,'_baseRevision'))draft._baseRevision=sent()?.revision??null;}
 await Promise.race([loadLetterFont(),new Promise(r=>setTimeout(r,1800))]);render();selectTab(session.demo&&session.write?'write':'inbox');if(!session.demo)setInterval(()=>{if(!document.hidden&&!experience&&!writing&&activeTab!=='write'&&!document.querySelector('dialog[open]'))refresh(true).then(ok=>{if(ok)render()})},30000);
}
function render(){
 $('incomingHeading').textContent=partnerName()+'からの手紙';
 $('writeHeading').textContent=partnerName()+'への手紙';if(session.demo)$('sendNote').textContent='端末内の試作版です。他の端末との同期はまだ行いません。';
 if(activeTab==='inbox')renderRead();if(activeTab==='write')renderEdit();if(activeTab==='memories')renderAlbum();
}
function pLayout(p){return {...BASE,...p?.layout}}
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ja',{granularity:'grapheme'}):null;
const chars=s=>segmenter?Array.from(segmenter.segment(s),v=>v.segment):Array.from(s);
const rateOf=l=>Math.min(2.5,Math.max(.5,Number(l?.playbackRate)||1));
function letterSchedule(p,rate=1){let time=0,count=0;const times=[];const lines=p.lines||[];const last=lines.findLastIndex?lines.findLastIndex(l=>l.trim()):lines.reduce((n,l,i)=>l.trim()?i:n,-1);
 for(let i=0;i<=last;i++){const raw=String(lines[i]||''),sign=i===last&&/より[。]?$/.test(raw),speed=sign?85:75;
 for(const c of chars(raw)){time+=(speed+('、。！？'.includes(c)?100:0))/rate;times.push({time,count:++count})}
 time+=(i===0?650:sign?500:raw?300:420)/rate;count++;times.push({time,count});}
 return {times,end:time,total:count};}
function limitAt(schedule,elapsed){let low=0,high=schedule.times.length;while(low<high){const mid=(low+high)>>1;if(schedule.times[mid].time<=elapsed)low=mid+1;else high=mid}return low?schedule.times[low-1].count:0;}
function loadLetterFont(){const all=docs.filter(d=>d.kind==='letter').flatMap(d=>d.data.pages||[]).flatMap(p=>p.lines||[]).join('')+(draft?.pages||[]).flatMap(p=>p.lines||[]).join('');return document.fonts?.load('30px "Zen Kurenaido"',all||'手紙ありがとう').catch(()=>{})||Promise.resolve()}

function renderPaper(el,p,{editable=false,ar=false,limit=Infinity}={}){
 const ink=el.querySelector('.ink');ink.replaceChildren();if(!p)return;const l=pLayout(p),w=ar?790:el.getBoundingClientRect().width||510;
 let count=0;
 if(p.date){const d=document.createElement('div');d.className='paperDate';d.textContent=prettyDate(p.date);if(ar){d.style.fontSize='20px';d.style.top='15.1%'}ink.append(d)}
 for(let i=0;i<ROWS;i++){const raw=String(p.lines?.[i]||'');let line=raw;if(!editable){const glyphs=chars(raw);line=glyphs.slice(0,Math.max(0,limit-count)).join('');count+=glyphs.length+1}const item=document.createElement(editable?'input':'div');item.className='paperLine';item.style.cssText='left:'+l.margin+'%;top:'+(l.top+i*l.step)+'%;width:'+(100-l.margin-15.5)+'%;font-size:'+(ar?l.size*7.9+'px':l.size+'cqw')+';color:'+l.color+';';if(editable){item.value=raw;item.type='text';item.autocomplete='off';item.spellcheck=false;item.setAttribute('aria-label',i+1+'行目');item.addEventListener('input',()=>{p.lines[i]=item.value;checkLine(item,p);scheduleDraft()});item.addEventListener('keydown',e=>{if(e.isComposing)return;if(e.key==='Enter'){e.preventDefault();const next=ink.querySelectorAll('input')[i+1];if(next)next.focus();else $('addPage').focus()}});item.addEventListener('paste',e=>{const t=e.clipboardData?.getData('text/plain')||'';if(t.includes('\n')){e.preventDefault();const all=p.lines.slice(0,i).concat(t.split(/\r?\n/),p.lines.slice(i+1).filter(Boolean));applyLines(all,editIndex);}});ink.append(item);checkLine(item,p,false)}else{item.textContent=line;ink.append(item)}}
}
const measureCanvas=document.createElement('canvas'),measure=measureCanvas.getContext('2d');
function fits(text,l){measure.font=(l.size*7.9)+'px "Zen Kurenaido",sans-serif';return measure.measureText(text).width<790*(100-l.margin-15.5)/100}
function checkLine(input,p,notice=true){const bad=!fits(input.value,pLayout(p));input.classList.toggle('invalid',bad);if(notice)$('lineNotice').textContent=qa('#editSheet input.invalid').length?'長い行があります。「まとめて入力」で改行を整えてください。':''}
function renderEdit(){if(!draft)return;editIndex=Math.max(0,Math.min(editIndex,draft.pages.length-1));const p=draft.pages[editIndex];renderPaper($('editSheet'),p,{editable:true});$('editCount').textContent=(editIndex+1)+' / '+draft.pages.length;$('editPrev').disabled=editIndex===0;$('editNext').disabled=editIndex===draft.pages.length-1;$('deletePage').disabled=draft.pages.length===1;$('pageDate').value=p.date||'';const l=pLayout(p);$('playbackRate').value=rateOf(draft);$('rateValue').value=rateOf(draft).toFixed(1)+'×';for(const k of ['margin','top','step','size'])$(k).value=l[k];$('inkColor').value=l.color;$('lineNotice').textContent=qa('#editSheet input.invalid').length?'長い行があります。まとめて入力から整えられます。':''}
function renderRead(){const v=received()?.data?.pages||[];show($('emptyInbox'),!v.length);show($('reader'),!!v.length);$('incomingDate').textContent=v.length?v.length+'枚の便箋':'';$('recipientHeading').textContent=myName()+'へ';if(v.length)readIndex=Math.max(0,Math.min(readIndex,v.length-1));}
function scheduleDraft(){if(!draft||!session.write)return; $('draftState').textContent='保存中…';clearTimeout(saveTimer);saveTimer=setTimeout(async()=>{try{await store.saveDraft(copy(draft));$('draftState').textContent='下書き保存済み'}catch(e){$('draftState').textContent='保存失敗';fail(e)}},250)}
async function persistDraft(){clearTimeout(saveTimer);await store.saveDraft(copy(draft));$('draftState').textContent='下書き保存済み'}
function wrapLines(lines,l){const out=[];for(const line of lines){let str='';for(const c of [...line]){if(str&&!fits(str+c,l)){out.push(str);str=''}str+=c}out.push(str)}return out}
function applyLines(lines,index){const p=draft.pages[index],l=pLayout(p),all=wrapLines(lines,l);const n=Math.max(1,Math.ceil(all.length/ROWS)),replacement=Array.from({length:n},(_,i)=>page(all.slice(i*ROWS,(i+1)*ROWS),p.date,l));draft.pages.splice(index,1,...replacement);renderEdit();scheduleDraft();toast(n>1?n+'枚に分けました':'便箋へ反映しました')}
function stopPreview(){cancelAnimationFrame(previewTimer);clearTimeout(previewAdvance);previewTimer=0;}
function renderPreview(instant=false,advance=!instant){stopPreview();previewIndex=Math.max(0,Math.min(previewIndex,previewPages.length-1));const p=previewPages[previewIndex];if(!p)return;
 $('previewCount').textContent=(previewIndex+1)+' / '+previewPages.length;$('previewPrev').disabled=previewIndex===0;$('previewNext').disabled=previewIndex===previewPages.length-1;show($('previewNav'),previewPages.length>1);
 if(instant){renderPaper($('previewSheet'),p);return}
 const schedule=letterSchedule(p,previewRate);let last=-1,start=performance.now();renderPaper($('previewSheet'),p,{limit:0});
 const tick=now=>{if(!$('previewDialog').open)return;const elapsed=now-start,n=limitAt(schedule,elapsed);if(n!==last){renderPaper($('previewSheet'),p,{limit:n});last=n}if(elapsed<schedule.end){previewTimer=requestAnimationFrame(tick)}else{renderPaper($('previewSheet'),p);previewTimer=0;if(advance&&previewIndex+1<previewPages.length)previewAdvance=setTimeout(()=>{previewIndex++;renderPreview()},2200)}};previewTimer=requestAnimationFrame(tick);
}
function openPreview(letter,index=0){if(!letter?.pages?.length)return;previewPages=copy(letter.pages);previewRate=rateOf(letter);previewIndex=index;$('previewDialog').showModal();renderPreview();}

function photos(){const p=docs.filter(d=>d.kind==='photo').sort((a,b)=>{const ad=a.data.date||'9999-99-99',bd=b.data.date||'9999-99-99';return ad.localeCompare(bd)||a.updated_at.localeCompare(b.updated_at)});if($('sortOrder').value==='desc')return p.filter(r=>r.data.date).reverse().concat(p.filter(r=>!r.data.date));return p}
function renderAlbum(){const list=photos();$('memoryCount').textContent=list.length+'枚の思い出';show($('emptyAlbum'),!list.length);$('albumGrid').replaceChildren();for(const row of list){const card=document.createElement('button');card.className='albumCard';const img=document.createElement('img');img.src=row.data.image;img.alt=row.data.caption||'思い出の写真';img.loading='lazy';const date=document.createElement('time');date.className='photoDate';date.textContent=prettyDate(row.data.date);const caption=document.createElement('span');caption.className='caption';caption.textContent=row.data.caption||' ' ;card.append(img,date,caption);card.onclick=()=>openPhoto(row);$('albumGrid').append(card)}}
function openPhoto(row){activePhoto=row;$('photoFull').src=row.data.image;$('photoDetails').replaceChildren();const can=session.write&&row.owner===session.slot;show($('photoDelete'),can);show($('photoEdit'),can);
 if(can){for(const [label,type,val,field] of [['撮影日','date',row.data.date||'','photoDateEdit'],['メモ','text',row.data.caption||'','photoCaptionEdit']]){let l=document.createElement('label');l.textContent=label;let i=document.createElement('input');i.type=type;i.value=val;i.id=field;if(type==='text')i.maxLength=120;l.append(i);$('photoDetails').append(l)}}else{const p=document.createElement('p');p.textContent=prettyDate(row.data.date)+(row.data.caption?' · '+row.data.caption:'');$('photoDetails').append(p)}
 $('photoView').showModal()
}
async function decodePhoto(file){
 if(!file.type.startsWith('image/'))throw Error('画像ファイルを選択してください');const ab=await file.arrayBuffer();
 // JPEG EXIF DateTimeOriginal only; do not treat filesystem upload time as shooting date.
 let date='';try{const v=new DataView(ab);let i=2;while(i+4<v.byteLength&&v.getUint8(i)===255){const tag=v.getUint8(i+1),len=v.getUint16(i+2);if(len<2||i+2+len>v.byteLength)break;if(tag===225){const s=new Uint8Array(ab,i+4,len-2);if(s[0]===69&&s[1]===120&&s[2]===105&&s[3]===102){const text=new TextDecoder('latin1').decode(s);const dates=[...text.matchAll(/(20\d\d):(\d\d):(\d\d) \d\d:\d\d:\d\d/g)];if(dates.length)date=dates[0][1]+'-'+dates[0][2]+'-'+dates[0][3];break}}if(tag===218)break;i+=2+len}}catch(e){}
 const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();const ratio=Math.min(1,1000/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*ratio);c.height=Math.round(im.height*ratio);c.getContext('2d').drawImage(im,0,0,c.width,c.height);let img=c.toDataURL('image/jpeg',.82);if(img.length>550000)img=c.toDataURL('image/jpeg',.65);if(img.length>900000)throw Error('写真が大きすぎます');return {image:img,date,caption:''}}finally{URL.revokeObjectURL(url)}
}
function renderQueue(){$('photoQueue').replaceChildren();queue.forEach((p,i)=>{let row=document.createElement('div');row.className='queued';let img=document.createElement('img');img.src=p.image;img.alt='追加する写真';let fields=document.createElement('div');for(const [label,type,key] of [['撮影日','date','date'],['メモ（任意）','text','caption']]){let l=document.createElement('label');l.textContent=label;let input=document.createElement('input');input.type=type;input.value=p[key]||'';input.maxLength=120;input.oninput=()=>p[key]=input.value;l.append(input);fields.append(l)}let remove=document.createElement('button');remove.className='secondary';remove.textContent='外す';remove.onclick=()=>{queue.splice(i,1);renderQueue()};fields.append(remove);row.append(img,fields);$('photoQueue').append(row)});$('photoSave').disabled=!queue.length}
function readerUrl(){if(session.demo)return location.origin+location.pathname+'#demo=1&slot='+session.slot+'&view=1';if(!session.reader)return null;return location.origin+location.pathname+'#'+new URLSearchParams({g:session.group,s:session.slot,t:session.reader,k:session.key})}
async function clipboard(v){if(!v)throw Error('閲覧用リンクが設定されていません');try{await navigator.clipboard.writeText(v);toast('コピーしました')}catch{window.prompt('リンクをコピーしてください',v)}}
async function importSeed(e){const f=e.target.files[0];e.target.value='';if(!f)return;try{const v=JSON.parse(await f.text());if(v.format!=='between-private-seed-v1'||!Array.isArray(v.docs)||!v.docs.every(r=>['letter','photo','profile'].includes(r.kind)&&['a','b'].includes(r.owner)&&r.data))throw Error('初期セットの形式が異なります');if((await S.get('between:demo:docs'))&&!confirm('端末内のサンプルを初期セットで置き換えますか？'))return;await S.put('between:demo:docs',v.docs);await S.del('between:demo:draft:a');await S.del('between:demo:draft:b');location.hash='demo=1&slot=a';location.reload()}catch(err){toast(err.message)}}
$('seedInput').onchange=importSeed;$('seedAgain').onchange=importSeed;$('switchDemo').onclick=()=>{location.hash='demo=1&slot='+other(session.slot)};$('demoReader').onclick=()=>{location.hash='demo=1&slot='+other(session.slot)+'&view=1'};
qa('.tabs button').forEach(b=>b.onclick=()=>selectTab(b.dataset.tab));qa('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$('demo').onclick=()=>{location.hash='demo=1&slot=a';location.reload()};$('homeLink').onclick=e=>{e.preventDefault();if(session)selectTab('inbox')};
$('refresh').onclick=()=>refresh();$('readPreview').onclick=()=>openPreview(received()?.data,0);
$('editPrev').onclick=()=>{editIndex--;renderEdit()};$('editNext').onclick=()=>{editIndex++;renderEdit()};$('addPage').onclick=()=>{draft.pages.splice(editIndex+1,0,page([],dateNow(),pLayout(draft.pages[editIndex])));editIndex++;renderEdit();scheduleDraft()};$('deletePage').onclick=()=>{if(draft.pages.length>1&&confirm('このページを削除しますか？')){draft.pages.splice(editIndex,1);renderEdit();scheduleDraft()}};
$('pageDate').onchange=()=>{draft.pages[editIndex].date=$('pageDate').value;renderEdit();scheduleDraft()};for(const k of ['margin','top','step','size','inkColor'])$(k).addEventListener('input',()=>{const p=draft.pages[editIndex];p.layout[k==='inkColor'?'color':k]=k==='inkColor'?$(k).value:Number($(k).value);renderPaper($('editSheet'),p,{editable:true});scheduleDraft()});$('resetLayout').onclick=()=>{draft.pages[editIndex].layout={...BASE};renderEdit();scheduleDraft()};
$('bulkOpen').onclick=()=>{$('bulkText').value=draft.pages[editIndex].lines.join('\n').replace(/\n+$/,'');$('bulkDialog').showModal()};$('bulkApply').onclick=()=>{applyLines($('bulkText').value.split(/\r?\n/),editIndex);$('bulkDialog').close()};
$('playbackRate').oninput=()=>{draft.playbackRate=rateOf({playbackRate:$('playbackRate').value});$('rateValue').value=draft.playbackRate.toFixed(1)+'×';scheduleDraft()};
$('outPreview').onclick=()=>openPreview(draft,editIndex);$('previewPrev').onclick=()=>{previewIndex--;renderPreview(true,false)};$('previewNext').onclick=()=>{previewIndex++;renderPreview(true,false)};$('previewReplay').onclick=()=>renderPreview();$('previewAll').onclick=()=>renderPreview(true,false);$('previewDialog').addEventListener('close',stopPreview);
$('send').onclick=async()=>{if(!session.write||writing)return;if(draft.pages.some(p=>p.lines.some(l=>!fits(l,pLayout(p))))){toast('便箋からはみ出す行があります。改行を整えてください。');return}if(!confirm(partnerName()+'の閲覧リンクにこの手紙を反映しますか？'))return;writing=true;setBusy($('send'),true);try{await persistDraft();const outgoing=copy(draft);delete outgoing._baseRevision;const row=await store.save('letter','letter',outgoing,draft._baseRevision??null);draft._baseRevision=row.revision;await persistDraft();docs=docs.filter(r=>r.kind!=='letter'||r.owner!==session.slot).concat(row);toast(session.demo?'この端末のサンプルに保存しました':'相手の手紙を更新しました');setSync(session.demo?'端末内プレビュー':'同期済み')}catch(e){fail(e)}finally{writing=false;setBusy($('send'),false)}};
$('sortOrder').onchange=renderAlbum;$('photoInput').onchange=async(e)=>{if(!session.write)return;const files=[...e.target.files].slice(0,20);e.target.value='';if(!files.length)return;queue=[];toast('写真を準備中…');for(const f of files){try{queue.push(await decodePhoto(f))}catch(err){toast(err.message)}}if(queue.length){renderQueue();$('photoDialog').showModal()}};
$('photoSave').onclick=async()=>{setBusy($('photoSave'),true);let done=0;try{while(queue.length){const p=queue[0],row=await store.save(id(),'photo',p);docs.push(row);queue.shift();done++;renderQueue()}$('photoDialog').close();renderAlbum();toast(done+'枚の写真を追加しました')}catch(e){renderAlbum();fail(e)}finally{setBusy($('photoSave'),false)}};
$('photoEdit').onclick=async()=>{if(!activePhoto)return;setBusy($('photoEdit'),true);try{const r=await store.save(activePhoto.id,'photo',{...activePhoto.data,date:$('photoDateEdit').value,caption:$('photoCaptionEdit').value},activePhoto.revision);docs=docs.filter(d=>d.id!==r.id||d.owner!==r.owner).concat(r);$('photoView').close();renderAlbum();toast('日付とメモを保存しました')}catch(e){fail(e)}finally{setBusy($('photoEdit'),false)}};
$('photoDelete').onclick=async()=>{if(!activePhoto||!confirm('この写真をアルバムから削除しますか？'))return;try{await store.remove(activePhoto);docs=docs.filter(d=>d.id!==activePhoto.id||d.owner!==activePhoto.owner);$('photoView').close();renderAlbum()}catch(e){fail(e)}};
$('copyReader').onclick=()=>clipboard(readerUrl()).catch(fail);$('copyAdmin').onclick=()=>clipboard(location.href).catch(fail);$('loadSent').onclick=async()=>{if(!confirm('端末の下書きを公開版に置き換えますか？'))return;if(!(await refresh(true)))return;draft=copy(sent()?.data||{pages:[page()]});draft._baseRevision=sent()?.revision??null;editIndex=0;await persistDraft();toast('公開版を読み込みました')};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(experience)closeExperience();if(draft&&session?.write)persistDraft().catch(()=>{})}else if(session&&!experience&&activeTab!=='write')refresh(true).then(ok=>{if(ok)render()})});
window.addEventListener('hashchange',()=>location.reload());
let experience=null,worker=null,stream=null,raf=0,detectAt=0,detectBusy=false,seq=0,trackQ=null,good=0,lastSeen=0,lastResult=null,startTime=0,phase=0,sceneNodes=[],sceneCanvas=null,scenePaper=null,playing=true,dragStart=null;
const camera=$('camera'),scene=$('scene'),capture=document.createElement('canvas'),ctx=capture.getContext('2d',{willReadFrequently:true});
const cameraMap=(q,w,h)=>{const W=innerWidth,H=innerHeight,scale=Math.max(W/w,H/h),ox=(W-w*scale)/2,oy=(H-h*scale)/2;return q.map(p=>({x:p.x*scale+ox,y:p.y*scale+oy}))};
function setHint(t){if($('trackHint').textContent!==t)$('trackHint').textContent=t}
function resetPose(){trackQ=null;good=0;lastSeen=0;lastResult=null;show(scene,false)}
const holdMs=()=>experience?.type==='album'?1350:550;
function result(d){detectBusy=false;if(!experience?.ar||d.id!==seq)return;if(d.error){setHint('認識を再試行しています');return}
 if(!d.result){if(performance.now()-lastSeen>holdMs())good=0;return}
 const mapped=cameraMap(d.result.q,d.w,d.h), now=performance.now();
 if(trackQ){const avg=mapped.reduce((s,p,i)=>s+Math.hypot(p.x-trackQ[i].x,p.y-trackQ[i].y),0)/4;if(avg>Math.min(innerWidth,innerHeight)*(experience.type==='album'?.30:.21)){good=0;trackQ=mapped;experience.acquired=false;experience.fitScale=null}else trackQ=trackQ.map((p,i)=>({x:p.x*.44+mapped[i].x*.56,y:p.y*.44+mapped[i].y*.56}))}else trackQ=mapped;
 good++;lastSeen=now;lastResult=d.result;const required=experience.type==='album'&&d.result.seam!==null?2:3;if(good>=required&&!experience.acquired){experience.acquired=true;startTime=now;show(scene)}
}
function launchDetect(now){if(!camera.videoWidth||detectBusy||now-detectAt<120)return;detectAt=now;detectBusy=true;const r=Math.min(1,(experience.type==='album'?512:640)/Math.max(camera.videoWidth,camera.videoHeight));capture.width=Math.round(camera.videoWidth*r);capture.height=Math.round(camera.videoHeight*r);ctx.drawImage(camera,0,0,capture.width,capture.height);const pixels=ctx.getImageData(0,0,capture.width,capture.height),payload={id:++seq,rgba:pixels.data.buffer,w:capture.width,h:capture.height,mode:experience.type==='album'?'pair':'paper'};
 if(worker){worker.postMessage(payload,[payload.rgba])}else{try{result({...payload,result:G.detect(pixels.data,payload.w,payload.h,payload.mode)})}catch(e){detectBusy=false}}
}
function updateSceneControls(){if(!experience)return;const E=experience;show($('sceneAll'),E.type==='letter');if(E.type==='album'){$('sceneCount').textContent=E.list.length?Math.min(E.index+1,E.list.length)+'–'+Math.min(E.index+E.batch,E.list.length)+' / '+E.list.length:'0 枚';$('scenePrev').disabled=E.index===0;$('sceneNext').disabled=E.index+E.batch>=E.list.length;$('scenePlay').textContent=playing?'停止':'回転';show($('scenePlay'),!E.ar)}else{$('sceneCount').textContent=(E.index+1)+' / '+E.list.length;$('scenePrev').disabled=E.index===0;$('sceneNext').disabled=E.index===E.list.length-1;$('scenePlay').textContent='最初から';show($('scenePlay'),true)}}
function makeScene(){scene.replaceChildren();sceneNodes=[];scenePaper=null;sceneCanvas=null;const E=experience;if(!E)return;if(E.type==='album'){sceneCanvas=document.createElement('canvas');sceneCanvas.style.cssText='position:absolute;inset:0;width:100%;height:100%';scene.append(sceneCanvas);for(const row of E.list.slice(E.index,E.index+E.batch)){const c=document.createElement('div');c.className='arCard';const im=document.createElement('img');im.src=row.data.image;im.alt='';const date=document.createElement('time');date.textContent=prettyDate(row.data.date);const cap=document.createElement('div');cap.className='caption';cap.textContent=row.data.caption||' ';c.append(im,date,cap);scene.append(c);sceneNodes.push(c)}}else{const p=document.createElement('div');p.className='arLetter';const ink=document.createElement('div');ink.className='ink';p.append(ink);scene.append(p);scenePaper=p;E.schedule=letterSchedule(E.list[E.index],E.rate);E.full=false;E.lastText=-1;renderPaper(p,E.list[E.index],{ar:true,limit:0})}updateSceneControls();startTime=performance.now()}
function drawAlbum(now,p){
 const E=experience,count=sceneNodes.length,W=innerWidth,H=innerHeight;if(!count)return;
 const age=Math.max(0,(now-startTime)/1000),angleOffset=phase+(playing&&!E.ar?(now-E.rotationStart)*.00025:0);
 const maxScale=E.ar?Math.min(1,p.t[2]/2.3):Math.min(1,H/W*1.1);
 function cardQuad(i,scale,ease=1){const theta=i*1.95+angleOffset,x=Math.cos(theta)*(E.ar?.23:.265)*scale*ease,y=Math.sin(theta)*(E.ar?.23:.265)*scale*ease,z=(.15+i*(E.ar?.215:.27))*scale*ease,yaw=Math.sin(theta)*.40,ux=Math.cos(yaw),uy=Math.sin(yaw),ix=-uy,iy=ux,cw=(E.ar?.32:.36)*scale,ch=(E.ar?.28:.315)*scale;return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([a,b])=>G.project3(p,x+a*cw/2*ux-b*ch*.42*ix,y+a*cw/2*uy-b*ch*.42*iy,z+b*ch*.40))}
 // Keep the helix in view even with a steep camera angle/large target; scale uniformly in world space.
 let wanted=maxScale;for(let j=0;j<12;j++){let fits=true;for(let i=0;i<count;i++){const q=cardQuad(i,wanted);if(q.some(v=>!v||v.x<8||v.x>W-8||v.y<Math.min(100,H*.12)||v.y>H-70)){fits=false;break}}if(fits||wanted<maxScale*.32)break;wanted*=.89}
 E.fitScale=E.fitScale==null?wanted:E.fitScale*.78+wanted*.22;
 const scale=E.fitScale,radius=(E.ar?.23:.265)*scale,spacing=(E.ar?.215:.27)*scale,base=.15*scale;
 const C=sceneCanvas.getContext('2d');if(sceneCanvas.width!==W||sceneCanvas.height!==H){sceneCanvas.width=W;sceneCanvas.height=H}C.clearRect(0,0,W,H);C.beginPath();let pathStarted=false;
 for(let k=0;k<110;k++){const u=k/109*Math.max(1,count-.4),t=u*1.95+angleOffset,visible=Math.min(1,Math.max(0,(age-u*.11)/.7));const v=G.project3(p,Math.cos(t)*radius*visible,Math.sin(t)*radius*visible,(base+u*spacing)*visible);if(!v)continue;if(!pathStarted){C.moveTo(v.x,v.y);pathStarted=true}else C.lineTo(v.x,v.y)}C.strokeStyle=E.ar?'#fff5b6b0':'#e6d4a690';C.lineWidth=1.4;C.setLineDash([3,5]);C.stroke();
 for(let i=0;i<count;i++){
  const node=sceneNodes[i],u=Math.min(1,Math.max(0,(age-i*.16)/.75)),ease=1-(1-u)**3;if(u===0){node.style.opacity='0';continue}
  const q=cardQuad(i,scale,ease);
  if(q.some(v=>!v)){node.style.opacity='0';continue}
  const depth=q.reduce((s,v)=>s+v.depth,0)/4;if(q[0].x>q[1].x){node.style.opacity='0';continue}
  node.style.transform=G.matrix(q,240,210);node.style.zIndex=String(Math.max(1,Math.round(1000-depth*100)));node.style.opacity=String(ease);
 }
}
function frame(now){
 const E=experience;if(!E)return;
 if(E.ar){
  launchDetect(now);const visible=trackQ&&experience.acquired&&now-lastSeen<holdMs();
  if(!visible){show(scene,false);if(now-lastSeen>holdMs()){good=0;trackQ=null;experience.acquired=false;experience.fitScale=null}setHint(E.type==='album'?'封筒2枚を上下に揃え、四隅まで映してください':'便箋全体を枠内に映してください')}
  else{show(scene);setHint(E.type==='album'?'認識しました · 少し斜めから眺めてみてください':'便箋を認識しました');if(E.type==='album'){const p=G.pose(trackQ,innerWidth,innerHeight,.75);if(p)drawAlbum(now,p)}
  else if(scenePaper){scenePaper.style.transform=G.matrix(trackQ,790,1005);const elapsed=E.full?Infinity:now-startTime,n=limitAt(E.schedule,elapsed);if(n!==E.lastText){renderPaper(scenePaper,E.list[E.index],{ar:true,limit:n});E.lastText=n}}}
 }else if(E.type==='album'){drawAlbum(now,G.virtualPose(innerWidth,innerHeight))}
 raf=requestAnimationFrame(frame)
}
async function openExperience(type,list,ar,index=0,rate=1){
 if(!list.length){toast(type==='album'?'まず思い出の写真を追加してください':'手紙がまだありません');return}
 closeExperience();experience={type,list,ar,index,rate,batch:6,lastText:-1};show($('experience'));show(camera,ar);$('experienceTitle').textContent=type==='album'?(ar?'BETWEEN · AR ALBUM':'BETWEEN · 立体プレビュー'):'BETWEEN · AR LETTER';show(scene,!ar);setHint(ar?'カメラを起動しています…':'ドラッグして立体アルバムを回転できます');phase=0;playing=true;experience.rotationStart=performance.now();makeScene();updateSceneControls();resetPose();if(!ar)show(scene);
 if(ar){try{if(!navigator.mediaDevices?.getUserMedia)throw Error('HTTPSのSafari・Chromeで開いてください');const current=experience;const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});if(experience!==current){media.getTracks().forEach(t=>t.stop());return}stream=media;camera.srcObject=media;await camera.play();try{worker=new Worker('geometry-worker.js?v=5');worker.onmessage=e=>result(e.data);worker.onerror=()=>{worker?.terminate();worker=null;detectBusy=false}}catch(e){worker=null}setHint(type==='album'?'封筒2枚を上下に揃え、四隅まで映してください':'便箋を映してください')}catch(e){setHint('カメラを開けません。端末のカメラ許可とHTTPS接続を確認してください。');toast('カメラ許可を確認してください');return}}
 if(experience)raf=requestAnimationFrame(frame)
}
function closeExperience(){if(raf)cancelAnimationFrame(raf);raf=0;if(worker)worker.terminate();worker=null;stream?.getTracks().forEach(t=>t.stop());stream=null;camera.srcObject=null;experience=null;detectBusy=false;seq++;scene.replaceChildren();show($('experience'),false);resetPose()}
$('closeExperience').onclick=closeExperience;
$('readAR').onclick=()=>openExperience('letter',received()?.data.pages||[],true,0,rateOf(received()?.data));
$('outAR').onclick=()=>openExperience('letter',copy(draft.pages),true,editIndex,rateOf(draft));
$('albumAR').onclick=()=>openExperience('album',photos(),true);
$('albumPreview').onclick=()=>openExperience('album',photos(),false);
$('scenePrev').onclick=()=>{if(!experience)return;experience.index=Math.max(0,experience.index-(experience.type==='album'?experience.batch:1));experience.lastText=-1;makeScene()};
$('sceneNext').onclick=()=>{if(!experience)return;const stride=experience.type==='album'?experience.batch:1;experience.index=Math.min(experience.list.length-1,experience.index+stride);experience.lastText=-1;makeScene()};
$('scenePlay').onclick=()=>{if(!experience)return;if(experience.type==='letter'){startTime=performance.now();experience.full=false;experience.lastText=-1}else{if(playing)phase+=(performance.now()-experience.rotationStart)*.00025;else experience.rotationStart=performance.now();playing=!playing;updateSceneControls()}};
$('sceneAll').onclick=()=>{if(experience?.type==='letter'){experience.full=true;experience.lastText=-1}};
$('experience').addEventListener('pointerdown',e=>{if(experience?.type==='album'&&!experience.ar&&e.target.tagName!=='BUTTON'){dragStart=e.clientX;if(playing)phase+=(performance.now()-experience.rotationStart)*.00025;playing=false;updateSceneControls();try{$('experience').setPointerCapture(e.pointerId)}catch{}}});$('experience').addEventListener('pointermove',e=>{if(dragStart!==null){phase+=(e.clientX-dragStart)*.012;dragStart=e.clientX}});$('experience').addEventListener('pointerup',()=>dragStart=null);$('experience').addEventListener('pointercancel',()=>dragStart=null);
window.addEventListener('pagehide',()=>{closeExperience();if(draft&&session?.write)persistDraft().catch(()=>{})});
init().catch(e=>{fail(e);show($('workspace'),false);show($('locked'));$('lockText').textContent='読み込みに失敗しました。リンクを確認してください。'});
})();


