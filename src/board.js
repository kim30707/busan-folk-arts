'use strict';
// The promotion status board. It signs in with the office password (or the session the admin page already opened
// in this tab), then reads the board data with the office command adminBoard and records search checks and
// promotions with adminBoardCheck and adminBoardPromo.
(function () {
  const data = JSON.parse(document.getElementById('board-data').textContent);
  const $ = id => document.getElementById(id);
  const sourceName = Object.fromEntries(data.sources);
  const searchSources = ['naver', 'google', 'daum', 'bing', 'other-search', 'ai'];
  const number = n => Number(n || 0).toLocaleString('ko-KR');
  const read = (store, key) => { try { return window[store].getItem(key) || ''; } catch (error) { return ''; } };
  const write = (store, key, value) => { try { if (value) window[store].setItem(key, value); else window[store].removeItem(key); } catch (error) { /* private mode */ } };
  const today = () => { const d = new Date(Date.now() + 9 * 3600000); return d.toISOString().slice(0, 10); };
  const el = (tag, attrs, ...children) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) { if (v == null || v === false) continue; if (k === 'class') node.className = v; else if (k === 'text') node.textContent = v; else node.setAttribute(k, v === true ? '' : v); }
    for (const child of children.flat()) if (child != null) node.append(child.nodeType ? child : String(child));
    return node;
  };
  const messages = {
    OFFICE_PASSWORD: '비밀번호가 맞지 않습니다.', OFFICE_WAIT: '입력 횟수를 초과했습니다. 10분 후 다시 시도해 주세요.',
    OFFICE_EXPIRED: '로그인 시간이 지났습니다. 관리자 비밀번호를 다시 입력하세요.', INVALID: '입력한 내용과 길이를 확인해 주세요.',
    BUSY: '다른 저장이 진행 중입니다. 잠시 후 다시 시도해 주세요.', RATE_LIMIT: '짧은 시간에 너무 많이 요청했습니다. 잠시 후 다시 시도해 주세요.',
    UNAVAILABLE: '운영 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.',
  };
  const explain = error => messages[String(error && error.message)] || messages.UNAVAILABLE;

  async function request(body) {
    const response = await fetch(data.api, { method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) });
    if (!response.ok) throw Error('UNAVAILABLE');
    const result = await response.json();
    if (!result.ok) throw Error(result.code || 'UNAVAILABLE');
    return result;
  }
  let session = '';
  function savedSession() {
    try { const auth = JSON.parse(read('sessionStorage', 'folkOfficeSession') || 'null'); return auth && auth.expires > Date.now() && /^[a-f0-9]{64}$/.test(auth.session) ? auth.session : ''; }
    catch (error) { return ''; }
  }
  async function command(operation, payload) {
    try { return (await request({ action: 'office-web-command', session, operation, data: payload || {} })).result; }
    catch (error) {
      if (error.message === 'OFFICE_EXPIRED') { write('sessionStorage', 'folkOfficeSession', ''); showLogin(messages.OFFICE_EXPIRED); }
      throw error;
    }
  }
  function showLogin(note) {
    session = ''; $('board').hidden = true; $('signOut').hidden = true; $('boardLogin').hidden = false;
    $('loginStatus').textContent = note || ''; $('boardPassword').focus();
  }
  async function open(newSession) {
    session = newSession; $('boardLogin').hidden = true; $('board').hidden = false; $('signOut').hidden = false;
    // The office's own visits would skew the counts; this device stops counting itself unless the office turns it back on.
    if (!read('localStorage', 'folkNoCountChosen')) write('localStorage', 'folkNoCount', '1');
    $('noCount').checked = read('localStorage', 'folkNoCount') === '1';
    await load();
  }
  $('boardLogin').addEventListener('submit', async event => {
    event.preventDefault();
    const password = $('boardPassword').value, button = event.target.querySelector('button');
    if (!password) { $('loginStatus').textContent = '관리자 비밀번호를 입력하세요.'; return; }
    button.disabled = true; $('loginStatus').textContent = '확인하는 중입니다…';
    try {
      const auth = await request({ action: 'office-web-login', password, device: read('localStorage', 'folkOfficeDevice'), pair: '', remember: false });
      if (auth.device) write('localStorage', 'folkOfficeDevice', auth.device);
      write('sessionStorage', 'folkOfficeSession', JSON.stringify({ session: auth.session, expires: auth.expires }));
      $('boardPassword').value = ''; $('loginStatus').textContent = '';
      await open(auth.session);
    } catch (error) { $('loginStatus').textContent = explain(error); }
    finally { button.disabled = false; }
  });
  $('signOut').addEventListener('click', async () => {
    try { await request({ action: 'office-web-logout', session, forget: '' }); } catch (error) { /* already ended */ }
    write('sessionStorage', 'folkOfficeSession', ''); showLogin('로그아웃했습니다.');
  });
  $('noCount').addEventListener('change', event => {
    write('localStorage', 'folkNoCountChosen', '1'); write('localStorage', 'folkNoCount', event.target.checked ? '1' : '');
  });

  // ----- Reading and drawing the board -----
  let days = 30, board = null, shows = {};
  const pageLabel = key => {
    const english = key.startsWith('en/'), slug = key.replace(/^en\//, '');
    let name = data.pages[slug] || slug;
    const show = slug.match(/^show-(s[a-f0-9]{12})$/);
    if (show) name = '공연 상세 · ' + (shows[show[1].toUpperCase()] || show[1].toUpperCase());
    return (english ? '(영문) ' : '') + name;
  };
  const change = (now, before) => {
    if (!before && !now) return '';
    if (!before) return '지난 기간 기록 없음';
    const diff = now - before, rate = Math.round(diff / before * 100);
    return diff === 0 ? '지난 기간과 같음' : `지난 기간보다 ${diff > 0 ? '▲' : '▼'} ${number(Math.abs(diff))} (${diff > 0 ? '+' : ''}${rate}%)`;
  };
  const tile = (title, value, note, extra) => el('div', { class: 'tile' }, el('p', { class: 'tile-title', text: title }), el('p', { class: 'tile-value', text: value }), note ? el('p', { class: 'tile-note', text: note }) : null, extra || null);
  function table(node, head, rows, empty) {
    node.replaceChildren(el('thead', null, el('tr', null, head.map((h, i) => el('th', { scope: 'col', class: i ? 'num' : null, text: h })))),
      el('tbody', null, rows.length ? rows.map(cells => el('tr', null, cells.map((cell, i) => i === 0 ? el('th', { scope: 'row' }, cell) : el('td', { class: typeof cell === 'number' || /^[\d,]+$/.test(String(cell)) ? 'num' : null }, typeof cell === 'number' ? number(cell) : cell))))
        : el('tr', null, el('td', { colspan: String(head.length), class: 'empty', text: empty || '아직 기록이 없습니다.' }))));
  }
  const share = (value, total) => el('span', { class: 'share' }, el('span', { class: 'share-bar', style: `inline-size:${total ? Math.max(2, value / total * 100) : 0}%` }), el('span', { text: total ? Math.round(value / total * 100) + '%' : '0%' }));

  async function load() {
    $('boardStatus').textContent = '불러오는 중입니다…';
    try {
      board = await command('adminBoard', { days });
      $('boardStatus').textContent = '';
      draw();
      $('boardStatus').textContent = `${new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}에 불러왔습니다.`;
    } catch (error) { $('boardStatus').textContent = explain(error); }
  }
  function draw() {
    const b = board, t = b.total, e = b.earlier;
    $('periodLine').textContent = `${b.from} ~ ${b.to} (${b.days}일) · 괄호 안은 바로 앞 ${b.days}일과 비교`;
    const searchVisits = b.sources.filter(s => searchSources.includes(s.key)).reduce((n, s) => n + s.visits, 0);
    const done = t.inquiry + t.hire + t.booking, doneBefore = e.inquiry + e.hire + e.booking;
    $('tiles').replaceChildren(
      tile('방문', number(t.visits), change(t.visits, e.visits)),
      tile('페이지 보기', number(t.views), change(t.views, e.views)),
      tile('검색·AI로 온 방문', number(searchVisits), t.visits ? `전체 방문의 ${Math.round(searchVisits / t.visits * 100)}%` : ''),
      tile('홈페이지에서 보낸 문의·대관·예매', number(done), `문의 ${number(t.inquiry)} · 대관 ${number(t.hire)} · 예매 ${number(t.booking)} · ${change(done, doneBefore)}`));
    drawDaily(b.daily, b.days);
    const totalVisits = Math.max(1, t.visits);
    table($('sourceTable'), ['들어온 곳', '방문', '비율', '보기', '문의·예매'],
      b.sources.map(s => [sourceName[s.key] || s.key, s.visits, share(s.visits, totalVisits), s.views, s.actions]));
    table($('siteTable'), ['사이트', '방문'], b.sites.map(s => [s.key, s.visits]));
    table($('pageTable'), ['페이지', '보기', '첫 방문'], b.pages.map(p => [pageLabel(p.key), p.views, p.visits]));
    const campaigns = {};
    for (const c of b.campaigns) { const [name] = c.key.split('\u0001'); const v = campaigns[name] || (campaigns[name] = { visits: 0, views: 0, actions: 0, media: [] }); v.visits += c.visits; v.views += c.views; v.actions += c.actions; v.media.push(c.key.split('\u0001')[1] || ''); }
    table($('campaignTable'), ['홍보 이름', '방문', '보기', '문의·예매'], Object.entries(campaigns).map(([name, v]) => [name, v.visits, v.views, v.actions]), '홍보 링크로 들어온 방문이 아직 없습니다.');
    const devices = { mobile: '휴대폰', tablet: '태블릿', desktop: '컴퓨터' }, langs = { ko: '한국어', en: '영문' };
    const list = (rows, names) => rows.map(r => `${names[r.key] || r.key} ${number(r.visits)}`).join(' · ') || '기록 없음';
    $('deviceLine').textContent = `${list(b.devices, devices)} / ${list(b.languages, langs)}`;
    const q = b.enquiries, waiting = (q.byStatus['접수'] || 0) + (q.byStatus['검토중'] || 0);
    $('enquiryTiles').replaceChildren(
      tile('기간 중 들어온 문의', number(q.total), change(q.total, q.earlier)),
      tile('아직 회신 전', number(waiting), '접수·검토중 상태'),
      tile('회신 완료·종료', number((q.byStatus['회신완료'] || 0) + (q.byStatus['종료'] || 0)), ''));
    table($('programTable'), ['종목·대상', '문의'], Object.entries(q.byProgram).sort((a, b2) => b2[1] - a[1]).map(([k, n]) => [data.programs[k] || k, n]), '기간 중 들어온 문의가 없습니다.');
    drawTerms(); drawChecks(); drawPromos(campaigns);
  }

  // One series (visits a day), so one hue and no legend; every bar has a hover and focus label; the table is below.
  function drawDaily(daily, span) {
    const weekly = span > 120, bins = [];
    if (weekly) { for (let i = 0; i < daily.length; i += 7) { const part = daily.slice(i, i + 7); bins.push({ label: part[0].day + ' 주', from: part[0].day, visits: part.reduce((n, d) => n + d.visits, 0), views: part.reduce((n, d) => n + d.views, 0) }); } }
    else daily.forEach(d => bins.push({ label: d.day, from: d.day, visits: d.visits, views: d.views }));
    $('chartTitle').textContent = weekly ? '주별 방문 수' : '하루 방문 수';
    const W = 960, H = 200, top = 12, bottom = 26, left = 34, plot = H - top - bottom;
    const max = Math.max(4, ...bins.map(b => b.visits)), step = Math.pow(10, Math.floor(Math.log10(max))), ceil = Math.ceil(max / step) * step;
    const slot = (W - left) / bins.length, bar = Math.max(1, slot - 2);
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `${weekly ? '주별' : '하루'} 방문 수 막대그래프, 가장 많은 날 ${number(Math.max(...bins.map(b => b.visits)))}명`);
    const add = (tag, attrs, parent) => { const n = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); (parent || svg).append(n); return n; };
    for (const f of [0, 0.5, 1]) {
      const y = top + plot - plot * f;
      add('line', { x1: left, x2: W, y1: y, y2: y, class: f ? 'grid' : 'base' });
      add('text', { x: left - 6, y: y + 4, 'text-anchor': 'end', class: 'axis' }).textContent = number(Math.round(ceil * f));
    }
    const tip = $('dailyChart').querySelector('.tip') || el('div', { class: 'tip', role: 'status' });
    bins.forEach((b, i) => {
      const h = b.visits ? Math.max(2, plot * b.visits / ceil) : 0, x = left + i * slot + 1, y = top + plot - h, r = Math.min(4, bar / 2, h);
      if (h) add('path', { class: 'bar', d: `M${x},${top + plot}V${y + r}Q${x},${y} ${x + r},${y}H${x + bar - r}Q${x + bar},${y} ${x + bar},${y + r}V${top + plot}Z` });
      const hit = add('rect', { x: left + i * slot, y: top, width: slot, height: plot, class: 'hit', tabindex: '0', 'aria-label': `${b.label} 방문 ${b.visits}, 보기 ${b.views}` });
      const show = () => { tip.textContent = `${b.label} · 방문 ${number(b.visits)} · 보기 ${number(b.views)}`; tip.style.left = `${(left + i * slot + slot / 2) / W * 100}%`; tip.hidden = false; };
      hit.addEventListener('pointerenter', show); hit.addEventListener('focus', show);
      hit.addEventListener('pointerleave', () => { tip.hidden = true; }); hit.addEventListener('blur', () => { tip.hidden = true; });
    });
    const ticks = [0, Math.floor((bins.length - 1) / 2), bins.length - 1];
    for (const i of [...new Set(ticks)]) add('text', { x: left + i * slot + slot / 2, y: H - 8, 'text-anchor': i === 0 ? 'start' : i === bins.length - 1 ? 'end' : 'middle', class: 'axis' }).textContent = bins[i].from.slice(5).replace('-', '.');
    tip.hidden = true;
    $('dailyChart').replaceChildren(svg, tip);
    table($('dailyTable'), [weekly ? '주 시작일' : '날짜', '방문', '보기', '문의', '대관', '예매'],
      (weekly ? bins.map(b => [b.from, b.visits, b.views, '', '', '']) : daily.map(d => [d.day, d.visits, d.views, d.inquiry, d.hire, d.booking])).reverse());
  }

  // ----- Search phrases from the original keyword plan: where each stands, open it on each engine, record the result -----
  const enc = encodeURIComponent;
  const searchEngines = [
    ['네이버', q => 'https://search.naver.com/search.naver?query=' + enc(q)],
    ['구글', q => 'https://www.google.com/search?hl=ko&gl=kr&q=' + enc(q)],
    ['다음', q => 'https://search.daum.net/search?q=' + enc(q)],
    ['빙', q => 'https://www.bing.com/search?q=' + enc(q)],
  ];
  const aiEngines = [
    ['챗GPT', q => 'https://chatgpt.com/?q=' + enc(q)],
    ['퍼플렉시티', q => 'https://www.perplexity.ai/search?q=' + enc(q)],
    ['제미나이', () => 'https://gemini.google.com/app'],
  ];
  const placeName = { title: '페이지 제목', head: '큰 제목·설명', text: '본문', part: '단어 일부만', none: '페이지에 없음' };
  const norm = text => String(text).toLowerCase().replace(/\s+/g, '');
  function googleFor(term) {
    const g = board && board.google; if (!g) return null;
    return g.queries.find(q => norm(q.query) === norm(term)) || null;
  }
  function latest(term, engine) { return board.checks.find(c => c.term === term && c.engine === engine); }
  function engineLinks(term, list, ai) {
    return el('span', { class: 'engines' }, list.map(([name, url]) => {
      const last = latest(term, name);
      const link = el('a', { href: url(term), target: '_blank', rel: 'noopener noreferrer', class: last ? 'checked' : null, title: last ? `${last.day} 기록: ${last.result}` : name + '에서 확인' }, name, last ? el('small', { text: ' ' + last.result }) : null);
      if (ai) link.addEventListener('click', () => { navigator.clipboard?.writeText(term).then(() => { $('boardStatus').textContent = `${name}에 붙여 넣을 질문을 복사했습니다.`; }).catch(() => {}); });
      return link;
    }));
  }
  function recordButton(term, category) {
    const button = el('button', { type: 'button', class: 'quiet small', text: '기록' });
    button.addEventListener('click', () => {
      const form = $('checkForm');
      form.category.value = category; fillTerms(); form.term.value = term;
      form.engine.value = /\?$/.test(term) ? '챗GPT' : '네이버';
      form.scrollIntoView({ behavior: 'smooth', block: 'center' }); form.result.focus({ preventScroll: true });
    });
    return button;
  }
  function phraseRow(term, place, category, main) {
    const g = googleFor(term);
    const google = g ? el('span', { class: 'gsc', title: `구글 서치 콘솔 ${board.google.from}~${board.google.to}` },
      `구글 평균 ${g.position}위`, g.before != null ? el('small', { text: g.before > g.position ? ` ▲${Math.round((g.before - g.position) * 10) / 10}` : g.before < g.position ? ` ▼${Math.round((g.position - g.before) * 10) / 10}` : ' –' }) : null,
      el('small', { text: ` · 노출 ${number(g.impressions)} · 클릭 ${number(g.clicks)}` })) : null;
    return el('li', { class: main ? 'main' : null },
      el('span', { class: 'term' }, term, main ? el('em', { text: '대표' }) : null),
      el('span', { class: 'place place-' + (place || 'none'), text: placeName[place || 'none'] }),
      engineLinks(term, searchEngines), google, recordButton(term, category));
  }
  function drawTerms() {
    const strongPlace = p => ['title', 'head', 'text'].includes(p);
    let total = 0, strong = 0, ranked = 0;
    const groups = data.terms.map(g => {
      const cov = data.coverage[g.key] || { ko: [], en: [] }, ko = g.ko.map((t, i) => [t, cov.ko[i]]).filter(([t]) => t !== g.main);
      const en = g.en.map((t, i) => [t, cov.en[i]]).filter(([t]) => t !== g.mainEn);
      const here = [cov.main, ...ko.map(x => x[1])].filter(strongPlace).length, count = ko.length + 1;
      total += count; strong += here; ranked += [g.main, ...ko.map(x => x[0])].filter(t => googleFor(t)).length;
      return el('details', { class: 'board-card term-group', open: g.priority === 1 && !g.added || null },
        el('summary', null, el('strong', { text: g.label }), el('span', { class: 'badge' + (g.added ? ' added' : ''), text: g.added ? '추가' : g.priority + '순위' }),
          el('span', { class: 'summary-main', text: g.main }), el('span', { class: 'meter', text: `페이지 반영 ${here}/${count}` })),
        el('p', { class: 'board-note' }, el('a', { href: (g.page === 'index' ? './' : g.page + '.html'), target: '_blank', rel: 'noopener', text: data.pages[g.page] || g.page }), ' · ' + g.focus),
        el('div', { class: 'ai-check' }, el('span', { class: 'ai-label', text: 'AI 대표 질문' }), el('q', { text: g.question }), engineLinks(g.question, aiEngines, true), recordButton(g.question, g.label)),
        el('ul', null, phraseRow(g.main, cov.main, g.label, true), ...ko.map(([t, place]) => phraseRow(t, place, g.label))),
        el('details', { class: 'en-terms' }, el('summary', { text: `영문 검색어 ${en.length + 1}개` }),
          el('ul', null, phraseRow(g.mainEn, cov.mainEn, g.label, true), ...en.map(([t, place]) => phraseRow(t, place, g.label)))));
    });
    $('termSummary').textContent = `한국어 검색어 ${number(total)}개 중 ${number(strong)}개가 해당 페이지의 제목·설명·본문에 모두 들어 있습니다.` +
      (board.google ? ` 구글 서치 콘솔에 나온 검색어 ${number(ranked)}개 (${board.google.from}~${board.google.to}, ${board.google.copied} 가져옴).` : ' 구글 순위: 검색 콘솔에서 직접 확인.');
    $('termGroups').replaceChildren(...groups);
    const g = board.google;
    table($('googleTable'), ['구글 검색어', '평균 순위', '지난주', '노출', '클릭', '페이지'], g ? g.queries.slice(0, 40).map(q =>
      [q.query, q.position, q.before == null ? '-' : q.before, q.impressions, q.clicks, pageLabel(q.page.replace(/^\//, '').replace(/\.html$/, '') || 'index')]) : [],
      g ? '서치 콘솔에 아직 검색어가 없습니다. 새 홈페이지는 색인 후 몇 주가 걸립니다.' : '검색 콘솔에서 직접 확인 (구글 서치 콘솔 → 실적 → 검색어)');
  }
  function fillTerms() {
    const form = $('checkForm'), group = data.terms.find(g => g.label === form.category.value) || data.terms[0];
    const phrases = [...new Set([group.main, ...group.ko, group.mainEn, ...group.en])];
    form.term.replaceChildren(...phrases.map(t => el('option', { text: t })), el('option', { value: group.question, text: 'AI 질문: ' + group.question }));
  }
  function drawChecks() {
    table($('checkTable'), ['검색 문구', '날짜', '엔진', '결과', '메모', ''], board.checks.slice(0, 80).map(c => [c.term, c.day, c.engine, c.result, c.memo,
      removeButton(() => command('adminBoardCheck', { remove: c.id }))]), '아직 점검 기록이 없습니다.');
  }
  function removeButton(remove) {
    const button = el('button', { type: 'button', class: 'quiet small', text: '지우기' });
    button.addEventListener('click', async () => {
      if (!confirm('이 기록을 지울까요?')) return;
      button.disabled = true;
      try { await remove(); await load(); } catch (error) { $('boardStatus').textContent = explain(error); button.disabled = false; }
    });
    return button;
  }
  async function save(form, operation, payload) {
    const status = form.querySelector('.form-status'), button = form.querySelector('button[type=submit]');
    button.disabled = true; status.textContent = '저장하는 중입니다…';
    try { await command(operation, payload); status.textContent = '저장했습니다.'; form.reset(); form.day.value = today(); await load(); }
    catch (error) { status.textContent = explain(error); }
    finally { button.disabled = false; }
  }
  const checkForm = $('checkForm');
  checkForm.category.replaceChildren(...data.terms.map(g => el('option', { text: g.label })));
  checkForm.category.addEventListener('change', fillTerms); fillTerms();
  checkForm.addEventListener('reset', () => setTimeout(fillTerms));
  checkForm.addEventListener('submit', event => {
    event.preventDefault(); const f = checkForm;
    save(f, 'adminBoardCheck', { day: f.day.value, category: f.category.value, term: f.term.value, engine: f.engine.value, result: f.result.value.trim(), memo: f.memo.value.trim() });
  });

  // ----- Promotion links and records -----
  const linkForm = $('linkForm');
  linkForm.page.replaceChildren(...data.linkPages.map(([slug, label]) => el('option', { value: slug, text: label })));
  let made = '';
  linkForm.addEventListener('submit', event => {
    event.preventDefault();
    const [source, medium] = linkForm.channel.value.split('|'), name = linkForm.campaign.value.trim();
    if (!name) { linkForm.campaign.focus(); return; }
    const page = linkForm.page.value, url = new URL(page === 'index' ? '' : page + '.html', data.site);
    url.searchParams.set('utm_source', source); url.searchParams.set('utm_medium', medium); url.searchParams.set('utm_campaign', name);
    made = url.href; linkForm.link.value = made;
    $('copyLink').disabled = false; $('useLink').disabled = false;
  });
  $('copyLink').addEventListener('click', () => {
    navigator.clipboard?.writeText(made).then(() => { $('copyLink').textContent = '복사했습니다'; setTimeout(() => { $('copyLink').textContent = '복사'; }, 2000); })
      .catch(() => { $('boardStatus').textContent = '복사하지 못했습니다. 링크를 길게 눌러 복사해 주세요.'; });
  });
  $('useLink').addEventListener('click', () => {
    const f = $('promoForm');
    f.link.value = made; f.campaign.value = linkForm.campaign.value.trim();
    f.channel.value = linkForm.channel.selectedOptions[0].textContent; f.day.value = today();
    f.scrollIntoView({ behavior: 'smooth', block: 'center' }); f.text.focus({ preventScroll: true });
  });
  const promoForm = $('promoForm');
  promoForm.addEventListener('submit', event => {
    event.preventDefault(); const f = promoForm;
    save(f, 'adminBoardPromo', { day: f.day.value, channel: f.channel.value.trim(), text: f.text.value.trim(), campaign: f.campaign.value.trim(), link: f.link.value.trim(), memo: f.memo.value.trim() });
  });
  function drawPromos(campaigns) {
    table($('promoTable'), ['내용', '날짜', '채널', '홍보 이름', '기간 중 방문', '문의·예매', ''], board.promos.slice(0, 60).map(p => {
      const c = campaigns[p.campaign] || { visits: 0, actions: 0 };
      const text = p.link ? el('a', { href: p.link, target: '_blank', rel: 'noopener noreferrer', text: p.text }) : p.text;
      return [text, p.day, p.channel, p.campaign || '-', p.campaign ? c.visits : '-', p.campaign ? c.actions : '-', removeButton(() => command('adminBoardPromo', { remove: p.id }))];
    }), '아직 홍보 기록이 없습니다.');
  }

  document.querySelectorAll('.periods button').forEach(button => button.addEventListener('click', () => {
    days = Number(button.dataset.days);
    document.querySelectorAll('.periods button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    load();
  }));
  $('reload').addEventListener('click', load);
  for (const form of [checkForm, promoForm]) form.day.value = today();

  // Show titles for show pages, from the public show list; the board works without them.
  fetch(data.api + '?view=stage', { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(r => r.json())
    .then(feed => { for (const s of feed.shows || []) shows[s.id] = s.title; if (board) draw(); }).catch(() => {});
  const existing = savedSession();
  if (existing) open(existing); else showLogin();
})();
