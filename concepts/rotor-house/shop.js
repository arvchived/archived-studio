/* Rotor House: prices, the noise finder, the pad slider and the demo booking form. Nothing is ever sent. */
{
const $=i=>document.getElementById(i);
/* ---------- client data: prices, symptoms ---------- */
const PRICES=[['Brake check','Wheels off, pads and rotors measured, photos texted.','$39'],['Front or rear pads','New pads, hardware cleaned and greased.','from $169'],['Pads and rotors','One axle, new pads and new discs.','from $319'],['Brake fluid flush','Old fluid out, air bled from every line.','$109'],['Caliper replacement','One caliper, bled and tested.','from $279'],['Oil and filter','Full synthetic, tires topped off.','$69']];
$('menu').innerHTML=PRICES.map(([n,d,p])=>`<li><h3>${n}</h3><b>${p}</b><p>${d}</p></li>`).join('');
const SYM={
 squeal:{t:'Pads are likely getting thin',p:'Many pads have a small metal tab that squeals on purpose when they get low. You usually still have some time.',d:1,part:'pads',b:'squealing'},
 grind:{t:'Pads are likely worn to the metal',p:'The backing plate may be cutting into the rotor. Waiting usually turns a pad job into pads and rotors.',d:2,part:'pads',b:'grinding'},
 shake:{t:'The rotor is likely uneven',p:'When the disc wears thicker in some spots, the pedal pulses and the wheel shakes as you slow down.',d:1,part:'rotor',b:'shaking'},
 pull:{t:'A caliper may be sticking',p:'If one side grips harder than the other, the car drifts when you brake. It also eats pads fast on that side.',d:1,part:'caliper',b:'pulling'},
 soft:{t:'There may be air or a leak in the line',p:'A soft or sinking pedal means the pressure is going somewhere else. Have it towed in.',d:2,part:'caliper',b:'a soft pedal'},
 light:{t:'Low fluid or worn pads',p:'First make sure the parking brake is off. If the light stays on, get it checked. If the pedal feels different too, don\'t drive it.',d:1,part:'pads',b:'the brake light'}};
let part='pads',low=1;
function pick(){const v=document.querySelector('[name=sym]:checked')?.value||'grind',s=SYM[v];part=s.part;low={grind:1,squeal:3,light:2}[v]||7;$('aT').textContent=s.t;$('aP').textContent=s.p;$('aB').textContent='Book for '+s.b;[...$('aD').children].forEach((e,i)=>e.className=i===s.d?(i===2?'on bad':'on'):'');wake()}
document.querySelectorAll('[name=sym]').forEach(r=>r.addEventListener('change',pick));
$('aB').addEventListener('click',()=>{$('why').value=document.querySelector('[name=sym]:checked').value;$('why').dispatchEvent(new Event('input',{bubbles:true}))});
let mm=11;
function wear(){mm=+$('mm').value;$('mmOut').textContent=mm+' mm';$('mmMsg').textContent=mm>=8?'Fresh pads. Nothing to do but drive.':mm>=5?'Plenty left. We\'d look again at your next oil change.':mm>=3?'Getting low. Plan on new pads soon.':mm===2?'Time to replace them. You\'ll likely hear squealing.':'Almost bare metal. The rotor is next.';wake()}
$('mm').addEventListener('input',wear);

/* ---------- booking ---------- */
const SHUT=['1/1','7/4','12/25']; // holidays, month/day
const dn=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],mn=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],D=[];
for(let i=1;D.length<6;i++){const d=new Date();d.setDate(d.getDate()+i);if(d.getDay()&&!SHUT.includes(`${d.getMonth()+1}/${d.getDate()}`))D.push(d)}
$('days').innerHTML=D.map((d,i)=>`<input type="radio" name="day" id="d-${i}" value="${dn[d.getDay()]}, ${mn[d.getMonth()]} ${d.getDate()}"${i?'':' checked'}><label for="d-${i}">${dn[d.getDay()].slice(0,3)}<small>${mn[d.getMonth()]} ${d.getDate()}</small></label>`).join('');
const bad=(id,m)=>{$(id+'E').textContent=m;$(id).setAttribute('aria-invalid',!!m);return m};
$('form').addEventListener('submit',e=>{e.preventDefault();
 const a=bad('nm',$('nm').value.trim()?'':'Add your name so we know who to ask for.'),b=bad('tel',$('tel').value.replace(/\D/g,'').length>=10?'':'Add a 10-digit number so we can confirm.');
 if(a||b){$(a?'nm':'tel').focus();return}
 const q=n=>document.querySelector(`[name=${n}]:checked`).value,o=$('why').selectedOptions[0].textContent;
 $('doneP').textContent=`${$('nm').value.trim()}, ${o.toLowerCase()}, ${q('day')}, drop-off ${q('tm')}. We'd call ${$('tel').value.trim()} to confirm.`;
 $('form').hidden=true;$('form').style.display='none';$('done').hidden=false;$('done').focus()});
$('again').addEventListener('click',()=>{$('form').hidden=false;$('form').style.display='';$('done').hidden=true;$('nm').focus()});
['nm','tel'].forEach(i=>$(i).addEventListener('input',()=>bad(i,'')));

/* wake() is replaced once the scroll film is ready */
var wake=()=>{};
window.__shop={part:()=>part,low:()=>low,mm:()=>mm,setWake:f=>{wake=f}};
pick();wear();
}
