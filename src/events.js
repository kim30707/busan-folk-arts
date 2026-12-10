'use strict';
// Month calendars for the performance calendar (공연·행사 일정), the home page's coming-up box and the rental calendar.
// The build writes the official schedule into each board; the office's posts with a calendar category and the
// Songyudang ticketed shows arrive from src/connection.js ('association-posts', 'association-stage') and join in.
(() => {
  const boards = [...document.querySelectorAll('[data-calendar]')];
  if (!boards.length) return;
  const ko = document.documentElement.lang === 'ko';
  const t = (a, b) => ko ? a : b;
  const contact = '051-555-0092';
  const kindOf = { '송유당 공연': 'stage', '협회 일정': 'office', '보존회 기획공연': 'heritage', '외부 행사': 'outside' };
  const week = ko ? ['일', '월', '화', '수', '목', '금', '토'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const day = /^\d{4}-\d{2}-\d{2}$/;
  const pad = n => String(n).padStart(2, '0');
  const plus = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const dayText = d => {
    const x = new Date(d + 'T00:00:00Z');
    return ko ? `${x.getUTCFullYear()}년 ${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일(${week[x.getUTCDay()]})`
      : x.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  };
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  // Office posts and ticketed shows replace the official schedule's line for the same day and title.
  const norm = s => String(s || '').replace(/[\s[\]()（）「」『』<>·,.\-_/|:'"]/g, '').toLowerCase();
  const same = (a, b) => { const x = norm(a), y = norm(b), k = Math.min(6, x.length, y.length); return k > 1 && (x.includes(y.slice(0, k)) || y.includes(x.slice(0, k))); };
  const overlaps = (a, b) => a.start <= b.last && b.start <= a.last;

  boards.forEach(setUp);

  function setUp(board) {
    const data = JSON.parse(board.querySelector('[data-calendar-data]').textContent);
    const { mode, kinds } = data;
    let posts = [], shows = [], filter = '', chosen = '';
    let [year, month] = data.today.split('-').map(Number);
    const grid = board.querySelector('[data-cal-grid]'), card = board.querySelector('[data-cal-card]');
    const list = board.querySelector('[data-cal-list]') || board, heading = board.querySelector('[data-cal-title]');
    const items = () => {
      const extra = [...posts, ...shows];
      const official = data.items.filter(o => !extra.some(x => overlaps(o, x) && same(o.title, x.title)));
      return [...extra, ...official].filter(x => !filter || x.kinds.includes(filter))
        .sort((a, b) => a.start.localeCompare(b.start) || (a.time || '').localeCompare(b.time || '') || a.title.localeCompare(b.title));
    };

    if (mode === 'compact') {
      const draw = () => {
        const next = items().filter(x => x.last >= data.today).slice(0, 4);
        const ol = el('ol');
        for (const x of next) {
          const li = el('li'), a = el('a');
          li.style.setProperty('--k', kinds[x.kinds[0]]?.colour || '#6b7280');
          a.href = 'news.html#e-' + x.id;
          a.append(el('span', 'cal-list-date', dayText(x.start) + (x.last !== x.start ? ' ~' : '')), el('span', 'cal-list-kind', kinds[x.kinds[0]]?.label || ''), el('strong', null, x.title), el('small', null, x.place || ''));
          li.append(a); ol.append(li);
        }
        const old = list.querySelector('ol, p.small');
        if (next.length) old ? old.replaceWith(ol) : list.append(ol);
      };
      listen(draw); draw();
      return;
    }

    board.querySelector('.cal-month').hidden = false;
    grid.hidden = false;
    board.querySelectorAll('[data-cal-step]').forEach(b => b.addEventListener('click', () => {
      month += Number(b.dataset.calStep);
      if (month < 1) { month = 12; year--; } if (month > 12) { month = 1; year++; }
      draw();
    }));
    board.querySelector('[data-cal-today]').addEventListener('click', () => { [year, month] = data.today.split('-').map(Number); draw(); });
    const chips = [...board.querySelectorAll('[data-cal-filter]')];
    chips.forEach(chip => chip.addEventListener('click', () => {
      filter = chip.dataset.calFilter;
      chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
      draw();
    }));

    function itemButton(x, small) {
      const b = el('button', 'cal-item' + (x.id === chosen ? ' is-chosen' : ''));
      b.type = 'button'; b.dataset.item = x.id;
      b.style.setProperty('--k', kinds[x.kinds[0]]?.colour || '#6b7280');
      // One dot per kind. A single-kind item hides its dot on a wide screen, where the coloured bar already says it;
      // on a phone the title is hidden, so the dots are all that shows and they stack downwards.
      const dots = el('span', 'cal-dots' + (x.kinds.length > 1 ? '' : ' is-single')); dots.setAttribute('aria-hidden', 'true');
      for (const k of x.kinds) { const i = el('i'); i.style.background = kinds[k]?.colour || '#6b7280'; dots.append(i); }
      b.append(dots);
      b.append(el('span', 'cal-item-text', (x.time && !small ? x.time + ' ' : '') + x.title));
      b.setAttribute('aria-label', [dayText(x.start), x.kinds.map(k => kinds[k]?.label).join(' · '), x.title].join(', '));
      b.addEventListener('click', () => open(x, b));
      return b;
    }

    function draw() {
      const first = `${year}-${pad(month)}-01`, last = plus(`${month === 12 ? year + 1 : year}-${pad(month === 12 ? 1 : month + 1)}-01`, -1);
      heading.textContent = ko ? `${year}년 ${month}월` : new Date(first + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
      const shown = items(), inMonth = shown.filter(x => x.start <= last && x.last >= first);
      const table = el('div', 'cal-table'); table.setAttribute('role', 'table'); table.setAttribute('aria-label', heading.textContent);
      const head = el('div', 'cal-row cal-head'); head.setAttribute('role', 'row');
      week.forEach(w => { const h = el('div', 'cal-wd', w); h.setAttribute('role', 'columnheader'); head.append(h); });
      table.append(head);
      let cursor = plus(first, -new Date(first + 'T00:00:00Z').getUTCDay());
      while (cursor <= last) {
        const row = el('div', 'cal-row'); row.setAttribute('role', 'row');
        for (let i = 0; i < 7; i++, cursor = plus(cursor, 1)) {
          const cell = el('div', 'cal-day' + (cursor.slice(0, 7) !== first.slice(0, 7) ? ' is-other' : '') + (cursor === data.today ? ' is-today' : ''));
          cell.setAttribute('role', 'cell');
          cell.append(el('span', 'cal-num', String(Number(cursor.slice(8)))));
          const here = shown.filter(x => x.start <= cursor && x.last >= cursor);
          here.slice(0, 3).forEach(x => cell.append(itemButton(x, true)));
          if (here.length > 3) cell.append(el('span', 'cal-more', '+' + (here.length - 3)));
          row.append(cell);
        }
        table.append(row);
      }
      grid.replaceChildren(table);
      // The month as a list under the grid: every item once, for small screens and screen readers.
      const ol = el('ol');
      for (const x of inMonth) {
        const li = el('li'); li.style.setProperty('--k', kinds[x.kinds[0]]?.colour || '#6b7280');
        const b = el('button', 'cal-list-button'); b.type = 'button';
        b.append(el('span', 'cal-list-date', dayText(x.start) + (x.last !== x.start ? ' ~ ' + dayText(x.last).replace(/^\d+년 /, '') : '') + (x.time ? ' · ' + x.time : '')),
          el('span', 'cal-list-kind', x.kinds.map(k => kinds[k]?.label).join(' · ')), el('strong', null, x.title));
        if (x.place) b.append(el('small', null, x.place));
        b.addEventListener('click', () => open(x, b));
        li.append(b); ol.append(li);
      }
      list.replaceChildren(el('h3', 'cal-list-title', ko ? `${month}월 일정 ${inMonth.length}건` : `${inMonth.length} in ${heading.textContent}`));
      list.append(inMonth.length ? ol : el('p', 'small', t('이 달에는 일정이 없습니다.', 'Nothing this month.')));
    }

    function open(x, from) {
      chosen = x.id;
      board.querySelectorAll('.cal-item').forEach(b => b.classList.toggle('is-chosen', b.dataset.item === x.id));
      const close = el('button', 'cal-close', '×'); close.type = 'button'; close.setAttribute('aria-label', t('닫기', 'Close'));
      close.addEventListener('click', () => { card.hidden = true; chosen = ''; board.querySelectorAll('.cal-item.is-chosen').forEach(b => b.classList.remove('is-chosen')); from?.focus(); });
      const colour = kinds[x.kinds[0]]?.colour || '#6b7280';
      card.style.setProperty('--k', colour);
      const kind = el('p', 'cal-card-kind', x.kinds.map(k => kinds[k]?.label).join(' · '));
      const title = el('h3', 'cal-card-title', x.title);
      const facts = el('dl', 'cal-facts');
      const fact = (label, value) => { const d = el('div'); d.append(el('dt', null, label)); const v = el('dd'); value instanceof Node ? v.append(value) : v.textContent = value || '-'; d.append(v); facts.append(d); };
      const when = dayText(x.start) + (x.last !== x.start ? ' ~ ' + dayText(x.last) : '');
      if (mode === 'rooms') {
        fact(t('대관일', 'Date'), when);
        fact(t('공간', 'Room'), x.kinds.map(k => kinds[k]?.label).join(' · '));
        if (x.time) fact(t('시각', 'Time'), x.time);
        card.replaceChildren(close, kind, title, facts);
      } else {
        const poster = el('figure', 'cal-poster');
        poster.append(el('span', 'cal-poster-mark', kinds[x.kinds[0]]?.label || ''));
        if (/^P[A-F0-9]{12}$/.test(x.poster || '')) window.associationPoster?.(x.poster).then(src => {
          if (!src || chosen !== x.id) return;
          const img = el('img'); img.src = src; img.alt = x.title + t(' 포스터', ' poster'); img.decoding = 'async';
          poster.replaceChildren(img); poster.classList.add('has-image');
        });
        // A picture the office put in its own schedule post. If it will not load, the coloured mark stays.
        else if (/^https:\/\/www\.busanminsok\.or\.kr\/data\/[\w\-./%]+$/.test(x.image || '')) {
          const img = el('img'), mark = poster.firstChild;
          img.alt = x.title + t(' 포스터', ' poster'); img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
          img.addEventListener('load', () => { poster.replaceChildren(img); poster.classList.add('has-image'); });
          img.addEventListener('error', () => { poster.replaceChildren(mark); poster.classList.remove('has-image'); });
          img.src = x.image;
        }
        fact(t('공연일시', 'Date'), when);
        fact(t('공연시각', 'Time'), x.time);
        fact(t('공연장소', 'Venue'), x.place);
        fact(t('관람연령', 'Age'), x.age);
        fact(t('관람료', 'Admission'), x.fee);
        let ticket = '-';
        if (x.link) { ticket = el('a', null, x.linkLabel || t('예매 바로가기', 'Book tickets')); ticket.href = x.link; if (/^https:/.test(x.link)) { ticket.target = '_blank'; ticket.rel = 'noopener'; } }
        fact(t('예매', 'Tickets'), ticket);
        const call = el('a', null, x.contact || contact); call.href = 'tel:' + String(x.contact || contact).replace(/[^\d+]/g, '');
        fact(t('문의', 'Contact'), call);
        const body = x.body ? el('p', 'cal-card-body', x.body) : '';
        card.replaceChildren(close, poster, kind, title, facts, ...(body ? [body] : []));
      }
      card.hidden = false;
      card.focus({ preventScroll: true });
      if (matchMedia('(max-width: 900px)').matches) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      history.replaceState(null, '', '#e-' + x.id);
    }

    listen(() => { draw(); openFromHash(); });
    draw();
    openFromHash();
    function openFromHash() {
      const id = decodeURIComponent(location.hash).match(/^#e-([\w-]{1,80})$/)?.[1];
      if (!id || chosen === id) return;
      const x = items().find(item => item.id === id);
      if (!x) return;
      [year, month] = x.start.split('-').map(Number);
      draw();
      open(x, board.querySelector(`.cal-item[data-item="${CSS.escape(id)}"]`));
      board.scrollIntoView({ block: 'start' });
    }

    function listen(redraw) {
      if (mode === 'rooms') return;
      document.addEventListener('association-posts', ({ detail }) => {
        posts = (Array.isArray(detail) ? detail : []).filter(p => p && kindOf[p.category] && day.test(p.date) && /^[\w-]{1,64}$/.test(String(p.id)) && (p.ko || p.en)).map(p => ({
          id: 'p' + p.id, kinds: [kindOf[p.category]], title: ko ? p.ko : p.en || p.ko, start: p.date, last: day.test(p.end || '') && p.end >= p.date ? p.end : p.date,
          time: p.time || '', place: p.place || '', age: p.age || '', fee: p.fee || '', link: /^https:\/\//.test(p.link || '') ? p.link : '', contact: p.contact || contact,
          poster: p.poster || '', body: (ko ? p.bodyKo : p.bodyEn || p.bodyKo) || '' }));
        redraw();
      });
      document.addEventListener('association-stage', ({ detail }) => {
        shows = [];
        for (const s of Array.isArray(detail) ? detail : []) {
          if (!s || !/^S[A-F0-9]{12}$/.test(String(s.id)) || !s.title || !day.test(s.date)) continue;
          const sessions = Array.isArray(s.sessions) && s.sessions.length ? s.sessions : [{ date: s.date, time: s.time }];
          const dates = [...new Set(sessions.map(x => x.date).filter(d => day.test(d)))];
          for (const d of dates) shows.push({
            id: 's' + s.id + (dates.length > 1 ? '-' + d.slice(5).replace('-', '') : ''), kinds: ['stage'], title: ko ? s.title : s.titleEn || s.title, start: d, last: d,
            time: sessions.filter(x => x.date === d).map(x => x.time).filter(Boolean).join(', '), place: s.place || t('송유당', 'Songyudang'), age: s.age || '',
            fee: Number(s.price) > 0 ? (ko ? Number(s.price).toLocaleString('ko-KR') + '원' : '₩' + Number(s.price).toLocaleString('en-US')) : t('무료', 'Free'),
            link: 'show.html?id=' + s.id, linkLabel: s.open ? t('좌석 예매하기', 'Book seats') : t('공연 정보 보기', 'See the show'), contact, poster: s.poster || '' });
        }
        redraw();
      });
    }
  }
})();
