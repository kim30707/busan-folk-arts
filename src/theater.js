'use strict';
// Songyudang page: free first-come bookings, booking look-up and cancellation, the hire calendar and hire enquiry.
(() => {
  const page = document.querySelector('[data-stage-page]');
  if (!page) return;
  const api = document.querySelector('meta[name="association-api"]').content;
  const ko = document.documentElement.lang === 'ko';
  const text = JSON.parse(document.getElementById('stage-text').textContent);
  const fill = (s, values) => s.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '');
  const el = (tag, cls, content) => { const n = document.createElement(tag); if (cls) n.className = cls; if (content != null) n.textContent = content; return n; };
  const todayKst = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const weekday = new Intl.DateTimeFormat(text.locale, { weekday: 'short', timeZone: 'UTC' });
  const when = (date, time) => date.replaceAll('-', '.') + ' (' + weekday.format(new Date(date + 'T00:00:00Z')) + ') ' + (time || '');
  async function post(data) {
    const response = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(data),
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(35000) });
    if (!response.ok) throw Error('UNAVAILABLE');
    return response.json();
  }

  /* Posters are kept by the office server and arrive as base64; each is asked for once. */
  const posters = new Map();
  function poster(id) {
    if (!posters.has(id)) posters.set(id, (async () => {
      const url = new URL(api); url.searchParams.set('view', 'poster'); url.searchParams.set('id', id);
      const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(30000) });
      const data = await r.json();
      if (!data.ok || !/^image\/jpeg$/.test(data.poster?.type) || !/^[A-Za-z0-9+/]+={0,2}$/.test(data.poster.data)) throw Error('poster');
      return data.poster;
    })().catch(() => null));
    return posters.get(id);
  }
  const lazy = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) { lazy.unobserve(entry.target); paint(entry.target); }
  }, { rootMargin: '300px' }) : null;
  async function paint(figure) {
    const found = await poster(figure.dataset.poster);
    if (!found) return;
    const img = el('img'); img.alt = figure.dataset.alt; img.width = found.width; img.height = found.height; img.decoding = 'async';
    img.src = 'data:image/jpeg;base64,' + found.data;
    figure.replaceChildren(img); figure.classList.add('has-poster');
  }

  /* Show list */
  const list = page.querySelector('[data-stage-shows]');
  let shows = [], jumped = false;
  function card(show) {
    const item = el('article', 'stage-card'); item.id = 'show-' + show.id;
    const title = ko ? show.title : show.titleEn || show.title;
    const figure = el('figure', 'stage-poster');
    figure.append(el('span', 'stage-poster-name', title));
    if (show.poster) { figure.dataset.poster = show.poster; figure.dataset.alt = title + (ko ? ' 포스터' : ' poster'); lazy ? lazy.observe(figure) : paint(figure); }
    const body = el('div', 'stage-card-body');
    body.append(el('p', 'stage-when', when(show.date, show.time)));
    const h = el('h3', null, title); if (!ko && !show.titleEn) h.lang = 'ko'; body.append(h);
    body.append(el('p', 'stage-group', [show.group, show.place].filter(Boolean).join(' · ')));
    const seats = el('div', 'stage-seats');
    const bar = el('span', 'stage-bar'); bar.setAttribute('aria-hidden', 'true');
    const fillBar = el('i'); fillBar.style.setProperty('--fill', show.seats ? (show.seats - show.left) / show.seats : 1); bar.append(fillBar);
    const state = show.closed ? text.closed : show.left < 1 ? text.full : fill(text.left, { n: show.left });
    seats.append(bar, el('b', null, state), el('small', null, '/ ' + fill(text.seats, { n: show.seats })));
    body.append(seats, el('p', 'stage-free', text.free + ' · ' + fill(text.perMax, { n: show.perMax })));
    if (show.about || show.guide) {
      const more = el('details', 'stage-more'); more.append(el('summary', null, text.more));
      for (const line of [show.about, show.guide]) if (line) { const p = el('p', null, line); if (!ko) p.lang = 'ko'; more.append(p); }
      body.append(more);
    }
    const action = el('button', 'button ' + (show.open ? 'vermilion' : 'outline'), show.open ? text.book : state);
    action.type = 'button'; action.disabled = !show.open;
    action.addEventListener('click', () => openBooking(show));
    body.append(action);
    item.append(figure, body);
    return item;
  }
  async function loadShows() {
    try {
      const url = new URL(api); url.searchParams.set('view', 'stage');
      const r = await fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(25000) });
      const data = await r.json();
      if (!data.ok || !Array.isArray(data.shows)) throw Error();
      shows = data.shows;
      list.replaceChildren(...(shows.length ? shows.map(card) : [el('p', 'stage-empty', text.none)]));
      const wanted = !jumped && location.hash.startsWith('#show-') && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (wanted) { jumped = true; wanted.classList.add('is-target'); wanted.scrollIntoView({ block: 'start' }); }
    } catch { list.replaceChildren(el('p', 'stage-empty', text.failed)); }
    finally { list.setAttribute('aria-busy', 'false'); }
  }

  /* Booking dialog */
  const dialog = document.getElementById('stage-dialog'), form = document.getElementById('stage-book-form');
  const result = form.querySelector('[data-book-result]'), send = form.querySelector('[type=submit]');
  let current = null, requestId = '';
  function openBooking(show) {
    current = show; requestId = crypto.randomUUID();
    form.reset(); result.textContent = ''; send.hidden = false; send.disabled = false;
    form.querySelector('[data-book-when]').textContent = when(show.date, show.time) + ' · ' + show.place;
    form.querySelector('[data-book-title]').textContent = ko ? show.title : show.titleEn || show.title;
    form.querySelector('[data-book-left]').textContent = fill(text.left, { n: show.left }) + ' · ' + fill(text.perMax, { n: show.perMax });
    const count = form.elements.count, most = Math.max(1, Math.min(show.perMax, show.left));
    count.replaceChildren(...Array.from({ length: most }, (_, i) => new Option(fill(text.seats, { n: i + 1 }).replace(/^(\d+)$/, '$1'), String(i + 1))));
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
    form.elements.name.focus();
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!current || send.disabled || !form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    send.disabled = true; result.textContent = text.sending;
    try {
      const data = await post({ action: 'stage-book', show: current.id, name: values.name, phone: values.phone, count: values.count,
        consent: '2026-12-09', requestId, website: values.website || '' });
      if (data.ok) {
        result.replaceChildren(el('strong', null, fill(text.done, { r: data.receipt, n: data.count })), el('p', null, text.keep));
        send.hidden = true; loadShows();
      } else {
        const messages = { STAGE_SHORT: fill(text.short, { n: data.left }), STAGE_FULL: text.soldOut, STAGE_CLOSED: text.shut, STAGE_LIMIT: text.limit, RATE_LIMIT: text.busy, BUSY: text.busy };
        result.textContent = messages[data.code] || text.error;
        if (['STAGE_SHORT', 'STAGE_FULL', 'STAGE_CLOSED'].includes(data.code)) { requestId = crypto.randomUUID(); loadShows(); }
      }
    } catch { result.textContent = text.error; }
    finally { send.disabled = false; result.focus(); }
  });
  dialog.addEventListener('close', () => { current = null; });

  /* Look-up and cancellation */
  const lookup = document.getElementById('stage-lookup-form'), lookupResult = lookup.querySelector('[data-lookup-result]');
  lookup.hidden = false;
  const prefill = new URLSearchParams(location.search).get('receipt');
  if (prefill && /^SY[A-Z0-9]{8}$/i.test(prefill)) lookup.elements.receipt.value = prefill.toUpperCase();
  lookup.addEventListener('submit', async event => {
    event.preventDefault();
    if (!lookup.reportValidity()) return;
    const values = Object.fromEntries(new FormData(lookup));
    lookupResult.textContent = '…';
    try {
      const data = await post({ action: 'stage-lookup', receipt: values.receipt.trim(), phone: values.phone });
      if (!data.ok) { lookupResult.textContent = data.code === 'RATE_LIMIT' ? text.lookupBusy : data.code === 'STAGE_NOT_FOUND' || data.code === 'INVALID' ? text.lookupNone : text.error; return; }
      const b = data.booking, box = el('div', 'stage-ticket');
      box.append(el('p', 'stage-when', when(b.date, b.time) + ' · ' + b.place), el('strong', null, ko ? b.title : b.titleEn || b.title),
        el('p', null, b.receipt + ' · ' + fill(text.seats, { n: b.count }) + ' · ' + (b.status === '예매' ? text.booked : text.cancelled)));
      if (b.cancellable) {
        const cancel = el('button', 'button outline', text.cancel); cancel.type = 'button';
        cancel.addEventListener('click', async () => {
          if (!confirm(text.cancelAsk)) return;
          cancel.disabled = true;
          try {
            const done = await post({ action: 'stage-cancel', receipt: b.receipt, phone: values.phone });
            lookupResult.textContent = done.ok ? text.cancelDone : text.error;
            if (done.ok) loadShows();
          } catch { lookupResult.textContent = text.error; cancel.disabled = false; }
        });
        box.append(cancel);
      }
      lookupResult.replaceChildren(box);
    } catch { lookupResult.textContent = text.error; }
    finally { lookupResult.focus(); }
  });

  /* Hire calendar: days with an event on the arts centre's own schedule, and the first Monday of each month. */
  const venue = JSON.parse(document.getElementById('stage-venue').textContent);
  const grid = page.querySelector('[data-cal-grid]'), title = page.querySelector('[data-cal-title]'), note = page.querySelector('[data-cal-note]');
  const hire = document.getElementById('stage-hire-form');
  let month = todayKst().slice(0, 7);
  const busy = day => venue.ranges.some(([a, b]) => day >= a && day <= b);
  const firstMonday = day => { const d = new Date(day + 'T00:00:00Z'); return d.getUTCDay() === 1 && d.getUTCDate() <= 7; };
  function drawMonth() {
    const [y, m] = month.split('-').map(Number), first = new Date(Date.UTC(y, m - 1, 1)), days = new Date(Date.UTC(y, m, 0)).getUTCDate(), today = todayKst();
    title.textContent = fill(text.month, { y, m });
    const cells = [];
    for (let i = 0; i < first.getUTCDay(); i++) cells.push(el('span', 'stage-day is-blank'));
    for (let d = 1; d <= days; d++) {
      const day = `${month}-${String(d).padStart(2, '0')}`;
      const state = day < today ? 'past' : firstMonday(day) ? 'check' : busy(day) ? 'busy' : 'open';
      const cell = el('button', 'stage-day is-' + state); cell.type = 'button'; cell.dataset.day = day;
      cell.append(el('span', null, String(d)), el('small', null, { past: '', check: text.check, busy: text.busyDay, open: '' }[state]));
      cell.setAttribute('aria-label', day + ' · ' + { past: text.past, check: text.check, busy: text.busyDay, open: text.open }[state]);
      cell.disabled = state !== 'open';
      cells.push(cell);
    }
    grid.replaceChildren(...cells);
    // From this month to a year ahead.
    const now = todayKst().slice(0, 7);
    page.querySelectorAll('[data-cal-step]').forEach(b => {
      b.disabled = Number(b.dataset.calStep) < 0 ? month <= now : month >= addMonths(now, 12);
    });
    note.textContent = fill(text.stale, { d: venue.checked });
  }
  function addMonths(ym, n) { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); }
  page.querySelectorAll('[data-cal-step]').forEach(b => b.addEventListener('click', () => { month = addMonths(month, Number(b.dataset.calStep)); drawMonth(); }));
  grid.addEventListener('click', event => {
    const cell = event.target.closest('button[data-day]');
    if (!cell || cell.disabled) return;
    hire.elements.date.value = cell.dataset.day;
    grid.querySelectorAll('[aria-pressed]').forEach(b => b.removeAttribute('aria-pressed'));
    cell.setAttribute('aria-pressed', 'true');
    document.getElementById('hire-form').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  drawMonth();

  /* Hire enquiry: the same private enquiry desk as performance bookings, marked as a theatre hire. */
  const hireResult = hire.querySelector('[data-hire-result]'), hireSend = hire.querySelector('[type=submit]');
  let hireId = crypto.randomUUID();
  hire.hidden = false;
  hire.addEventListener('submit', async event => {
    event.preventDefault();
    if (hireSend.disabled || !hire.reportValidity()) return;
    const values = Object.fromEntries(new FormData(hire));
    hireSend.disabled = true; hireResult.textContent = text.sending;
    try {
      const data = await post({ action: 'inquiry', program: 'rental', organization: values.organization, date: values.date, place: values.place,
        attendees: values.attendees, reply: values.reply, details: values.details, consent: '2026-12-06', requestId: hireId, website: values.website || '' });
      if (!data.ok || !/^DA-[A-F0-9-]+$/.test(data.receipt || '')) throw Error(data.code || '');
      hireResult.textContent = fill(text.hireSent, { r: data.receipt });
      hire.reset(); hireId = crypto.randomUUID();
    } catch { hireResult.textContent = text.hireError; }
    finally { hireSend.disabled = false; hireResult.focus(); }
  });

  loadShows();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !dialog.open) loadShows(); });
})();
