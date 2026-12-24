'use strict';
(() => {
const $=id=>document.getElementById(id),qa=(s,r=document)=>[...r.querySelectorAll(s)],show=(el,v=true)=>{el.hidden=!v},G=window.BetweenGeometry,S=window.BetweenStore;
const ROWS=14,BASE={margin:16.2,top:20.0,step:4.98,size:3.15,color:'#302c27'};
const dateNow=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const prettyDate=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')?s.replace(/-/g,'.'):'日付未設定';
const copy=v=>JSON.parse(JSON.stringify(v)),id=()=>crypto.randomUUID(),other=s=>s==='a'?'b':'a';
const page=(lines=[],date=dateNow(),layout=BASE)=>({id:id(),date,lines:Array.from({length:ROWS},(_,i)=>lines[i]||''),layout:{...layout}});
let session=S.parse(),store,docs=[],draft,editIndex=0,readIndex=0,previewIndex=0,previewTimer,previewAdvance,previewPages=[],previewRate=1,queue=[],activePhoto,saveTimer,activeTab='inbox',locked=false,writing=false,photosLoaded=false,albumLoading=false,refreshTask=null,uploading=false;
const meta=()=>docs.find(d=>d.kind==='profile')?.data||{a:'あなた',b:'相手'};
const myName=()=>meta()[session.slot]||'あなた',partnerName=()=>meta()[other(session.slot)]||'相手';
const sent=()=>docs.find(d=>d.owner===session.slot&&d.kind==='letter'),received=()=>docs.find(d=>d.owner===other(session.slot)&&d.kind==='letter');
function toast(m){$('toast').textContent=m;show($('toast'));clearTimeout(toast.t);toast.t=setTimeout(()=>show($('toast'),false),3600)}
function setSync(s){$('syncState').textContent=s}
function fail(e){setSync(session?.demo?'端末内プレビュー':'同期エラー');toast(e?.message||String(e))}
function setBusy(btn,v){btn.disabled=v;btn.setAttribute('aria-busy',String(v))}
function selectTab(t){if(!session)return;if(['write','settings'].includes(t)&&!session.write)t='inbox';activeTab=t;qa('.panel').forEach(el=>show(el,el.id===t));qa('.tabs button').forEach(b=>{b.classList.toggle('active',b.dataset.tab===t);b.setAttribute('aria-current',b.dataset.tab===t?'page':'false')});if(t==='inbox')renderRead();if(t==='write')renderEdit();if(t==='memories'){renderAlbum();if(!photosLoaded&&!albumLoading)loadAlbum()}}
async function refresh(silent=false,includePhotos=activeTab==='memories'){
 if(refreshTask){await refreshTask;if(includePhotos&&!photosLoaded)return refresh(silent,true);return true}
 refreshTask=(async()=>{try{const fresh=await store.list({photos:includePhotos});docs=includePhotos?fresh:fresh.concat(docs.filter(d=>d.kind==='photo'));if(includePhotos)photosLoaded=true;setSync(session.demo?'端末内プレビュー':'同期済み');if(!silent)render();return true}catch(e){fail(e);return false}})();
 try{return await refreshTask}finally{refreshTask=null}
}
async function loadAlbum(){albumLoading=true;renderAlbum();const ok=await refresh(true,true);albumLoading=false;renderAlbum();if(!ok)toast('写真を読み込めませんでした。もう一度開いてください。')}

async function init(){if(!session){show($('locked'));setSync('専用リンク');return}
 store=new S.Store(session);await store.authorize();show($('locked'),false);show($('demoSettings'),session.demo);qa('.admin-only').forEach(el=>show(el,session.write));setSync('同期中');
 if(session.demo){const existing=await S.get('between:demo:docs');if(!existing){const a=page(['きみへ','','いつもありがとう。','これからも一緒に、','たくさん思い出を残そうね。']);const b=page(['きみへ','','今日は何を書こうかな。','また会えるのを楽しみにしているよ。']);await S.put('between:demo:docs',[{id:'letter',owner:'a',kind:'letter',revision:1,data:{pages:[a]},updated_at:new Date().toISOString()},{id:'letter',owner:'b',kind:'letter',revision:1,data:{pages:[b]},updated_at:new Date().toISOString()}])}}
 if(!(await refresh(true))){show($('workspace'),false);show($('locked'));$('lockText').textContent='同期できませんでした。再読み込みしてください。';return}
 if(!session.demo&&!session.write&&docs.length===0){show($('workspace'),false);show($('locked'));$('lockText').textContent='リンクが無効、または手紙がまだ登録されていません。';return}
 if(session.write){try{draft=await store.draft()}catch(e){toast('下書きを読み込めませんでした。')}if(!draft)draft=copy(sent()?.data||{pages:[page()]});if(!draft.pages?.length)draft={pages:[page()]};if(!Object.hasOwn(draft,'_baseRevision'))draft._baseRevision=sent()?.revision??null;}
 await Promise.race([loadLetterFont(),new Promise(r=>setTimeout(r,1800))]);render();selectTab(session.demo&&session.write?'write':'inbox');show($('workspace'));if(!session.demo)setInterval(()=>{if(!document.hidden&&!experience&&!writing&&!uploading&&activeTab!=='write'&&!document.querySelector('dialog[open]'))refresh(true).then(ok=>{if(ok)render()})},30000);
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
function updateARText(el,p,limit){let count=0;const lines=el.querySelectorAll('.paperLine');for(let i=0;i<lines.length;i++){const glyphs=chars(String(p.lines?.[i]||'')),text=glyphs.slice(0,Math.max(0,limit-count)).join('');if(lines[i].textContent!==text)lines[i].textContent=text;count+=glyphs.length+1}}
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

const hasDate=r=>/^\d{4}-\d\d-\d\d$/.test(r.data.date||'');
function photos(order='desc'){const list=docs.filter(d=>d.kind==='photo'&&hasDate(d)).sort((a,b)=>b.data.date.localeCompare(a.data.date)||b.updated_at.localeCompare(a.updated_at));return order==='asc'?list.reverse():list}
function photoCard(row){const card=document.createElement('button');card.className='albumCard';const img=document.createElement('img');img.src=row.data.image;img.alt=row.data.caption||'思い出の写真';img.loading='lazy';const date=document.createElement('time');date.className='photoDate';date.textContent=prettyDate(row.data.date);const caption=document.createElement('span');caption.className='caption';caption.textContent=row.data.caption||' ';card.append(img,date,caption);card.onclick=()=>openFullPhoto(row);return card}
function renderAlbum(){const list=photos($('sortOrder').value);show($('albumLoading'),albumLoading);$('memoryCount').textContent=photosLoaded?list.length+'枚の思い出':'';show($('emptyAlbum'),photosLoaded&&!list.length);$('albumAR').disabled=!photosLoaded;$('albumPreview').disabled=!photosLoaded;$('albumGrid').replaceChildren(...list.map(photoCard));const hidden=docs.filter(d=>d.kind==='photo'&&!hasDate(d)&&d.owner===session.slot);show($('undatedPhotos'),session.write&&hidden.length>0);$('undatedGrid').replaceChildren(...hidden.map(photoCard))}
function syncAlbumScene(){if(experience?.type!=='album')return;const E=experience,previous=E.list.length;E.list=photos();E.revealed=Math.min(E.list.length,Math.max(10,(E.revealed||0)+(E.revealed>10?Math.max(0,E.list.length-previous):0)));E.hover=null;makeScene(true)}

function openFullPhoto(row){$('fullPhotoImg').src=row.data.image;$('fullPhotoDate').textContent=prettyDate(row.data.date);$('fullPhotoCaption').textContent=row.data.caption||'';show($('fullPhotoCaption'),!!row.data.caption);show($('fullPhotoEdit'),session.write&&row.owner===session.slot);
 $('fullPhotoEdit').onclick=()=>{$('fullPhotoView').close();openPhoto(row)};if(!$('fullPhotoView').open)$('fullPhotoView').showModal()}
$('fullPhotoView').addEventListener('close',()=>{ $('fullPhotoImg').removeAttribute('src');$('fullPhotoEdit').onclick=null; });
function openPhoto(row){activePhoto=row;$('photoFull').src=row.data.image;$('photoDetails').replaceChildren();const can=session.write&&row.owner===session.slot;show($('photoDelete'),can);show($('photoEdit'),can);
 if(can){for(const [label,type,val,field] of [['撮影日','date',row.data.date||'','photoDateEdit'],['メモ','text',row.data.caption||'','photoCaptionEdit']]){let l=document.createElement('label');l.textContent=label;let i=document.createElement('input');i.type=type;i.value=val;i.id=field;if(type==='text')i.maxLength=120;l.append(i);$('photoDetails').append(l)}}else{const p=document.createElement('p');p.textContent=prettyDate(row.data.date)+(row.data.caption?' · '+row.data.caption:'');$('photoDetails').append(p)}
 openPhotoModal($('photoView'))
}
async function decodePhoto(file){
 if(!file.type.startsWith('image/'))throw Error('画像ファイルを選択してください');const ab=await file.arrayBuffer();
 // JPEG EXIF DateTimeOriginal only; do not treat filesystem upload time as shooting date.
 let date='';try{const v=new DataView(ab);let i=2;while(i+4<v.byteLength&&v.getUint8(i)===255){const tag=v.getUint8(i+1),len=v.getUint16(i+2);if(len<2||i+2+len>v.byteLength)break;if(tag===225){const s=new Uint8Array(ab,i+4,len-2);if(s[0]===69&&s[1]===120&&s[2]===105&&s[3]===102){const text=new TextDecoder('latin1').decode(s);const dates=[...text.matchAll(/(20\d\d):(\d\d):(\d\d) \d\d:\d\d:\d\d/g)];if(dates.length)date=dates[0][1]+'-'+dates[0][2]+'-'+dates[0][3];break}}if(tag===218)break;i+=2+len}}catch(e){}
 const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();const ratio=Math.min(1,1000/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*ratio);c.height=Math.round(im.height*ratio);c.getContext('2d').drawImage(im,0,0,c.width,c.height);let img=c.toDataURL('image/jpeg',.82);for(let q=.75;img.length>300000&&q>=.45;q-=.1)img=c.toDataURL('image/jpeg',q);if(img.length>300000){const k=Math.sqrt(280000/img.length),small=document.createElement('canvas');small.width=Math.max(1,Math.round(c.width*k));small.height=Math.max(1,Math.round(c.height*k));small.getContext('2d').drawImage(c,0,0,small.width,small.height);img=small.toDataURL('image/jpeg',.68)}if(img.length>420000)throw Error('写真が大きすぎます');return {image:img,date,caption:''}}finally{URL.revokeObjectURL(url)}
}
function openPhotoModal(d){const title=d.querySelector('h2');title.tabIndex=-1;title.setAttribute('autofocus','');if(!d.open)d.showModal();title.focus({preventScroll:true});const body=d.querySelector('.photoModalBody');body.scrollTop=0;requestAnimationFrame(()=>{if(d.open)body.scrollTop=0})}
function renderQueue(){$('queueCount').textContent=queue.length+'枚';$('photoQueue').classList.toggle('singlePhoto',queue.length===1);$('photoQueue').replaceChildren();queue.forEach((p,i)=>{let row=document.createElement('div');row.className='queued';let img=document.createElement('img');img.src=p.image;img.alt='追加する写真';let fields=document.createElement('div');for(const [label,type,key] of [['撮影日','date','date'],['メモ（任意）','text','caption']]){let l=document.createElement('label');l.textContent=label;let input=document.createElement('input');input.type=type;input.value=p[key]||'';input.maxLength=120;input.oninput=()=>p[key]=input.value;l.append(input);fields.append(l)}let remove=document.createElement('button');remove.className='secondary';remove.textContent='外す';remove.onclick=()=>{queue.splice(i,1);renderQueue()};fields.append(remove);row.append(img,fields);$('photoQueue').append(row)});$('photoSave').disabled=!queue.length}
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
$('sortOrder').onchange=renderAlbum;
async function queueFiles(e,captured=false){if(!session.write||uploading)return;const files=[...e.target.files].slice(0,20);e.target.value='';if(!files.length)return;queue=[];toast('写真を準備中…');for(const f of files){try{const p=await decodePhoto(f);if(captured&&!p.date)p.date=dateNow();queue.push(p)}catch(err){toast(err.message)}}if(queue.length){renderQueue();openPhotoModal($('photoDialog'))}}
$('photoInput').onchange=e=>queueFiles(e);$('captureInput').onchange=e=>queueFiles(e,true);
$('photoSave').onclick=async()=>{if(uploading)return;uploading=true;setBusy($('photoSave'),true);let done=0;const cancel=$('photoDialog').querySelector('[data-close]');cancel.disabled=true;try{while(queue.length){const p=queue[0],row=await store.save(id(),'photo',p);docs.push(row);queue.shift();done++;renderQueue();setBusy($('photoSave'),true);$('queueCount').textContent='保存中 '+done+'枚'}$('photoDialog').close();renderAlbum();syncAlbumScene();toast(done+'枚の写真を追加しました')}catch(e){renderAlbum();fail(e)}finally{uploading=false;cancel.disabled=false;setBusy($('photoSave'),false);$('photoSave').disabled=!queue.length}};
$('photoEdit').onclick=async()=>{if(!activePhoto||uploading)return;uploading=true;setBusy($('photoEdit'),true);try{const r=await store.save(activePhoto.id,'photo',{...activePhoto.data,date:$('photoDateEdit').value,caption:$('photoCaptionEdit').value},activePhoto.revision);docs=docs.filter(d=>d.id!==r.id||d.owner!==r.owner).concat(r);$('photoView').close();renderAlbum();syncAlbumScene();toast('日付とメモを保存しました')}catch(e){fail(e)}finally{uploading=false;setBusy($('photoEdit'),false)}};
$('photoDelete').onclick=async()=>{if(!activePhoto||uploading||!confirm('この写真をアルバムから削除しますか？'))return;uploading=true;try{await store.remove(activePhoto);docs=docs.filter(d=>d.id!==activePhoto.id||d.owner!==activePhoto.owner);$('photoView').close();renderAlbum();syncAlbumScene()}catch(e){fail(e)}finally{uploading=false}};
$('photoDialog').addEventListener('cancel',e=>{if(uploading)e.preventDefault()});

$('copyReader').onclick=()=>clipboard(readerUrl()).catch(fail);$('copyAdmin').onclick=()=>clipboard(location.href).catch(fail);$('loadSent').onclick=async()=>{if(!confirm('端末の下書きを公開版に置き換えますか？'))return;if(!(await refresh(true)))return;draft=copy(sent()?.data||{pages:[page()]});draft._baseRevision=sent()?.revision??null;editIndex=0;await persistDraft();toast('公開版を読み込みました')};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(experience)closeExperience();if(draft&&session?.write)persistDraft().catch(()=>{})}else if(session&&!experience&&activeTab!=='write'&&!uploading)refresh(true).then(ok=>{if(ok)render()})});
window.addEventListener('hashchange',()=>location.reload());
let experience=null,worker=null,stream=null,raf=0,detectAt=0,detectBusy=false,seq=0,trackQ=null,displayQ=null,pendingQ=null,good=0,lastSeen=0,lastResult=null,startTime=0,phase=0,sceneNodes=[],sceneCanvas=null,scenePaper=null,playing=false,gesture=null;
const camera=$('camera'),scene=$('scene'),capture=document.createElement('canvas'),ctx=capture.getContext('2d',{willReadFrequently:true});
const cameraMap=(q,w,h)=>{const W=innerWidth,H=innerHeight,scale=Math.max(W/w,H/h),ox=(W-w*scale)/2,oy=(H-h*scale)/2;return q.map(p=>({x:p.x*scale+ox,y:p.y*scale+oy}))};
function setHint(t){if($('trackHint').textContent!==t)$('trackHint').textContent=t}
function resetPose(){trackQ=null;displayQ=null;pendingQ=null;good=0;lastSeen=0;lastResult=null;show(scene,false)}
const holdMs=()=>experience?.type==='album'?2200:1600;
const quadDistance=(a,b)=>a.reduce((s,p,i)=>s+Math.hypot(p.x-b[i].x,p.y-b[i].y),0)/4;
function result(d){detectBusy=false;if(!experience?.ar||experience.capturing||d.id!==seq)return;
 if(d.error||!d.result){if(performance.now()-lastSeen>holdMs())good=0;return}
 const E=experience,now=performance.now(),minor=Math.min(innerWidth,innerHeight),letter=E.type==='letter';let mapped=cameraMap(d.result.q,d.w,d.h);
 if(trackQ){
  // Keep the same physical corner identity, including when the detector changes its starting corner.
  const shifts=[mapped,mapped.slice(2).concat(mapped.slice(0,2))];mapped=shifts.reduce((a,b)=>quadDistance(a,trackQ)<quadDistance(b,trackQ)?a:b);
  const avg=quadDistance(mapped,trackQ),cent=q=>q.reduce((a,p)=>({x:a.x+p.x/4,y:a.y+p.y/4}),{x:0,y:0}),a=cent(trackQ),b=cent(mapped);
  const shape=quadDistance(mapped.map(p=>({x:p.x-b.x+a.x,y:p.y-b.y+a.y})),trackQ);
  // Reject an isolated jump, but accept it if the next detection corroborates it.
  if(E.acquired&&(avg>minor*.24||shape>minor*.11)){if(!pendingQ||quadDistance(pendingQ,mapped)>minor*.07){pendingQ=mapped;return}pendingQ=null}
  else pendingQ=null;
  const dead=letter?2.8:2.0,alpha=letter?Math.min(.64,.20+avg/(minor*.23)):Math.min(.73,.34+avg/(minor*.20));
  if(avg>dead)trackQ=trackQ.map((p,i)=>{const dx=mapped[i].x-p.x,dy=mapped[i].y-p.y;return Math.hypot(dx,dy)<dead?{...p}:{x:p.x+dx*alpha,y:p.y+dy*alpha}});
 }else{trackQ=mapped;displayQ=mapped.map(p=>({...p}));pendingQ=null}
 good++;lastSeen=now;lastResult=d.result;const required=E.type==='album'&&d.result.seam!==null||letter&&d.result.rules>=10?2:3;
 if(good>=required&&!E.acquired){E.acquired=true;if(!E.startedOnce){startTime=now;E.startedOnce=true}show(scene)}
}
function smoothDisplay(){if(!trackQ)return null;if(!displayQ)displayQ=trackQ.map(p=>({...p}));const dist=quadDistance(displayQ,trackQ),alpha=dist>24?.28:.17;displayQ=displayQ.map((p,i)=>({x:p.x+(trackQ[i].x-p.x)*alpha,y:p.y+(trackQ[i].y-p.y)*alpha}));return displayQ}
function launchDetect(now){if(experience?.capturing||!camera.videoWidth||detectBusy||now-detectAt<120)return;detectAt=now;detectBusy=true;const r=Math.min(1,(experience.type==='album'?512:640)/Math.max(camera.videoWidth,camera.videoHeight));capture.width=Math.round(camera.videoWidth*r);capture.height=Math.round(camera.videoHeight*r);ctx.drawImage(camera,0,0,capture.width,capture.height);const pixels=ctx.getImageData(0,0,capture.width,capture.height),payload={id:++seq,rgba:pixels.data.buffer,w:capture.width,h:capture.height,mode:experience.type==='album'?(experience.acquired?'pair-tracked':'pair'):'paper'};
 if(worker){worker.postMessage(payload,[payload.rgba])}else{try{result({...payload,result:G.detect(pixels.data,payload.w,payload.h,payload.mode)})}catch(e){detectBusy=false}}
}
function updateSceneControls(){if(!experience)return;const E=experience;show($('sceneAll'),E.type==='letter');if(E.type==='album'){const n=E.list.length;$('sceneCount').textContent=n?'1–'+E.revealed+' / '+n:'0 枚';$('scenePrev').disabled=E.revealed<=Math.min(10,n);$('sceneNext').disabled=E.revealed>=n;$('scenePlay').textContent='';show($('scenePlay'),false);$('scenePrev').setAttribute('aria-label','新しい写真へ');$('sceneNext').setAttribute('aria-label','古い写真へ')}else{$('sceneCount').textContent=(E.index+1)+' / '+E.list.length;$('scenePrev').disabled=E.index===0;$('sceneNext').disabled=E.index===E.list.length-1;$('scenePlay').textContent='最初から';show($('scenePlay'),true)}}
function makeScene(preserve=false){const E=experience;if(!E)return;const previousScale=E.fitScale;const retain=preserve&&E.type==='album'&&sceneCanvas&&sceneCanvas.parentNode===scene;
 const existing=retain?new Map(sceneNodes.map(item=>[item.row.owner+'|'+item.row.id,item])):new Map();
 if(!retain){scene.replaceChildren();sceneNodes=[];scenePaper=null;sceneCanvas=null}
 if(E.type==='album'){
 if(!sceneCanvas){sceneCanvas=document.createElement('canvas');sceneCanvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';scene.append(sceneCanvas)}
 const nextNodes=[];for(const [i,row] of E.list.slice(0,E.revealed).entries()){const key=row.owner+'|'+row.id,prior=existing.get(key);if(prior&&prior.row===row){prior.index=i;nextNodes.push(prior);existing.delete(key);continue}if(prior){prior.node.remove();existing.delete(key)}
 const c=document.createElement('button');c.type='button';c.className='arCard';c.setAttribute('aria-label',prettyDate(row.data.date)+'の写真を拡大');const im=document.createElement('img');im.src=row.data.image;im.alt='';im.draggable=false;const date=document.createElement('time');date.textContent=prettyDate(row.data.date);c.append(im,date);c.onclick=()=>{if(performance.now()<(E.skipClick||0))return;openFullPhoto(row)};scene.append(c);nextNodes.push({node:c,row,index:i,addedAt:performance.now()});}
 for(const item of existing.values())item.node.remove();sceneNodes=nextNodes;
 E.fitScale=preserve?previousScale:null;show($('albumAdd'),false);
 }else{const p=document.createElement('div');p.className='arLetter';const ink=document.createElement('div');ink.className='ink';p.append(ink);scene.append(p);scenePaper=p;E.schedule=letterSchedule(E.list[E.index],E.rate);E.full=false;E.lastText=-1;renderPaper(p,E.list[E.index],{ar:true,limit:0})}updateSceneControls();if(!preserve)startTime=performance.now()}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function revealOlder(delta){const E=experience;if(E?.type!=='album')return;const n=E.list.length,next=clamp(E.revealed+delta,Math.min(10,n),n);if(next===E.revealed)return;E.scrollOffset=(E.scrollOffset||0)-(next-E.revealed)*.222;E.revealed=next;makeScene(true)}
function drawAlbum(now,p){
 const E=experience,count=sceneNodes.length,W=innerWidth,H=innerHeight;
 E.scrollOffset=(E.scrollOffset||0)*.82;const angle=phase,step=2*Math.PI/3.4,pitch=.222,base=.15;
 const fitCount=Math.max(1,Math.min(10,E.list.length)),fitTop=base+(fitCount-1)*pitch;
 const radiusAtLevel=level=>.25+.54*clamp(level/Math.max(1,fitCount-1),0,1);
 const maxScale=E.ar?Math.min(1,p.t[2]/2.6):Math.min(1.30,H/W*1.55);
 // Fit the first ten only. Extra turns keep the same physical pitch and card size.
 function position(i,scale,fit=false){const level=(fit?fitCount:count)-1-i,theta=i*step+angle,r=radiusAtLevel(level);return {theta,x:Math.cos(theta)*r*scale,y:Math.sin(theta)*r*scale,z:(base+level*pitch+(fit?0:E.scrollOffset))*scale}}
 // Beyond the initial viewing volume, continue the projection linearly from its top.
 // This keeps an arbitrarily long spiral from crossing the camera's near plane or shrinking.
 function extended(x,y,z,centerZ,scale){
  const top=fitTop*scale,extra=Math.max(0,centerZ-top),q=G.project3(p,x,y,z-extra);
  if(!q||!extra)return q;
  const a=G.project3(p,0,0,top),b=G.project3(p,0,0,top-pitch*scale);
  if(!a||!b)return q;
  const unit=extra/(pitch*scale),minRise=p.f*.13*scale/Math.max(.1,a.depth);
  return {...q,x:q.x+clamp(a.x-b.x,-minRise*.65,minRise*.65)*unit,y:q.y-Math.max(minRise,b.y-a.y)*unit};
 }
 function quad(i,scale,fit=false){const a=position(i,scale,fit),c=Math.cos(a.theta),s=Math.sin(a.theta),cw=.46*scale,ch=.40*scale,tilt=.32;
  return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>extended(a.x+u*cw*.5*s-v*ch*.5*tilt*c,a.y-u*cw*.5*c-v*ch*.5*tilt*s,a.z+v*ch*.5*Math.sqrt(1-tilt*tilt),a.z,scale))}
 function facing(theta){const c=Math.cos(theta),s=Math.sin(theta),n=p.a.map((x,i)=>x*c+p.b[i]*s);return -(n[0]*p.t[0]+n[1]*p.t[1]+n[2]*p.t[2])/(Math.hypot(...p.t)||1)}
 // The fitting envelope is always the same ten-card reference, regardless of how many are revealed.
 let want=maxScale;for(let j=0;j<30;j++){let ok=true;for(let i=0;i<fitCount;i++){const q=quad(i,want,true);if(q.some(v=>!v||v.x<8||v.x>W-8||v.y<Math.min(90,H*.12)||v.y>H-76)){ok=false;break}}if(ok||want<maxScale*.045)break;want*=.90}
 E.fitScale=E.fitScale==null?want:E.fitScale*.88+want*.12;const scale=E.fitScale;
 const C=sceneCanvas.getContext('2d');const dpr=Math.min(2,devicePixelRatio||1);if(sceneCanvas.width!==Math.round(W*dpr)||sceneCanvas.height!==Math.round(H*dpr)){sceneCanvas.width=Math.round(W*dpr);sceneCanvas.height=Math.round(H*dpr)}C.setTransform(dpr,0,0,dpr,0,0);C.clearRect(0,0,W,H);
 if(count>1){
  const samples=Math.max(96,count*30),points=[];
  for(let k=0;k<=samples;k++){const u=k/samples*(count-1),theta=u*step+angle,r=radiusAtLevel(count-1-u),z=(base+(count-1-u)*pitch+E.scrollOffset)*scale;const v=extended(Math.cos(theta)*r*scale,Math.sin(theta)*r*scale,z,z,scale);if(v)points.push({...v,t:k/samples})}
  // A silver-blue silk filament, softly luminous on the near side and almost transparent behind.
  const depthMin=Math.min(...points.map(v=>v.depth)),depthMax=Math.max(...points.map(v=>v.depth)),span=Math.max(.01,depthMax-depthMin);
  C.lineCap='round';C.lineJoin='round';C.setLineDash([]);
  for(let pass=0;pass<2;pass++)for(let i=1;i<points.length;i+=6){
   const a=points[i-1],end=Math.min(i+5,points.length-1),b=points[Math.floor((i+end)/2)],t=b.t,near=1-clamp((b.depth-depthMin)/span,0,1),taper=.35+.65*Math.sin(Math.PI*clamp(t,.02,.98))**.55;
   const R=Math.round(235-61*t),Gg=Math.round(248-29*t),B=Math.round(255-7*t);
   const alpha=(pass===0?.12:.67)*(.30+.70*near)*taper;
   C.strokeStyle='rgba('+R+','+Gg+','+B+','+alpha+')';C.lineWidth=(pass===0?4.0:1.35)*(.55+.45*near)*taper;
   C.beginPath();C.moveTo(a.x,a.y);for(let j=i;j<=end;j++)C.lineTo(points[j].x,points[j].y);C.stroke();
  }
 }
 for(let i=0;i<count;i++){const {node,addedAt}=sceneNodes[i],a=position(i,scale),q=quad(i,scale),face=facing(a.theta);
  // Back faces are not readable. Walking around the target reveals the other photos.
  const signed=q.every(Boolean)?q.reduce((sum,v,j)=>sum+v.x*q[(j+1)%4].y-v.y*q[(j+1)%4].x,0):0;const overhead=Math.hypot(p.a[2],p.b[2])<.38,visibleFace=overhead?Math.max(.09,face):face;const opacity=clamp((visibleFace-.015)*7,0,1)*clamp((now-addedAt)/350,0,1);
  if(q.some(v=>!v)||q.every(v=>v.y<-12)||q.every(v=>v.y>H+12)||q.every(v=>v.x<-12)||q.every(v=>v.x>W+12)||visibleFace<=.015||signed<=5||opacity<=0){node.style.visibility='hidden';node.tabIndex=-1;continue}
  node.style.visibility='visible';node.tabIndex=0;node.style.transform=G.matrix(q,240,210);const depth=q.reduce((n,v)=>n+v.depth,0)/4;node.style.zIndex=String(Math.max(1,Math.round(5000-depth*1000)));node.style.opacity=String(opacity)
 }
 // A separate hit target above the newest photo; it is never mirrored or occluded by a rear card.
 const add=$('albumAdd'),topZ=(base+Math.max(0,count-1)*pitch+.33+E.scrollOffset)*scale,a=extended(0,0,topZ,topZ,scale);const can=session.write&&a&&!E.capturing;
 show(add,!!can);if(can){add.style.left=clamp(a.x,28,W-28)+'px';add.style.top=clamp(a.y,112,H-100)+'px'}
}
function frame(now){
 const E=experience;if(!E)return;
 if(E.capturing||$('photoView').open||$('photoDialog').open||$('fullPhotoView').open){raf=requestAnimationFrame(frame);return}
 if(E.ar){
  launchDetect(now);const visible=trackQ&&experience.acquired&&now-lastSeen<holdMs();
  if(!visible){show(scene,false);show($('albumAdd'),false);if(now-lastSeen>holdMs()){good=0;trackQ=null;displayQ=null;pendingQ=null;experience.acquired=false;experience.fitScale=null}setHint(E.type==='album'?'封筒2枚を揃え、四隅を映してください（縦・横OK）':'便箋全体を枠内に映してください')}
  else{show(scene);const q=smoothDisplay();setHint(E.type==='album'?'上にスワイプで過去の写真・左右で回転':'便箋を認識しました');if(E.type==='album'){const p=G.pose(q,innerWidth,innerHeight,.75);if(p)drawAlbum(now,p)}
  else if(scenePaper){scenePaper.style.transform=G.matrix(q,790,1005);const elapsed=E.full?Infinity:now-startTime,n=limitAt(E.schedule,elapsed);if(n!==E.lastText){updateARText(scenePaper,E.list[E.index],n);E.lastText=n}}}
 }else if(E.type==='album'){drawAlbum(now,G.virtualPose(innerWidth,innerHeight))}
 raf=requestAnimationFrame(frame)
}
async function openExperience(type,list,ar,index=0,rate=1){
 if(!list.length&&(type==='letter'||!session.write)){toast(type==='album'?'まだ写真がありません':'手紙がまだありません');return}
 closeExperience();experience={type,list,ar,index,rate,revealed:Math.min(10,list.length),lastText:-1,facing:'environment',switching:false};show($('experience'));show(camera,ar);$('experienceTitle').textContent=type==='album'?(ar?'BETWEEN · AR ALBUM':'BETWEEN · 立体プレビュー'):'BETWEEN · AR LETTER';show(scene,!ar);setHint(ar?'カメラを起動しています…':'上にスワイプで過去の写真・左右で回転');phase=Math.PI/2;playing=false;experience.rotationStart=performance.now();makeScene();updateSceneControls();resetPose();if(!ar)show(scene);
 if(ar){try{if(!navigator.mediaDevices?.getUserMedia)throw Error('HTTPSのSafari・Chromeで開いてください');const current=experience;const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});if(experience!==current){media.getTracks().forEach(t=>t.stop());return}stream=media;camera.srcObject=media;await camera.play();try{worker=new Worker('geometry-worker.js?v=8');worker.onmessage=e=>result(e.data);worker.onerror=()=>{worker?.terminate();worker=null;detectBusy=false}}catch(e){worker=null}setHint(type==='album'?'封筒2枚を揃え、四隅を映してください（縦・横OK）':'便箋を映してください')}catch(e){setHint('カメラを開けません。端末のカメラ許可とHTTPS接続を確認してください。');toast('カメラ許可を確認してください');return}}
 if(experience)raf=requestAnimationFrame(frame)
}
function closeExperience(){show($('albumAdd'),false);show($('captureControls'),false);show($('experienceControls'));gesture=null;if(raf)cancelAnimationFrame(raf);raf=0;if(worker)worker.terminate();worker=null;stream?.getTracks().forEach(t=>t.stop());stream=null;camera.srcObject=null;camera.classList.remove('selfie');experience=null;detectBusy=false;seq++;scene.replaceChildren();show($('experience'),false);resetPose()}
$('closeExperience').onclick=closeExperience;
$('readAR').onclick=()=>openExperience('letter',received()?.data.pages||[],true,0,rateOf(received()?.data));
$('outAR').onclick=()=>openExperience('letter',copy(draft.pages),true,editIndex,rateOf(draft));
$('albumAR').onclick=()=>openExperience('album',photos(),true);
$('albumPreview').onclick=()=>openExperience('album',photos(),false);
$('scenePrev').onclick=()=>{if(!experience)return;if(experience.type==='album'){revealOlder(-3);return}experience.index=Math.max(0,experience.index-1);makeScene()};
$('sceneNext').onclick=()=>{if(!experience)return;if(experience.type==='album'){revealOlder(3);return}experience.index=Math.min(experience.list.length-1,experience.index+1);makeScene()};
$('scenePlay').onclick=()=>{if(experience?.type==='letter'){startTime=performance.now();experience.full=false;experience.lastText=-1}};
$('sceneAll').onclick=()=>{if(experience?.type==='letter'){experience.full=true;experience.lastText=-1}};
const exp=$('experience');
exp.addEventListener('pointerdown',e=>{if(experience?.type!=='album'||experience.capturing||e.target.closest('.experienceTop,#experienceControls,#albumAdd,#captureControls'))return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,axis:null,dy:0}});
exp.addEventListener('pointermove',e=>{const g=gesture,E=experience;if(!g||g.id!==e.pointerId||!E)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.axis&&Math.hypot(dx,dy)>10){g.axis=Math.abs(dx)>Math.abs(dy)*1.12?'x':Math.abs(dy)>Math.abs(dx)*1.12?'y':null;if(g.axis){E.skipClick=performance.now()+350;try{exp.setPointerCapture(e.pointerId)}catch{}}}
 if(g.axis==='x'){phase+=(e.clientX-g.lastX)*.012;E.skipClick=performance.now()+350}else if(g.axis==='y'){g.dy+=g.lastY-e.clientY;const steps=Math.trunc(g.dy/38);if(steps){revealOlder(steps);g.dy-=steps*38}E.skipClick=performance.now()+350}g.lastX=e.clientX;g.lastY=e.clientY});
