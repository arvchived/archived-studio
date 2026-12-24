/* Three Strings: the strings, the sound, the keyboard of months, the price sums and the demo booking form. Nothing is ever sent. */
{
const $=i=>document.getElementById(i),R=document.documentElement,calm=matchMedia('(prefers-reduced-motion:reduce)');
const NS='http://www.w3.org/2000/svg',el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p?.append(e);return e};
const put=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};

/* ---------- sound: three detuned strings struck together. Starts only from a press ---------- */
let ac,wave,bus,ring=null,wanted=false;
const hz=(base,c)=>base*2**(c/1200);
function audio(){if(ac)return ac;const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
 ac=new A();bus=ac.createDynamicsCompressor();const g=ac.createGain();g.gain.value=.5;bus.connect(g).connect(ac.destination);
 wave=ac.createPeriodicWave(new Float32Array(8),new Float32Array([0,1,.42,.26,.13,.08,.05,.03]));return ac}
function hush(t=.08){if(!ring||!ac)return;const r=ring;ring=null;r.g.gain.cancelScheduledValues(ac.currentTime);r.g.gain.setTargetAtTime(0,ac.currentTime,t);r.o.forEach(o=>o.stop(ac.currentTime+t*6))}
function strike(base,cents,long=5){const a=audio();if(!a)return false;a.resume?.();hush();const t=a.currentTime+.01,g=a.createGain(),f=a.createBiquadFilter();
 f.type='lowpass';f.frequency.setValueAtTime(5200,t);f.frequency.exponentialRampToValueAtTime(900,t+long*.6);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.32,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+long);f.connect(g).connect(bus);
 const o=cents.map(c=>{const x=a.createOscillator();x.setPeriodicWave(wave);x.frequency.value=hz(base,c);x.connect(f);x.start(t);x.stop(t+long+.05);return x});
 const me=ring={o,g,base,end:t+long};o[0].onended=()=>{if(ring===me)ring=null};return true}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});

/* ---------- the strings ---------- */
const st={l:-16,r:11},live={l:-16,r:11};let amp=0,hit=0,raf=0,dragging=false,tuned=false,was='';const H1=$('h1');
const svg=$('strings');let W=1,H=1,parts=[];
const beats=()=>{const f=[st.l,0,st.r].map(c=>hz(440,c));return Math.max(...f)-Math.min(...f)};
const word=c=>c?`${Math.abs(c)} cent${Math.abs(c)===1?'':'s'} ${c<0?'flat':'sharp'}`:'In tune';
function build(){W=svg.clientWidth;H=svg.clientHeight;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.replaceChildren();parts=[];
 for(let i=0;i<3;i++){const s=el('path',{fill:'none',stroke:'var(--deep)','stroke-width':4},svg),blur=el('path',{fill:'var(--haze)','fill-opacity':.7},svg),a=el('path',{fill:'none',stroke:'#fff','stroke-width':3.5},svg);parts.push({s,blur,a})}
 const px=W-Math.max(30,Math.min(150,W*.09)),step=Math.min(46,W*.075);
 parts.forEach((p,i)=>{const x=px-(i===1?step:0),r=Math.min(17,H*.105);p.x=x;p.r=r;p.g=el('g',{},svg);el('circle',{r:r*1.34,cx:5,cy:7,fill:'var(--deep)'},p.g);el('circle',{r:r*1.34,fill:'#fff'},p.g);el('circle',{r,fill:'var(--ink)'},p.g);p.h=el('rect',{x:-r*.42,y:-r*.42,width:r*.84,height:r*.84,fill:'#fff'},p.g)});draw(0)}
function draw(ph){const gap=H*.29,off=[live.l,0,live.r];parts.forEach((p,i)=>{
 const y1=H*.5+(i-1)*gap,y0=y1+off[i]*H*.006,A=amp*Math.min(15,H*.09)*(calm.matches?.55:1),y=x=>y0+(y1-y0)*x/p.x,mid=p.x/2;
 const q=k=>`M-10 ${y(0)}Q${mid} ${(y(0)+y1)/2+k*2} ${p.x} ${y1-p.r*1.24}`,k=calm.matches?0:A*Math.sin(ph*(1+off[i]*.012)+i*.4);
 p.s.setAttribute('d',q(k));p.s.setAttribute('transform','translate(0 9)');p.a.setAttribute('d',q(k));
 p.blur.setAttribute('d',A>.3?q(A)+`Q${mid} ${(y(0)+y1)/2-A*2} -10 ${y(0)}Z`:'');
 p.g.setAttribute('transform',`translate(${p.x} ${y1})`);p.h.setAttribute('transform',`rotate(${off[i]*5+20})`)})}
