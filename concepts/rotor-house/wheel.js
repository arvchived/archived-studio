/* Scroll film: ray-traced frames of one wheel and brake, drawn to a canvas by scroll position.
   Pictures are unpacked off the main thread before they're needed, and only the wheel's own area is redrawn. */
{
const shop=window.__shop,stage=document.getElementById('stage'),cv=document.getElementById('gl'),g=cv.getContext('2d'),mv=document.getElementById('mv'),mg=mv.getContext('2d'),first=document.getElementById('still');
const gone=()=>first.hidden=true;first.addEventListener('error',gone);if(first.complete&&!first.naturalWidth)gone(); // no broken-picture icon if the first picture can't load
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,lite=calm||!!navigator.connection?.saveData;
const steps=[...document.querySelectorAll('.step')],tags=[...document.querySelectorAll('.tag')].map(el=>({el,k:el.dataset.p,dn:el.classList.contains('dn'),w:0,h:0,on:false}));
/* the film: letter, frames to the next stop. HALF adds the in-between set (A00h, A01h ...).
   Phones skip the in-betweens: on a small screen nobody misses them, and it saves about 3 MB of data */
const HALF=innerWidth>760,M=HALF?2:1,SEG=[['A',18],['B',18],['C',14],['D',18],['E',16]],STOP=['hero','open','mm11','rotor','shut','mm11'],REST=[0],film=[];
const nm=(k,i)=>k+String(i).padStart(2,'0');
SEG.forEach(([k,n],s)=>{film.push(STOP[s]);for(let i=1;i<n*M;i++)film.push(M===1?nm(k,i):i%2?nm(k,i>>1)+'h':nm(k,i/2));REST.push(REST[s]+n*M)});film.push(STOP[5]);
const CROP=[.20,.20,.56,.44],AHEAD=12*M,KEEP=20*M;   // pad crop inside the full picture; frames unpacked ahead and kept
const TAGS={open:{wheel:[.747,.183],caliper:[.26,.25],rotor:[.418,.675],hub:[.191,.63]},mm11:{pads:[.655,.365]},rotor:{rotor:[.645,.854]},caliper_:{caliper:[.37,.19]}};

/* files stay packed in memory; bitmaps are made near the scroll position and freed behind it */
const files={},bmp={},busy=new Set(),lost=new Set(); // lost: pictures that failed to load, so we stop asking for them (asking forever froze the page)
const file=n=>files[n]||=fetch(`/concepts/rotor-house/img/${n}.webp`).then(r=>{if(!r.ok)throw 0;return r.blob()}).catch(()=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>i.decode().then(()=>ok(i),()=>ok(i));i.onerror=no;i.src=`/concepts/rotor-house/img/${n}.webp`})).then(b=>(b.ready=true,files[n].ready=true,b));
async function unpack(n){if(bmp[n]||busy.has(n)||lost.has(n))return;busy.add(n);try{const b=await file(n);bmp[n]=await createImageBitmap(b);wake()}catch(e){lost.add(n)}busy.delete(n)}
const isMove=n=>/^[A-E]\d/.test(n);
let pumping=false;
async function pump(){if(pumping)return;pumping=true;
 for(;;){const c=Math.round(goal),dir=goal>=pos?1:-1,want=[];
  for(let d=0;d<=AHEAD;d++){want.push(film[c+d*dir]);if(d&&d<=AHEAD/2)want.push(film[c-d*dir])}
  const next=want.filter(n=>n&&!bmp[n]&&!busy.has(n)&&!lost.has(n)&&(!isMove(n)||files[n]?.ready)).slice(0,3);
  if(!next.length)break;await Promise.all(next.map(unpack))}
 const c=Math.round(goal);film.forEach((n,i)=>{if(isMove(n)&&bmp[n]&&i%(6*M)&&Math.abs(i-c)>KEEP&&Math.abs(i-pos)>KEEP){bmp[n].close();delete bmp[n]}});
 pumping=false}
async function queue(list,wide,f){let i=0;await Promise.all(Array.from({length:wide},async()=>{while(i<list.length)await Promise.resolve(f(list[i++])).catch(()=>{})}))}
async function fetchAll(){
 await unpack('hero');
 const moves=lite?[]:film.filter(isMove);
 await queue(moves.filter(n=>film.indexOf(n)%(6*M)===0),4,unpack);
 await queue(['open','mm11','rotor','shut'],2,unpack);
 await queue([...moves.filter(n=>!n.endsWith('h')),...moves.filter(n=>n.endsWith('h'))],6,n=>file(n).then(pump));   // main frames first, in-betweens after
 await queue([...Array.from({length:10},(_,i)=>'mm'+(i+1)),'caliper_'],2,unpack)}

let W=1,H=1,narrow=false,s=1,X=0,Y=0,top=0,pos=0,goal=0,pad=11,mids=[],raf=0,last=0,seen=true,sharp=1,alt=0,altPart='pads',shown='',moved='';mv.width=mv.height=720;
function target(){const c=scrollY+innerHeight/2;let i=0;while(i<mids.length-1&&c>mids[i+1])i++;
 let t=mids[i+1]?Math.min(1,Math.max(0,(c-mids[i])/(mids[i+1]-mids[i]))):0;t=Math.min(1,Math.max(0,(t-.13)/.74));
 goal=lite?REST[Math.min(5,i+(t>.5?1:0))]:REST[i]+t*(REST[Math.min(i+1,5)]-REST[i])}
