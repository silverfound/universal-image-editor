(()=>{
'use strict';
const $=id=>document.getElementById(id),S={pages:[],i:0,z:1,rot:0,mode:'select',sel:null,box:null};
const cv=$('imageCanvas'),cx=cv.getContext('2d',{willReadFrequently:true}),layer=$('selectionLayer'),boxLayer=$('boxSelectLayer'),boxControls=$('boxControls');
const fonts={en:['Arial','Roboto','Inter','Times New Roman','Georgia','Courier New'],ar:['Noto Naskh Arabic','Noto Kufi Arabic','Amiri','Cairo','Tajawal','Almarai'],ur:['Noto Nastaliq Urdu','Gulzar','Noto Naskh Arabic','Lateef','Amiri']};
const rtl=/[\u0590-\u08ff\ufb1d-\ufeff]/;
const cur=()=>S.pages[S.i],msg=t=>$('status').textContent=t;
function hist(){ $('undo').disabled=!(cur()?.undo||[]).length;$('redo').disabled=!(cur()?.redo||[]).length }
function save(){const p=cur();p.undo.push(p.c.toDataURL());if(p.undo.length>40)p.undo.shift();p.redo=[];hist()}
function redraw(){
 const p=cur();if(!p)return;cv.width=p.c.width;cv.height=p.c.height;cx.clearRect(0,0,cv.width,cv.height);cx.drawImage(p.c,0,0);
 cv.style.width=Math.round(cv.width*S.z)+'px';cv.style.height=Math.round(cv.height*S.z)+'px';$('stage').style.width=cv.style.width;$('stage').style.height=cv.style.height;
 $('pageLabel').textContent='Page '+(S.i+1)+' / '+S.pages.length;$('dimensions').textContent=p.c.width+' × '+p.c.height+' px';$('rotationLabel').textContent=((S.rot%360)+360)%360+'°';$('zoomLabel').textContent=Math.round(S.z*100)+'%';$('zoomRange').value=Math.round(S.z*100);
 $('prev').disabled=S.i===0;$('next').disabled=S.i===S.pages.length-1;$('empty').hidden=true;$('workspace').hidden=false;
 ['scan','boxSelectBtn','cropPage','replaceObject','movePageUp','movePageDown','fit','zoomOut','zoomIn','rotateL','rotateR','exportPng','exportJpg','exportPdf','print'].forEach(id=>$(id).disabled=false);renderBoxes()
}
function renderBoxes(){layer.innerHTML='';layer.style.width=cv.style.width;layer.style.height=cv.style.height;if(S.sel&&S.sel.manual){const m=document.createElement('div');m.className='manual-box';Object.assign(m.style,{left:S.sel.x*S.z+'px',top:S.sel.y*S.z+'px',width:S.sel.w*S.z+'px',height:S.sel.h*S.z+'px'});layer.append(m)}if(S.box){const o=document.createElement('div');o.className='object-box';Object.assign(o.style,{left:S.box.x*S.z+'px',top:S.box.y*S.z+'px',width:S.box.w*S.z+'px',height:S.box.h*S.z+'px'});layer.append(o)}(cur()?.words||[]).forEach((w,i)=>{const b=document.createElement('button');b.className='word-box'+(S.sel&&S.sel.i===i?' selected':'');Object.assign(b.style,{left:w.x*S.z+'px',top:w.y*S.z+'px',width:Math.max(7,w.w*S.z)+'px',height:Math.max(8,w.h*S.z)+'px'});b.title=w.text;b.onclick=e=>{e.stopPropagation();chooseWord(i)};layer.append(b)})}
function pages(){const r=$('pages');r.innerHTML='';S.pages.forEach((p,i)=>{const b=document.createElement('button');b.className='page-thumb'+(i===S.i?' active':'');const im=document.createElement('img');im.src=p.c.toDataURL('image/jpeg',.6);const t=document.createElement('span');t.textContent='Page '+(i+1);b.append(im,t);b.onclick=()=>{resetTextBox();S.i=i;S.rot=0;S.sel=null;redraw();pages()};r.append(b)});$('pageCount').textContent=S.pages.length}
async function load(files){for(const f of files){if(!f.type.startsWith('image/'))continue;const u=URL.createObjectURL(f),im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=u});const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);S.pages.push({name:f.name,c,ctx:c.getContext('2d'),words:[],undo:[],redo:[]});URL.revokeObjectURL(u)}if(S.pages.length){S.i=0;redraw();pages();msg('Imported '+S.pages.length+' image page(s). Files remain local in this browser.')}}
function lang(t){return /[\u0750-\u077f\u08a0-\u08ff]/.test(t)?'ur':rtl.test(t)?'ar':'en'}
function fillFonts(l){$('fontFamily').innerHTML='';(fonts[l]||fonts.en).forEach(f=>{const o=document.createElement('option');o.value=f;o.textContent=f;$('fontFamily').append(o)})}
function ink(r){try{const p=cur(),x=Math.max(0,Math.floor(r.x)),y=Math.max(0,Math.floor(r.y)),w=Math.max(1,Math.min(p.c.width-x,Math.floor(r.w))),h=Math.max(1,Math.min(p.c.height-y,Math.floor(r.h))),d=p.ctx.getImageData(x,y,w,h).data,m=new Map();for(let i=0;i<d.length;i+=4){const R=d[i],G=d[i+1],B=d[i+2];if(R>242&&G>242&&B>242)continue;const k=[Math.round(R/8)*8,Math.round(G/8)*8,Math.round(B/8)*8].join(',');m.set(k,(m.get(k)||0)+1)}let best='17,17,17',n=0;for(const [k,v] of m)if(v>n){best=k;n=v}return '#'+best.split(',').map(v=>Math.min(255,+v).toString(16).padStart(2,'0')).join('')}catch(e){return '#111111'}}
async function estimateFont(w,l){
 const candidates=fonts[l]||fonts.en,txt=(w.text||'').trim();if(!txt)return;
 const p=cur(),x=Math.max(0,Math.floor(w.x)),y=Math.max(0,Math.floor(w.y)),ww=Math.max(1,Math.min(p.c.width-x,Math.floor(w.w))),hh=Math.max(1,Math.min(p.c.height-y,Math.floor(w.h)));
 if(ww<4||hh<4)return;
 const crop=document.createElement('canvas');crop.width=ww;crop.height=hh;crop.getContext('2d').drawImage(p.c,x,y,ww,hh,0,0,ww,hh);
 const actual=crop.getContext('2d').getImageData(0,0,ww,hh).data,edge=[];
 const lum=(d,i)=>.299*d[i]+.587*d[i+1]+.114*d[i+2];
 for(let yy=0;yy<hh;yy++)for(let xx=0;xx<ww;xx++)if(xx<2||yy<2||xx>=ww-2||yy>=hh-2)edge.push(lum(actual,(yy*ww+xx)*4));
 edge.sort((a,b)=>a-b);const bg=edge[Math.floor(edge.length/2)]??255,cut=Math.max(35,Math.min(220,bg-38));
 const target=new Uint8Array(ww*hh);let targetN=0;
 for(let i=0;i<ww*hh;i++)if(lum(actual,i*4)<cut){target[i]=1;targetN++}
 if(targetN<4)return;
 const sample=document.createElement('canvas');sample.width=ww;sample.height=hh;const ctx=sample.getContext('2d'),scores=[];
 for(const family of candidates)for(const weight of ['400','700'])for(const style of ['normal','italic']){
  try{
   await document.fonts.load(style+' '+weight+' '+Math.max(8,hh*.82)+'px "'+family+'"');
   ctx.clearRect(0,0,ww,hh);ctx.fillStyle='#fff';ctx.fillRect(0,0,ww,hh);ctx.fillStyle='#000';
   ctx.font=style+' '+weight+' '+Math.max(6,hh*.82)+'px "'+family+'"';ctx.textBaseline='middle';ctx.direction=rtl.test(txt)?'rtl':'ltr';ctx.textAlign='center';
   ctx.fillText(txt,ww/2,hh/2,ww*1.35);
   const d=ctx.getImageData(0,0,ww,hh).data;let inter=0,n=0;
   for(let i=0;i<ww*hh;i++){const ink=lum(d,i*4)<170;if(ink){n++;if(target[i])inter++}}
   const score=2*inter/Math.max(1,targetN+n);scores.push({family,weight,style,score});
  }catch(_){}
 }
 scores.sort((a,b)=>b.score-a.score);
 if(S.sel!==w&&(!S.sel||S.sel.text!==w.text))return;
 if(scores.length){
  fillFonts(l);$('fontFamily').innerHTML='';
  scores.forEach((v,i)=>{const o=document.createElement('option');o.value=v.family;o.textContent=(i===0?'Best visual match: ':'Candidate: ')+v.family;$('fontFamily').append(o)});
  $('fontFamily').value=scores[0].family;$('fontWeight').value=scores[0].weight;$('fontStyle').value=scores[0].style;
  $('detectedFont').textContent=scores[0].family+' (visual match '+Math.round(scores[0].score*100)+'%)';
  $('detectedWeight').textContent=(scores[0].weight==='700'?'Bold':'Regular')+' (visual estimate)';
  $('detectedStyle').textContent=(scores[0].style==='italic'?'Italic':'Normal')+' (visual estimate)';
 }
}
function props(w){const t=w.text||'',l=lang(t);fillFonts(l);$('textLanguage').value=l;$('fontFamily').value=fonts[l][0];$('selectedText').value=t;$('borderWidth').value='0';$('borderColor').value='#111111';$('fontSize').value=Math.max(8,Math.round(w.h*.8));$('textColor').value=ink(w);$('textDirection').value=rtl.test(t)?'rtl':'ltr';$('textAlign').value=w.anchor||'auto';$('detectedFont').textContent='Matching available fonts…';$('detectedFontName').textContent='Image pixels only — no embedded font ID';$('detectedWeight').textContent='Visual estimate pending';$('detectedStyle').textContent='Visual estimate pending';$('detectedSize').textContent=$('fontSize').value+' px (estimated)';$('detectedFontData').textContent='Raster image has no original font metadata';$('detectedColor').textContent=$('textColor').value;$('detectedDirection').textContent=$('textDirection').value.toUpperCase();$('properties').hidden=false;estimateFont(w,l).catch(()=>{$('detectedFont').textContent='No reliable visual match; choose a font manually'})}
$('textLanguage').addEventListener('change',e=>{fillFonts(e.target.value);});
function chooseWord(i){const w=cur().words[i],pad=2,x=Math.max(0,w.x-pad),y=Math.max(0,w.y-pad),right=Math.min(cur().c.width,w.x+w.w+pad),bottom=Math.min(cur().c.height,w.y+w.h+pad);S.sel={...w,x,y,w:right-x,h:bottom-y,i,manual:false,sourceDir:rtl.test(w.text)?'rtl':'ltr',anchor:(rtl.test(w.text)&&w.x+w.w/2>cur().c.width/2)?'right':'left'};props(w);renderBoxes();msg('Selected OCR text region. Change the text and properties, then apply replacement.')}
async function ocr(){if(!cur())return;const btn=$('scan');btn.disabled=true;msg('OCR engine load ho raha hai…');try{if(!window.Tesseract)await script('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');if(!window.Tesseract||typeof Tesseract.recognize!=='function')throw new Error('Tesseract library load hui lekin recognize function nahi mila');const r=await Tesseract.recognize(cur().c,'eng+ara+urd',{logger:m=>{if(m.status)msg('OCR: '+m.status+(m.progress?' '+Math.round(m.progress*100)+'%':''))}});const raw=(r.data.words||[]).filter(w=>w.text&&w.text.trim()&&(w.confidence==null||w.confidence>20)&&w.bbox);
const rows=[];
for(const w of raw){
 const b=w.bbox,cy=(b.y0+b.y1)/2,h=Math.max(1,b.y1-b.y0);
 let row=rows.find(q=>Math.abs(q.cy-cy)<=Math.max(q.h,h)*.38);
 if(!row){row={cy,h,items:[]};rows.push(row)}
 row.items.push(w);row.cy=row.items.reduce((s,v)=>s+(v.bbox.y0+v.bbox.y1)/2,0)/row.items.length;row.h=Math.max(row.h,h);
}
const regions=[];
for(const row of rows){
 const items=row.items.slice().sort((a,b)=>a.bbox.x0-b.bbox.x0);
 let group=[];
 const flush=()=>{if(!group.length)return;
  const boxes=group.map(v=>v.bbox),x=Math.min(...boxes.map(b=>b.x0)),y=Math.min(...boxes.map(b=>b.y0)),right=Math.max(...boxes.map(b=>b.x1)),bottom=Math.max(...boxes.map(b=>b.y1));
  const ordered=group.slice().sort((a,b)=>raw.indexOf(a)-raw.indexOf(b));
  const text=ordered.map(v=>v.text.trim()).join(' ');
  regions.push({text,x,y,w:right-x,h:bottom-y});
  group=[];
 };
 for(const item of items){
  if(group.length){
   const prev=group[group.length-1],gap=item.bbox.x0-prev.bbox.x1,limit=Math.max(9,Math.min(item.bbox.y1-item.bbox.y0,prev.bbox.y1-prev.bbox.y0)*.55);
   if(gap>limit)flush();
  }
  group.push(item);
 }
 flush();
}
cur().words=regions;S.sel=null;renderBoxes();msg(cur().words.length?'OCR ne '+cur().words.length+' text regions detect kiye. Blue box par tap karein.':'OCR chala, lekin text nahi mila. Manual Box se khud select karein.')}catch(e){msg('OCR error: '+(e.message||e)+'. Internet connection ya language data check karein.')}finally{btn.disabled=false}}
function mapDigits(text,style){const ar='٠١٢٣٤٥٦٧٨٩',fa='۰۱۲۳۴۵۶۷۸۹';return String(text).replace(/[0-9٠-٩۰-۹]/g,ch=>{const n=/[0-9]/.test(ch)?+ch:(ar.indexOf(ch)>=0?ar.indexOf(ch):fa.indexOf(ch));return style==='ar'?ar[n]:style==='fa'?fa[n]:String(n)})}
function script(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)})}
function point(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/S.z,y:(e.clientY-r.top)/S.z}}
let boxMode=false,boxRect=null,boxNode=null,boxDrag=null,suppressBoxClick=false;
function drawSelectionBox(){
 if(!boxRect){if(boxNode)boxNode.remove();boxNode=null;return}
 if(!boxNode){
  boxNode=document.createElement('div');boxNode.className='box-selection-rect';boxLayer.appendChild(boxNode);
  boxNode.addEventListener('pointerdown',e=>{
   if(!boxMode||!boxRect)return;e.preventDefault();e.stopPropagation();
   boxDrag={x:e.clientX,y:e.clientY,left:boxRect.left,top:boxRect.top,id:e.pointerId};
   try{boxNode.setPointerCapture(e.pointerId)}catch(_){}
  });
  boxNode.addEventListener('pointermove',e=>{
   if(!boxDrag||e.pointerId!==boxDrag.id)return;
   const r=boxLayer.getBoundingClientRect();
   boxRect.left=Math.max(0,Math.min(r.width-boxRect.width,boxDrag.left+e.clientX-boxDrag.x));
   boxRect.top=Math.max(0,Math.min(r.height-boxRect.height,boxDrag.top+e.clientY-boxDrag.y));
   drawSelectionBox();
  });
  const end=e=>{if(!boxDrag)return;boxDrag=null;suppressBoxClick=true;setTimeout(()=>suppressBoxClick=false,140);try{boxNode.releasePointerCapture(e.pointerId)}catch(_){}};
  boxNode.addEventListener('pointerup',end);boxNode.addEventListener('pointercancel',end);
 }
 Object.assign(boxNode.style,{left:boxRect.left+'px',top:boxRect.top+'px',width:boxRect.width+'px',height:boxRect.height+'px'});
}
function setBoxMode(on){
 boxMode=!!on;boxLayer.classList.toggle('active',boxMode);boxLayer.style.pointerEvents=boxMode?'auto':'none';
 $('boxSelectBtn').classList.toggle('active',boxMode);$('boxSelectBtn').setAttribute('aria-pressed',String(boxMode));
 boxControls.hidden=!boxMode;cv.style.touchAction='pan-x pan-y';
 if(boxMode){boxRect=null;drawSelectionBox();msg('PDF Editor ki tarah: text ke qareeb tap karein, box move/adjust karein, phir Select Text dabayein.');}
 else{boxDrag=null;msg('Box Select band hai. Image ko normal scroll/zoom kar sakte hain.');}
}
function resetTextBox(){setBoxMode(false);boxRect=null;boxDrag=null;drawSelectionBox();}
boxLayer.addEventListener('click',e=>{
 if(!boxMode||suppressBoxClick||e.target.closest('.box-selection-rect'))return;
 const r=boxLayer.getBoundingClientRect(),w=Math.min(r.width,Math.max(54,Math.min(92,r.width*.22))),h=Math.min(24,r.height);
 boxRect={left:Math.max(0,Math.min(r.width-w,e.clientX-r.left-w/2)),top:Math.max(0,Math.min(r.height-h,e.clientY-r.top-h/2)),width:w,height:h};
 drawSelectionBox();msg('Box place ho gaya. Finger se move karein ya arrows aur W/H controls se adjust karein.');
});
boxControls.addEventListener('click',e=>{
 const b=e.target.closest('button[data-box-action]');if(!b)return;
 if(!boxRect){msg('Pehle image par text ke qareeb tap karke box rakhein.');return}
 const a=b.dataset.boxAction,step=e.shiftKey?20:6,r=boxLayer.getBoundingClientRect(),min=12;
 if(a==='left')boxRect.left-=step;if(a==='right')boxRect.left+=step;
 if(a==='up')boxRect.top-=step;if(a==='down')boxRect.top+=step;
 if(a==='narrow')boxRect.width-=step;if(a==='wide')boxRect.width+=step;
 if(a==='short')boxRect.height-=step;if(a==='tall')boxRect.height+=step;
 boxRect.width=Math.max(min,Math.min(r.width-boxRect.left,boxRect.width));
 boxRect.height=Math.max(min,Math.min(r.height-boxRect.top,boxRect.height));
 boxRect.left=Math.max(0,Math.min(r.width-boxRect.width,boxRect.left));
 boxRect.top=Math.max(0,Math.min(r.height-boxRect.height,boxRect.top));
 drawSelectionBox();
 if(a==='select'){
  const x=boxRect.left/S.z,y=boxRect.top/S.z,w=boxRect.width/S.z,h=boxRect.height/S.z;
  let hit=null,hitIndex=-1,best=0;
  (cur()?.words||[]).forEach((word,i)=>{
   const l=Math.max(x,word.x),t=Math.max(y,word.y),rr=Math.min(x+w,word.x+word.w),bb=Math.min(y+h,word.y+word.h),area=Math.max(0,rr-l)*Math.max(0,bb-t);
   if(area>best){best=area;hit=word;hitIndex=i;}
  });
  const text=hit?.text||'',direction=rtl.test(text)?'rtl':'ltr';
  // If OCR found a word/line, use its tight pixel bounds for cleanup and font matching.
  // Keep the user's drawn box only as the manual fallback.
  const pad=hit?4:0,sx=hit?Math.max(0,hit.x-pad):x,sy=hit?Math.max(0,hit.y-pad):y,sw=hit?Math.min(cur().c.width-sx,hit.w+pad*2):w,sh=hit?Math.min(cur().c.height-sy,hit.h+pad*2):h;
  const anchor=direction==='rtl'&&sx+sw/2>cur().c.width/2?'right':'left';
  S.sel={x:sx,y:sy,w:sw,h:sh,text,i:hitIndex,manual:true,sourceDir:direction,anchor};
  props(S.sel);renderBoxes();setBoxMode(false);boxRect=null;drawSelectionBox();msg(hit?'Text region selected. Replacement aur properties edit karein.':'Box selected. OCR text na mile to replacement text khud type karein.');
 }
});
$('boxSelectBtn').addEventListener('click',()=>setBoxMode(!boxMode));

