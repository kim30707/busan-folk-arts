'use strict';
// Songyudang pages: the show list (theater.html), each show's page (show-<id>.html, or show.html?id= for shows newer
// than the last build) with sessions, seat plan and booking, booking look-up and cancellation, and the hire calendar
// and enquiry (rental.html). Cards and show pages are drawn by ShowRender (show-render.js), as the build drew them.
(() => {
  const page = document.querySelector('[data-stage-page]');
  if (!page) return;
  const api = document.querySelector('meta[name="association-api"]').content;
  const ko = document.documentElement.lang === 'ko';
  const text = JSON.parse(document.getElementById('stage-text').textContent);
  const built = JSON.parse(document.getElementById('stage-built')?.textContent || 'null') || { today: '', ids: [], files: {} };
  const R = window.ShowRender;
  const fill = (s, values) => s.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '');
  const el = (tag, cls, content) => { const n = document.createElement(tag); if (cls) n.className = cls; if (content != null) n.textContent = content; return n; };
  const todayKst = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const weekday = new Intl.DateTimeFormat(text.locale, { weekday: 'short', timeZone: 'UTC' });
  const when = (date, time) => date.replaceAll('-', '.') + ' (' + weekday.format(new Date(date + 'T00:00:00Z')) + ') ' + (time || '');
  const won = n => fill(text.won, { n: Number(n || 0).toLocaleString(ko ? 'ko-KR' : 'en-US') });
  const seatOrder = (a, b) => a.charCodeAt(0) - b.charCodeAt(0) || Number(a.slice(1)) - Number(b.slice(1));
  const validId = id => /^S[A-F0-9]{12}$/.test(id || '');
  const showHref = id => ko && built.ids.includes(id) ? 'show-' + id + '.html' : 'show.html?id=' + id;
  const options = today => ({ en: !ko, today, files: built.files || {}, href: show => showHref(show.id),
    home: 'index.html', list: 'theater.html', visit: 'visit.html', lookup: 'theater.html#lookup' });
  async function post(data) {
    const response = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(data),
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(35000) });
    if (!response.ok) throw Error('UNAVAILABLE');
    return response.json();
  }
  async function read(params) {
    const url = new URL(api);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    const r = await fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(25000) });
    return r.json();
  }

  /* Pictures the build did not save are kept by the office server and arrive as base64; each is asked for once. */
  const posters = new Map();
  function poster(id) {
    if (!posters.has(id)) posters.set(id, read({ view: 'poster', id }).then(data => {
      if (!data.ok || !/^image\/jpeg$/.test(data.poster?.type) || !/^[A-Za-z0-9+/]+={0,2}$/.test(data.poster.data)) throw Error('poster');
      return data.poster;
    }).catch(() => null));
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
    figure.prepend(img); figure.classList.add('has-poster');
  }
  const paintAll = root => root.querySelectorAll('[data-poster]').forEach(f => lazy ? lazy.observe(f) : paint(f));
  const seatLine = b => (b.seats.length ? b.seats.join(', ') + ' · ' : '') + fill(text.count, { n: b.count }) + (b.amount ? ' · ' + won(b.amount) : '');
  // Where and by when to pay, after a paid booking and in the look-up.
  function payment(b) {
    const box = el('div', 'stage-pay'), dl = el('dl');
    const row = (label, value, extra) => { const d = el('div'); d.append(el('dt', null, label)); const dd = el('dd', null, value); if (extra) dd.append(extra); d.append(dd); dl.append(d); };
    row(text.payAmount, won(b.amount));
    const copy = el('button', 'stage-copy', text.copy); copy.type = 'button';
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.pay.account); copy.textContent = text.copied; } catch { copy.hidden = true; } });
    row(text.payAccount, b.pay.bank + ' ' + b.pay.account + ' ', copy);
    row(text.payHolder, b.pay.holder);
    row(text.payDue, fill(text.payDueAt, { d: b.pay.due.replaceAll('-', '.') }));
    if (b.pay.payer) row(text.payPayer, b.pay.payer);
    box.append(el('strong', null, text.payHead), dl, el('p', null, text.payNote));
    return box;
  }

  /* Tickets page: poster cards with filters, then look-up and cancel. Old links to the hire part go to the hire page,
     and old links to a show card go to the show's page. */
  const list = page.querySelector('[data-stage-shows]');
  if (list && /^#(rental|hire-form)$/.test(location.hash)) { location.replace('rental.html' + location.hash); return; }
  if (list && /^#show-S[A-F0-9]{12}$/.test(location.hash)) { location.replace(showHref(location.hash.slice(6))); return; }
  if (list) {
    let shows = null, today = built.today || todayKst(), filter = 'all';
    const filters = page.querySelector('[data-show-filters]');
    const match = show => filter === 'all' || filter === 'open' && show.open || filter === 'soon' && show.soon || filter === 'free' && !show.price || filter === 'genre:' + show.genre;
    function drawFilters() {
      const genres = [...new Set(shows.map(s => s.genre).filter(Boolean))];
      const choices = [['all', text.filterAll], ['open', text.filterOpen], ['soon', text.filterSoon], ['free', text.filterFree], ...genres.map(g => ['genre:' + g, g])]
        .filter(([key]) => key === 'all' || shows.some(s => filter === key || (key === 'open' ? s.open : key === 'soon' ? s.soon : key === 'free' ? !s.price : 'genre:' + s.genre === key)));
      filters.replaceChildren(...choices.map(([key, label]) => {
        const b = el('button', 'show-filter', label); b.type = 'button'; b.dataset.filter = key; b.setAttribute('aria-pressed', String(filter === key));
        if (!ko && key.startsWith('genre:')) b.lang = 'ko';
        return b;
      }));
      filters.hidden = shows.length < 2;
    }
    filters.addEventListener('click', event => {
      const b = event.target.closest('button[data-filter]'); if (!b) return;
      filter = b.dataset.filter; drawFilters(); draw();
    });
    function draw() {
      const shown = shows.filter(match);
      list.innerHTML = shown.length ? shown.map(show => R.card(show, text, options(today))).join('')
        : '<p class="stage-empty">' + R.esc(shows.length ? text.noneFiltered : text.none) + '</p>';
      paintAll(list);
    }
    async function loadShows() {
      try {
        const data = await read({ view: 'stage' });
        if (!data.ok || !Array.isArray(data.shows)) throw Error();
        shows = data.shows; today = data.today || today;
        if (!shows.some(s => match(s))) filter = 'all';
        drawFilters(); draw();
      } catch { if (!list.querySelector('.show-card')) list.replaceChildren(el('p', 'stage-empty', text.failed)); }
      finally { list.setAttribute('aria-busy', 'false'); }
    }
    paintAll(list);
    loadShows();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) loadShows(); });
  }

  /* A show's page: drawn again with live sessions and seats; a session is chosen here, then the booking dialog opens. */
  const detailBox = page.querySelector('[data-show-detail]');
  const dialog = document.getElementById('stage-dialog');
  let show = null, today = built.today || todayKst(), picked = '', refreshShow = async () => {}, openBooking = () => {};
  if (detailBox) {
    const saved = document.getElementById('show-data');
    show = saved ? JSON.parse(saved.textContent) : null;
    const id = show?.id || new URLSearchParams(location.search).get('id');
    // The live page hands over to the show's built page when there is one.
    if (!saved && ko && validId(id) && built.ids.includes(id)) { location.replace('show-' + id + '.html'); return; }
    const language = document.querySelector('[data-language]');
    if (language && validId(id) && !language.href.includes('?id=')) language.href = language.getAttribute('href').replace(/show(-S[A-F0-9]{12})?\.html.*$/, 'show.html?id=' + id);
    const sessionOf = key => (show && R.sessions(show) || []).find(x => x.key === key);
    function state(message) { const p = detailBox.querySelector('[data-book-state]'); if (p) p.textContent = message; }
    const shortcut = document.querySelector('[data-show-shortcut]');
    function bookingShortcut(available) {
      if (!shortcut) return;
      shortcut.setAttribute('href',available ? '#show-book' : 'theater.html');
      shortcut.querySelector('[data-shortcut-label]').textContent = available ? (ko ? '회차 고르고 예매' : 'Choose & book') : (ko ? '공연 목록 보기' : 'See all shows');
      shortcut.querySelector('[aria-hidden]').textContent = available ? '↑' : '→';
    }
    function wire() {
      const open = R.sessions(show).filter(x => x.open);
      bookingShortcut(Boolean(open.length && !detailBox.querySelector('[data-book-go]')?.disabled));
      if (!sessionOf(picked)?.open) picked = open.length === 1 ? open[0].key : '';
      detailBox.querySelectorAll('[data-session]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.session === picked)));
      if (picked && open.length > 1) state(fill(text.sessionPicked, { d: when(picked.slice(0, 10), picked.slice(11)) }));
    }
    // The tab of the part being read is marked as the page scrolls.
    let spy = null;
    function follow() {
      spy?.disconnect();
      const tabs = [...detailBox.querySelectorAll('.show-tabs a')];
      if (!tabs.length || !('IntersectionObserver' in window)) return;
      spy = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) tabs.forEach(a => a.setAttribute('aria-current', String(a.hash === '#' + entry.target.id)));
      }, { rootMargin: '-30% 0px -60% 0px' });
      detailBox.querySelectorAll('.show-section').forEach(section => spy.observe(section));
    }
    function render() {
      detailBox.innerHTML = R.detail(show, text, options(today));
      paintAll(detailBox); wire(); follow();
      if (!saved) document.title = (ko ? show.title : show.titleEn || show.title) + ' | ' + document.title.split(' | ').slice(-1)[0];
    }
    detailBox.addEventListener('click', event => {
      const choice = event.target.closest('button[data-session]');
      if (choice && !choice.disabled) { picked = choice.dataset.session; wire(); return; }
      const go = event.target.closest('[data-book-go]');
      if (go && !go.disabled) {
        if (!picked) { state(text.pickSession); detailBox.querySelector('[data-session]:not(:disabled)')?.focus(); return; }
        openBooking(show, sessionOf(picked));
      }
    });
    refreshShow = async () => {
      if (!validId(id)) { detailBox.innerHTML = '<div class="wrap section-pad"><p class="stage-empty">' + R.esc(text.notFound) + ' <a href="theater.html">' + R.esc(text.listName) + '</a></p></div>'; return; }
      try {
        const data = await read({ view: 'stage', id });
        if (data.ok && data.show?.id === id) { show = data.show; today = data.today || today; render(); return; }
        if (data.code === 'NOT_FOUND') {
          bookingShortcut(false);
          // An ended or withdrawn show keeps its page for reading but takes no bookings.
          if (show) { detailBox.querySelectorAll('[data-session], [data-book-go]').forEach(b => { b.disabled = true; }); state(text.gone); }
          else detailBox.innerHTML = '<div class="wrap section-pad"><p class="stage-empty">' + R.esc(text.notFound) + ' <a href="theater.html">' + R.esc(text.listName) + '</a></p></div>';
          return;
        }
        throw Error();
      } catch { if (!show) detailBox.innerHTML = '<div class="wrap section-pad"><p class="stage-empty">' + R.esc(text.failed) + '</p></div>'; }
    };
    if (show) { paintAll(detailBox); wire(); follow(); }
    refreshShow();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !dialog?.open) refreshShow(); });
  }

  /* Booking dialog of a show page */
  const form = document.getElementById('stage-book-form');
  let current = null, session = null, requestId = '', chosenSeats = new Set();
  if (form) {
    const result = form.querySelector('[data-book-result]'), send = form.querySelector('[data-book-send]');
    const map = form.querySelector('[data-book-map]'), seatGrid = form.querySelector('[data-map]'), total = form.querySelector('[data-book-total]');
    const countField = form.querySelector('[data-book-count]'), payerField = form.querySelector('[data-book-payer]');
    const scrollBox = map.querySelector('.stage-map-scroll'), inner = map.querySelector('.stage-map-inner');
    const mini = form.querySelector('[data-map-mini]'), miniCanvas = mini.querySelector('canvas');
    let miniFrame = 0, miniScale = 0;
    // Where you are (as on the Dokkaebi booking page): while the plan is wider than the screen, a small map of the
    // whole hall sticks above the seats and marks in red the part on screen. Tapping the map moves there.
    function drawMini() {
      cancelAnimationFrame(miniFrame);
      miniFrame = requestAnimationFrame(() => {
        const wide = dialog.open && !map.hidden && scrollBox.scrollWidth > scrollBox.clientWidth + 4;
        mini.hidden = !wide;
        if (!wide) { miniScale = 0; return; }
        mini.style.top = (dialog.querySelector('.stage-close-form')?.offsetHeight || 0) + 'px';
        const plan = inner.getBoundingClientRect(), W = inner.offsetWidth, H = inner.offsetHeight;
        const k = Math.min(Math.min(220, mini.clientWidth * .56) / W, 72 / H), dpr = window.devicePixelRatio || 1;
        const cw = Math.round(W * k), ch = Math.round(H * k);
        miniCanvas.style.width = cw + 'px'; miniCanvas.style.height = ch + 'px';
        miniCanvas.width = cw * dpr; miniCanvas.height = ch * dpr;
        const c = miniCanvas.getContext('2d');
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.fillStyle = '#f7f9fc'; c.fillRect(0, 0, cw, ch);
        const box = node => { const r = node.getBoundingClientRect(); return [(r.left - plan.left) * k, (r.top - plan.top) * k, Math.max(1.5, r.width * k), Math.max(1.5, r.height * k)]; };
        c.fillStyle = '#9aa6b5'; c.fillRect(...box(inner.querySelector('.stage-map-stage')));
        for (const seat of seatGrid.querySelectorAll('.stage-seat:not(.is-off)')) {
          const free = !seat.disabled && seat.getAttribute('aria-pressed') !== 'true' && !seat.classList.contains('is-wheel'), r = box(seat);
          c.fillStyle = seat.getAttribute('aria-pressed') === 'true' ? '#354da4' : seat.classList.contains('is-wheel') ? '#ead9a6' : seat.disabled ? '#c3cad4' : '#ffffff';
          c.fillRect(...r);
          if (free) { c.strokeStyle = '#9fb3c8'; c.lineWidth = .6; c.strokeRect(...r); }
        }
        // The part on screen: across, the scroll box; down, what the dialog shows below the close bar and this map.
        const view = scrollBox.getBoundingClientRect(), left = view.left + scrollBox.clientLeft, right = left + scrollBox.clientWidth;
        const top = Math.max(mini.getBoundingClientRect().bottom, view.top), bottom = Math.min(dialog.getBoundingClientRect().bottom, view.bottom);
        const x0 = Math.max(left, plan.left) - plan.left, x1 = Math.min(right, plan.right) - plan.left;
        const y0 = Math.max(top, plan.top) - plan.top, y1 = Math.min(bottom, plan.bottom) - plan.top;
        if (x1 > x0 && y1 > y0) {
          c.fillStyle = 'rgba(192, 38, 29, .12)'; c.fillRect(x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k);
          c.strokeStyle = '#c0261d'; c.lineWidth = 2;
          c.strokeRect(x0 * k + 1, y0 * k + 1, Math.max(3, (x1 - x0) * k - 2), Math.max(3, (y1 - y0) * k - 2));
        }
        miniScale = k;
      });
    }
    miniCanvas.addEventListener('click', event => {
      if (!miniScale) return;
      const r = miniCanvas.getBoundingClientRect(), plan = inner.getBoundingClientRect(), view = scrollBox.getBoundingClientRect(), frame = dialog.getBoundingClientRect();
      const x = plan.left + (event.clientX - r.left) / miniScale, y = plan.top + (event.clientY - r.top) / miniScale;
      const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      scrollBox.scrollBy({ left: x - (view.left + view.width / 2), behavior });
      const under = frame.top + (dialog.querySelector('.stage-close-form')?.offsetHeight || 0) + mini.offsetHeight;
      dialog.scrollBy({ top: y - (under + frame.bottom) / 2, behavior });
    });
    scrollBox.addEventListener('scroll', drawMini, { passive: true });
    dialog.addEventListener('scroll', drawMini, { passive: true });
    window.addEventListener('resize', drawMini);
    if (window.ResizeObserver) new ResizeObserver(drawMini).observe(inner);
    const most = () => Math.max(1, Math.min(current.perMax, session.left));
    const chosen = () => current?.mode === '지정석';
    const terms = () => [current.price ? fill(text.price, { n: won(current.price) }) : text.free, chosen() ? text.chosen : text.first, fill(text.perMax, { n: current.perMax })].join(' · ');
    // The seat plan: the stage at the top, rows of blocks with an aisle between them, seats numbered along the row.
    function drawMap() {
      const layout = current.layout, off = new Set(layout.blocked), taken = new Set(session.taken || []);
      for (const seat of [...chosenSeats]) if (taken.has(seat) || off.has(seat)) chosenSeats.delete(seat);
      const width = layout.lines[0].blocks.length, cells = [], wheel = layout.hall === 'songyudang' ? 2 : 0;
      seatGrid.style.setProperty('--blocks', width);
      // Seats shrink to fit the box, so a whole hall shows at once; below 18px the plan scrolls sideways instead.
      // Each block is a column as wide as its longest row, so the plan is as wide as those columns together.
      const widest = layout.lines[0].blocks.reduce((sum, _, b) => sum + Math.max(...layout.lines.map(line => line.blocks[b] + (b === 0 && line.row === 'I' ? wheel : 0))), 0);
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const room = map.querySelector('.stage-map-scroll').clientWidth - 2 * 1.3 * rem - (width + 1) * .9 * rem - 1.2 * rem;
      const size = Math.max(18, Math.min(30, Math.floor(room / widest / 1.13)));
      seatGrid.style.setProperty('--seat', size + 'px');
      for (const line of layout.lines) {
        cells.push(el('span', 'stage-row', line.row));
        let n = 0;
        line.blocks.forEach((size, b) => {
          const block = el('div', 'stage-blk ' + (width > 1 && b === 0 ? 'is-first' : width > 1 && b === width - 1 ? 'is-last' : 'is-mid'));
          if (layout.hall === 'songyudang' && line.row === 'I' && b === 0)
            for (let w = 0; w < 2; w++) { const wc = el('span', 'stage-seat is-wheel', '♿'); wc.title = text.wheelchair; wc.setAttribute('aria-hidden', 'true'); block.append(wc); }
          for (let i = 0; i < size; i++) {
            n++;
            const name = line.row + n;
            if (off.has(name)) { block.append(el('span', 'stage-seat is-off')); continue; }
            const seat = el('button', 'stage-seat' + (taken.has(name) ? ' is-taken' : ''), String(n));
            seat.type = 'button'; seat.dataset.seat = name; seat.disabled = taken.has(name);
            seat.setAttribute('aria-label', fill(taken.has(name) ? text.seatTaken : text.seatLabel, { r: line.row, n }));
            seat.setAttribute('aria-pressed', String(chosenSeats.has(name)));
            block.append(seat);
          }
          cells.push(block);
        });
        cells.push(el('span', 'stage-row', line.row));
      }
      seatGrid.replaceChildren(...cells);
      sum(); drawMini();
    }
    function sum(message) {
      const n = chosen() ? chosenSeats.size : Number(form.elements.count.value || 1);
      const parts = [chosen() ? (chosenSeats.size ? fill(text.picked, { s: [...chosenSeats].sort(seatOrder).join(', ') }) : text.pickNone) : fill(text.count, { n })];
      if (current?.price && n) parts.push(fill(text.total, { n: won(current.price * n) }));
      total.textContent = message || parts.join(' · ');
      total.classList.toggle('is-warning', !!message);
    }
    seatGrid.addEventListener('click', event => {
      const seat = event.target.closest('button[data-seat]');
      if (!seat || seat.disabled || !current) return;
      const name = seat.dataset.seat;
      if (chosenSeats.has(name)) chosenSeats.delete(name);
      else if (chosenSeats.size >= most()) { sum(fill(text.pickMax, { n: most() })); return; }
      else chosenSeats.add(name);
      seat.setAttribute('aria-pressed', String(chosenSeats.has(name)));
      sum(); drawMini();
    });
    form.elements.count.addEventListener('change', () => sum());
    openBooking = (found, at) => {
      if (!at) return;
      current = found; session = at; requestId = crypto.randomUUID(); chosenSeats = new Set();
      form.reset(); result.textContent = ''; send.hidden = false; send.disabled = false;
      form.querySelectorAll('input[name^="password"]').forEach(input => { input.type = 'password'; });
      form.querySelector('[data-book-when]').textContent = when(at.date, at.time) + ' · ' + found.place;
      form.querySelector('[data-book-title]').textContent = ko ? found.title : found.titleEn || found.title;
      form.querySelector('[data-book-left]').textContent = fill(text.left, { n: at.left }) + ' · ' + terms();
      const count = form.elements.count;
      count.replaceChildren(...Array.from({ length: most() }, (_, i) => new Option(fill(text.count, { n: i + 1 }), String(i + 1))));
      countField.hidden = chosen(); count.required = !chosen();
      payerField.hidden = !found.price;
      send.textContent = found.price ? text.bookPaid : text.bookFree;
      map.hidden = !chosen() || !found.layout;
      dialog.classList.toggle('has-map', !map.hidden);
      if (dialog.showModal) dialog.showModal(); else dialog.setAttribute('open', '');
      if (chosen() && found.layout) {
        drawMap();
        // A plan wider than the screen opens on its middle, in front of the stage, and says it slides sideways.
        const box = scrollBox, wide = box.scrollWidth > box.clientWidth + 4;
        box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2;
        drawMini();
        form.querySelector('[data-map-help]').textContent = fill(text.pick, { n: most() }) + (wide ? ' ' + text.mapSlide : '');
      } else sum();
      form.elements.name.focus();
      // Seats others have booked since the page was drawn are marked as soon as the fresh data arrives.
      if (chosen()) refreshShow().then(() => {
        const fresh = R.sessions(show).find(x => x.key === at.key);
        if (current && session?.key === at.key && fresh && show.layout) { current = show; session = fresh; drawMap(); }
      });
    };
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!current || send.disabled || !form.reportValidity()) return;
      if (chosen() && !chosenSeats.size) { sum(text.pickNone); return; }
      const values = Object.fromEntries(new FormData(form));
      if (values.password !== values.password2) { result.textContent = text.pwMismatch; form.elements.password2.focus(); return; }
      send.disabled = true; result.textContent = text.sending;
      try {
        const body = { action: 'stage-book', show: current.id, session: session.key, name: values.name, email: values.email.trim(), password: values.password, phone: values.phone || '', payer: values.payer || '',
          consent: text.consent, requestId, website: values.website || '' };
        if (chosen()) body.seats = [...chosenSeats].sort(seatOrder); else body.count = values.count;
        const data = await post(body);
        if (data.ok) {
          document.dispatchEvent(new CustomEvent('association-done', { detail: 'booking' }));
          const b = data.booking, lines = [el('strong', null, fill(b.pay ? text.donePaid : text.doneFree, { r: b.receipt })), el('p', null, when(b.date, b.time) + ' · ' + seatLine(b))];
          if (b.pay) lines.push(payment(b));
          lines.push(el('p', null, text.keep));
          if (data.mailed === true) lines.push(el('p', null, fill(text.mailed, { e: b.email })));
          if (data.mailed === false) lines.push(el('p', 'stage-warn', text.notMailed));
          result.replaceChildren(...lines);
          send.hidden = true; map.hidden = true; refreshShow();
        } else if (data.code === 'SEAT_TAKEN') {
          session.taken = [...new Set([...(session.taken || []), ...(data.taken || []), ...(data.seats || [])])];
          drawMap();
          result.textContent = fill(text.taken, { s: (data.seats || []).join(', ') });
          refreshShow();
        } else {
          const messages = { STAGE_SHORT: fill(text.short, { n: data.left }), STAGE_FULL: text.soldOut, STAGE_CLOSED: text.shut, STAGE_LIMIT: text.limit, STAGE_SOON: text.soon, RATE_LIMIT: text.busy, BUSY: text.busy };
          result.textContent = messages[data.code] || text.error;
          if (['STAGE_SHORT', 'STAGE_FULL', 'STAGE_CLOSED', 'STAGE_SOON'].includes(data.code)) { requestId = crypto.randomUUID(); refreshShow(); }
        }
      } catch { result.textContent = text.error; }
      finally { send.disabled = false; result.focus(); }
    });
    dialog.addEventListener('close', () => { if (!dialog.open) { current = null; session = null; } });
  }

  /* 'Show password' boxes, on the booking form and the look-up forms */
  document.addEventListener('change', event => {
    const box = event.target.closest('input[data-showpw]');
    if (box) box.closest('form').querySelectorAll('input[name^="password"]').forEach(input => { input.type = box.checked ? 'text' : 'password'; });
  });

  /* Look-up and cancellation (tickets page): the email and the password chosen when booking show every booking made
     with that email. A forgotten password is set again with a number sent to the email. */
  const lookup = document.getElementById('stage-lookup-form'), forgot = document.getElementById('stage-forgot-form');
  if (lookup) {
    const lookupResult = lookup.querySelector('[data-lookup-result]');
    lookup.hidden = false;
    const ticketBox = (b, login) => {
      const box = el('div', 'stage-ticket');
      const state = { '예매': text.booked, '입금 대기': text.waiting }[b.status] || text.cancelled;
      const name = el('strong'), line = el('p', null, b.receipt + ' · ' + seatLine(b) + ' · ' + state);
      if (validId(b.show)) { const a = el('a', null, ko ? b.title : b.titleEn || b.title); a.href = showHref(b.show); name.append(a); } else name.textContent = ko ? b.title : b.titleEn || b.title;
      box.append(el('p', 'stage-when', when(b.date, b.time) + ' · ' + b.place), name, line);
      if (b.pay) box.append(payment(b));
      if (b.cancellable) {
        const cancel = el('button', 'button outline', text.cancel); cancel.type = 'button';
        cancel.addEventListener('click', async () => {
          if (!confirm(b.amount ? text.cancelPaid : text.cancelAsk)) return;
          cancel.disabled = true;
          try {
            const done = await post({ action: 'stage-cancel', receipt: b.receipt, email: login.email, password: login.password });
            if (done.ok) { line.textContent = b.receipt + ' · ' + seatLine(b) + ' · ' + text.cancelled; box.querySelector('.stage-pay')?.remove(); cancel.replaceWith(el('p', null, text.cancelDone)); }
            else { cancel.disabled = false; box.append(el('p', 'stage-warn', done.code === 'STAGE_CLOSED' ? text.shut : done.code === 'RATE_LIMIT' ? text.lookupBusy : text.error)); }
          } catch { cancel.disabled = false; box.append(el('p', 'stage-warn', text.error)); }
        });
        box.append(cancel);
      }
      return box;
    };
    const showTickets = (bookings, login, lead) => {
      const list = el('div', 'stage-tickets');
      if (lead) list.append(el('p', null, lead));
      list.append(el('p', null, fill(text.lookupCount, { n: bookings.length })), ...bookings.map(b => ticketBox(b, login)));
      lookupResult.replaceChildren(list);
    };
    lookup.addEventListener('submit', async event => {
      event.preventDefault();
      if (!lookup.reportValidity()) return;
      const login = { email: lookup.elements.email.value.trim(), password: lookup.elements.password.value };
      lookupResult.textContent = '…';
      try {
        const data = await post({ action: 'stage-lookup', ...login });
        if (!data.ok) { lookupResult.textContent = data.code === 'RATE_LIMIT' ? text.lookupBusy : data.code === 'STAGE_NOT_FOUND' || data.code === 'INVALID' ? text.lookupNone : text.error; return; }
        showTickets(data.bookings || [], login);
      } catch { lookupResult.textContent = text.error; }
      finally { lookupResult.focus(); }
    });
    if (forgot) {
      const forgotResult = forgot.querySelector('[data-forgot-result]'), send = forgot.querySelector('[data-forgot-send]');
      const steps = forgot.querySelectorAll('[data-reset-step]');
      const stepTwo = on => {
        steps.forEach(x => { x.hidden = !on; });
        ['code', 'password', 'password2'].forEach(n => { forgot.elements[n].required = on; });
        send.textContent = on ? text.setPassword : text.sendCode;
      };
      lookup.querySelector('[data-forgot]').addEventListener('click', () => {
        forgot.reset(); stepTwo(false); forgotResult.textContent = '';
        forgot.querySelectorAll('input[name^="password"]').forEach(input => { input.type = 'password'; });
        forgot.elements.email.value = lookup.elements.email.value;
        lookup.hidden = true; forgot.hidden = false; forgot.elements.email.focus();
      });
      forgot.querySelector('[data-forgot-back]').addEventListener('click', () => { forgot.hidden = true; lookup.hidden = false; lookup.elements.email.focus(); });
      forgot.elements.email.addEventListener('input', () => { if (!steps[0].hidden) { stepTwo(false); forgotResult.textContent = ''; } });
      forgot.addEventListener('submit', async event => {
        event.preventDefault();
        if (!forgot.reportValidity()) return;
        const email = forgot.elements.email.value.trim(), second = !steps[0].hidden;
        if (second && forgot.elements.password.value !== forgot.elements.password2.value) { forgotResult.textContent = text.pwMismatch; forgot.elements.password2.focus(); return; }
        send.disabled = true; forgotResult.textContent = '…';
        try {
          if (!second) {
            const data = await post({ action: 'stage-forgot', email });
            if (!data.ok) { forgotResult.textContent = data.code === 'RATE_LIMIT' ? text.lookupBusy : text.error; return; }
            stepTwo(true); forgotResult.textContent = text.codeSent; forgot.elements.code.focus();
            return;
          }
          const login = { email, password: forgot.elements.password.value };
          const data = await post({ action: 'stage-reset', email, code: forgot.elements.code.value.trim(), password: login.password });
          if (!data.ok) { forgotResult.textContent = data.code === 'STAGE_CODE' ? text.codeWrong : data.code === 'RATE_LIMIT' ? text.lookupBusy : text.error; return; }
          forgot.hidden = true; lookup.hidden = false;
          lookup.elements.email.value = email; lookup.elements.password.value = '';
          showTickets(data.bookings || [], login, text.resetDone);
          lookupResult.focus();
        } catch { forgotResult.textContent = text.error; }
        finally { send.disabled = false; }
      });
    }
  }

  /* Hire calendar: days with an event on the arts centre's own schedule, and the first Monday of each month. */
  const hire = document.getElementById('stage-hire-form');
  const venueData = document.getElementById('stage-venue');
  if (hire && venueData) {
    const venue = JSON.parse(venueData.textContent);
    const grid = page.querySelector('[data-cal-grid]'), title = page.querySelector('[data-cal-title]'), note = page.querySelector('[data-cal-note]');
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
  }
  if (hire) {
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
        document.dispatchEvent(new CustomEvent('association-done', { detail: 'hire' }));
        hire.reset(); hireId = crypto.randomUUID();
      } catch { hireResult.textContent = text.hireError; }
      finally { hireSend.disabled = false; hireResult.focus(); }
    });
  }
})();
