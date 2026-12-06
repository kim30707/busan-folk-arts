// Travel-trade partner page: application, email-code sign-in and the partner-only rates and files.
// Everything shown after sign-in comes from the backend for an approved session; nothing is built in.
(() => {
  const root = document.querySelector('[data-partner-page]');
  if (!root) return;
  const api = document.querySelector('meta[name="association-api"]').content;
  const text = JSON.parse(document.getElementById('partner-text').textContent);
  const KEY = 'busan-folk-arts:partner:v1';
  const TOKEN = /^(?:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}){2}$/i;
  const $ = selector => root.querySelector(selector);
  const area = $('#partner-area'), publicParts = root.querySelectorAll('[data-partner-public]');
  const applyForm = $('#partner-apply-form'), emailForm = $('#partner-email-form'), codeForm = $('#partner-code-form');
  const applyResult = $('[data-apply-result]'), signinResult = $('[data-signin-result]');
  const day = value => {
    const date = new Date(Number(value));
    return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(text.locale, {dateStyle:'long', timeZone:'Asia/Seoul'}).format(date) : '';
  };
  const won = value => Number(value).toLocaleString('ko-KR') + (text.locale === 'ko-KR' ? '원' : ' KRW');
  const el = (tag, content, cls) => { const node = document.createElement(tag); if (content != null) node.textContent = content; if (cls) node.className = cls; return node; };

  async function post(body) {
    const response = await fetch(api, {method:'POST', headers:{'Content-Type':'text/plain;charset=UTF-8'}, body:JSON.stringify(body),
      credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store', signal:AbortSignal.timeout(35000)});
    if (!response.ok) throw Error('UNAVAILABLE');
    const data = await response.json();
    if (!data || data.ok !== true) throw Error(data && data.code || 'UNAVAILABLE');
    return data;
  }
  function saved() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (value && TOKEN.test(value.token) && value.expires > Date.now()) return value;
    } catch {}
    forget();
    return null;
  }
  function forget() { try { localStorage.removeItem(KEY); } catch {} }
  function remember(token, expires) { try { localStorage.setItem(KEY, JSON.stringify({token, expires})); } catch {} }

  function showPublic(message) {
    area.hidden = true;
    for (const part of publicParts) part.hidden = false;
    if (message) { signinResult.textContent = message; }
  }
  function showArea() {
    area.hidden = false;
    for (const part of publicParts) part.hidden = true;
  }

  // --- Partner-only view ------------------------------------------------------------------

  function price(cell, admission, invitation, fallback) {
    const lines = [];
    if (admission) lines.push([text.person, won(admission)]);
    if (invitation) lines.push([text.booking, won(invitation)]);
    if (!lines.length) { cell.append(el('span', fallback, 'partner-muted')); return; }
    for (const [label, amount] of lines) { const line = el('span', null, 'partner-amount'); line.append(el('small', label), el('b', amount)); cell.append(line); }
  }
  function drawRates(rates) {
    const box = $('[data-partner-rates]');
    box.replaceChildren();
    const priced = rates.filter(row => row.admission || row.invitation);
    if (!priced.length) { box.append(el('p', text.noRates, 'partner-empty')); return; }
    const table = el('table', null, 'partner-rates'), head = el('thead'), body = el('tbody'), tr = el('tr');
    const labels = text.locale === 'ko-KR' ? ['프로그램','공개 정찰가','여행사 단가','조건'] : ['Programme','Public fee','Partner rate','Terms'];
    for (const label of labels) {
      const th = el('th', label); th.scope = 'col'; tr.append(th);
    }
    head.append(tr);
    for (const row of rates) {
      const line = el('tr'), name = el('th', text.names[row.key] || row.name); name.scope = 'row';
      const listed = el('td'), partner = el('td', null, 'partner-rate'), note = el('td', (text.locale === 'ko-KR' ? row.note : row.noteEn || row.note) || '');
      price(listed, row.listedAdmission, row.listedInvitation, text.none);
      price(partner, row.admission, row.invitation, text.ask);
      [listed.dataset.label, partner.dataset.label, note.dataset.label] = labels.slice(1);
      line.append(name, listed, partner, note);
      body.append(line);
    }
    table.append(head, body);
    const wrap = el('div', null, 'partner-table-wrap');
    wrap.append(table);
    box.append(wrap);
  }
  function drawFiles(files) {
    const list = $('[data-partner-files]');
    list.replaceChildren();
    const usable = files.filter(file => /^https:\/\/[^\s<>"']+$/i.test(file.url || ''));
    if (!usable.length) { list.append(el('li', text.noFiles, 'partner-empty')); return; }
    const english = text.locale !== 'ko-KR';
    for (const file of usable) {
      const item = el('li'), body = el('div');
      if (file.kind) body.append(el('span', file.kind, 'partner-kind'));
      body.append(el('h4', english && file.titleEn || file.title));
      const about = english && file.aboutEn || file.about;
      if (about) body.append(el('p', about));
      const link = el('a', text.open, 'button outline');
      link.href = file.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      item.append(body, link);
      list.append(item);
    }
  }
  async function load() {
    const session = saved();
    if (!session) { showPublic(); return; }
    showArea();
    $('[data-partner-company]').textContent = text.loading;
    try {
      const data = await post({action:'partner-data', token:session.token});
      $('[data-partner-company]').textContent = data.partner.company;
      const until = day(data.expires), updated = data.updated > 0 ? day(data.updated) : '';
      $('[data-partner-until]').textContent = until ? text.until.replace('{date}', until) : '';
      $('[data-partner-updated]').textContent = updated ? text.asOf.replace('{date}', updated) : '';
      drawRates(Array.isArray(data.rates) ? data.rates : []);
      drawFiles(Array.isArray(data.files) ? data.files : []);
    } catch (error) {
      if (error.message === 'SESSION_EXPIRED') { forget(); showPublic(text.expired); }
      else { showPublic(text.failed); }
    }
  }
  $('[data-partner-logout]').addEventListener('click', async () => {
    const session = saved();
    forget();
    showPublic();
    if (session) { try { await post({action:'partner-logout', token:session.token}); } catch {} }
  });

  // --- Application --------------------------------------------------------------------------

  let requestId;
  try { requestId = sessionStorage.getItem('busan-folk-partner-id'); } catch {}
  if (!requestId) requestId = crypto.randomUUID();
  try { sessionStorage.setItem('busan-folk-partner-id', requestId); } catch {}
  const applyButton = applyForm.querySelector('[type=submit]');
  applyForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (applyButton.disabled || !applyForm.reportValidity()) return;
    const payload = Object.fromEntries(new FormData(applyForm));
    for (const key of Object.keys(payload)) if (typeof payload[key] === 'string') payload[key] = payload[key].trim();
    if (!payload.company || !payload.contact) { applyForm.reportValidity(); return; }
    delete payload.consent;
    Object.assign(payload, {action:'partner-apply', consent:'2026-12-07', requestId});
    applyButton.disabled = true; applyResult.textContent = text.sending;
    try {
      await post(payload);
      applyResult.textContent = text.applied;
      emailForm.elements.email.value = payload.email;
      applyForm.reset();
      requestId = crypto.randomUUID();
      try { sessionStorage.setItem('busan-folk-partner-id', requestId); } catch {}
    } catch (error) {
      applyResult.textContent = error.message === 'RATE_LIMIT' ? text.limited : text.failed;
    } finally { applyButton.disabled = false; applyResult.focus(); }
  });

  // --- Email-code sign-in -------------------------------------------------------------------

  let address = '';
  async function requestCode(button) {
    button.disabled = true; signinResult.textContent = text.sending;
    try {
      await post({action:'partner-code', email:address});
      emailForm.hidden = true; codeForm.hidden = false;
      $('[data-code-for]').textContent = text.codeFor.replace('{email}', address);
      signinResult.textContent = text.codeSent;
      codeForm.elements.code.value = '';
      codeForm.elements.code.focus();
    } catch (error) {
      signinResult.textContent = error.message === 'RATE_LIMIT' ? text.limited : text.failed;
    } finally { button.disabled = false; }
  }
  emailForm.addEventListener('submit', event => {
    event.preventDefault();
    if (!emailForm.reportValidity()) return;
    address = emailForm.elements.email.value.trim().toLowerCase();
    requestCode(emailForm.querySelector('[type=submit]'));
  });
  $('[data-code-again]').addEventListener('click', event => requestCode(event.currentTarget));
  $('[data-code-other]').addEventListener('click', () => {
    codeForm.hidden = true; emailForm.hidden = false; signinResult.textContent = '';
    emailForm.elements.email.focus();
  });
  const codeButton = codeForm.querySelector('[type=submit]');
  codeForm.addEventListener('submit', async event => {
    event.preventDefault();
    const code = codeForm.elements.code.value.replace(/\D/g, '');
    if (code.length !== 8) { signinResult.textContent = text.codeWrong; return; }
    codeButton.disabled = true; signinResult.textContent = text.sending;
    try {
      const data = await post({action:'partner-verify', email:address, code});
      if (!TOKEN.test(data.token || '')) throw Error('UNAVAILABLE');
      remember(data.token, Number(data.expires));
      signinResult.textContent = '';
      codeForm.hidden = true; emailForm.hidden = false; codeForm.reset();
      await load();
      $('#partner-area-title').scrollIntoView({block:'start'});
    } catch (error) {
      if (error.message === 'CODE_INVALID') signinResult.textContent = text.codeWrong;
      else if (error.message === 'CODE_EXPIRED') {
        signinResult.textContent = text.codeExpired;
        codeForm.hidden = true; emailForm.hidden = false;
      } else signinResult.textContent = error.message === 'RATE_LIMIT' ? text.limited : text.failed;
    } finally { codeButton.disabled = false; }
  });

  applyForm.hidden = false;
  emailForm.hidden = false;
  load();
})();