const finishGesture=e=>{if(gesture?.id===e.pointerId){if(gesture.axis&&experience)experience.skipClick=performance.now()+350;gesture=null}};
exp.addEventListener('pointerup',finishGesture);exp.addEventListener('pointercancel',finishGesture);
exp.addEventListener('wheel',e=>{if(experience?.type!=='album'||experience.capturing)return;e.preventDefault();if(Math.abs(e.deltaX)>Math.abs(e.deltaY))phase-=e.deltaX*.005;else revealOlder(e.deltaY>0?1:-1)},{passive:false});
// Safari may require releasing the previous camera before requesting a different lens.
function releaseCamera(){stream?.getTracks().forEach(t=>t.stop());stream=null;camera.srcObject=null;camera.classList.remove('selfie')}
async function requestLens(E,facing){if(!navigator.mediaDevices?.getUserMedia)throw Error('カメラを利用できません');releaseCamera();seq++;detectBusy=false;let media;
 try{media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:facing},width:{ideal:1280},height:{ideal:720}},audio:false})}
 catch(err){if(!['OverconstrainedError','NotFoundError','NotSupportedError'].includes(err.name))throw err;media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:1280},height:{ideal:720}},audio:false})}
 if(experience!==E){media.getTracks().forEach(t=>t.stop());return false}
 const actual=media.getVideoTracks()[0]?.getSettings()?.facingMode;if(actual&&actual!==facing){media.getTracks().forEach(t=>t.stop());throw Error('このカメラには切り替えられません')}
 stream=media;camera.srcObject=media;E.facing=facing;camera.classList.toggle('selfie',facing==='user');show(camera);await camera.play();return experience===E
}
function captureBusy(E,busy){E.switching=busy;$('captureFlip').disabled=busy;$('captureShutter').disabled=busy;$('captureCancel').disabled=busy}
async function finishCapture(){const E=experience;if(!E||E.switching)return;captureBusy(E,true);setHint('アルバムに戻っています…');
 try{if(E.ar){if(!stream||E.facing!=='environment')await requestLens(E,'environment')}else{releaseCamera();show(camera,false)}}catch(e){setHint('背面カメラを起動できません。閉じて開き直してください。');captureBusy(E,false);return}
 if(experience!==E)return;E.capturing=false;E.acquired=false;resetPose();captureBusy(E,false);show($('captureControls'),false);show($('experienceControls'));show(scene,!E.ar);setHint(E.ar?'封筒2枚を揃え、四隅を映してください（縦・横OK）':'上にスワイプで過去の写真・左右で回転')}
