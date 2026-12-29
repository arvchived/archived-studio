/* The form. Messages are delivered by FormSubmit (formsubmit.co) to this address.
   A new address gets one confirmation email with its first message. Click the link in it once. */
(() => {
  const CONTACT_EMAIL = 'archivedstudio.mke@gmail.com', SITE_URL = 'https://archived-studio.vercel.app';
  const id = (x) => document.getElementById(x);
  const form = id('form'), send = id('f-send'), status = id('f-status'), READY = status.textContent;
  const say = (state, ...text) => { status.replaceChildren(...text); if (state) status.dataset.state = state; else delete status.dataset.state; };

  // the plan links pick the matching line in the form
  document.querySelectorAll('[data-topic]').forEach((a) => a.addEventListener('click', () => { id('f-topic').value = a.dataset.topic; check(id('f-topic'), true); }));

  // email or phone: only the box that's needed shows
  const reach = () => {
    const phone = form.reach.value === 'phone';
    id('by-phone').hidden = !phone; id('by-email').hidden = phone;
    id('f-phone').required = phone; id('f-email').required = !phone;
  };
  form.querySelectorAll('[name=reach]').forEach((r) => r.addEventListener('change', reach));
  addEventListener('pageshow', reach); // the browser may have kept the answers from before
  reach();

  /* ---------- What can be wrong, in a few words. They go on the label's own line, so nothing moves. '' means it's fine ---------- */
  const digits = (f) => f.value.replace(/\D/g, '').length;
  const problem = {
    name: (f) => (f.value.trim() ? '' : 'Add your name'),
    email: (f) => (!f.value.trim() ? 'Add your email' : f.checkValidity() && /@.+\..{2,}$/.test(f.value.trim()) ? '' : 'That looks unfinished'),
    phone: (f) => (!f.value.trim() ? 'Add your number' : digits(f) >= 10 && digits(f) <= 15 ? '' : 'Use 10 digits'),
    topic: (f) => (f.value ? '' : 'Pick one'),
    message: (f) => (f.value.trim() ? '' : 'Tell me a little'),
  };
  const full = (f) => (f.name === 'message' && f.value.length >= f.maxLength - 1 ? '3,000 letters is the limit' : ''); // an emoji counts as two, so it can stop one short
  function check(f, onlyClear = false) { // true when the answer is fine
    const wrong = problem[f.name](f), note = id(`e-${f.name}`), marked = f.getAttribute('aria-invalid') === 'true';
    if (wrong && onlyClear && !marked) { note.hidden = true; return false; } // don't complain while someone is still typing
    note.textContent = wrong || full(f);
    note.hidden = !note.textContent;
    if (wrong) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid');
    return !wrong;
  }
  form.addEventListener('input', (e) => {
    if (!problem[e.target.name]) return;
    check(e.target, true);
    if (status.dataset.state === 'fix' && !form.querySelector('[aria-invalid=true]')) say('', READY);
  });

  /* ---------- If sending fails, a link carries the words into the visitor's own email ----------
     Very long email links don't open, so a long message is cut short there and says so. */
  const LINK_LETTERS = 1500, LINK_ROOM = 3000;
  function emailInstead(data, byPhone) {
    const safe = (text) => encodeURIComponent((text.toWellFormed?.() ?? text).replace(/\r?\n/g, '\r\n'));
    const letters = [...data.message]; // whole letters, so an emoji is never cut in half
    const link = (n) => `mailto:${CONTACT_EMAIL}?subject=${safe(`${data.topic} request from ${data.name}`)}&body=${safe([
      byPhone && `You can text me at ${data.phone}`,
      letters.slice(0, n).join('').trimEnd(),
      n < letters.length && '(message cut short, please paste the rest)',
    ].filter(Boolean).join('\n\n'))}`;
    let n = Math.min(letters.length, LINK_LETTERS);
    while (n > 100 && link(n).length > LINK_ROOM) n -= 100;
    return link(n);
  }

  // "3D website request", "logo request", and just "request" for something else
  const asked = (topic) => (topic === 'Something else' ? 'request' : `${topic.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()).replace(/s$/, '')} request`);

  let sending = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return; // pressed twice: once is enough
    const wrong = [...form.querySelectorAll('input[required], select[required], textarea[required]')].filter((f) => !check(f));
    if (wrong.length) {
      say('fix', wrong.length === 1 ? 'One thing to fix above.' : `${wrong.length} things to fix above.`);
      wrong[0].focus();
      return;
    }
    if (form._honey.value) return; // only robots fill that box
    const data = Object.fromEntries(new FormData(form));
    delete data._honey;
    const byPhone = data.reach === 'phone';
    if (byPhone) delete data.email; else delete data.phone;
    data.reach = byPhone ? 'Phone / text' : 'Email';
    sending = true;
    send.setAttribute('aria-disabled', 'true'); // not "disabled": that would throw keyboard users back to the top of the page
    send.textContent = 'Sending…';
    say('');
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
        method: 'POST',
        signal: AbortSignal.timeout?.(20000), // no answer in 20 seconds counts as not sent
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          ...data,
          _subject: `New ${data.topic} request from ${data.name} (reply by ${byPhone ? 'text' : 'email'})`,
          _template: 'table',
          _captcha: 'false',
          // automatic confirmation email (only possible when they gave an email)
          ...(byPhone ? {} : {
            _replyto: data.email,
            _autoresponse: `Hey, thanks for reaching out to Archived Studio! Your ${asked(data.topic)} came through and I'll reply within a day with a quote and next steps. You can check the rate card anytime at ${SITE_URL}/#prices. Talk soon, Archived Studio`,
          }),
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || out.success === 'false' || out.success === false) throw new Error(out.message || 'send failed');
      thanks(data);
      form.reset();
      say('', READY);
    } catch {
      // nothing typed is lost: it stays in the form, and the email link carries it along
      const a = document.createElement('a');
      a.href = emailInstead(data, byPhone);
      a.textContent = 'email it to me';
      say('error', "That didn't send. Try again, or ", a, '.');
    } finally {
      sending = false;
      send.removeAttribute('aria-disabled');
      send.textContent = 'Send it';
    }
  });

  function thanks(data) { // takes the form's place in the light
    const make = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
    const first = data.name.trim().split(/\s+/)[0], box = document.createElement('div');
    box.className = 'sent'; box.tabIndex = -1;
    const again = make('button', 'Send another'); again.type = 'button'; again.className = 'btn dark';
    again.addEventListener('click', () => { box.remove(); form.classList.remove('done'); reach(); id('f-name').focus(); });
    const p = make('p', `Your ${asked(data.topic)} is in. `), number = make('span', data.phone);
    if (data.phone) p.append("I'll text you at ", number, ' with a quote and next steps within a day.');
    else p.append(`A confirmation is on its way to ${data.email}, and I'll reply with a quote and next steps within a day.`);
    box.append(make('h3', first.length > 14 ? 'Got it.' : `Got it, ${first}.`), p, again);
    form.classList.add('done'); form.append(box);
    box.focus({ preventScroll: true }); box.scrollIntoView({ block: 'center' });
  }

  send.disabled = false;
})();
