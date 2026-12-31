/* The scroll film, the art wall and the menu. Nothing here needs an outside library.
   film.js loads first and says where the light is in each picture of the film. form.js is the form. */
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // the visitor asked for less motion
  const stillsOnly = calm || navigator.connection?.saveData;           // that, or data saver: the four pictures, no film
  const set = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; e.style[k] = v; } }; // touch the page only when something changed

  // the pictures further down wait until the first screen is in
  const afterLoad = (go) => (document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true }));
  afterLoad(() => document.documentElement.classList.add('later'));
  $('#yr').textContent = new Date().getFullYear();

  // Someone opened a link straight to a section: this version's, or one from the last version (/#services, /?for=websites and so on).
  // It's lined up again once the fonts are in, because the text above it can change height. Not if the visitor has moved by then.
  const RENAMED = { services: 'prices', contact: 'start', work: 'art', 'game-art': 'art', posters: 'art' };
  const name = location.hash.slice(1) || new URLSearchParams(location.search).get('for') || '';
  const spot = name !== 'top' && document.getElementById(RENAMED[name] || name);
  if (spot && performance.getEntriesByType('navigation')[0]?.type === 'navigate') { // not on reload or back: the browser knows where they were
    let moved = false;
    for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(e, () => { moved = true; }, { once: true, passive: true });
    const jump = () => { if (!moved) spot.scrollIntoView({ behavior: 'instant' }); };
    jump();
    afterLoad(() => document.fonts.ready.then(jump));
  }

  /* ---------- The film ---------- */
  const { stops, last, wide, tall: high, first } = window.FILM, FPS = 24;
  // How far you scroll, in screens: rest at a slide, move, rest, move... Adds up to 3.97, the number in styles.css at .film
  const PLAN = [.04, .75, .25, .75, .25, 1.15, .28, .50], LENGTH = PLAN.reduce((a, b) => a + b);
  const points = [...stops, last];
  const film = $('.film'), hold = $('.hold'), box = $('.screen'), top = $('.top'), video = $('video'), says = $$('.say'), stills = $$('.still');
  const lit = $('.lit'), flood = $('.flood'), go = $('.go'), tray = $('.tray'), shade = $('.shade');
  const tall = matchMedia('(max-aspect-ratio: 5/4)'), side = matchMedia('(max-height: 540px) and (min-aspect-ratio: 5/4)');

  // the tray, unrolled: 80 slides, like the real one
  const N = 80, big = [0, 26, 53, 79];
  const ticks = Array.from({ length: N }, (_, i) => {
    const t = document.createElement('i');
    t.style.left = `${(i / (N - 1) * 100).toFixed(2)}%`;
    if (big.includes(i)) t.className = 'stop';
    return tray.appendChild(t);
  });
  let tick = -1;

  // from how far you scrolled to the picture number, and from there to which slide (0 to 3, with parts)
  const place = (d) => {
    for (let i = 0; i < PLAN.length; i++) {
      if (d <= PLAN[i]) { const k = i >> 1; return i % 2 ? points[k] + (points[k + 1] - points[k]) * (d / PLAN[i]) : points[k]; }
      d -= PLAN[i];
    }
    return last;
  };
  const slides = (f) => { let k = 0; while (k < 3 && f >= points[k + 1]) k++; return k >= 3 ? 3 : k + (f - points[k]) / (points[k + 1] - points[k]); };

  // the last words are on the wall: their box is stretched onto the four corners of the light
  const onto = (q, w, h) => {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = q;
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    const D = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / D, k = (dx1 * dy3 - dx3 * dy1) / D;
    const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
    return `matrix3d(${[a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map((v) => +v.toFixed(7)).join(',')})`;
  };
  const wall = (f) => { // where those corners are on this screen
    const T = tall.matches ? high : wide, i = clamp(f - first, 0, T.length - 1), a = Math.floor(i), b = Math.min(T.length - 1, a + 1), u = i - a;
    const W = box.clientWidth, H = box.clientHeight, [fw, fh] = tall.matches ? [900, 1200] : [1440, 900], s = Math.max(W / fw, H / fh);
    return T[a].map((v, j) => {
      const p = v + (T[b][j] - v) * u;
      return j % 2 ? (H - fh * s) * (tall.matches ? .3 : .5) + p * fh * s : (W - fw * s) / 2 + p * fw * s;
    });
  };

  // at: the picture we're on. shown: the picture the film has ready. busy: when the film was asked for a new one
  let at = 0, before = 0, running = false, awake = false, busy = 0, shown = -1, wanted = 0;
  const draw = () => {
    const f = Math.round(at), s = slides(at);
    wanted = f;
    if (busy && before - busy > 900) busy = 0;
    if (awake && !busy && f !== shown) { busy = before; video.currentTime = (f + .5) / FPS; }
    const ready = awake && shown >= 0;
    video.classList.toggle('ready', ready);
    // a sharp still sits on top of the film at each stop. Without the film the stills fade into each other
    stills.forEach((e, i) => set(e, 'opacity', String(ready ? (f === stops[i] && shown === f ? 1 : 0) : i === 0 ? 1 : +smooth((s - i + .62) / .24).toFixed(3))));

    const push = clamp((at - stops[3]) / (last - stops[3])); // going through the light, 0 to 1
    says.forEach((e, i) => {
      const d = s - i;
      const o = d < 0 ? smooth((d + (i === 3 ? .07 : .2)) / (i === 3 ? .06 : .13)) : i === 3 ? 1 - smooth((push - .06) / .26) : 1 - smooth((d - .05) / .13);
      set(e, 'opacity', o.toFixed(3));
      set(e, 'pointerEvents', o ? 'auto' : 'none'); // see-through, not gone: screen readers can always read all four
      set(e, 'transform', o === 1 || o === 0 || calm ? 'none' : `translateY(${((d < 0 ? 1 : -1) * (1 - o) * 14).toFixed(1)}px)`);
    });
    const lo = smooth((at - (stops[3] - 7)) / 5) * (1 - (tall.matches ? smooth((push - .1) / .16) : smooth((push - .24) / .34))); // the words in the light. On phones they're gone before the zoom pushes them past the edges
    set(lit, 'opacity', lo.toFixed(3));
    set(lit, 'visibility', lo ? 'visible' : 'hidden');
    if (lo) lit.style.transform = onto(wall(at), 1000, 562);
    set(flood, 'opacity', smooth((push - .56) / .26).toFixed(3));
    // on phones the picture is only part of the screen, so it grows to fill all of it as you go into the light
    const K = Math.max(1, hold.offsetHeight / (box.clientHeight * (tall.matches ? .8 : 1)), hold.offsetWidth / (box.clientWidth * (side.matches ? .78 : 1)));
    const grow = calm ? 1 : 1 + (K - 1) * smooth((push - .08) / .5);
    set(box, 'transform', grow > 1 ? `scale(${grow.toFixed(4)})` : 'none');
    const g = (1 - smooth((push - .20) / .22)).toFixed(3);
    set(go, 'opacity', g); set(tray, 'opacity', g); set(go, 'visibility', +g ? 'visible' : 'hidden');
    set(shade, 'opacity', (1 - smooth((push - .1) / .3)).toFixed(3));

    const n = clamp(Math.round(s / 3 * (N - 1)), 0, N - 1);
    if (n !== tick) { ticks[tick]?.classList.remove('on'); ticks[n].classList.add('on'); tick = n; }
    top.classList.toggle('named', s > .32);
  };

  const scrolled = () => { const r = film.getBoundingClientRect(); return -r.top / ((r.height - hold.offsetHeight) / LENGTH); }; // in screens
  const step = (now) => {
    const d = scrolled(), goal = place(clamp(d, 0, LENGTH)), dt = clamp(now - before, 0, 64);
    top.classList.toggle('solid', d > LENGTH - .34);
    before = now;
    at = clamp(at + (goal - at) * (1 - Math.exp(-dt / 70)), 0, last); // follows your hand, a touch behind it
    if (Math.abs(goal - at) < .1) at = goal;
    draw();
    if (at !== goal || busy || (awake && wanted !== shown)) requestAnimationFrame(step); else running = false;
  };
  const run = () => { if (!running) { running = true; before = performance.now(); requestAnimationFrame(step); } };

  // The film is fetched whole, after the first screen is in, so it can jump to any picture at once.
  let loads = 0;
  const load = async () => {
    const me = ++loads;
    awake = false; shown = -1; busy = 0; run();
    try {
      const r = await fetch(tall.matches ? video.dataset.tall : video.dataset.wide);
      if (!r.ok) return;
      const file = await r.blob();
      if (me !== loads) return; // the phone was turned while it was loading
      if (video.src) URL.revokeObjectURL(video.src);
      video.preload = 'auto';
      video.src = URL.createObjectURL(file);
      video.load();
    } catch { /* no film: the stills carry on */ }
  };
  // phones only draw a film after it has played once. If one refuses, the next touch wakes it
  const wake = () => video.play().then(() => { video.pause(); awake = true; run(); }, () => addEventListener('touchend', wake, { once: true }));
  video.addEventListener('loadeddata', wake);
  video.addEventListener('seeked', () => { busy = 0; shown = Math.round(video.currentTime * FPS - .5); run(); });
  video.addEventListener('error', () => { awake = false; run(); });
  if (!stillsOnly) { afterLoad(() => setTimeout(load, 150)); tall.addEventListener('change', load); }

  addEventListener('scroll', run, { passive: true });
  addEventListener('resize', run);
  at = place(clamp(scrolled(), 0, LENGTH));
  run();

  /* ---------- Pick a slide ----------
     Each piece needs three pictures in /pics: artD-name.jpg and artP-name.jpg (on the wall, computer and phone) and s-name.webp (the small slide).
     PROJECT_NOTES.md says how to make them. */
  const ART = [ // name in the files, title, the line under it, what the picture shows
    ['season5', 'Season 5 launch banner', 'RH2: The Journey', 'Three RH2 players and the Toronto logo on yellow'],
    ['guard', 'Smith, point guard', 'Player icon', 'Nathan Smith dribbling, with a larger portrait behind him'],
    ['smith', 'Nathan Smith player feature', 'RH2: The Journey', 'Nathan Smith holding a basketball over blue and black'],
    ['journey', 'On to the next journey', 'Season 5 poster', 'Four RH2 players under a large red headline'],
    ['spirit', 'Get Into the Spirit', 'Halloween event', 'Three costumed characters on orange'],
    ['trick', 'Trick or Treat', 'Halloween event', 'Three costumed characters on a couch by candlelight'],
    ['intro', 'Season 5 player intro', 'RH2: The Journey', 'A collage introducing a Toronto player'],
    ['halloween', 'Happy Halloween', 'Event icon', 'A caped character in a dark city'],
  ];
  const list = $('.slides'), room = $('.room'), cap = $('.cap');
  list.innerHTML = ART.map(([k, title], i) => `<li><button type="button" aria-pressed="${!i}" aria-label="${title}"><img src="/pics/s-${k}.webp" width="330" height="250" alt="" loading="lazy"></button></li>`).join('');
  const buttons = $$('button', list);
  let turn = 0, onWall = 0;
  const press = (n) => buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
  buttons.forEach((b, i) => b.addEventListener('click', async () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    const [k, title, note, shows] = ART[i], me = ++turn;
    press(i);
    const next = $('picture', room).cloneNode(true), img = $('img', next);
    img.loading = 'eager';
    $('source', next).srcset = `/pics/artP-${k}.jpg`;
    img.src = `/pics/artD-${k}.jpg`;
    img.alt = `${title} on the brick wall. ${shows}.`;
    try { await img.decode(); } catch { /* checked on the next line */ }
    if (me !== turn) return; // another one was picked in the meantime
    if (!img.naturalWidth) { press(onWall); return; } // it didn't load: the old slide stays up
    onWall = i;
    next.classList.add('in');
    room.append(next);
    cap.innerHTML = `<b>${title}</b><span>${note}</span>`;
    setTimeout(() => { $$('picture', room).slice(0, -1).forEach((x) => x.remove()); next.classList.remove('in'); }, 520);
  }));

  /* ---------- The menu on phones ---------- */
  const btn = $('.menubtn'), nav = $('#nav');
  const isOpen = () => nav.classList.contains('on');
  const menu = (on) => { nav.classList.toggle('on', on); btn.setAttribute('aria-expanded', on); btn.textContent = on ? 'Close' : 'Menu'; };
  btn.addEventListener('click', () => menu(!isOpen()));
  nav.addEventListener('click', () => menu(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { menu(false); btn.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !top.contains(e.target)) menu(false); });
  top.addEventListener('focusout', (e) => { if (isOpen() && e.relatedTarget && !top.contains(e.relatedTarget)) menu(false); });
})();