function size(){W=stage.clientWidth;H=stage.clientHeight;narrow=innerWidth<=760;
 if(narrow){const t=60,h=H*.43-t;s=Math.min(W,h*1.1);X=W-s;Y=t+(h-s)/2}
 else{s=Math.min(H*1.02,W*.585);X=W-s*.97;Y=(H-s)/2+Math.min(24,(H-s)/2+16)}
 const px=Math.min(1200,Math.round(s*Math.min(devicePixelRatio||1,narrow?2:1.5)));
 if(cv.width!==px){cv.width=cv.height=px;g.imageSmoothingQuality='medium'}
 mv.style.cssText=cv.style.cssText=`left:${X}px;top:${Y}px;width:${s}px;height:${s}px`;
 for(const t of tags){t.w=t.el.offsetWidth;t.h=t.el.offsetHeight}
 mids=steps.map(e=>{const b=e.getBoundingClientRect();return b.top+scrollY+(e===steps[0]?Math.min(b.height,innerHeight)/2:narrow?b.height-innerHeight*.5:b.height/2)});shown='';target();wake()}
function nearest(i,moving){for(let d=0;d<film.length;d++)for(const j of d?[i-d,i+d]:[i])if(bmp[film[j]]&&!(moving&&!isMove(film[j])))return j;return -1}
const put=(n,a)=>{g.globalAlpha=a;g.drawImage(bmp[n],0,0,cv.width,cv.height);g.globalAlpha=1};
function frame(now){raf=0;const dt=Math.min(.05,Math.max(0,(now-last)/1000)||.016);last=now;const k=calm?1:1-Math.exp(-dt*15),lin=dt/.2;
 pos+=(goal-pos)*k;if(Math.abs(goal-pos)<.03)pos=goal;
 const at=REST.indexOf(Math.round(pos)),rest=at>=0&&Math.abs(pos-REST[at])<.3&&!!bmp[STOP[at]],check=at===5,C=cv.width;
 const mm=check?shop.low():shop.mm();pad+=(mm-pad)*k;if(Math.abs(mm-pad)<.05)pad=mm;
 const part=check?shop.part():'pads';if(alt<=0)altPart=part;
 const other=altPart==='rotor'?'rotor':'caliper_',want=check&&rest&&part!=='pads'&&altPart===part&&bmp[other]?1:0;alt=calm?want:Math.min(1,Math.max(0,alt+(want?1:-1)*lin));
 sharp=rest?(calm?1:Math.min(1,sharp+lin*1.4)):0;
 const n=Math.round(pad),crop=rest&&STOP[at]==='mm11'&&n<11&&bmp['mm'+n]?'mm'+n:'';
 /* moving layer: one small picture, copied 1:1 */
 const f=rest&&sharp>=1?-1:rest?nearest(REST[at],true):nearest(Math.round(pos)),mk=f<0||(rest&&Math.abs(f-REST[at])>2*M)?'':film[f];
 if(mk!==moved){moved=mk;mg.clearRect(0,0,720,720);if(mk)mg.drawImage(bmp[mk],0,0,720,720)}
 /* sharp layer: drawn once per stop, then only its opacity changes */
 const o=rest?(mk?sharp:1):0,key=rest?[STOP[at],alt,altPart,crop].join():shown;
 if(o!==cv._o)cv.style.opacity=cv._o=o;
 if(key!==shown){shown=key;g.clearRect(0,0,C,C);
  if(alt<1){put(STOP[at],1);
   if(crop){const[a,b,w,h]=CROP;g.clearRect(a*C,b*C,w*C,h*C);g.drawImage(bmp[crop],a*C,b*C,w*C,h*C)}
   if(alt>0){g.globalCompositeOperation='destination-out';g.globalAlpha=alt;g.fillRect(0,0,C,C);g.globalCompositeOperation='lighter';g.globalAlpha=1}}
  if(alt>0){put(other,alt);g.globalCompositeOperation='source-over'}}
 if(rest||mk){
  if(first.isConnected)first.remove()}
 const T=rest?TAGS[check&&part!=='pads'?other:STOP[at]]||{}:{};
 for(const t of tags){const p=T[t.k],on=!!p&&(!check||part==='pads'||alt>.6);if(on!==t.on){t.on=on;t.el.classList.toggle('on',on)}if(!on)continue;
  const gap=narrow?16:26,tr=`translate(${Math.max(8,Math.min(W-t.w-8,X+p[0]*s-t.w/2)).toFixed(1)}px,${Math.max(narrow?66:80,Math.min((narrow?H*.43-26:H)-t.h-6,Y+p[1]*s+(t.dn?gap:-t.h-gap))).toFixed(1)}px)`;if(tr!==t.tr)t.el.style.transform=t.tr=tr}
 pump();
 if(seen&&(pos!==goal||pad!==mm||alt!==want||altPart!==part||(rest&&sharp<1)))wake()}
function wake(){if(!raf&&seen)raf=requestAnimationFrame(frame)}
shop.setWake(()=>{target();wake()});
addEventListener('scroll',()=>{target();wake()},{passive:true});
new IntersectionObserver(e=>{seen=e[0].isIntersecting;if(seen)wake()}).observe(stage);
const ro=new ResizeObserver(size);ro.observe(stage);ro.observe(document.getElementById('show'));document.fonts?.ready.then(size);
size();pos=goal;fetchAll().then(()=>{window.__wheel.done=true});
window.__wheel={bmp,film,done:false};
}