function frame(now){raf=0;const k=calm.matches?1:.2;let go=false;
 for(const s of['l','r']){const e=st[s]-live[s];if(Math.abs(e)>.05){live[s]+=e*k;go=true}else live[s]=st[s]}
 const t=(now-hit)/1000;amp=hit?Math.exp(-t*1.05):0;if(amp<.015){amp=0;hit=0}else go=true;
 /* while it rings, the headline layers sway at the beat rate you hear */
 const sway=amp&&!calm.matches?amp*.35*Math.sin(t*2*Math.PI*Math.min(6,beats())):0;
 const base=live.l.toFixed(2)+live.r.toFixed(2);if(base!==was){was=base;R.style.setProperty('--l',(live.l/20).toFixed(3));R.style.setProperty('--r',(live.r/20).toFixed(3))}
 for(const[v,x]of[['--l',live.l*(1+sway)],['--r',live.r*(1-sway)]])sway?H1.style.setProperty(v,(x/20).toFixed(3)):H1.style.removeProperty(v);
 draw(now*.055);if(go)raf=requestAnimationFrame(frame)}
const wake=()=>{raf||=requestAnimationFrame(frame)};
function sync(){const b=beats(),ok=!st.l&&!st.r;
 $('sl').value=st.l;$('sr').value=st.r;put('slO',word(st.l));put('srO',word(st.r));$('sl').setAttribute('aria-valuetext',word(st.l));$('sr').setAttribute('aria-valuetext',word(st.r));
 if(ring?.unison)ring.o.forEach((o,i)=>o.frequency.setTargetAtTime(hz(440,[st.l,0,st.r][i]),ac.currentTime,.02));
 if(ok!==tuned){tuned=ok;put('say',ok?'In tune. The page has lined up.':'Out of tune again.');R.classList.toggle('tuned',ok);document.querySelector('[name=theme-color]').content=ok?'#0B5E43':'#A81C2B';
  for(const i of['auto','auto2'])put(i,ok?'Let it drift':'Tune this page');put('endH',ok?'Now that holds.':'Still out of tune.');put('endP',ok?'This page is in tune. Your piano takes about ninety minutes.':'Your piano, probably. This page, definitely. You can fix one of them right now.')}
 put('beat',ok?'No wobble. That\'s in tune.':b<1?'Under one wobble a second':`${b.toFixed(1)} wobbles a second`);
 put('beatP',ok?'Three strings, one note. The rest of the page lined up too.':'Most notes are three strings tuned as one. Slide the outer two to the middle until the wobble stops.');wake()}
function ringNote(){hit=performance.now();amp=1;if(wanted&&strike(440,[st.l,0,st.r],5.5))ring.unison=true;wake()}
$('play').addEventListener('click',()=>{wanted=true;ringNote()});
for(const[id,k]of[['sl','l'],['sr','r']]){const e=$(id);
 e.addEventListener('pointerdown',()=>{dragging=true});
 e.addEventListener('input',()=>{let v=+e.value;if(dragging&&Math.abs(v)<=1)v=0;st[k]=v;sync();if(wanted&&!ring)ringNote();else if(!hit)hit=performance.now()-900,wake()});
 e.addEventListener('dblclick',()=>{st[k]=0;sync()})}
for(const x of['pointerup','pointercancel'])addEventListener(x,()=>{dragging=false});
for(const i of['auto','auto2'])$(i).addEventListener('click',()=>{const ok=!st.l&&!st.r;st.l=ok?-16:0;st.r=ok?11:0;sync();if(wanted)ringNote()});
svg.addEventListener('pointerdown',()=>{wanted=true;ringNote()});
svg.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!hit){hit=performance.now()-700;wake()}});
const sro=new ResizeObserver(build);sro.observe(svg);sync();

