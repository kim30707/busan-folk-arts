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
      const seats = el('p', 'seats', `남은 좌석 ${s.left}석 · 예매 ${s.booked}석 · 전체 ${s.capacity}석` + (s.held ? ` (막아 둔 좌석 ${s.held}석)` : ''));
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
  function open(show) {
    editing = show; form.reset(); viewing = '';
    for (const id of ['bookingsPanel', 'passwordPanel']) $(id).hidden = true;
    for (const name of ['title', 'titleEn', 'date', 'time', 'place', 'capacity', 'held', 'perMax', 'about', 'guide', 'state', 'booking', 'notify'])
      if (show && show[name] != null) form.elements[name].value = show[name];
    if (!show) { form.elements.place.value = '부산민속예술관 송유당'; form.elements.notify.value = data?.group?.email || ''; }
    form.elements.date.min = data?.today || '';
    form.elements.banner.checked = !!show?.banner;
    poster = show?.poster || ''; $('posterFile').value = '';
    showPoster($('posterPreview'), poster, '포스터 미리 보기');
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
    const v = Object.fromEntries(new FormData(form));
    if (Number(v.held || 0) > Number(v.capacity)) { say('막아 둘 좌석이 전체 좌석보다 많습니다.'); return; }
    const show = { id: editing?.id || '', version: editing?.version || '', title: v.title, titleEn: v.titleEn, date: v.date, time: v.time,
      place: v.place, capacity: v.capacity, held: v.held || '0', perMax: v.perMax, about: v.about, guide: v.guide, poster,
      banner: form.elements.banner.checked ? '예' : '', state: v.state, booking: v.booking, notify: v.notify };
    const button = form.querySelector('button[type=submit]'); button.disabled = true; note('저장 중…');
    try { await call('stage-save', { show }); $('editor').hidden = true; editing = null; await load(); note('저장했습니다. 홈페이지에는 1분 안에 반영됩니다.'); }
    catch (error) { say(error); }
    finally { button.disabled = false; }
  };

  /* Bookings for one show */
  function bookings(id) {
    const show = data.shows.find(s => s.id === id); if (!show) return;
    viewing = id; $('editor').hidden = true; $('passwordPanel').hidden = true;
    const rows = data.bookings.filter(b => b.show === id).sort((a, b) => a.time.localeCompare(b.time));
    const live = rows.filter(b => b.status === '예매');
    $('bookingsTitle').textContent = show.title + ' 예매 명단';
    $('bookingsSummary').textContent = `${when(show)} · 예매 ${live.length}건 ${live.reduce((n, b) => n + b.count, 0)}석 · 취소 ${rows.length - live.length}건 · 남은 좌석 ${show.left}석`;
    const body = $('bookingRows'); body.replaceChildren();
    if (!rows.length) { const tr = el('tr'), td = el('td', 'muted', '아직 예매가 없습니다.'); td.colSpan = 7; tr.append(td); body.append(tr); }
    for (const b of rows) {
      const tr = el('tr', b.status === '예매' ? '' : 'cancelled'), action = el('td'), button = el('button', b.status === '예매' ? 'danger' : '', b.status === '예매' ? '취소' : '되살리기');
      button.type = 'button';
      button.onclick = async () => {
        const next = b.status === '예매' ? '취소' : '예매';
        if (next === '취소' && !confirm(`${b.name} 님의 ${b.count}매 예매를 취소할까요?`)) return;
        button.disabled = true; note('저장 중…');
        try { await call('stage-booking', { id: b.id, version: b.version, status: next, memo: b.memo || '' }); await load(); note(next === '취소' ? '예매를 취소했습니다.' : '예매를 되살렸습니다.'); }
        catch (error) { say(error); button.disabled = false; }
      };
      action.append(button);
      const cell = (text, cls) => el('td', cls || '', text);
      tr.append(cell(b.id), cell(b.count + '매', 'num'), cell(b.name), cell(b.phone.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3')),
        cell(new Date(b.time).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })), cell(b.status), action);
      body.append(tr);
    }
    $('bookingsPanel').hidden = false; $('bookingsPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // A spreadsheet-safe CSV: a leading formula character is neutralised and Excel reads the BOM as UTF-8.
  $('csv').onclick = () => {
    const show = data?.shows.find(s => s.id === viewing); if (!show) return;
    const safe = value => { let s = String(value ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replaceAll('"', '""') + '"'; };
    const rows = [['예매번호', '공연명', '공연일', '시작 시각', '이름', '연락처', '매수', '상태', '신청 시각', '메모']];
    for (const b of data.bookings.filter(x => x.show === viewing).sort((a, c) => a.time.localeCompare(c.time)))
      rows.push([b.id, show.title, show.date, show.time, b.name, b.phone.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3'), b.count, b.status,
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