function mode(m){if(boxMode||boxRect)resetTextBox();S.mode=m;cv.style.touchAction=m==='select'?'pan-x pan-y':'none';$('replaceObject').classList.toggle('active',m==='object');$('cropPage').classList.toggle('active',m==='crop');msg(m==='manual'?'Drag a box around text missed by OCR.':m==='object'?'Drag a box around the QR, barcode or photo.':m==='crop'?'Drag a rectangle to crop the current page.':'Select detected text regions.')}
cv.addEventListener('pointerdown',e=>{if(S.mode==='select')return;e.preventDefault();S.start=point(e);try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointerup',e=>{if(!S.start)return;const q=point(e),a=S.start;S.start=null;const r={x:Math.min(a.x,q.x),y:Math.min(a.y,q.y),w:Math.abs(q.x-a.x),h:Math.abs(q.y-a.y)};if(r.w<5||r.h<5){msg('Box bohat chhota hai — finger ko daba kar drag karein.');return}if(S.mode==='manual'){S.sel={...r,text:'',i:-1,manual:true,sourceDir:'ltr',anchor:'left'};props(S.sel);renderBoxes();msg('Manual box selected. Ab replacement text likhein.')}else if(S.mode==='object'){S.box=r;$('objectPanel').hidden=false;renderBoxes();msg('Object box selected. Choose image, QR or barcode replacement.')}else if(S.mode==='crop'){save();const n=document.createElement('canvas');n.width=Math.max(1,Math.round(r.w));n.height=Math.max(1,Math.round(r.h));n.getContext('2d').drawImage(cur().c,r.x,r.y,r.w,r.h,0,0,n.width,n.height);cur().c=n;cur().ctx=n.getContext('2d');cur().words=[];S.sel=null;mode('select');redraw();pages();hist();msg('Page cropped to the selected area.')}});
cv.addEventListener('pointercancel',()=>{S.start=null;msg('Touch drag cancel hua — dobara box draw karein.')});
function bg(r){const p=cur(),pad=4,x=Math.max(0,Math.floor(r.x-pad)),y=Math.max(0,Math.floor(r.y-pad)),w=Math.max(1,Math.min(p.c.width-x,Math.ceil(r.w+pad*2))),h=Math.max(1,Math.min(p.c.height-y,Math.ceil(r.h+pad*2))),d=p.ctx.getImageData(x,y,w,h).data,v=[[],[],[]];for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){if(xx>pad&&xx<w-pad&&yy>pad&&yy<h-pad)continue;const k=(yy*w+xx)*4;for(let c=0;c<3;c++)v[c].push(d[k+c])}const med=a=>{a.sort((x,y)=>x-y);return a[Math.floor(a.length/2)]||255};return 'rgb('+v.map(med).join(',')+')'}
async function waitForOpenCV(){
 const ready=()=>{const C=window.cv;return !!(C&&C.Mat&&C.imread&&C.inpaint&&C.INPAINT_TELEA!==undefined)};
 if(ready())return true;
 for(let i=0;i<150;i++){await new Promise(ok=>setTimeout(ok,100));if(ready())return true}
 const sources=["https://cdn.jsdelivr.net/npm/@techstark/opencv-js@4.10.0-release.1/dist/opencv.js","https://docs.opencv.org/4.10.0/opencv.js"];
 for(const src of sources){
  const loaded=await new Promise(resolve=>{
   let settled=false,poll=null,limit=null;
   const finish=value=>{if(settled)return;settled=true;if(poll)clearInterval(poll);if(limit)clearTimeout(limit);resolve(value)};
   const script=document.createElement("script");script.async=true;script.crossOrigin="anonymous";script.src=src;
   script.onerror=()=>finish(false);
   script.onload=()=>{if(ready()){finish(true);return}if(window.cv&&!ready()){const prior=window.cv.onRuntimeInitialized;window.cv.onRuntimeInitialized=()=>{try{if(typeof prior==="function")prior()}catch(_){}if(ready())finish(true)}}};
   poll=setInterval(()=>{if(ready())finish(true)},100);
   limit=setTimeout(()=>finish(ready()),15000);
   document.head.append(script);
  });
  if(loaded||ready())return true;
 }
 return ready();
}
async function clean(r){
 const p=cur();
 if(!await waitForOpenCV())throw new Error("OpenCV repair engine unavailable; original image left unchanged");
 const x=Math.max(0,Math.floor(r.x)),y=Math.max(0,Math.floor(r.y));
 const right=Math.min(p.c.width,Math.ceil(r.x+r.w)),bottom=Math.min(p.c.height,Math.ceil(r.y+r.h));
 const w=right-x,h=bottom-y;
 if(w<5||h<5)throw new Error("Selection is too small; original image left unchanged");
 const pixels=p.ctx.getImageData(x,y,w,h).data,edge=[];
 const lum=i=>.299*pixels[i]+.587*pixels[i+1]+.114*pixels[i+2];
 for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
  if(xx<2||yy<2||xx>=w-2||yy>=h-2)edge.push(lum((yy*w+xx)*4));
 }
 if(edge.length<4)throw new Error("Could not sample the local background; original image left unchanged");
 edge.sort((a,b)=>a-b);
 const background=edge[Math.floor(edge.length/2)];
 const threshold=Math.max(26,Math.min(72,background*.17));
 const ink=new Uint8Array(w*h);let count=0;
 // Detect only pixels with strong contrast against the selection's own border.
 // This avoids treating the whole selection as a white rectangle.
 for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
  const i=(yy*w+xx)*4,L=lum(i);
  const isInk=background>=128?L<background-threshold:L>background+threshold;
  if(isInk){ink[yy*w+xx]=1;count++}
 }
 if(count<3)throw new Error("Text pixels could not be separated confidently; original image left unchanged");
 if(count>w*h*.42)throw new Error("Selection contains too much background or nearby content. Tighten the text box; original image left unchanged");
 // Expand glyph edges slightly to remove anti-aliased fringes, without filling the whole box.
 const expanded=new Uint8Array(ink);
 for(let yy=1;yy<h-1;yy++)for(let xx=1;xx<w-1;xx++){
  const q=yy*w+xx;
  if(ink[q])continue;
  if(ink[q-1]||ink[q+1]||ink[q-w]||ink[q+w]||
     ink[q-w-1]||ink[q-w+1]||ink[q+w-1]||ink[q+w+1])expanded[q]=1;
 }
 const mask=document.createElement('canvas');mask.width=p.c.width;mask.height=p.c.height;
 const mc=mask.getContext('2d');
 // Make the entire mask explicitly black/opaque; only detected glyph pixels become white.
 mc.fillStyle='#000';mc.fillRect(0,0,mask.width,mask.height);
 const im=mc.createImageData(w,h);let marked=0;
 for(let i=0;i<expanded.length;i++)if(expanded[i]){
  const q=i*4;im.data[q]=im.data[q+1]=im.data[q+2]=255;im.data[q+3]=255;marked++;
 }
 if(marked<3||marked>w*h*.5)throw new Error("Text mask confidence is low; original image left unchanged");
 mc.putImageData(im,x,y);
 const C=window.cv;let srcRGBA=null,srcRGB=null,maskRGBA=null,maskGray=null,maskBinary=null,dstRGB=null,dstRGBA=null;
 try{
  srcRGBA=C.imread(p.c);srcRGB=new C.Mat();maskRGBA=C.imread(mask);maskGray=new C.Mat();maskBinary=new C.Mat();dstRGB=new C.Mat();dstRGBA=new C.Mat();
  C.cvtColor(srcRGBA,srcRGB,C.COLOR_RGBA2RGB);
  C.cvtColor(maskRGBA,maskGray,C.COLOR_RGBA2GRAY);
  C.threshold(maskGray,maskBinary,10,255,C.THRESH_BINARY);
  // A larger inpaint radius reconstructs strokes more cleanly than the old 1px radius.
  C.inpaint(srcRGB,maskBinary,dstRGB,3,C.INPAINT_TELEA);
  C.cvtColor(dstRGB,dstRGBA,C.COLOR_RGB2RGBA);
  C.imshow(p.c,dstRGBA);
 }finally{
  [srcRGBA,srcRGB,maskRGBA,maskGray,maskBinary,dstRGB,dstRGBA].forEach(v=>{try{if(v)v.delete()}catch(_){}});
 }
}
async function deleteSelectedText(){
 const s=S.sel;if(!s){msg('Pehle text select karein.');return}
 if(s.deleted){msg('Selected text pehle hi delete ho chuka hai. Ab naya text Apply karein.');return}
 const before=cur().c.toDataURL();
 const b=$('deleteText');b.disabled=true;msg('Card Studio ke Clean Delete method se sirf selected text pixels remove ho rahe hain…');
 try{
  await clean(s);
  const p=cur();p.ctx=p.c.getContext('2d',{willReadFrequently:true});p.undo.push(before);if(p.undo.length>40)p.undo.shift();p.redo=[];hist();
  s.deleted=true;redraw();msg('Purana text delete ho gaya. Selection box wahi hai. Ab naya text likhein aur Apply New Text dabayein.');
 }catch(e){msg('Delete nahi hua: '+(e.message||e)+'. Original image unchanged hai.')}
 finally{b.disabled=false}
}
async function apply(){
 const s=S.sel,t=$('selectedText').value;
 if(!s||!t.trim()){msg('Select a text area and enter replacement text.');return}
 if(!s.deleted){msg('Pehle Delete Text dabayein. Purana text remove hone ke baad naya text Apply karein.');return}
 const p=cur(),outputText=mapDigits(t,$('numberStyle').value),dir=$('textDirection').value,size=+$('fontSize').value||s.h*.8,font=$('fontFamily').value||'Arial',weight=$('fontWeight').value||'400',style=$('fontStyle').value||'normal',align=$('textAlign').value==='auto'?(s.anchor||'left'):$('textAlign').value,x=align==='right'?s.x+s.w:align==='center'?s.x+s.w/2:s.x,fontSpec=style+' '+weight+' '+size+'px "'+font+'"';
 try{await document.fonts.load(fontSpec,outputText)}catch(_){}
 // OpenCV may reset the backing canvas context; always reacquire it before painting.
 p.ctx=p.c.getContext('2d',{willReadFrequently:true});
 save();
 const ctx=p.ctx;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.filter='none';ctx.shadowBlur=0;ctx.font=fontSpec;ctx.fillStyle=$('textColor').value||'#111111';ctx.direction=dir;ctx.textAlign=align;ctx.textBaseline='middle';
 // Keep replacement ink inside the selected text field so adjacent text cannot be touched.
 ctx.beginPath();ctx.rect(s.x,s.y,s.w,s.h);ctx.clip();
 if(+$('borderWidth').value>0){ctx.lineWidth=+$('borderWidth').value;ctx.strokeStyle=$('borderColor').value;ctx.strokeText(outputText,x,s.y+s.h/2,Math.max(s.w*3,20))}
 ctx.fillText(outputText,x,s.y+s.h/2,Math.max(s.w*3,20));ctx.restore();
 p.words=p.words.filter((w,i)=>i!==s.i);S.sel=null;$('properties').hidden=true;redraw();hist();msg('Replacement applied. Original field anchor and surrounding image preserved.');
}
function exportImage(type){const p=cur(),a=document.createElement('a');a.download=p.name.replace(/\.[^.]+$/,'')+'-edited.'+(type==='image/jpeg'?'jpg':'png');a.href=p.c.toDataURL(type,.95);a.click()}
async function exportPDF(){if(!window.jspdf)await script('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');const J=window.jspdf.jsPDF,p=S.pages[0],pdf=new J({orientation:p.c.width>p.c.height?'landscape':'portrait',unit:'px',format:[p.c.width,p.c.height],hotfixes:['px_scaling']});for(let i=0;i<S.pages.length;i++){const q=S.pages[i];if(i)pdf.addPage([q.c.width,q.c.height],q.c.width>q.c.height?'landscape':'portrait');pdf.addImage(q.c.toDataURL('image/jpeg',.96),'JPEG',0,0,q.c.width,q.c.height)}pdf.save('edited-image-document.pdf')}
function print(){const w=window.open('','_blank');if(!w){msg('Allow pop-ups to print.');return}w.document.write('<html><body style="margin:0">'+S.pages.map(p=>'<img style="display:block;width:100%;page-break-after:always" src="'+p.c.toDataURL()+'">').join('')+'</body></html>');w.document.close();w.onload=()=>w.print()}
function objectImage(f){const r=S.box,u=URL.createObjectURL(f),im=new Image();im.onload=()=>{save();cur().ctx.fillStyle=bg(r);cur().ctx.fillRect(r.x,r.y,r.w,r.h);let x=r.x+(+$('objectX').value||0),y=r.y+(+$('objectY').value||0),w=+$('objectW').value||r.w,h=+$('objectH').value||r.h;const sc=Math.min(w/im.width,h/im.height),dw=im.width*sc,dh=im.height*sc;cur().ctx.drawImage(im,x+(w-dw)/2,y+(h-dh)/2,dw,dh);URL.revokeObjectURL(u);S.box=null;redraw();$('objectPanel').hidden=true;hist();msg('Replacement image placed; original aspect ratio preserved.')};im.src=u}
function qr(){if(!window.QRCode){msg('QR engine is loading; try again in a moment.');return}const v=$('qrText').value;if(!v||!S.box)return;QRCode.toCanvas(v,{width:512,errorCorrectionLevel:'H'},(e,c)=>{if(e){msg('QR generation failed.');return}save();const r=S.box,sc=Math.min(r.w/c.width,r.h/c.height),w=c.width*sc,h=c.height*sc;cur().ctx.fillStyle='#fff';cur().ctx.fillRect(r.x,r.y,r.w,r.h);cur().ctx.drawImage(c,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h);S.box=null;S.box=null;redraw();$('objectPanel').hidden=true;hist()})}
function barcode(){if(!window.JsBarcode){msg('Barcode engine is loading; try again in a moment.');return}if(!S.box)return;const c=document.createElement('canvas');JsBarcode(c,$('barcodeText').value,{format:'CODE128',margin:8});save();const r=S.box,sc=Math.min(r.w/c.width,r.h/c.height),w=c.width*sc,h=c.height*sc;cur().ctx.fillStyle='#fff';cur().ctx.fillRect(r.x,r.y,r.w,r.h);cur().ctx.drawImage(c,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h);S.box=null;redraw();$('objectPanel').hidden=true;hist()}
$('choose').onclick=$('emptyChoose').onclick=()=>$('fileInput').click();$('fileInput').onchange=e=>load(e.target.files);$('dropZone').ondragover=e=>e.preventDefault();$('dropZone').ondrop=e=>{e.preventDefault();load(e.dataTransfer.files)};
$('scan').onclick=ocr;$('replaceObject').onclick=()=>mode(S.mode==='object'?'select':'object');$('cropPage').onclick=()=>mode(S.mode==='crop'?'select':'crop');$('movePageUp').onclick=()=>{if(S.i>0){const t=S.pages[S.i];S.pages[S.i]=S.pages[S.i-1];S.pages[S.i-1]=t;S.i--;pages();redraw()}};$('movePageDown').onclick=()=>{if(S.i<S.pages.length-1){const t=S.pages[S.i];S.pages[S.i]=S.pages[S.i+1];S.pages[S.i+1]=t;S.i++;pages();redraw()}};$('deleteText').onclick=deleteSelectedText;$('applyText').onclick=apply;$('cancelText').onclick=()=>{$('properties').hidden=true;S.sel=null;renderBoxes()};
$('zoomRange').oninput=e=>{S.z=+e.target.value/100;redraw()};$('zoomIn').onclick=()=>{S.z=Math.min(3,S.z+.1);redraw()};$('zoomOut').onclick=()=>{S.z=Math.max(.1,S.z-.1);redraw()};$('fit').onclick=()=>{S.z=Math.min(($('viewer').clientWidth-30)/cur().c.width,($('viewer').clientHeight-30)/cur().c.height,1);redraw()};
function rotatePage(deg){const p=cur();if(!p)return;resetTextBox();save();p.words=[];S.sel=null;const n=document.createElement('canvas'),sw=Math.abs(deg)===90;n.width=sw?p.c.height:p.c.width;n.height=sw?p.c.width:p.c.height;const nctx=n.getContext('2d');nctx.translate(n.width/2,n.height/2);nctx.rotate(deg*Math.PI/180);nctx.drawImage(p.c,-p.c.width/2,-p.c.height/2);p.c.width=n.width;p.c.height=n.height;p.ctx=p.c.getContext('2d');p.ctx.drawImage(n,0,0);S.rot=0;redraw();renderBoxes();hist()}$('rotateL').onclick=()=>rotatePage(-90);$('rotateR').onclick=()=>rotatePage(90);$('prev').onclick=()=>{if(S.i){resetTextBox();S.i--;S.rot=0;redraw();pages()}};$('next').onclick=()=>{if(S.i<S.pages.length-1){resetTextBox();S.i++;S.rot=0;redraw();pages()}};
$('undo').onclick=()=>{const p=cur();if(!p?.undo.length)return;p.redo.push(p.c.toDataURL());restore(p.undo.pop())};$('redo').onclick=()=>{const p=cur();if(!p?.redo.length)return;p.undo.push(p.c.toDataURL());restore(p.redo.pop())};
function restore(url){const im=new Image();im.onload=()=>{cur().c.width=im.width;cur().c.height=im.height;cur().ctx=cur().c.getContext('2d');cur().ctx.drawImage(im,0,0);redraw();hist()};im.src=url}
$('exportPng').onclick=()=>exportImage('image/png');$('exportJpg').onclick=()=>exportImage('image/jpeg');$('exportPdf').onclick=exportPDF;$('print').onclick=print;
$('fontFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const url=URL.createObjectURL(f),family=f.name.replace(/\.[^.]+$/,'');const face=new FontFace(family,'url('+url+')');await face.load();document.fonts.add(face);const o=document.createElement('option');o.value=family;o.textContent=family+' (imported)';$('fontFamily').append(o);$('fontFamily').value=family;msg('Custom font loaded for this browser session.')}catch(err){msg('Could not load this font. Please use a valid TTF or OTF file.')}};$('objectX').value='0';$('objectY').value='0';$('objectW').value='';$('objectH').value='';$('objectX').value='0';$('objectY').value='0';$('objectW').value='';$('objectH').value='';$('chooseObject').onclick=()=>$('objectFile').click();$('objectFile').onchange=e=>e.target.files[0]&&objectImage(e.target.files[0]);$('makeQR').onclick=qr;$('makeBarcode').onclick=barcode;$('cancelObject').onclick=()=>{$('objectPanel').hidden=true;S.box=null;mode('select')};
$('cropPhoto').onclick=()=>$('cropInput').click();$('cropInput').onchange=e=>{const f=e.target.files[0];if(!f||!S.box)return;const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const r=S.box,ar=r.w/r.h;let sx=0,sy=0,sw=im.width,sh=im.height;if(sw/sh>ar){sw=sh*ar;sx=(im.width-sw)/2}else{sh=sw/ar;sy=(im.height-sh)/2}save();cur().ctx.drawImage(im,sx,sy,sw,sh,r.x,r.y,r.w,r.h);URL.revokeObjectURL(u);redraw();$('objectPanel').hidden=true};im.src=u};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z')$('undo').click();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y')$('redo').click()});
const links=[['https://docs.opencv.org/4.x/opencv.js'],['https://cdn.jsdelivr.net/npm/qrcode@1.5.4/build/qrcode.min.js'],['https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js'],['https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;700&family=Gulzar&family=Lateef&family=Noto+Naskh+Arabic:wght@400;700&family=Noto+Nastaliq+Urdu&family=Roboto:wght@400;700&display=swap']];links.forEach((x,i)=>{if(i===3){const l=document.createElement('link');l.rel='stylesheet';l.href=x[0];document.head.append(l)}else script(x[0]).catch(()=>{})});
})();