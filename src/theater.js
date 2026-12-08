'use strict';
// Songyudang page: bookings (first come or chosen seats, free or paid by transfer), booking look-up and cancellation,
// the hire calendar and hire enquiry.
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
  const won = n => fill(text.won, { n: Number(n || 0).toLocaleString(ko ? 'ko-KR' : 'en-US') });
  const terms = show => [show.price ? fill(text.price, { n: won(show.price) }) : text.free, show.mode === '지정석' ? text.chosen : text.first, fill(text.perMax, { n: show.perMax })].join(' · ');
  const seatOrder = (a, b) => a.charCodeAt(0) - b.charCodeAt(0) || Number(a.slice(1)) - Number(b.slice(1));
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
    body.append(seats, el('p', 'stage-free', terms(show)));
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
  const result = form.querySelector('[data-book-result]'), send = form.querySelector('[data-book-send]');
  const map = form.querySelector('[data-book-map]'), seatGrid = form.querySelector('[data-map]'), total = form.querySelector('[data-book-total]');
  const countField = form.querySelector('[data-book-count]'), payerField = form.querySelector('[data-book-payer]');
  let current = null, requestId = '', picked = new Set();
  const most = show => Math.max(1, Math.min(show.perMax, show.left));
  const chosen = () => current?.mode === '지정석';
  // The seat plan: row letters at both ends, an aisle after the seat numbers the group gave, seats kept off sale left out.
  function drawMap() {
    const { rows, cols, aisles, blocked } = current.layout, off = new Set(blocked), taken = new Set(current.taken || []);
    for (const seat of [...picked]) if (taken.has(seat) || off.has(seat)) picked.delete(seat);
    seatGrid.style.setProperty('--cols', cols + aisles.length);
    const cells = [];
    for (let r = 0; r < rows; r++) {
      const letter = String.fromCharCode(65 + r);
      cells.push(el('span', 'stage-row', letter));
      for (let c = 1; c <= cols; c++) {
        const name = letter + c;
        if (off.has(name)) cells.push(el('span', 'stage-seat is-off'));
        else {
          const seat = el('button', 'stage-seat' + (taken.has(name) ? ' is-taken' : ''), String(c));
          seat.type = 'button'; seat.dataset.seat = name;
          seat.disabled = taken.has(name);
          seat.setAttribute('aria-label', fill(taken.has(name) ? text.seatTaken : text.seatLabel, { r: letter, n: c }));
          seat.setAttribute('aria-pressed', String(picked.has(name)));
          cells.push(seat);
        }
        if (aisles.includes(c)) cells.push(el('span', 'stage-aisle'));
      }
      cells.push(el('span', 'stage-row', letter));
    }
    seatGrid.replaceChildren(...cells);
    sum();
  }
  function sum(message) {
    const n = chosen() ? picked.size : Number(form.elements.count.value || 1);
    const parts = [chosen() ? (picked.size ? fill(text.picked, { s: [...picked].sort(seatOrder).join(', ') }) : text.pickNone) : fill(text.count, { n })];
    if (current?.price && n) parts.push(fill(text.total, { n: won(current.price * n) }));
    total.textContent = message || parts.join(' · ');
    total.classList.toggle('is-warning', !!message);
  }
  seatGrid.addEventListener('click', event => {
    const seat = event.target.closest('button[data-seat]');
    if (!seat || seat.disabled || !current) return;
    const name = seat.dataset.seat;
    if (picked.has(name)) picked.delete(name);
    else if (picked.size >= most(current)) { sum(fill(text.pickMax, { n: most(current) })); return; }
    else picked.add(name);
    seat.setAttribute('aria-pressed', String(picked.has(name)));
    sum();
  });
  form.elements.count.addEventListener('change', () => sum());
  function openBooking(show) {
    current = show; requestId = crypto.randomUUID(); picked = new Set();
    form.reset(); result.textContent = ''; send.hidden = false; send.disabled = false;
    form.querySelector('[data-book-when]').textContent = when(show.date, show.time) + ' · ' + show.place;
    form.querySelector('[data-book-title]').textContent = ko ? show.title : show.titleEn || show.title;
    form.querySelector('[data-book-left]').textContent = fill(text.left, { n: show.left }) + ' · ' + terms(show);
    const count = form.elements.count;
    count.replaceChildren(...Array.from({ length: most(show) }, (_, i) => new Option(fill(text.count, { n: i + 1 }), String(i + 1))));
    countField.hidden = chosen(); count.required = !chosen();
    payerField.hidden = !show.price;
    send.textContent = show.price ? text.bookPaid : text.bookFree;
    map.hidden = !chosen();
    if (chosen()) { form.querySelector('[data-map-help]').textContent = fill(text.pick, { n: most(show) }); drawMap(); } else sum();
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
    form.elements.name.focus();
    // The list may be a few minutes old; seats others have booked since are marked as soon as the fresh list arrives.
    if (chosen()) loadShows().then(() => {
      const fresh = shows.find(s => s.id === show.id);
      if (current?.id === show.id && fresh?.layout) { current = fresh; drawMap(); }
    });
  }
  function payment(b) {
    const box = el('div', 'stage-pay'), list = el('dl');
    const row = (label, value, extra) => { const d = el('div'); d.append(el('dt', null, label)); const dd = el('dd', null, value); if (extra) dd.append(extra); d.append(dd); list.append(d); };
    row(text.payAmount, won(b.amount));
    const copy = el('button', 'stage-copy', text.copy); copy.type = 'button';
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.pay.account); copy.textContent = text.copied; } catch { copy.hidden = true; } });
    row(text.payAccount, b.pay.bank + ' ' + b.pay.account + ' ', copy);
    row(text.payHolder, b.pay.holder);
    row(text.payDue, fill(text.payDueAt, { d: b.pay.due.replaceAll('-', '.') }));
    if (b.pay.payer) row(text.payPayer, b.pay.payer);
    box.append(el('strong', null, text.payHead), list, el('p', null, text.payNote));
    return box;
  }
  const seatLine = b => (b.seats.length ? b.seats.join(', ') + ' · ' : '') + fill(text.count, { n: b.count }) + (b.amount ? ' · ' + won(b.amount) : '');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!current || send.disabled || !form.reportValidity()) return;
    if (chosen() && !picked.size) { sum(text.pickNone); return; }
    const values = Object.fromEntries(new FormData(form));
    send.disabled = true; result.textContent = text.sending;
    try {
      const body = { action: 'stage-book', show: current.id, name: values.name, email: values.email.trim(), phone: values.phone || '', payer: values.payer || '',
        consent: text.consent, requestId, website: values.website || '' };
      if (chosen()) body.seats = [...picked].sort(seatOrder); else body.count = values.count;
      const data = await post(body);
      if (data.ok) {
        const b = data.booking, lines = [el('strong', null, fill(b.pay ? text.donePaid : text.doneFree, { r: b.receipt })), el('p', null, seatLine(b))];
        if (b.pay) lines.push(payment(b));
        lines.push(el('p', null, text.keep));
        if (data.mailed === true) lines.push(el('p', null, fill(text.mailed, { e: b.email })));
        if (data.mailed === false) lines.push(el('p', 'stage-warn', text.notMailed));
        result.replaceChildren(...lines);
        send.hidden = true; map.hidden = true; loadShows();
      } else if (data.code === 'SEAT_TAKEN') {
        current.taken = [...new Set([...(current.taken || []), ...(data.taken || []), ...(data.seats || [])])];
        drawMap();
        result.textContent = fill(text.taken, { s: (data.seats || []).join(', ') });
        loadShows();
      } else {
        const messages = { STAGE_SHORT: fill(text.short, { n: data.left }), STAGE_FULL: text.soldOut, STAGE_CLOSED: text.shut, STAGE_LIMIT: text.limit, RATE_LIMIT: text.busy, BUSY: text.busy };
        result.textContent = messages[data.code] || text.error;
        if (['STAGE_SHORT', 'STAGE_FULL', 'STAGE_CLOSED'].includes(data.code)) { requestId = crypto.randomUUID(); loadShows(); }
      }
    } catch { result.textContent = text.error; }
    finally { send.disabled = false; result.focus(); }
  });
  dialog.addEventListener('close', () => { if (!dialog.open) current = null; });

  /* Look-up and cancellation */
  const lookup = document.getElementById('stage-lookup-form'), lookupResult = lookup.querySelector('[data-lookup-result]');
  lookup.hidden = false;
  const prefill = new URLSearchParams(location.search).get('receipt');
  if (prefill && /^SY[A-Z0-9]{8}$/i.test(prefill)) lookup.elements.receipt.value = prefill.toUpperCase();
  lookup.addEventListener('submit', async event => {
    event.preventDefault();
    if (!lookup.reportValidity()) return;
    const values = Object.fromEntries(new FormData(lookup)), email = values.email.trim();
    lookupResult.textContent = '…';
    try {
      const data = await post({ action: 'stage-lookup', receipt: values.receipt.trim(), email });
      if (!data.ok) { lookupResult.textContent = data.code === 'RATE_LIMIT' ? text.lookupBusy : data.code === 'STAGE_NOT_FOUND' || data.code === 'INVALID' ? text.lookupNone : text.error; return; }
      const b = data.booking, box = el('div', 'stage-ticket');
      const state = { '예매': text.booked, '입금 대기': text.waiting }[b.status] || text.cancelled;
      box.append(el('p', 'stage-when', when(b.date, b.time) + ' · ' + b.place), el('strong', null, ko ? b.title : b.titleEn || b.title),
        el('p', null, b.receipt + ' · ' + seatLine(b) + ' · ' + state));
      if (b.pay) box.append(payment(b));
      if (b.cancellable) {
        const cancel = el('button', 'button outline', text.cancel); cancel.type = 'button';
        cancel.addEventListener('click', async () => {
          if (!confirm(b.amount ? text.cancelPaid : text.cancelAsk)) return;
          cancel.disabled = true;
          try {
            const done = await post({ action: 'stage-cancel', receipt: b.receipt, email });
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