/* ---------- drawings: flat shapes with an off-register shadow, sized to their box ---------- */
function pins(){const v=$('pins'),w=v.clientWidth,h=v.clientHeight;if(!w||!h)return;v.setAttribute('viewBox',`0 0 ${w} ${h}`);v.replaceChildren();
 const c=Math.max(5,Math.round(w/84)),dx=w/c,r=Math.min(19,dx*.23),rows=[.16,.33,.5],P=[];rows.forEach((y,j)=>{for(let i=-1;i<=c;i++)P.push([(i+.28+j*.31)*dx,h*y+i*h*.012,j,i])});
 const S=el('g',{stroke:'var(--deep)','stroke-width':3,transform:'translate(6 0)'},v),L=el('g',{stroke:'#fff','stroke-width':3},v);
 for(const[x,y]of P)for(const g of[S,L])el('line',{x1:x+r*1.25,y1:y,x2:x+r*1.25,y2:h+9},g);
 for(const[x,y,j,i]of P){const g=el('g',{transform:`translate(${x} ${y})`},v);el('circle',{r:r*1.4,cx:6,cy:6,fill:'var(--deep)'},g);el('circle',{r:r*1.4,fill:'#fff'},g);el('circle',{r:r*1.02,fill:'var(--ink)'},g);el('rect',{x:-r*.42,y:-r*.42,width:r*.84,height:r*.84,fill:'#fff',transform:`rotate(${(i*37+j*53)%90})`},g)}
 const t=P.find(p=>p[2]===1&&p[3]===Math.floor(c*.3)),len=w*.78;
 for(const[o,f,m,k]of[[10,'var(--deep)','var(--deep)','var(--deep)'],[0,'var(--ink)','var(--haze)','#fff']]){const g=el('g',{transform:`translate(${t[0]+o} ${t[1]+o}) rotate(24)`},v);
  el('path',{d:`M0 ${-r*.62}H${len*.5}V${r*.62}H0Z`,fill:f},g);el('path',{d:`M${len*.46} ${-r*1.05}C${len*.62} ${-r*2} ${len*.86} ${-r*2.1} ${len} ${-r*1.2}Q${len+r*1.5} 0 ${len} ${r*1.2}C${len*.86} ${r*2.1} ${len*.62} ${r*2} ${len*.46} ${r*1.05}Z`,fill:m},g);
  el('circle',{r:r*2,fill:f},g);el('circle',{r:r*1.15,fill:k},g)}}
function hams(){const v=$('hams'),w=v.clientWidth,h=v.clientHeight;if(!w||!h)return;v.setAttribute('viewBox',`0 0 ${w} ${h}`);v.replaceChildren();
 const n=Math.max(4,Math.round(w/118)),dx=w/n,k=dx*.40,top=h*.2,up=Math.floor(n*.55),base=Math.min(h*.62,top+k*4.4);
 for(let i=0;i<n;i++){const x=(i+.5)*dx,on=i===up,y=on?top+k*1.5+4:base;
  for(const[o,c]of[[7,1],[0,0]]){const g=el('g',{transform:`translate(${x+o} ${y+o})`},v),d='var(--deep)';
   el('rect',{x:-k*.16,y:k*.8,width:k*.32,height:h,fill:c?d:'var(--ink)'},g);
   el('path',{d:`M0 ${-k*1.5}C${k*.8} ${-k*1.5} ${k*1.06} ${-k*.7} ${k*1.02} ${k*.1}C${k} ${k*.9} ${k*.72} ${k*1.35} ${k*.34} ${k*1.5}H${-k*.34}C${-k*.72} ${k*1.35} ${-k} ${k*.9} ${-k*1.02} ${k*.1}C${-k*1.06} ${-k*.7} ${-k*.8} ${-k*1.5} 0 ${-k*1.5}Z`,fill:c?d:'#fff'},g);
   if(!c)for(const[m,f]of[[1,'var(--haze)'],[.66,'var(--ink)']])el('path',{d:`M${-k*.56*m} ${k*1.5}V${k*(.6-.62*m)}C${-k*.56*m} ${k*(.6-1.35*m)} ${k*.56*m} ${k*(.6-1.35*m)} ${k*.56*m} ${k*(.6-.62*m)}V${k*1.5}Z`,fill:f},g);
   el('rect',{x:-k*.42,y:k*1.46,width:k*.84,height:k*.62,rx:3,fill:c?d:'var(--ink)'},g)}
  for(const q of[-1,0,1]){const X=x+q*dx*.2;el('circle',{cx:X+4,cy:top+4,r:6,fill:'var(--deep)'},v);el('circle',{cx:X,cy:top,r:6,fill:'#fff'},v)}
  if(on)for(const[a,l]of[[-62,1],[-38,1.25],[38,1.25],[62,1]]){const t=a*Math.PI/180;el('line',{x1:x+Math.sin(t)*k*1.05,y1:top-Math.cos(t)*k*.62,x2:x+Math.sin(t)*k*1.05*(1+l*.5),y2:top-Math.cos(t)*k*.62*(1+l*.75),stroke:'#fff','stroke-width':5,'stroke-linecap':'round'},v)}}}
const aro=new ResizeObserver(()=>{pins();hams()});aro.observe($('pins'));aro.observe($('hams'));

