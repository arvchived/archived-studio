/* Builds the picker, the switch buttons and the work from work.js, and shows only what was picked.
   Kept separate from main.js so picking still works if the 3D libraries can't load. */
(() => {
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  root.classList.add('js');

  /* ---------- When the work can't be shown ----------
     work.js is edited by hand, and one missing comma stops the whole file. When that happens, one line says so where
     the work would be, and the rest stays up: every plan, every rate, the fine print and the reply card. */
  const sorry = $('pick-fallback');
  function withoutWork(why) {
    console.warn('The work is not showing. Look in work.js for a missing comma, quote or bracket.', why || '');
    root.classList.add('ready', 'no-work'); // styles.css hides the parts that only hold work
    root.removeAttribute('data-picked');
    $('pick-list').replaceChildren(sorry);
    sorry.hidden = false;
    $('pick-all').hidden = true;
    const openUp = () => {
      document.querySelectorAll('[data-prices], #websites, #services').forEach((n) => { n.hidden = false; });
      // the "websites" links go to the plans, the "work" links go to the line that explains
      document.querySelectorAll('a[data-pick]').forEach((a) => { a.href = a.dataset.pick === 'websites' ? '#websites' : '#pick'; a.removeAttribute('data-pick'); });
    };
    openUp();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', openUp, { once: true }); // the lower half of the page isn't read yet
    dispatchEvent(new Event('section:change'));
  }
  const orSaySo = (job) => (...given) => { try { return job(...given); } catch (err) { withoutWork(err); } };

  const found = window.ARCHIVED || {};
  const list = (x) => (Array.isArray(x) ? x.filter(Boolean) : []); // a double comma leaves a gap in the list: step over it
  const data = {
    sections: list(found.sections),
    work: list(found.work).map((w) => ({ ...w, in: [].concat(w.in || []) })), // in: 'websites' works as well as in: ['websites']
    everything: found.everything || { button: 'all', heading: 'all the work.' },
  };
  if (data.sections.length && data.work.length) orSaySo(build)();
  else withoutWork();

  function build() {
  const ALL = 'everything';
  const sections = data.sections;
  const byId = (id) => sections.find((s) => s.id === id);
  const baseTitle = document.title;
  root.classList.toggle('no-walk', !data.work.some((w) => w.walk && w.kind !== 'website')); // nothing to hang in the 3D walk, so no walk

  // each kind of work: its heading, its full size, the smaller copies it has (file ending: width) and how wide it shows on the page
  const KINDS = {
    thumbnail: { name: 'game thumbnails', note: '16:9, built to win the click on the Roblox discover page and YouTube.', w: 1920, h: 1080, copies: { sm: 960, md: 1280 }, sizes: '(min-width: 1100px) 620px, (min-width: 720px) 50vw, 100vw' },
    icon: { name: 'game icons', note: '512 × 512, readable at the size of a thumbnail on a phone.', w: 512, h: 512, copies: { xs: 320 }, sizes: '170px' },
    poster: { name: 'posters', note: '4:5, for socials and announcements.', w: 1080, h: 1350, copies: { sm: 768 }, sizes: '280px' },
  };
  const SITE = { w: 1600, h: 900, copies: { sm: 800 }, sizes: '(min-width: 900px) 572px, calc(100vw - 34px)' };
  // tells the browser which copies exist, so a phone never downloads a desktop picture
  const copies = (file, k, extra = {}) => ({
    src: `work/${file}.webp`, width: k.w, height: k.h, sizes: k.sizes, ...extra,
    srcset: [...Object.entries({ ...k.copies, ...extra.srcset }).map(([end, w]) => `work/${file}-${end}.webp ${w}w`), `work/${file}.webp ${k.w}w`].join(', '),
  });

  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') n.className = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.filter((k) => k !== null && k !== undefined));
    return n;
  }

  // the words in [square brackets] become a link that jumps to the prices
  function withPriceLink(text = '', to) {
    const [, before, words, after] = /^([^[]*)\[([^\]]+)\]([^]*)$/.exec(text) || [];
    return words ? [before, el('a', { class: 'text-link', href: to }, words), after] : [text];
  }

  // a picture that can't load becomes a quiet labelled panel instead of a broken-image icon
  function picture(props, label) {
    const img = el('img', { draggable: 'false', ...props });
    let triedFull = !props.srcset;
    img.addEventListener('error', () => {
      if (!triedFull) { triedFull = true; img.removeAttribute('srcset'); img.src = props.src; return; }
      const box = img.parentElement;
      if (!box) return;
      box.classList.add('no-pic');
      box.closest('button')?.setAttribute('disabled', '');
      img.replaceWith(el('span', { class: 'no-pic-text' }, label));
    });
    return img;
  }

  // typos in work.js don't break the page; they are listed in the browser console (F12)
  data.work.forEach((w) => {
    if (w.kind !== 'website' && !KINDS[w.kind]) console.warn(`work.js: "${w.title}" has an unknown kind: ${w.kind}`);
    w.in.filter((id) => !byId(id)).forEach((id) => console.warn(`work.js: "${w.title}" is in "${id}", which is not a section`));
  });

  /* ---------- One piece of work ---------- */
  function pieceCard(w, now) {
    const k = KINDS[w.kind];
    const title = w.note ? `${w.title}, ${w.note}` : w.title;
    return el('li', {},
      el('button', { class: 'piece', type: 'button', 'data-full': `work/${w.file}.webp`, 'data-title': title, 'data-w': k.w, 'data-h': k.h },
        el('span', { class: 'frame' }, picture({ ...copies(w.file, k), alt: w.describe || w.title, ...when(now) }, 'picture not available')),
        el('span', { class: 'piece-cap' }, el('b', {}, w.title), w.note ? el('span', {}, w.note) : null)));
  }

  // a website: one large picture and a short story (the problem, the idea, what changed). The words are in work.js
  function siteCard(w, now) {
    const outside = /^https?:/.test(w.link || '');
    return el('li', { class: `site site-told${w.big ? ' site-big' : ''}` },
      w.file ? el('div', { class: 'site-frame' },
        el('div', { class: 'site-bar', 'aria-hidden': 'true' }, el('i'), el('i'), el('i'), el('span', {}, w.address || '')),
        picture({ ...copies(w.file, SITE, w.big ? { sizes: '(min-width: 1200px) 720px, (min-width: 900px) 572px, calc(100vw - 34px)' } : {}), class: 'site-shot', alt: w.describe || '', ...when(now) }, 'picture not available')) : null,
      el('div', { class: 'site-body' },
        el('h3', {}, w.title),
        w.about ? el('p', { class: 'site-about' }, w.about) : null,
        el('div', { class: 'site-story' }, ...[].concat(w.story || []).map((line) => el('p', {}, line))),
        w.link ? el('a', { class: 'btn btn-line site-go', href: w.link, target: outside && '_blank', rel: outside && 'noopener' }, w.linkText || 'Visit the site', el('span', { class: 'sr-only' }, outside ? `: ${w.title} (opens in a new tab)` : `: ${w.title}`)) : null,
        w.madeWith ? el('p', { class: 'site-tech' }, `Made with ${w.madeWith}`) : null));
  }

  const when = (now) => (now ? { fetchpriority: 'high' } : { loading: 'lazy' });

  /* ---------- Picker cards and switch buttons ---------- */
  function pickPicture(file) {
    const kind = data.work.find((w) => w.file === file)?.kind;
    const k = kind === 'website' ? SITE : KINDS[kind];
    if (!k) return picture({ src: `work/${file}.webp`, alt: '' }, '');
    const tall = k.h > k.w; // the spot is small on phones, so there is an extra small copy (-xs) just for it
    return picture({ ...copies(file, k, { sizes: `(min-width: 760px) min(33vw, 411px), ${tall ? 96 : 190}px`, srcset: { xs: tall ? 320 : 480 } }), alt: '' }, '');
  }
  const href = (id) => `?for=${encodeURIComponent(id)}`;
  $('pick-list').replaceChildren(...sections.map((s) => el('li', {},
    el('a', { class: 'pick-card', href: href(s.id), 'data-pick': s.id },
      el('span', { class: `pick-img${/^site-/.test(s.image || '') ? '' : ' frame'}` }, s.image ? pickPicture(s.image) : null),
      el('span', { class: 'pick-txt' }, el('b', {}, s.card || s.button), s.about ? el('span', { class: 'pick-desc' }, s.about) : null, s.price ? el('span', { class: 'pick-from' }, s.price) : null)))));
  $('pick-all').hidden = false;

  /* ---------- The address bar: ?for=websites ---------- */
  function fromUrl() {
    const raw = new URLSearchParams(location.search).get('for');
    if (raw === null) return { id: '' };
    const id = raw.trim().toLowerCase().replace(/[\s_]+/g, '-').replace(/\/+$/, '');
    if (!id) return { id: '' };
    return id === ALL || byId(id) ? { id } : { id: '', unknown: true };
  }
  const setUrl = (id) => {
    if (id !== fromUrl().id || location.hash) history.pushState(null, '', id ? href(id) : location.pathname);
  };
  root.toggleAttribute('data-picked', !!byId(fromUrl().id)); // a /?for= link never draws the parts it hides

  /* ---------- Everything below the picker. Runs as soon as the whole page has been read ---------- */
  function theRest() {
  root.classList.add('ready'); // styles.css keeps the parts under the picker out of sight until now, so nothing is seen in the wrong place
  $('tabs-list').replaceChildren(
    el('li', {}, el('a', { class: 'tab-start', href: './', 'data-pick': '' }, el('span', { 'aria-hidden': 'true' }, '↑'), 'start')),
    ...[...sections, { id: ALL, button: data.everything.button }].map((s) => el('li', {}, el('a', { href: href(s.id), 'data-pick': s.id }, s.button))));
  $('tabs').hidden = false;

  /* ---------- Show one section (or everything) ---------- */
  function render(id) {
    const s = byId(id);
    const work = s ? data.work.filter((w) => w.in.includes(id)) : data.work;
    const view = s || data.everything;
    root.toggleAttribute('data-picked', !!s);

    $('view-title').textContent = view.heading;
    $('view-text').replaceChildren(...withPriceLink(view.text, s?.prices?.includes('plans') ? '#plans' : '#menu')); // the plans, or straight to the price list
    document.title = s ? `${s.button[0].toUpperCase()}${s.button.slice(1)} | Archived Studio` : baseTitle;

    // art, grouped by shape; groups with nothing in them don't appear
    const order = Object.keys(KINDS).sort((a, b) => (b === s?.showFirst) - (a === s?.showFirst));
    // the first picture of a picked section loads right away, the rest wait until they're near the screen
    const lead = order.map((kind) => work.find((w) => w.kind === kind)).find(Boolean) || work[0];
    const groups = order.map((kind) => {
      const items = work.filter((w) => w.kind === kind);
      if (!items.length) return null;
      const n = items.length;
      const own = s?.groupNames?.[kind];
      const grid = el('ul', { class: `grid grid-${kind}`, role: 'list' }, ...items.map((w) => pieceCard(w, s && w === lead)));
      if (kind === 'thumbnail') {
        // fill every row: halves first, then thirds
        const halves = n === 1 ? 1 : [0, 4, 2][n % 3];
        [...grid.children].forEach((li, i) => { li.classList.toggle('half', i < halves); li.classList.toggle('lead', i === 0 && n % 2 === 1); });
      }
      return el('div', { class: `group group-${kind}` },
        el('h3', { class: 'group-title' }, own || KINDS[kind].name),
        el('p', { class: 'group-note' }, own ? 'Made to be posted wide, on socials or in a game.' : KINDS[kind].note),
        grid);
    }).filter(Boolean);
    $('art').replaceChildren(...groups);
    $('art').classList.toggle('poster-first', s?.showFirst === 'poster' && !!groups[0]?.classList.contains('group-poster'));
    $('work').hidden = !groups.length;

    const sites = work.filter((w) => w.kind === 'website');
    const siteList = $('site-list');
    siteList.querySelectorAll('.site:not(.site-open)').forEach((n) => n.remove());
    siteList.prepend(...sites.map((w) => siteCard(w, s && w === lead)));
    siteList.classList.toggle('even', sites.filter((w) => !w.big).length % 2 === 0);
    siteList.hidden = !sites.length;
    $('sites-title').hidden = !sites.length || !groups.length; // only needed when it follows the art

    // prices: a section shows its own; one that names none gets the whole rate card
    const want = s ? (s.prices?.length ? s.prices : ['game', 'design', 'websites']) : ['plans', 'game', 'design', 'websites'];
    let cols = 0;
    document.querySelectorAll('[data-prices]').forEach((n) => {
      n.hidden = !want.includes(n.dataset.prices);
      if (n.classList.contains('menu-col') && !n.hidden) cols += 1;
    });
    $('services').hidden = !cols;
    $('menu').dataset.cols = $('services').dataset.cols = cols; // the card, and the folder behind it
    $('websites').hidden = !sites.length && !want.includes('plans');

    $('empty').hidden = groups.length + sites.length > 0;

    const current = s ? id : ALL;
    document.querySelectorAll('[data-pick]').forEach((a) => {
      if (a.dataset.pick === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    const tab = $('tabs-list').querySelector('[aria-current]');
    if (tab) $('tabs-list').scrollLeft = tab.offsetLeft - ($('tabs-list').clientWidth - tab.offsetWidth) / 2;
  }

  // main.js answers these events with smooth scrolling; without it the browser just jumps
  function goTo(target, instant) {
    const handled = !dispatchEvent(new CustomEvent('section:go', { cancelable: true, detail: { target, instant } }));
    if (!handled) (target ? target.scrollIntoView() : scrollTo(0, 0));
  }

  const show = orSaySo((id, instant) => {
    render(id);
    dispatchEvent(new Event('section:change'));
    if (id) { goTo($('view'), instant); $('view').focus({ preventScroll: true }); }
    else { goTo(null, instant); $('pick').focus({ preventScroll: true }); }
  });

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a');
    if (!a) return;
    if (a.hasAttribute('data-pick')) {
      e.preventDefault();
      $('pick-note').hidden = true;
      setUrl(a.dataset.pick);
      show(a.dataset.pick);
      return;
    }
    // a link to a part this section hides (like "rates"): bring everything back first, then let it scroll
    const target = a.getAttribute('href')?.startsWith('#') && a.hash.length > 1 && $(a.hash.slice(1));
    if (target && root.hasAttribute('data-picked') && !target.getClientRects().length) {
      setUrl(ALL);
      render(ALL);
      dispatchEvent(new Event('section:change'));
    }
  }, true);

  addEventListener('popstate', () => { $('pick-note').hidden = true; show(fromUrl().id, true); });

  /* ---------- First load ---------- */
  const first = fromUrl();
  render(first.id);
  if (first.unknown) {
    $('pick-note').hidden = false;
    history.replaceState(null, '', location.pathname);
    goTo(null, true);
  } else if (first.id && performance.getEntriesByType('navigation')[0]?.type !== 'reload') {
    // a refresh keeps the visitor's place; a fresh link opens at the section
    let last = -1;
    const land = () => { if (last < 0 || Math.abs(scrollY - last) < 2) { goTo($('view'), true); last = scrollY; } };
    land();
    document.fonts?.ready.then(() => requestAnimationFrame(land)); // fonts can nudge the layout above it
    addEventListener('load', land, { once: true });
  }
  } // end of theRest

  if (document.readyState === 'loading') document.addEventListener('readystatechange', orSaySo(theRest), { once: true });
  else theRest();
  } // end of build
})();
