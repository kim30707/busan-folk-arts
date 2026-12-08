'use strict';
// Performer groups' page: their own Songyudang shows, posters and bookings. Every request carries the group's session;
// the server checks it and only ever returns that group's shows.
(() => {
  const root = document.querySelector('[data-stage-admin]');
  if (!root) return;
  const api = document.querySelector('meta[name="association-api"]').content;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const store = { get() { try { return JSON.parse(sessionStorage.getItem('stageSession') || 'null'); } catch { return null; } },
    set(v) { try { v ? sessionStorage.setItem('stageSession', JSON.stringify(v)) : sessionStorage.removeItem('stageSession'); } catch {} } };
  const messages = {
    STAGE_LOGIN: '아이디나 비밀번호가 맞지 않습니다.', STAGE_WAIT: '입력 횟수를 넘었습니다. 15분 뒤 다시 시도해 주세요.',
    STAGE_EXPIRED: '로그인 시간이 지났습니다. 다시 로그인해 주세요.', INVALID: '입력한 내용과 길이를 확인해 주세요.',
    DATE_PAST: '오늘 이후 날짜를 고르세요.', CONFLICT: '다른 곳에서 먼저 고쳤습니다. 새로고침한 뒤 다시 저장해 주세요.',
    RATE_LIMIT: '짧은 시간에 너무 많이 저장했습니다. 잠시 후 다시 시도해 주세요.', POSTER_INVALID: '포스터 이미지를 읽지 못했습니다. 다른 파일을 골라 주세요.',
    STAGE_FULL: '남은 좌석이 모자라 되살릴 수 없습니다.', BUSY: '다른 저장이 진행 중입니다. 잠시 후 다시 시도해 주세요.',
    SEAT_TAKEN: '그 좌석을 다른 관객이 이미 예매해 되살릴 수 없습니다.',
    STAGE_IN_USE: '예매가 있는 공연은 선착순·지정석을 바꿀 수 없고, 예매된 좌석을 좌석표에서 빼거나 막을 수 없습니다.',
    UNAVAILABLE: '운영 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.' };
  const say = (error, target = $('status')) => {
    const code = String(error?.message || error);
    target.textContent = messages[code] || (/fetch|network|timeout|abort/i.test(code) ? messages.UNAVAILABLE : code);
    target.classList.toggle('error', true);
  };
  const note = (text, target = $('status')) => { target.textContent = text; target.classList.remove('error'); };
  let auth = store.get(), data = null, editing = null, poster = '', posterBusy = false, viewing = '', timer;

  async function post(body) {
    const response = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body),
      credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(45000) });
    if (!response.ok) throw Error('UNAVAILABLE');
    const result = await response.json();
    if (!result.ok) {
      if (result.code === 'STAGE_EXPIRED' && body.action !== 'stage-login') lock(messages.STAGE_EXPIRED);
      throw Error(result.code || 'UNAVAILABLE');
    }
    return result;
  }
  const call = (action, values = {}) => post({ ...values, action, session: auth?.session || '' });

  /* Sign-in and sign-out */
  function lock(message = '') {
    clearTimeout(timer); auth = null; data = null; store.set(null);
    $('dashboard').hidden = true; $('loginPanel').hidden = false;
    for (const id of ['editor', 'bookingsPanel', 'passwordPanel']) $(id).hidden = true;
    $('shows').replaceChildren(); $('bookingRows').replaceChildren();
    note(message, $('loginStatus'));
  }
  function enter(found) {
    auth = found; store.set(found);
    clearTimeout(timer); timer = setTimeout(() => lock(messages.STAGE_EXPIRED), Math.max(1000, found.expires - Date.now()));
    $('loginPanel').hidden = true; $('dashboard').hidden = false;
    $('groupName').textContent = (found.name || '우리 단체') + ' 공연 관리';
  }
  $('loginForm').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget, button = form.querySelector('button');
    const login = form.elements.login.value.trim().toLowerCase(), password = form.elements.password.value;
    form.elements.password.value = ''; button.disabled = true; note('확인 중…', $('loginStatus'));
    try { const found = await post({ action: 'stage-login', login, password }); enter(found); note('', $('loginStatus')); await load(); }
    catch (error) { say(error, $('loginStatus')); form.elements.password.focus(); }
    finally { button.disabled = false; }
  };
  $('logout').onclick = async () => {
    try { await call('stage-logout'); } catch {}
    lock('로그아웃했습니다.');
  };

  /* The group's shows */
  async function load() {
    const result = await call('stage-data');
    data = result; draw();
    if (viewing) bookings(viewing);
    return result;
  }
  $('refresh').onclick = async () => { note('불러오는 중…'); try { await load(); note('목록을 새로 불러왔습니다.'); } catch (e) { say(e); } };

  const posters = new Map();
  function posterUrl(id) {
    if (!posters.has(id)) posters.set(id, (async () => {
      const url = new URL(api); url.searchParams.set('view', 'poster'); url.searchParams.set('id', id);
      const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(30000) });
      const found = await r.json();
      if (!found.ok || found.poster?.type !== 'image/jpeg' || !/^[A-Za-z0-9+/]+={0,2}$/.test(found.poster.data)) throw Error();
      return 'data:image/jpeg;base64,' + found.poster.data;
    })().catch(() => { posters.delete(id); return ''; }));
    return posters.get(id);
  }
  async function showPoster(figure, id, alt) {
    figure.replaceChildren(id ? '포스터 불러오는 중' : '포스터 없음');
    if (!id) return;
    const src = await posterUrl(id);
    if (!src) { figure.replaceChildren('포스터를 불러오지 못했습니다'); return; }
    const img = el('img'); img.alt = alt; img.src = src; figure.replaceChildren(img);
  }
  const when = s => s.date.replaceAll('-', '.') + ' ' + s.time;
  const won = n => Number(n || 0).toLocaleString('ko-KR') + '원';
  const nowKst = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
  const seatOrder = (a, b) => a.charCodeAt(0) - b.charCodeAt(0) || Number(a.slice(1)) - Number(b.slice(1));
  function draw() {
    const list = $('shows'); list.replaceChildren();
    if (!data.shows.length) list.append(el('p', 'muted', '아직 등록한 공연이 없습니다. ‘새 공연 등록’을 눌러 첫 공연을 올려 주세요.'));
    // Coming shows first, nearest at the top; past shows after them, latest first.
    const coming = data.shows.filter(s => s.date >= data.today), past = data.shows.filter(s => s.date < data.today).reverse();
    for (const s of [...coming, ...past]) {
      const card = el('article', 'show'), figure = el('figure'), body = el('div'), tags = el('div', 'tags');
      showPoster(figure, s.poster, s.title + ' 포스터');
      const past = s.date < data.today;
      tags.append(el('span', s.state === '공개' ? 'on' : '', s.state), el('span', s.booking === '받기' && !s.closed ? 'on' : 'off', s.closed ? '예매 마감' : '예매 받는 중'));
      if (s.banner) tags.append(el('span', '', '첫 화면 배너'));
      if (past) tags.append(el('span', '', '지난 공연'));
      if (!s.left && !s.closed) tags.append(el('span', 'off', '매진'));
      tags.append(el('span', '', s.mode), el('span', '', s.price ? '1석 ' + won(s.price) : '무료'));
      const seats = el('p', 'seats', `남은 좌석 ${s.left}석 · 예매 ${s.booked}석` + (s.pending ? ` (입금 대기 ${s.pending}석)` : '') + ` · 전체 ${s.capacity}석` + (s.held ? ` (${s.mode === '지정석' ? '팔지 않는' : '막아 둔'} 좌석 ${s.held}석)` : ''));
      const bar = el('div', 'bar'), edit = el('button', '', '수정'), list2 = el('button', '', '예매 명단');
      edit.type = list2.type = 'button';
      edit.onclick = () => open(s); list2.onclick = () => bookings(s.id);
      bar.append(edit, list2);
      body.append(el('h3', '', s.title), el('p', 'muted', when(s) + ' · ' + s.place), tags, seats, bar);
      card.append(figure, body); list.append(card);
    }
  }

  /* Show editor */
  const form = $('showForm');
  // The seat plan of a chosen-seat show: seats clicked here are kept off sale; booked seats cannot be changed.
  const plan = { off: new Set(), sold: new Set() };
  function planSize() {
    const rows = Math.min(26, Math.max(0, Math.floor(Number(form.elements.rows.value) || 0)));
    const cols = Math.min(40, Math.max(0, Math.floor(Number(form.elements.cols.value) || 0)));
    const aisles = [...new Set(String(form.elements.aisles.value).split(/[^\d]+/).filter(Boolean).map(Number))].filter(n => n >= 1 && n < cols).sort((a, b) => a - b).slice(0, 8);
    return { rows, cols, aisles };
  }
  function drawPlan() {
    const { rows, cols, aisles } = planSize(), grid = $('planGrid');
    for (const seat of [...plan.off]) if (seat.charCodeAt(0) - 65 >= rows || Number(seat.slice(1)) > cols) plan.off.delete(seat);
    if (!rows || !cols) { grid.replaceChildren(); $('planSummary').textContent = '줄 수와 한 줄 좌석 수를 넣으면 좌석표가 나옵니다.'; return; }
    grid.style.setProperty('--cols', cols + aisles.length);
    const cells = [];
    for (let r = 0; r < rows; r++) {
      const letter = String.fromCharCode(65 + r);
      cells.push(el('span', 'row', letter));
      for (let c = 1; c <= cols; c++) {
        const name = letter + c, seat = el('button', plan.sold.has(name) ? 'sold' : plan.off.has(name) ? 'off' : '', String(c));
        seat.type = 'button'; seat.dataset.seat = name; seat.disabled = plan.sold.has(name);
        seat.setAttribute('aria-label', `${letter}열 ${c}번` + (plan.sold.has(name) ? ' · 예매됨' : plan.off.has(name) ? ' · 팔지 않음' : ''));
        cells.push(seat);
        if (aisles.includes(c)) cells.push(el('span', 'aisle'));
      }
      cells.push(el('span', 'row', letter));
    }
    grid.replaceChildren(...cells);
    $('planSummary').textContent = `좌석표 ${rows * cols}석 · 팔지 않는 좌석 ${plan.off.size}석 · 예매 받을 좌석 ${rows * cols - plan.off.size}석` + (plan.sold.size ? ` · 이미 예매된 좌석 ${plan.sold.size}석` : '');
  }
  $('planGrid').onclick = event => {
    const seat = event.target.closest('button[data-seat]'); if (!seat || seat.disabled) return;
    const name = seat.dataset.seat; plan.off.has(name) ? plan.off.delete(name) : plan.off.add(name); drawPlan();
  };
  for (const name of ['rows', 'cols', 'aisles']) form.elements[name].oninput = drawPlan;
  // Only the fields of the chosen way of booking and of a paid show are shown and required.
  function arrange() {
    const chosen = form.elements.mode.value === '지정석', paid = Number(form.elements.price.value) > 0;
    for (const n of form.querySelectorAll('[data-first]')) n.hidden = chosen;
    for (const n of form.querySelectorAll('[data-chosen]')) n.hidden = !chosen;
    for (const n of form.querySelectorAll('[data-paid]')) n.hidden = !paid;
    form.elements.capacity.required = !chosen;
    for (const name of ['rows', 'cols']) form.elements[name].required = chosen;
    for (const name of ['bank', 'account', 'holder']) form.elements[name].required = paid;
    if (chosen) drawPlan();
  }
  form.elements.mode.onchange = arrange; form.elements.price.oninput = arrange;
  function open(show) {
    editing = show; form.reset(); viewing = '';
    for (const id of ['bookingsPanel', 'passwordPanel']) $(id).hidden = true;
    for (const name of ['title', 'titleEn', 'date', 'time', 'place', 'capacity', 'held', 'perMax', 'about', 'guide', 'state', 'booking', 'notify', 'mode', 'price', 'bank', 'account', 'holder', 'dueDays'])
      if (show && show[name] != null && show[name] !== '') form.elements[name].value = show[name];
    if (!show) { form.elements.place.value = '부산민속예술관 송유당'; form.elements.notify.value = data?.group?.email || ''; }
    const layout = show?.layout;
    form.elements.rows.value = layout?.rows || ''; form.elements.cols.value = layout?.cols || ''; form.elements.aisles.value = layout?.aisles?.join(', ') || '';
    plan.off = new Set(layout?.blocked || []); plan.sold = new Set(show?.taken || []);
    form.elements.date.min = data?.today || '';
    form.elements.banner.checked = !!show?.banner;
    poster = show?.poster || ''; $('posterFile').value = '';
    showPoster($('posterPreview'), poster, '포스터 미리 보기');
    arrange();
    $('editorTitle').textContent = show ? '공연 수정' : '공연 등록';
    $('editor').hidden = false; $('editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.elements.title.focus({ preventScroll: true });
  }
  $('newShow').onclick = () => open(null);
  for (const button of document.querySelectorAll('[data-close]')) button.onclick = () => { button.closest('section').hidden = true; if (button.closest('#bookingsPanel')) viewing = ''; };
  $('posterClear').onclick = () => { poster = ''; $('posterFile').value = ''; showPoster($('posterPreview'), '', ''); };

  // The browser shrinks the poster to a JPEG small enough for the office server (under about 400 KB).
  async function shrink(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 25 * 1024 * 1024) throw Error('POSTER_INVALID');
    const bitmap = await createImageBitmap(file).catch(() => { throw Error('POSTER_INVALID'); });
    let scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    for (let round = 0; round < 6; round++) {
      canvas.width = Math.max(40, Math.round(bitmap.width * scale)); canvas.height = Math.max(40, Math.round(bitmap.height * scale));
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.86, 0.78, 0.7, 0.62]) {
        const url = canvas.toDataURL('image/jpeg', quality), image = url.slice(url.indexOf(',') + 1);
        if (image.length <= 530000) return { image, width: canvas.width, height: canvas.height, url };
      }
      scale *= 0.8;
    }
    throw Error('POSTER_INVALID');
  }
  $('posterFile').onchange = async event => {
    const file = event.target.files[0]; if (!file) return;
    const save = form.querySelector('button[type=submit]');
    posterBusy = true; save.disabled = true; note('포스터를 줄여 올리는 중…');
    try {
      const small = await shrink(file);
      const img = el('img'); img.alt = '포스터 미리 보기'; img.src = small.url; $('posterPreview').replaceChildren(img);
      const result = await call('stage-poster', { image: small.image, width: small.width, height: small.height });
      poster = result.poster; posters.set(poster, Promise.resolve(small.url));
      note('포스터를 올렸습니다. ‘저장’을 눌러야 공연에 붙습니다.');
    } catch (error) { say(error); event.target.value = ''; showPoster($('posterPreview'), poster, '포스터 미리 보기'); }
    finally { posterBusy = false; save.disabled = false; }
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (posterBusy) return;
    if (!form.reportValidity()) return;
    const v = Object.fromEntries(new FormData(form)), chosen = v.mode === '지정석';
    if (!chosen && Number(v.held || 0) > Number(v.capacity)) { say('막아 둘 좌석이 전체 좌석보다 많습니다.'); return; }
    const size = planSize();
    if (chosen && size.rows * size.cols - plan.off.size < 1) { say('예매 받을 좌석이 한 석도 없습니다. 좌석표를 확인해 주세요.'); return; }
    const show = { id: editing?.id || '', version: editing?.version || '', title: v.title, titleEn: v.titleEn, date: v.date, time: v.time,
      place: v.place, capacity: chosen ? '' : v.capacity, held: chosen ? '' : v.held || '0', perMax: v.perMax, about: v.about, guide: v.guide, poster,
      banner: form.elements.banner.checked ? '예' : '', state: v.state, booking: v.booking, notify: v.notify.trim(),
      mode: v.mode, layout: chosen ? JSON.stringify({ ...size, blocked: [...plan.off].sort(seatOrder) }) : '',
      price: v.price || '0', bank: v.bank, account: v.account, holder: v.holder, dueDays: v.dueDays };
    const button = form.querySelector('button[type=submit]'); button.disabled = true; note('저장 중…');
    try { await call('stage-save', { show }); $('editor').hidden = true; editing = null; await load(); note('저장했습니다. 홈페이지에는 1분 안에 반영됩니다.'); }
    catch (error) { say(error); }
    finally { button.disabled = false; }
  };

  /* Bookings for one show */
  const phoneText = p => String(p || '').replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
  const timeText = t => new Date(t).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  const what = b => (b.seats ? b.seats.split(' ').join(', ') + ' · ' : '') + b.count + '매';
  async function setStatus(b, next, button, done) {
    button.disabled = true; note('저장 중…');
    try {
      const r = await call('stage-booking', { id: b.id, version: b.version, status: next, memo: b.memo || '' });
      await load();
      note(done + (r.mailed === true ? ' 관객에게 안내 메일을 보냈습니다.' : r.mailed === false ? ' 안내 메일은 보내지 못했습니다(하루 발송량 부족 등). 필요하면 관객에게 직접 알려 주세요.' : ''));
    } catch (error) { say(error); button.disabled = false; }
  }
  function bookings(id) {
    const show = data.shows.find(s => s.id === id); if (!show) return;
    viewing = id; $('editor').hidden = true; $('passwordPanel').hidden = true;
    const rows = data.bookings.filter(b => b.show === id).sort((a, b) => a.time.localeCompare(b.time));
    const sum = list => list.reduce((n, b) => n + b.count, 0), money = list => list.reduce((n, b) => n + b.amount, 0);
    const sure = rows.filter(b => b.status === '예매'), waiting = rows.filter(b => b.status === '입금 대기');
    $('bookingsTitle').textContent = show.title + ' 예매 명단';
    $('bookingsSummary').textContent = `${when(show)} · 예매 확정 ${sure.length}건 ${sum(sure)}석` + (waiting.length ? ` · 입금 대기 ${waiting.length}건 ${sum(waiting)}석` : '') +
      ` · 취소 ${rows.length - sure.length - waiting.length}건 · 남은 좌석 ${show.left}석` +
      (money(sure) || money(waiting) ? ` · 입금 확인 ${won(money(sure))}` + (money(waiting) ? ` · 입금 대기 ${won(money(waiting))}` : '') : '');
    const body = $('bookingRows'); body.replaceChildren();
    if (!rows.length) { const tr = el('tr'), td = el('td', 'muted', '아직 예매가 없습니다.'); td.colSpan = 8; tr.append(td); body.append(tr); }
    const now = nowKst();
    for (const b of rows) {
      const live = b.status !== '취소', tr = el('tr', !live ? 'cancelled' : b.status === '입금 대기' ? 'waiting' : ''), action = el('td'), acts = el('div', 'acts');
      const button = (label, cls, next, ask, done) => {
        const x = el('button', cls, label); x.type = 'button';
        x.onclick = () => { if (ask && !confirm(ask)) return; setStatus(b, next, x, done); };
        acts.append(x);
      };
      if (b.status === '입금 대기') button('입금 확인', 'confirm', '예매', `${b.payer || b.name} 님의 입금 ${won(b.amount)}을 확인했나요? 예매가 확정되고 관객에게 확정 메일이 갑니다.`, '입금을 확인해 예매를 확정했습니다.');
      if (live) button('취소', 'danger', '취소', `${b.name} 님의 ${what(b)} 예매를 취소할까요? 관객에게 취소 메일이 갑니다.`, '예매를 취소했습니다.');
      else button('되살리기', '', b.amount ? '입금 대기' : '예매', b.amount ? '이 예매를 입금 대기로 되살릴까요? 관객에게 입금 안내 메일이 다시 갑니다.' : '', '예매를 되살렸습니다.');
      action.append(acts);
      const cell = (text, cls) => el('td', cls || '', text);
      const state = cell(b.status);
      if (b.status === '입금 대기' && b.due) state.append(el('span', 'due' + (b.due < now ? ' late' : ''), (b.due < now ? '기한 지남 · ' : '기한 ') + b.due.slice(5).replace('-', '.')));
      tr.append(cell(b.id), cell(what(b)), cell(b.name), cell([b.email, phoneText(b.phone)].filter(Boolean).join(' · ')),
        cell(b.amount ? won(b.amount) + (b.payer ? ' · ' + b.payer : '') : '무료'), cell(timeText(b.time)), state, action);
      body.append(tr);
    }
    $('bookingsPanel').hidden = false; $('bookingsPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // A spreadsheet-safe CSV: a leading formula character is neutralised and Excel reads the BOM as UTF-8.
  $('csv').onclick = () => {
    const show = data?.shows.find(s => s.id === viewing); if (!show) return;
    const safe = value => { let s = String(value ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replaceAll('"', '""') + '"'; };
    const rows = [['예매번호', '공연명', '공연일', '시작 시각', '좌석', '매수', '이름', '이메일', '연락처', '금액', '입금자명', '입금 기한', '상태', '신청 시각', '메모']];
    for (const b of data.bookings.filter(x => x.show === viewing).sort((a, c) => a.time.localeCompare(c.time)))
      rows.push([b.id, show.title, show.date, show.time, b.seats, b.count, b.name, b.email, phoneText(b.phone), b.amount, b.payer, b.due, b.status,
        new Date(b.time).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }), b.memo]);
    const blob = new Blob(['﻿' + rows.map(r => r.map(safe).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const link = el('a'); link.href = URL.createObjectURL(blob); link.download = `송유당예매_${show.date}_${show.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 30)}.csv`;
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  };

  /* Password */
  $('passwordOpen').onclick = () => { $('editor').hidden = true; $('bookingsPanel').hidden = true; viewing = ''; $('passwordPanel').hidden = false; $('passwordForm').elements.current.focus(); };
  $('passwordForm').onsubmit = async event => {
    event.preventDefault();
    const f = event.currentTarget, button = f.querySelector('button[type=submit]');
    if (!f.reportValidity()) return;
    if (f.elements.next.value !== f.elements.again.value) { say('새 비밀번호 두 칸이 서로 다릅니다.'); return; }
    button.disabled = true; note('변경 중…');
    try { await call('stage-password', { current: f.elements.current.value, next: f.elements.next.value }); f.reset(); $('passwordPanel').hidden = true; note('비밀번호를 바꿨습니다. 다음 로그인부터 새 비밀번호를 쓰세요.'); }
    catch (error) { say(error.message === 'STAGE_LOGIN' ? '지금 비밀번호가 맞지 않습니다.' : error); }
    finally { button.disabled = false; }
  };

  if (auth?.session && auth.expires > Date.now()) { enter(auth); note('불러오는 중…'); load().then(() => note('')).catch(e => { if (auth) say(e); }); }
  else lock('');
})();