/* ---------- twelve months ---------- */
const MONTHS=[['January',-9,27],['February',-11,26],['March',-8,31],['April',-4,38],['May',1,46],['June',7,55],['July',11,60],['August',12,61],['September',7,54],['October',1,44],['November',-4,35],['December',-7,29]];
const SAY=['Hold off if you can. The radiators are still pulling it down.','The lowest point of the year. Tune now only if you have a recital.','Wait a few weeks. The heat goes off soon and it will climb.','It starts to climb as the heating winds down. Book for May.','One of the two best months. The heat is off and the air has settled.','It is climbing fast. If May got away from you, wait for fall.','Close to the top. A dehumidifier helps more than I do right now.','The sharpest it gets. Schools book me now anyway, before classes start.','It is on its way back down. Give it until the heat has been on a while.','Nearly level, but the furnace is about to change that.','The other best month. The heat has been on for a few weeks and it has settled.','Fine if there is a party. Expect it to sink a little more by February.'];
const WHITE=[0,2,4,5,7,9,11],BLACK={1:1,3:2,6:4,8:5,10:6},keys=$('keys');
const now=new Date().getMonth();
keys.innerHTML=MONTHS.map(([n],i)=>`<input type="radio" name="mo" id="mo-${i}" value="${i}"${i===now?' checked':''}><label for="mo-${i}" class="${i in BLACK?'bk':'wk'}"${i in BLACK?` data-left="${BLACK[i]/7*100}"`:''}><span aria-hidden="true">${n.slice(0,3)}</span><span class="sr">${n}</span></label>`).join('');keys.querySelectorAll('[data-left]').forEach(k=>k.style.left=k.dataset.left+'%');
const kx=i=>i in BLACK?BLACK[i]/7:(WHITE.indexOf(i)+.5)/7;
const cur=$('curve');let cw=0,ch=0,sel=now;
function curve(){cw=cur.clientWidth;ch=cur.clientHeight;cur.setAttribute('viewBox',`0 0 ${cw} ${ch}`);cur.replaceChildren();const pad=26,y=c=>ch/2-c/12*(ch/2-pad),P=MONTHS.map((m,i)=>[kx(i)*cw,y(m[1])]);
 el('line',{x1:0,x2:cw,y1:y(0),y2:y(0),stroke:'#fff','stroke-opacity':.55,'stroke-width':1.5,'stroke-dasharray':'3 7'},cur);
 const full=[[0,y(-8)],...P,[cw,y(-8)]];let d=`M${full[0]}`;for(let i=1;i<full.length;i++){const z=full[i-2]||full[i-1],a=full[i-1],b=full[i],n=full[i+1]||b,k=(b[0]-a[0])/3,ma=a===z?0:(b[1]-z[1])/(b[0]-z[0]),mb=b===n?0:(n[1]-a[1])/(n[0]-a[0]);d+=`C${a[0]+k} ${a[1]+ma*k} ${b[0]-k} ${b[1]-mb*k} ${b}`}
 el('path',{d,fill:'none',stroke:'var(--deep)','stroke-width':4,transform:'translate(0 8)'},cur);el('path',{d,fill:'none',stroke:'#fff','stroke-width':4},cur);
 el('line',{x1:P[sel][0],x2:P[sel][0],y1:P[sel][1],y2:ch,stroke:'#fff','stroke-width':3},cur);el('circle',{cx:P[sel][0],cy:P[sel][1],r:11,fill:'#fff'},cur);el('circle',{cx:P[sel][0],cy:P[sel][1],r:5,fill:'var(--felt)'},cur);
 const lab=(t,yy)=>{const e=el('text',{x:0,y:yy,fill:'#fff','font-size':16,'font-weight':500},cur);e.textContent=t};lab('Sharp',16);lab('Flat',ch-14)}
function month(i,play){sel=i;const[n,c,h]=MONTHS[i];put('mN',n);put('mP',`Indoor air near ${h}% humidity. The middle of the piano sits about ${Math.abs(c)} cent${Math.abs(c)===1?'':'s'} ${c<0?'flat':'sharp'}.`);put('mA',SAY[i]);curve();
 if(play)strike(261.63*2**(i/12),[c-3,c,c+2],2.6)}
keys.addEventListener('change',e=>month(+e.target.value,true));
keys.addEventListener('click',e=>{if(e.target.matches('input:checked')&&+e.target.value===sel&&e.detail===0&&!ring)strike(261.63*2**(sel/12),[MONTHS[sel][1]],2.6)});
const cro=new ResizeObserver(curve);cro.observe(cur);month(now);

