/* The working parts of the page: header, phone menu, picture viewer, reply card, watermark.
   Nothing here needs an outside library, so it all works even when the 3D can't load.
   The 3D, the smooth scrolling and the count-up are in stage.js, which is fetched after the first screen is drawn (see the bottom). */

/* ---------- Contact settings ----------
   Messages from the reply card are delivered by FormSubmit (formsubmit.co) to this address.
   The first message sent triggers a one-time confirmation email to this inbox; click it once. */
const CONTACT_EMAIL = 'archivedstudio.mke@gmail.com';
const SITE_URL = 'https://archived-studio.vercel.app';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; // the visitor asked for less motion
const root = document.documentElement;
if (reduced) root.classList.add('reduced');
document.getElementById('yr').textContent = new Date().getFullYear();

/* ---------- Nav state ---------- */
const nav = document.querySelector('.nav');
const menu = document.getElementById('nav-menu');
const menuBtn = document.querySelector('.nav-toggle');
// tuck the header away while scrolling down, bring it back on any scroll up
let lastY = window.scrollY;
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  if (Math.abs(y - lastY) < 2) return;
  nav.classList.toggle('hide', menu.hidden && y > lastY && y > window.innerHeight * 0.8);
  lastY = y;
}, { passive: true });
nav.addEventListener('focusin', () => nav.classList.remove('hide'));

/* ---------- Phone menu (under 860px, where the header links are hidden) ---------- */
function setMenu(open) {
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
}
menuBtn.hidden = false;
menuBtn.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !nav.contains(e.target)) setMenu(false); });
nav.addEventListener('focusout', (e) => { if (e.relatedTarget && !nav.contains(e.relatedTarget)) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
window.matchMedia('(min-width: 861px)').addEventListener('change', () => setMenu(false));

/* ---------- Plan buttons pick the matching option on the reply card ---------- */
document.querySelectorAll('[data-topic]').forEach((a) => {
  a.addEventListener('click', () => { document.getElementById('f-topic').value = a.dataset.topic; });
});

/* ---------- Watermark tile (used over every image). Made in a spare moment, never before the first screen ---------- */
const spareMoment = (wait = 1500) => new Promise((go) => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: wait }) : setTimeout(go, 200)));
async function makeWatermarkTile() {
  await spareMoment();
  try { await document.fonts.load('800 40px "Grenze Gotisch"'); } catch (e) {}
  const c = document.createElement('canvas');
  c.width = 680; c.height = 420;
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.translate(c.width / 2, c.height / 2);
  x.rotate(-0.32);
  x.font = '800 46px "Grenze Gotisch", serif';
  for (let row = -3; row <= 3; row++) {
    for (let col = -2; col <= 2; col++) {
      x.globalAlpha = row % 2 ? 0.55 : 0.9;
      x.fillText('archived studio', col * 360 + (row % 2) * 180, row * 92);
    }
  }
  return c;
}
const watermark = makeWatermarkTile().then((c) => {
  c.toBlob((file) => { if (file) root.style.setProperty('--wm', `url(${URL.createObjectURL(file)})`); });
  return c;
});
// the signature on a picture catches the light once, when it comes into view
const light = new IntersectionObserver((seen) => seen.forEach((s) => { if (s.isIntersecting) { s.target.classList.add('lit'); light.unobserve(s.target); } }), { threshold: 0.6 });
const watchPictures = () => document.querySelectorAll('.frame:not(.lit)').forEach((f) => light.observe(f));
watchPictures();
window.addEventListener('section:change', watchPictures);
document.addEventListener('contextmenu', (e) => { if (e.target.closest('.frame')) e.preventDefault(); });

/* ---------- Lightbox ---------- */
const lb = document.getElementById('lightbox');
const lbImg = document.getElementById('lb-img');
const lbTitle = document.getElementById('lb-title');
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.piece');
  if (!btn) return;
  const { w, h } = btn.dataset;
  if (w && h) lbImg.style.width = `min(94vw, ${(80 * w / h).toFixed(1)}vh, ${w}px)`; // hold the right space while it loads
  lbImg.width = w; lbImg.height = h;
  lbImg.src = btn.dataset.full;
  lbImg.alt = btn.querySelector('img')?.alt || '';
  lbTitle.textContent = btn.dataset.title;
  lb.showModal();
  dispatchEvent(new Event('viewer:open')); // stage.js holds the page still behind the picture
});
lbImg.addEventListener('error', () => { if (lb.open && lbImg.hasAttribute('src')) lbTitle.textContent = "This picture didn't load. Close it and try again."; });
lb.addEventListener('close', () => { lbImg.removeAttribute('src'); dispatchEvent(new Event('viewer:close')); });
lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });

/* ---------- Reply card ---------- */
const form = document.getElementById('reply');
const statusEl = document.getElementById('f-status');
const sendBtn = document.getElementById('f-send');
const direct = document.getElementById('direct-email');
direct.href = `mailto:${CONTACT_EMAIL}`;
direct.textContent = CONTACT_EMAIL;
document.querySelectorAll('.foot-email').forEach((a) => { a.href = `mailto:${CONTACT_EMAIL}`; a.textContent = CONTACT_EMAIL; });
const fEmail = document.getElementById('f-email');
const fPhone = document.getElementById('f-phone');
function syncReach() {
  const phone = form.reach.value === 'phone';
  document.getElementById('field-phone').hidden = !phone;
  document.getElementById('field-email').hidden = phone;
  fPhone.required = phone;
  fEmail.required = !phone;
  fPhone.setCustomValidity('');
}
form.querySelectorAll('input[name="reach"]').forEach((r) => r.addEventListener('change', syncReach));
syncReach();

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const digits = fPhone.value.replace(/\D/g, '');
  fPhone.setCustomValidity(fPhone.required && (digits.length < 10 || digits.length > 15) ? 'Enter a full phone number with area code.' : '');
  const fields = [...form.querySelectorAll('input[required], select[required], textarea[required]')];
  const bad = fields.find((f) => !f.checkValidity());
  fields.forEach((f) => f.setAttribute('aria-invalid', String(!f.checkValidity())));
  if (bad) {
    statusEl.textContent = bad.type === 'email' && bad.value ? 'Check your email address, it looks incomplete.'
      : bad.type === 'tel' && bad.value ? 'Enter a full phone number with area code.'
      : 'Fill in every field so I can reply.';
    statusEl.dataset.state = 'error';
    bad.focus();
    return;
  }
  if (form._honey.value) return; // bots fill hidden fields
  const data = Object.fromEntries(new FormData(form));
  delete data._honey;
  const byPhone = data.reach === 'phone';
  if (byPhone) delete data.email; else delete data.phone;
  data.reach = byPhone ? 'Phone / text' : 'Email';
  sendBtn.disabled = true;
  sendBtn.textContent = 'sending…';
  statusEl.textContent = '';
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        ...data,
        _subject: `New ${data.topic} request from ${data.name} (reply by ${byPhone ? 'text' : 'email'})`,
        _template: 'table',
        _captcha: 'false',
        // automatic confirmation email to the client (only possible when they gave an email)
        ...(byPhone ? {} : {
          _replyto: data.email,
          _autoresponse: `Hey ${data.name}, thanks for reaching out to Archived Studio! Your ${data.topic.toLowerCase()} request came through and I'll reply within a day with a quote and next steps. You can check the rate card anytime at ${SITE_URL}/#services. Talk soon, Archived Studio`,
        }),
      }),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok || out.success === 'false' || out.success === false) throw new Error(out.message || 'send failed');
    showSent(data);
    form.reset();
  } catch (err) {
    statusEl.innerHTML = '';
    statusEl.append('That did not go through. Email me directly at ');
    const a = document.createElement('a'); a.href = `mailto:${CONTACT_EMAIL}`; a.textContent = CONTACT_EMAIL;
    statusEl.append(a, '.');
    statusEl.dataset.state = 'error';
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = 'send message';
  }
});

function showSent(data) {
  const body = form.querySelector('.reply-body');
  const done = document.createElement('div');
  done.className = 'reply-done';
  done.setAttribute('tabindex', '-1');
  const h = document.createElement('p'); h.className = 'done-title'; h.textContent = 'message sent.';
  const p1 = document.createElement('p'); p1.textContent = `Thanks, ${data.name}. Your ${data.topic.toLowerCase()} request is in.`;
  const p2 = document.createElement('p');
  p2.textContent = data.phone
    ? `I'll text you at ${data.phone} with a quote and next steps within a day.`
    : `A confirmation is on its way to ${data.email}, and I'll reply with a quote and next steps within a day.`;
  const again = document.createElement('button'); again.type = 'button'; again.className = 'btn btn-line'; again.textContent = 'send another message';
  again.addEventListener('click', () => { done.remove(); body.hidden = false; statusEl.textContent = ''; syncReach(); form.querySelector('#f-name').focus(); });
  done.append(h, p1, p2, again);
  body.hidden = true;
  body.after(done);
  done.focus();
}

/* ---------- The 3D ----------
   Waits until the first screen is on the page and its fonts are in, then fetches stage.js.
   Data saver on, too slow, or blocked? The page keeps the still wordmark and leaves out the 3D walk. */
const stayStill = () => { if (!root.classList.contains('live')) root.classList.add('no-webgl'); };
async function startStage() {
  if (navigator.connection?.saveData) { stayStill(); return; }
  const tooSlow = setTimeout(stayStill, 15000);
  try {
    const { start } = await import('./stage.js');
    await start({ reduced, watermark, spareMoment });
  } catch (err) {
    console.warn('The 3D did not load, so the still version stays up.', err);
    stayStill();
  }
  clearTimeout(tooSlow);
}
document.fonts.ready.then(() => requestAnimationFrame(() => setTimeout(startStage, 0)));