$('albumAdd').onclick=async()=>{const E=experience;if(!session.write||!E||E.capturing)return;E.capturing=true;seq++;detectBusy=false;show(scene,false);show($('albumAdd'),false);show($('experienceControls'),false);show($('captureControls'));captureBusy(E,true);
 try{if(!E.ar||!stream)await requestLens(E,'environment');if(experience!==E)return;setHint('撮影したいものにカメラを向けてください')}catch(e){if(experience!==E)return;toast('カメラを開けません。権限を確認してください');captureBusy(E,false);if(!E.ar){await finishCapture();$('captureInput').click();return}}finally{if(experience===E)captureBusy(E,false)}};
$('captureCancel').onclick=finishCapture;
$('captureFlip').onclick=async()=>{const E=experience;if(!E?.capturing||E.switching)return;const old=E.facing||'environment',next=old==='user'?'environment':'user';captureBusy(E,true);setHint('カメラを切り替えています…');
 try{if(await requestLens(E,next))setHint(next==='user'?'自撮りカメラ':'背面カメラ')}catch(e){if(experience!==E)return;try{await requestLens(E,old)}catch{}if(experience===E)setHint('切替できませんでした。もう一度お試しください')}finally{if(experience===E)captureBusy(E,false)}};
$('captureShutter').onclick=async()=>{const E=experience;if(!E?.capturing||E.switching||!camera.videoWidth)return;captureBusy(E,true);try{const c=document.createElement('canvas'),k=Math.min(1,1000/Math.max(camera.videoWidth,camera.videoHeight));c.width=Math.round(camera.videoWidth*k);c.height=Math.round(camera.videoHeight*k);c.getContext('2d').drawImage(camera,0,0,c.width,c.height);const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));if(!blob)throw Error('撮影できませんでした');const p=await decodePhoto(new File([blob],'capture.jpg',{type:'image/jpeg'}));if(experience!==E)return;p.date=dateNow();queue=[p];renderQueue();openPhotoModal($('photoDialog'))}catch(e){if(experience===E)toast(e.message)}finally{if(experience===E)captureBusy(E,false)}};
$('photoDialog').addEventListener('close',()=>{if(experience?.capturing)finishCapture()});
window.addEventListener('pagehide',()=>{closeExperience();if(draft&&session?.write)persistDraft().catch(()=>{})});
init().catch(e=>{fail(e);show($('workspace'),false);show($('locked'));$('lockText').textContent='読み込みに失敗しました。リンクを確認してください。'});
})();