/* ---------- price ---------- */
const PRICE={up:['Upright tuning',150],gr:['Grand tuning',170],raise:['Pitch raise',70],fix:20};let visit='';
function price(){const q=n=>document.querySelector(`[name=${n}]:checked`).value,L=[PRICE[q('kind')]],last=q('last');let min=90;
 if(last==='9'){L.push(PRICE.raise);min+=45}
 document.querySelectorAll('[name=fix]:checked').forEach(f=>{L.push([f.value,PRICE.fix]);min+=15});
 const t=L.reduce((s,[,p])=>s+p,0);$('lines').innerHTML=L.map(([n,p])=>`<div><dt>${n}</dt><dd>$${p}</dd></div>`).join('');put('tot','$'+t);
 const h=Math.floor(min/60),m=min%60;put('mins',min===90?'About 90 minutes':`About ${h} hours${m?` ${m} minutes`:''}`);
 put('note',last==='9'?'After this long it has usually dropped too far to tune in one pass, so I bring it up first. If it hasn\'t, I take the pitch raise off.':last==='3'?'If it has dropped a long way it may need a pitch raise, $70. I\'ll measure first and ask before I start.':'You pay after you\'ve played it and you\'re happy.');
 visit=`${L.map(l=>l[0].toLowerCase()).join(', ')}, $${t}`}
$('ask').addEventListener('change',price);$('ask').addEventListener('submit',e=>e.preventDefault());price();

/* ---------- booking ---------- */
const DN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],MN=MONTHS.map(m=>m[0]),SHUT=['0/1','6/4','11/24','11/25'],D=[];
for(let i=2;D.length<6;i++){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+i);if(d.getDay()>1&&!SHUT.includes(d.getMonth()+'/'+d.getDate()))D.push(d)}
$('days').innerHTML=D.map((d,i)=>`<input type="radio" name="day" id="d-${i}" value="${DN[d.getDay()]}, ${MN[d.getMonth()]} ${d.getDate()}"${i?'':' checked'}><label for="d-${i}">${DN[d.getDay()].slice(0,3)}<small>${MN[d.getMonth()].slice(0,3)} ${d.getDate()}</small></label>`).join('');
const NEAR=/^53[012]\d\d$/,bad=(i,m)=>{put(i+'E',m);m?$(i).setAttribute('aria-invalid','true'):$(i).removeAttribute('aria-invalid');return m};
$('zip').addEventListener('input',()=>{const z=$('zip'),v=z.value.replace(/\D/g,'').slice(0,5);if(v!==z.value)z.value=v;bad('zip','');put('zipH',v.length<5?'':NEAR.test(v)?'In range. No travel charge.':'Outside my usual area. I may still come, and I\'ll quote travel when I call.')});
for(const i of['nm','ph'])$(i).addEventListener('input',()=>bad(i,''));
let sentAt=0;
const digits=()=>$('ph').value.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');
$('form').addEventListener('submit',e=>{e.preventDefault();
 const x=[['nm',$('nm').value.trim()?'':'Add your name so I know who to ask for.'],['ph',digits().length===10?'':'Add a 10-digit number so I can call you.'],['zip',$('zip').value.length===5?'':'Add your 5-digit ZIP so I can plan the drive.']].filter(([i,m])=>bad(i,m));
 if(x.length){$(x[0][0]).focus();return}
 const q=n=>document.querySelector(`[name=${n}]:checked`).value,p=digits();
 put('doneP',`${$('nm').value.trim()}, I'd call (${p.slice(0,3)}) ${p.slice(3,6)}-${p.slice(6)} to confirm ${q('day')}, in the ${q('tm')}. You asked for: ${visit}.`);
 sentAt=performance.now();$('form').style.display='none';$('done').hidden=false;$('done').focus({preventScroll:true});$('done').scrollIntoView({block:'center'})});
$('again').addEventListener('click',()=>{if(performance.now()-sentAt<700)return; /* the second half of a double tap on the send button */
 $('form').style.display='';$('done').hidden=true;$('nm').focus()});

/* ---------- menu ---------- */
const open=v=>{$('nav').classList.toggle('open',v);$('menu').setAttribute('aria-expanded',v)};
$('menu').addEventListener('click',()=>open($('menu').getAttribute('aria-expanded')!=='true'));
$('nav').addEventListener('click',e=>{if(e.target.closest('a'))open(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nav').classList.contains('open')){open(false);$('menu').focus()}});
addEventListener('pointerdown',e=>{if(!e.target.closest('header'))open(false)});
document.querySelector('header').addEventListener('focusout',e=>{if(e.relatedTarget&&!e.relatedTarget.closest('header'))open(false)});
}
