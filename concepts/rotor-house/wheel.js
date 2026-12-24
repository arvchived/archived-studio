/* Scroll film: ray-traced frames of one wheel and brake, drawn to a canvas by scroll position.
   Pictures are unpacked off the main thread before they're needed, and only the wheel's own area is redrawn. */
{
const shop=window.__shop,stage=document.getElementById('stage'),cv=document.getElementById('gl'),g=cv.getContext('2d'),mv=document.getElementById('mv'),mg=mv.getContext('2d'),first=document.getElementById('still');
const noPic=()=>first.hidden=true;first.addEventListener('error',noPic);if(first.complete&&!first.naturalWidth)noPic(); // no broken-picture icon if the first picture can't load
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,lite=calm||!!navigator.connection?.saveData;
const steps=[...document.querySelectorAll('.step')],tags=[...document.querySelectorAll('.tag')].map(el=>({el,k:el.dataset.p,dn:el.classList.contains('dn'),w:0,h:0,on:false}));
/* the film: letter, frames to the next stop. HALF adds the in-between set (A00h, A01h ...).
   Phones skip the in-betweens: on a small screen nobody misses them, and it saves about 3 MB of data */
const HALF=innerWidth>760,M=HALF?2:1,SEG=[['A',18],['B',18],['C',14],['D',18],['E',16]],STOP=['hero','open','mm11','rotor','shut','mm11'],REST=[0],film=[];
const EARLY=50; // on phones the film lands this many pixels before the caption does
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

let W=1,H=1,narrow=false,s=1,X=0,Y=0,top=0,pos=0,goal=0,pad=11,holds=[],raf=0,last=0,seen=true,sharp=1,alt=0,altPart='pads',shown='',moved='',gone='0';mv.width=mv.height=720;
/* holds: where on the page the film stands still for each step, [from, to]. Between two holds it plays */
function target(){let i=0;while(i<5&&scrollY>=holds[i+1][0])i++;
 const t=i<5?Math.min(1,Math.max(0,(scrollY-holds[i][1])/(holds[i+1][0]-holds[i][1]))):0;
 goal=lite?REST[Math.min(5,i+(t>.5?1:0))]:REST[i]+t*(REST[Math.min(i+1,5)]-REST[i]);
 const o=narrow?Math.min(1,Math.max(0,(scrollY-holds[5][0]-EARLY)/(H*.35))).toFixed(2):'0';if(o!==gone)stage.style.setProperty('--gone',gone=o)} // phones: the wheel fades out as it leaves
function size(){W=stage.clientWidth;H=stage.clientHeight;narrow=innerWidth<=760&&innerHeight>480;
 if(narrow){s=Math.min(W,(H-102)*1.13);X=W-s;Y=(H-16)/2+29-.496*s}   // same sums as #still in style.css: the whole wheel fits between the header and the words
 else{s=Math.min(H*1.02,W*.585);X=W-s*.97;Y=(H-s)/2+Math.min(24,(H-s)/2+16)}
 const px=Math.min(1200,Math.round(s*Math.min(devicePixelRatio||1,narrow?2:1.5)));
 if(cv.width!==px){cv.width=cv.height=px;g.imageSmoothingQuality='medium'}
 mv.style.cssText=cv.style.cssText=`left:${X}px;top:${Y}px;width:${s}px;height:${s}px`;
 for(const t of tags){t.w=t.el.offsetWidth;t.h=t.el.offsetHeight}
 const rail=stage.parentElement,at=e=>e.getBoundingClientRect().top+scrollY;
 if(narrow){ // the film lands just before a caption arrives under the wheel, stands still while it's read, then plays while the next one comes
  const cut=H-16;rail.style.height=steps[5].offsetTop+16+'px';   // the wheel leaves with the last step
  holds=steps.map(e=>{const box=e.firstElementChild,tall=box.offsetHeight,pad=parseFloat(getComputedStyle(e).paddingTop),from=at(e)+pad-cut;box.style.setProperty('--tall',tall-24+'px');
   return[from-EARLY,from+cut-parseFloat(getComputedStyle(box).top)+.4*(e.offsetHeight-pad-tall)]})}
 else{rail.style.height='';const m=steps.map((e,i)=>at(e)+(i?e.offsetHeight:Math.min(e.offsetHeight,innerHeight))/2-innerHeight/2);
  holds=m.map((v,i)=>[v-.13*(v-m[i-1]||0),v+.13*(m[i+1]-v||0)])}
 shown='';target();wake()}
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
  const gap=narrow?16:26,tr=`translate(${Math.max(8,Math.min(W-t.w-8,X+p[0]*s-t.w/2)).toFixed(1)}px,${Math.max(narrow?74:80,Math.min((narrow?H-34:H)-t.h-6,Y+p[1]*s+(t.dn?gap:-t.h-gap))).toFixed(1)}px)`;if(tr!==t.tr)t.el.style.transform=t.tr=tr}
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
