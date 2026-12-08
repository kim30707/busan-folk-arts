// Songyudang, the theatre of the Busan Folk Arts Center (association call, 7 December 2026).
// Groups that hire the theatre put up their own shows, with the details a ticket site gives (genre, sessions, running
// time, age, cast, presenters, notices, discounts, refund rules, detail images). Each show takes bookings for one of its
// sessions, first come or by chosen seat, free or paid by bank transfer straight to the group's account; the audience
// books with an email address and gets its confirmation, deposit and cancellation mails there, and the show's manager
// gets a short alert for each booking.
// Each hiring group signs in with its own login and sees only its own shows and bookings. The office manages
// every group, show and booking from the administrator page. Posters are kept in the operating sheet as text,
// so the web app needs no Drive permission.
const STAGE_SHOWS_ = '송유당 공연';
const STAGE_BOOKINGS_ = '송유당 예매';
const STAGE_GROUPS_ = '송유당 단체';
const STAGE_POSTERS_ = '포스터 파일';
// Columns are only ever added at the end, so rows written before keep their meaning.
const STAGE_SHOW_HEADERS_ = ['공연 ID','단체 ID','공연명','영문 공연명','여는 단체','공연일','시작 시각','장소','좌석 수','막아 둔 좌석','1회 최대 매수','소개','관람 안내','포스터','첫 화면 배너','공개 상태','예매','알림 메일','수정 시각','등록 시각',
  '좌석 방식','좌석 배치','1석 금액','입금 은행','계좌번호','예금주','입금 기한(일)',
  '회차','장르','관람 연령','관람 시간(분)','인터미션(분)','출연','주최','주관·기획','공연 문의','공지사항','할인 정보','취소·환불 규정','상세 이미지','티켓 오픈'];
const STAGE_BOOKING_HEADERS_ = ['예매번호','공연 ID','신청 시각','이름','연락처','매수','상태','동의 버전','중복 확인','메모','수정 시각','이메일','좌석','금액','입금 기한','입금자명','회차','예매 비밀번호 확인값'];
const STAGE_GROUP_HEADERS_ = ['단체 ID','단체명','아이디','비밀번호 확인값','소금값','상태','담당자 메일','메모','등록 시각','수정 시각'];
const STAGE_POSTER_HEADERS_ = ['포스터 ID','올린 곳','올린 시각','형식','너비','높이','조각 수','파일 1','파일 2','파일 3','파일 4','파일 5','파일 6','파일 7','파일 8','파일 9','파일 10','파일 11','파일 12'];
const STAGE_CONSENT_ = '2026-12-09.3';
// A paid booking holds its seats as '입금 대기' until the group confirms the transfer.
const STAGE_STATUSES_ = ['예매','입금 대기','취소'];
const STAGE_SEAT_ = /^[A-Z]([1-9]|[1-3]\d|40)$/;
const STAGE_GENRES_ = ['전통연희','무용','국악','음악','연극','어린이·가족','기타'];
const STAGE_TIME_ = /^([01]\d|2[0-3]):[0-5]\d$/;
const STAGE_SESSIONS_MAX_ = 20;
const STAGE_IMAGES_MAX_ = 4;
const STAGE_SITE_ = 'https://kim30707.github.io/busan-folk-arts/';
const STAGE_PLACE_ = '부산민속예술관 송유당';
const STAGE_SHOW_ID_ = /^S[A-F0-9]{12}$/;
const STAGE_GROUP_ID_ = /^G[A-F0-9]{12}$/;
const STAGE_POSTER_ID_ = /^P[A-F0-9]{12}$/;
const STAGE_RECEIPT_ = /^SY[A-HJ-NP-Z2-9]{8}$/;
const STAGE_LOGIN_ = /^[a-z0-9][a-z0-9._-]{2,29}$/;
const STAGE_TOKEN_ = /^[a-f0-9]{64}$/;
const STAGE_SESSION_SECONDS_ = 21600;
const STAGE_POSTER_CHUNK_ = 45000;
const STAGE_POSTER_MAX_ = 540000;
const STAGE_KEEP_DAYS_ = 30;
const STAGE_LETTERS_ = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// --- Tables, time and secrets -----------------------------------------------------------------

function stageBook_() { return SpreadsheetApp.openById(spreadsheetId_()); }
// A sheet made before a column was added is read as wide as it is; the missing cells read as blank.
function stageTable_(name, headers) {
  const sh = stageBook_().getSheetByName(name);
  if (!sh) return {sh:null, rows:[]};
  const width = Math.min(headers.length, sh.getMaxColumns());
  return {sh:sh, rows:rows_(sh, width).map(r => r.length < headers.length ? r.concat(new Array(headers.length - r.length).fill('')) : r)};
}
function ensureStageSheets_() {
  const book = stageBook_();
  for (const [name, headers] of [[STAGE_SHOWS_,STAGE_SHOW_HEADERS_],[STAGE_BOOKINGS_,STAGE_BOOKING_HEADERS_],[STAGE_GROUPS_,STAGE_GROUP_HEADERS_],[STAGE_POSTERS_,STAGE_POSTER_HEADERS_]]) {
    let sh = book.getSheetByName(name);
    if (!sh) sh = book.insertSheet(name);
    if (sh.getMaxColumns() < headers.length) sh.insertColumnsAfter(sh.getMaxColumns(), headers.length - sh.getMaxColumns());
    // The header row is rewritten when columns have been added since the sheet was made.
    if (sh.getRange(1,1,1,headers.length).getDisplayValues()[0].join('\u0001') !== headers.join('\u0001')) { store_(sh.getRange(1,1,1,headers.length), headers); sh.setFrozenRows(1); }
  }
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('STAGE_SECRET')) {
    props.setProperty('STAGE_SECRET', (Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid()).replace(/-/g,''));
    CacheService.getScriptCache().remove('stage-secret');
  }
}
function stageSecret_() {
  const cache = CacheService.getScriptCache();
  let secret = cache.get('stage-secret');
  if (!secret) {
    secret = PropertiesService.getScriptProperties().getProperty('STAGE_SECRET') || '-';
    cache.put('stage-secret', secret, secret === '-' ? 60 : 21600);
  }
  if (secret === '-') throw new Error('UNAVAILABLE');
  return secret;
}
function stageHash_(kind, value) { return digest_(stageSecret_() + '|' + kind + '|' + value); }
// Korean time from the clock, so a show closes for booking at its own start time.
function stageNow_() {
  const kst = new Date(Date.now() + 9 * 3600000).toISOString();
  return {day:kst.slice(0,10), time:kst.slice(11,16), stamp:kst.slice(0,10) + ' ' + kst.slice(11,16)};
}
function stageDayOffset_(day, days) { return new Date(Date.parse(day + 'T00:00:00Z') + days * 86400000).toISOString().slice(0,10); }
function stageId_(prefix) { return prefix + Utilities.getUuid().replace(/-/g,'').slice(0,12).toUpperCase(); }
// Characters from the platform's random UUIDs; 32 letters divide 256 evenly, so every letter is equally likely.
function stageLetters_(length) {
  const hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g,'');
  let out = '';
  for (let i = 0; i < length; i++) out += STAGE_LETTERS_[parseInt(hex.substr(i * 2, 2), 16) % 32];
  return out;
}
function stagePassword_() { const s = stageLetters_(12); return s.slice(0,4) + '-' + s.slice(4,8) + '-' + s.slice(8); }
function stagePasswordHash_(salt, password) { return officeSignature_('stage-password-v1|' + salt + '|' + password, stageSecret_()); }
// The audience picks a password when booking and finds its bookings with it and the email. The sheet keeps only a salted,
// keyed check value ('salt:check'), so neither the office nor anyone reading the sheet can recover it.
function stageBookerPassword_(value) {
  const password = typeof value === 'string' ? value.trim() : '';
  return password.length >= 4 && password.length <= 30 ? password : '';
}
function stageBookerSeal_(password) { const salt = stageLetters_(16); return salt + ':' + stagePasswordHash_(salt, 'booker|' + password); }
function stageBookerOpens_(sealed, password) {
  const text = String(sealed || ''), at = text.indexOf(':');
  return at > 0 && !!password && sameOfficeDigest_(stagePasswordHash_(text.slice(0, at), 'booker|' + password), text.slice(at + 1));
}
function stagePhone_(value) {
  const digits = clean_(value, 20).replace(/[\s.-]/g,'');
  if (!/^0\d{8,10}$/.test(digits)) throw new Error('INVALID');
  return digits;
}
function stageInt_(value, low, high) {
  const s = String(value == null ? '' : value).trim();
  if (!/^\d{1,5}$/.test(s)) throw new Error('INVALID');
  const n = Number(s);
  if (n < low || n > high) throw new Error('INVALID');
  return n;
}
function stageEmail_(value) {
  const email = clean_(value, 160).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('INVALID');
  return email;
}
function stageActive_(r) { return r[6] === '예매' || r[6] === '입금 대기'; }
// A show's sessions as 'YYYY-MM-DD HH:MM', in order. Shows saved before sessions existed have the one in 공연일·시작 시각.
function stageSessions_(show) {
  let list = [];
  try { list = JSON.parse(show[27] || '[]'); } catch (err) {}
  const keys = (Array.isArray(list) ? list : []).filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.d) && STAGE_TIME_.test(x.t)).map(x => x.d + ' ' + x.t);
  if (!keys.length && show[5]) keys.push(show[5] + ' ' + show[6]);
  return [...new Set(keys)].sort();
}
function stageLast_(show) { const keys = stageSessions_(show); return keys.length ? keys[keys.length - 1].slice(0, 10) : show[5]; }
// The session of a booking. Bookings made before sessions existed belong to the show's first one.
function stageSessionOf_(r, show) { return r[16] || stageSessions_(show)[0] || ''; }
function stageBooked_(show, bookings, session) {
  return bookings.reduce((n, r) => r[1] === show[0] && stageActive_(r) && (!session || stageSessionOf_(r, show) === session) ? n + (Number(r[5]) || 0) : n, 0);
}
// Seats held by live bookings of one session, leaving out one booking when it is being brought back.
function stageTaken_(show, bookings, session, except) {
  const taken = new Set();
  for (const r of bookings) if (r[1] === show[0] && r[0] !== except && stageActive_(r) && stageSessionOf_(r, show) === session)
    for (const seat of String(r[12] || '').split(/\s+/)) if (seat) taken.add(seat);
  return taken;
}
function stageSeatOrder_(a, b) { return a.charCodeAt(0) - b.charCodeAt(0) || Number(a.slice(1)) - Number(b.slice(1)); }
// The seat plan of a chosen-seat show: rows A to Z, each made of blocks of seats with an aisle between blocks, and
// seats kept off sale (invitations, sound desk, a pillar). Seats are numbered along the row across its blocks. A plan
// may also come as a plain grid (rows, seats a row, aisles after given seat numbers), saved before rows could differ.
function stageLayout_(text) {
  let raw = null;
  try { raw = typeof text === 'string' ? JSON.parse(text || 'null') : text; } catch (err) {}
  if (!raw || typeof raw !== 'object') throw new Error('INVALID');
  let lines, grid = null;
  if (Array.isArray(raw.lines)) {
    const width = raw.lines[0] && Array.isArray(raw.lines[0].blocks) ? raw.lines[0].blocks.length : 0;
    if (raw.lines.length < 1 || raw.lines.length > 26 || width < 1 || width > 9) throw new Error('INVALID');
    let last = 0;
    lines = raw.lines.map(line => {
      const row = line && typeof line.row === 'string' && /^[A-Z]$/.test(line.row) ? line.row : '';
      if (!row || row.charCodeAt(0) <= last || !Array.isArray(line.blocks) || line.blocks.length !== width) throw new Error('INVALID');
      last = row.charCodeAt(0);
      const blocks = line.blocks.map(n => stageInt_(n, 0, 40)), total = blocks.reduce((a, b) => a + b, 0);
      if (total < 1 || total > 40) throw new Error('INVALID');
      return {row:row, blocks:blocks};
    });
    // A plan first drawn as a plain grid keeps that grid, so the editor can show it the same way again.
    const g = raw.grid;
    if (g && typeof g === 'object' && !raw.hall) {
      try {
        const again = stageLayout_({rows:g.rows, cols:g.cols, aisles:g.aisles});
        if (JSON.stringify(again.lines) === JSON.stringify(lines)) grid = again.grid;
      } catch (err) {}
    }
  } else {
    const rows = stageInt_(raw.rows, 1, 26), cols = stageInt_(raw.cols, 1, 40), aisles = Array.isArray(raw.aisles) ? raw.aisles : [];
    if (aisles.length > 8) throw new Error('INVALID');
    const gaps = [...new Set(aisles.map(n => stageInt_(n, 1, 39)))].filter(n => n < cols).sort((a, b) => a - b), edges = [0, ...gaps, cols];
    grid = {rows:rows, cols:cols, aisles:gaps};
    const blocks = gaps.map((g, i) => g - edges[i]).concat(cols - edges[gaps.length]);
    lines = Array.from({length:rows}, (_, i) => ({row:String.fromCharCode(65 + i), blocks:blocks.slice()}));
  }
  const size = new Map(lines.map(l => [l.row, l.blocks.reduce((a, b) => a + b, 0)]));
  const blocked = Array.isArray(raw.blocked) ? raw.blocked : [], off = new Set();
  if (blocked.length > 1040) throw new Error('INVALID');
  for (const seat of blocked) {
    if (typeof seat !== 'string' || !STAGE_SEAT_.test(seat) || !(Number(seat.slice(1)) <= (size.get(seat[0]) || 0))) throw new Error('INVALID');
    off.add(seat);
  }
  const layout = {lines:lines, blocked:[...off].sort(stageSeatOrder_)};
  if (grid) layout.grid = grid;
  else if (raw.hall === 'songyudang') layout.hall = 'songyudang';
  return layout;
}
function stageSeatCount_(layout) { return layout.lines.reduce((n, l) => n + l.blocks.reduce((a, b) => a + b, 0), 0); }
function stageSeatOk_(layout, seat) {
  if (!STAGE_SEAT_.test(seat) || layout.blocked.includes(seat)) return false;
  const line = layout.lines.find(l => l.row === seat[0]);
  return !!line && Number(seat.slice(1)) <= line.blocks.reduce((a, b) => a + b, 0);
}
function stageWon_(n) { return String(Number(n) || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }
// The deposit deadline: the end of the day a few days after booking, never later than the session's start.
function stageDue_(show, session) {
  const now = stageNow_(), days = Number(show[26]) || 3;
  const due = stageDayOffset_(now.day, days) + ' 23:59';
  return due < session ? due : session;
}
function stageLeft_(show, bookings, session) {
  return Math.max(0, (Number(show[8]) || 0) - (Number(show[9]) || 0) - stageBooked_(show, bookings, session));
}
// A session has started once its time has come; a show without a session given has started when its last one has.
function stageStarted_(show, session) {
  const keys = stageSessions_(show);
  return (session || keys[keys.length - 1] || '') <= stageNow_().stamp;
}
// Bookings open at the ticket opening time when one is set.
function stageSoon_(show) { return !!show[40] && show[40] > stageNow_().stamp; }
function dropStageCache_(id) {
  const cache = CacheService.getScriptCache();
  cache.remove('stage-public');
  if (id) cache.remove('stage-show:' + id);
}
function stageImages_(show) { return String(show[39] || '').split(/\s+/).filter(x => STAGE_POSTER_ID_.test(x)); }

// --- Public listing and posters ---------------------------------------------------------------

// The public view. The account number is not listed: it is shown once a seat is booked and in the booking mail.
// The list carries what a poster card needs; one show's page gets everything, with each session's seats.
function stageView_(show, bookings, full) {
  const keys = stageSessions_(show), now = stageNow_().stamp, ahead = keys.filter(k => k > now);
  const soon = stageSoon_(show), taking = show[16] === '받기';
  let layout = null, broken = false;
  if (show[20] === '지정석') { try { layout = stageLayout_(show[21]); } catch (err) { broken = true; } }
  const sessions = keys.map(k => {
    const left = stageLeft_(show, bookings, k), started = k <= now;
    const view = {key:k, date:k.slice(0, 10), time:k.slice(11), left:left, open:taking && !soon && !broken && !started && left > 0, started:started};
    if (full && layout) view.taken = [...stageTaken_(show, bookings, k)].sort(stageSeatOrder_);
    return view;
  });
  const next = ahead[0] || keys[keys.length - 1] || show[5] + ' ' + show[6], live = sessions.filter(x => !x.started);
  const view = {id:show[0], title:show[2], titleEn:show[3], group:show[4], genre:show[28], date:next.slice(0, 10), time:next.slice(11),
    first:(keys[0] || '').slice(0, 10), until:(keys[keys.length - 1] || '').slice(0, 10), count:keys.length,
    place:show[7] || STAGE_PLACE_, poster:STAGE_POSTER_ID_.test(show[13]) ? show[13] : '', banner:show[14] === '예',
    seats:Math.max(0, (Number(show[8]) || 0) - (Number(show[9]) || 0)), left:live.reduce((n, x) => n + x.left, 0), perMax:Number(show[10]) || 1,
    open:sessions.some(x => x.open), closed:!taking || broken || !live.length, soon:soon, opensAt:soon ? show[40] : '',
    mode:show[20] === '지정석' ? '지정석' : '선착순', price:Number(show[22]) || 0, age:show[29], runtime:Number(show[30]) || 0};
  if (full) {
    Object.assign(view, {sessions:sessions, about:show[11], guide:show[12], intermission:show[31] === '' ? '' : Number(show[31]) || 0,
      cast:show[32], host:show[33], organizer:show[34], contact:show[35], notice:show[36], discount:show[37], refund:show[38],
      images:stageImages_(show), dueDays:Number(show[26]) || 3});
    if (layout) view.layout = layout;
  }
  return view;
}
function stagePublicRows_() {
  const today = stageNow_().day;
  return stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows.filter(r => STAGE_SHOW_ID_.test(r[0]) && r[15] === '공개' && stageLast_(r) >= today);
}
function stageCachePut_(key, value) { try { CacheService.getScriptCache().put(key, JSON.stringify(value), 60); } catch (err) {} }
function publicShows_() {
  const saved = CacheService.getScriptCache().get('stage-public');
  if (saved) return JSON.parse(saved);
  const bookings = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_).rows;
  const list = stagePublicRows_().map(r => stageView_(r, bookings, false))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 60);
  stageCachePut_('stage-public', list);
  return list;
}
function publicShowsSafe_() { try { return publicShows_(); } catch (err) { return []; } }
function publicShow_(id) {
  if (!STAGE_SHOW_ID_.test(id || '')) throw new Error('NOT_FOUND');
  const saved = CacheService.getScriptCache().get('stage-show:' + id);
  if (saved) return JSON.parse(saved);
  const show = stagePublicRows_().find(r => r[0] === id);
  if (!show) throw new Error('NOT_FOUND');
  const view = stageView_(show, stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_).rows, true);
  stageCachePut_('stage-show:' + id, view);
  return view;
}
function stagePoster_(id) {
  if (!STAGE_POSTER_ID_.test(id || '')) throw new Error('INVALID');
  const cache = CacheService.getScriptCache(), head = cache.get('poster:' + id);
  if (head) {
    const meta = JSON.parse(head), parts = [];
    for (let i = 0; i < meta.n; i++) { const part = cache.get('poster:' + id + ':' + i); if (part == null) { parts.length = 0; break; } parts.push(part); }
    if (parts.length === meta.n) return {type:meta.type, width:meta.width, height:meta.height, data:parts.join('')};
  }
  const sh = stageBook_().getSheetByName(STAGE_POSTERS_);
  const count = sh ? sh.getLastRow() - 1 : 0;
  if (count < 1) throw new Error('NOT_FOUND');
  const ids = sh.getRange(2,1,count,1).getDisplayValues(), at = ids.findIndex(r => r[0] === id);
  if (at < 0) throw new Error('NOT_FOUND');
  const row = sh.getRange(at + 2, 1, 1, STAGE_POSTER_HEADERS_.length).getDisplayValues()[0];
  const n = Number(row[6]) || 0, chunks = row.slice(7, 7 + n).map(s => s.slice(1));
  const poster = {type:row[3], width:Number(row[4]) || 0, height:Number(row[5]) || 0, data:chunks.join('')};
  // Cache pieces stay under the 100 KB value limit.
  const pieces = poster.data.match(/[\s\S]{1,90000}/g) || [], values = {};
  pieces.forEach((p, i) => { values['poster:' + id + ':' + i] = p; });
  values['poster:' + id] = JSON.stringify({n:pieces.length, type:poster.type, width:poster.width, height:poster.height});
  try { cache.putAll(values, 21600); } catch (err) {}
  return poster;
}
// A JPEG the browser has already resized, sent as base64 without the data: prefix.
function savePoster_(owner, d) {
  const data = typeof d.image === 'string' ? d.image : '';
  if (!data || data.length > STAGE_POSTER_MAX_ || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) throw new Error('POSTER_INVALID');
  const bytes = Utilities.base64Decode(data.slice(0, 16));
  if (!(bytes[0] === -1 || bytes[0] === 255) || !(bytes[1] === -40 || bytes[1] === 216)) throw new Error('POSTER_INVALID');
  const width = stageInt_(d.width, 40, 4000), height = stageInt_(d.height, 40, 6000);
  const cache = CacheService.getScriptCache(), counter = 'stage-poster-count:' + owner;
  if (partnerHits_(cache, counter) >= 30) throw new Error('RATE_LIMIT');
  const chunks = data.match(/[\s\S]{1,45000}/g);
  return lock_(() => {
    ensureStageSheets_();
    const sh = stageBook_().getSheetByName(STAGE_POSTERS_), id = stageId_('P');
    partnerBump_(cache, counter, 86400);
    store_(sh.getRange(sh.getLastRow() + 1, 1, 1, 7 + chunks.length), [id, owner, now_(), 'image/jpeg', width, height, chunks.length, ...chunks.map(s => 'b' + s)]);
    return {poster:id};
  });
}
function posterOwner_(id) {
  const sh = stageBook_().getSheetByName(STAGE_POSTERS_), count = sh ? sh.getLastRow() - 1 : 0;
  if (count < 1) return '';
  const row = sh.getRange(2,1,count,2).getDisplayValues().find(r => r[0] === id);
  return row ? row[1] : '';
}

// --- Audience booking ---------------------------------------------------------------------------

function stageReceipt_(rows) {
  for (let i = 0; i < 5; i++) { const r = 'SY' + stageLetters_(8); if (!rows.some(x => x[0] === r)) return r; }
  throw new Error('BUSY');
}
// A booking names an email address for its mails, a password for finding it again, and one session of the show; the phone
// number is optional. A
// chosen-seat show takes a list of seats, a first-come show a count. A paid show holds the seats as '입금 대기' until the
// group confirms the transfer.
function stageBookSeats_(d) {
  if (d.website || d.consent !== STAGE_CONSENT_ || !/^[a-f0-9-]{36}$/i.test(d.requestId || '') || !STAGE_SHOW_ID_.test(d.show || '')) throw new Error('INVALID');
  const name = clean_(d.name, 30), email = stageEmail_(d.email), phone = d.phone ? stagePhone_(d.phone) : '', payer = clean_(d.payer, 30);
  const asked = clean_(d.session, 16), password = stageBookerPassword_(d.password);
  if (!name || !email || !password || asked && !/^\d{4}-\d{2}-\d{2} ([01]\d|2[0-3]):[0-5]\d$/.test(asked)) throw new Error('INVALID');
  const wanted = Array.isArray(d.seats) ? d.seats : null;
  if (wanted && (wanted.length < 1 || wanted.length > 20 || wanted.some(x => typeof x !== 'string' || !STAGE_SEAT_.test(x)) || new Set(wanted).size !== wanted.length)) throw new Error('INVALID');
  const count = wanted ? wanted.length : stageInt_(d.count, 1, 20);
  const key = digest_('stage-book|' + d.requestId + '|' + d.show + '|' + email);
  const result = lock_(() => {
    const shows = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_), table = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_);
    const show = shows.rows.find(r => r[0] === d.show);
    if (!show || !table.sh || show[15] !== '공개') throw new Error('INVALID');
    const prior = table.rows.find(r => r[8] === key);
    if (prior) return {row:prior, left:stageLeft_(show, table.rows, stageSessionOf_(prior, show)), show:show};
    const keys = stageSessions_(show), session = asked || (keys.length === 1 ? keys[0] : '');
    if (!keys.includes(session)) throw new Error('INVALID');
    if (show[16] !== '받기' || stageStarted_(show, session)) throw new Error('STAGE_CLOSED');
    if (stageSoon_(show)) throw new Error('STAGE_SOON');
    const perMax = Number(show[10]) || 1;
    if (count > perMax) throw new Error('INVALID');
    const mine = table.rows.filter(r => r[1] === show[0] && stageActive_(r) && r[11] === email && stageSessionOf_(r, show) === session).reduce((n, r) => n + Number(r[5]), 0);
    if (mine + count > perMax) throw new Error('STAGE_LIMIT');
    const hour = Date.now() - 3600000;
    if (table.rows.filter(r => Date.parse(r[2]) >= hour).length >= 600) throw new Error('RATE_LIMIT');
    const left = stageLeft_(show, table.rows, session);
    if (left < 1) throw new Error('STAGE_FULL');
    if (count > left) return {short:true, left:left};
    let seats = '';
    if (show[20] === '지정석') {
      const layout = stageLayout_(show[21]);
      if (!wanted || wanted.some(x => !stageSeatOk_(layout, x))) throw new Error('INVALID');
      const taken = stageTaken_(show, table.rows, session), clash = wanted.filter(x => taken.has(x));
      if (clash.length) return {clash:clash, taken:[...taken]};
      seats = wanted.slice().sort(stageSeatOrder_).join(' ');
    } else if (wanted) throw new Error('INVALID');
    const amount = (Number(show[22]) || 0) * count, time = now_(), receipt = stageReceipt_(table.rows);
    const row = [receipt, show[0], time, name, phone, count, amount > 0 ? '입금 대기' : '예매', STAGE_CONSENT_, key, '', time,
      email, seats, String(amount), amount > 0 ? stageDue_(show, session) : '', amount > 0 ? payer || name : '', session, stageBookerSeal_(password)];
    store_(table.sh.getRange(table.sh.getLastRow() + 1, 1, 1, STAGE_BOOKING_HEADERS_.length), row);
    dropStageCache_(show[0]);
    return {row:row, left:left - count, show:show, fresh:true};
  });
  if (result.short) return {ok:false, code:'STAGE_SHORT', left:result.left};
  if (result.clash) return {ok:false, code:'SEAT_TAKEN', seats:result.clash, taken:result.taken};
  let mailed = null;
  if (result.fresh) {
    mailed = stageMailBooker_(result.row, result.show, 'new');
    stageNotify_(result.show, result.row, result.left, 'new');
  }
  return {ok:true, mailed:mailed, left:result.left, booking:stageTicket_(result.row, result.show)};
}
// What the audience may see of its own booking: on the booking screen, in the look-up and in the mails.
function stageTicket_(r, s) {
  const session = stageSessionOf_(r, s);
  const ticket = {receipt:r[0], show:s[0], count:Number(r[5]) || 0, status:r[6], seats:r[12] ? r[12].split(' ') : [], amount:Number(r[13]) || 0,
    title:s[2], titleEn:s[3], group:s[4], date:session.slice(0, 10), time:session.slice(11), place:s[7] || STAGE_PLACE_, email:r[11],
    cancellable:stageActive_(r) && !stageStarted_(s, session)};
  if (r[6] === '입금 대기') ticket.pay = {bank:s[23], account:s[24], holder:s[25], due:r[14], payer:r[15]};
  return ticket;
}
function stageMailLines_(r, s) {
  const t = stageTicket_(r, s), lines = ['공연: ' + s[2], '일시: ' + t.date + ' ' + t.time, '장소: ' + (s[7] || STAGE_PLACE_), '여는 단체: ' + s[4], '예매번호: ' + r[0]];
  lines.push(t.seats.length ? '좌석: ' + t.seats.join(', ') + ' (' + t.count + '석)' : '매수: ' + t.count + '매');
  if (t.amount) lines.push('금액: ' + stageWon_(t.amount));
  return lines;
}
// One mail to the person who booked. It carries no text typed into the form other than the address itself, so the form
// cannot be used to send someone else a message; a few mails a day reach any one address, and ordinary mail keeps a reserve.
function stageMailBooker_(r, s, kind) {
  const to = r[11];
  if (!to) return false;
  try {
    const cache = CacheService.getScriptCache(), slot = 'stage-mail:' + digest_(to);
    if (partnerHits_(cache, slot) >= 6 || MailApp.getRemainingDailyQuota() <= 15) return false;
    const link = STAGE_SITE_ + 'theater.html#lookup', head = {
      new:r[6] === '입금 대기' ? '예매가 접수되었습니다. 아래 계좌로 입금하면 공연 단체가 확인한 뒤 예매가 확정됩니다.' : '예매가 확정되었습니다.',
      paid:'공연 단체가 입금을 확인해 예매가 확정되었습니다.',
      restore:r[6] === '입금 대기' ? '취소되었던 예매가 다시 살아났습니다. 아래 계좌로 입금해 주세요.' : '취소되었던 예매가 다시 확정되었습니다.',
      cancel:'예매가 취소되었습니다.'}[kind];
    const subject = '[송유당 예매] ' + {new:r[6] === '입금 대기' ? '입금 안내' : '예매 확정', paid:'입금 확인·예매 확정', restore:'예매 복구', cancel:'예매 취소'}[kind] + ' · ' + s[2];
    const lines = [head, '', ...stageMailLines_(r, s)];
    if (r[6] === '입금 대기' && kind !== 'cancel') lines.push('입금 계좌: ' + s[23] + ' ' + s[24] + ' (예금주 ' + s[25] + ')', '입금 기한: ' + r[14] + '까지',
      '입금자명: 예매할 때 적은 입금자명으로 보내 주세요.', '기한 안에 입금하지 않으면 공연 단체가 예매를 취소할 수 있습니다.');
    if (kind === 'cancel' && Number(r[13]) > 0) lines.push('', '이미 입금하셨다면 환불은 공연을 여는 단체에 문의해 주세요.');
    lines.push('', '예매 확인·취소 (이 메일 주소와 예매할 때 정한 비밀번호로 조회): ' + link);
    if (s[17]) lines.push('공연 문의: 이 메일에 답장하면 공연 담당자에게 갑니다.');
    lines.push('공연 정보: ' + STAGE_SITE_ + 'show-' + s[0] + '.html');
    lines.push('', '직접 예매하지 않았다면 이 메일은 무시해 주세요.', '부산민속예술보존협회 · ' + STAGE_SITE_ + 'theater.html');
    const mail = {to:to, name:'부산민속예술보존협회', subject:subject, body:lines.join('\n')};
    if (s[17]) mail.replyTo = s[17];
    MailApp.sendEmail(mail);
    partnerBump_(cache, slot, 86400);
    return true;
  } catch (err) { return false; }
}
// The show's manager hears of each new booking and each cancellation by the audience, without the audience's name or
// contact; the list is on the group page. These alerts stop first when the day's mail is running low.
function stageNotify_(show, r, left, kind) {
  const to = show[17];
  if (!to) return;
  try {
    if (MailApp.getRemainingDailyQuota() <= 35) return;
    const what = r[12] ? r[12].split(' ').join(', ') + ' (' + r[5] + '석)' : r[5] + '매';
    const subject = '[송유당 예매 알림] ' + show[2] + ' · ' + (kind === 'cancel' ? '예매 취소 ' : '새 예매 ') + r[5] + '매' + (r[6] === '입금 대기' && kind !== 'cancel' ? ' · 입금 대기' : '') + (left < 1 ? ' · 매진' : '');
    const lines = [show[2], stageSessionOf_(r, show) + ' · ' + (show[7] || STAGE_PLACE_), '',
      (kind === 'cancel' ? '관객이 예매를 취소했습니다: ' : '새 예매가 들어왔습니다: ') + what + (Number(r[13]) ? ' · ' + stageWon_(r[13]) : ''),
      '예매번호 ' + r[0] + ' · 상태 ' + (kind === 'cancel' ? '취소' : r[6]), '남은 좌석은 ' + left + '석입니다.' + (left < 1 ? ' 좌석이 모두 찼습니다.' : '')];
    if (r[6] === '입금 대기' && kind !== 'cancel') lines.push('입금을 확인하면 공연 단체 화면의 예매 명단에서 ‘입금 확인’을 눌러 주세요. 관객에게 확정 메일이 갑니다.');
    lines.push('', '예매자 이름과 연락처는 공연 단체 화면에서 확인하세요.', STAGE_SITE_ + 'stage.html');
    MailApp.sendEmail({to:to, name:'부산민속예술보존협회 송유당 예매', subject:subject, body:lines.join('\n')});
  } catch (err) {}
}
// The audience finds its bookings with the email and the password chosen when booking. An unknown address and a wrong
// password get the same answer; tries are counted per address, with a daily cap on wrong ones.
function stageFindBookings_(d) {
  const email = stageEmail_(d.email), password = stageBookerPassword_(d.password);
  if (!email || !password) throw new Error('INVALID');
  const cache = CacheService.getScriptCache(), slot = 'stage-look:' + digest_(email), misses = 'stage-look-miss:' + digest_(email);
  if (partnerHits_(cache, slot) >= 8 || partnerHits_(cache, misses) >= 20 || partnerHits_(cache, 'stage-look-all') >= 400) throw new Error('RATE_LIMIT');
  partnerBump_(cache, slot, 600); partnerBump_(cache, 'stage-look-all', 600);
  const table = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_), shows = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows, found = [];
  table.rows.forEach(r => {
    if (r[11] !== email || !stageBookerOpens_(r[17], password)) return;
    const show = shows.find(x => x[0] === r[1]);
    if (show) found.push({row:r, show:show});
  });
  if (!found.length) { partnerBump_(cache, misses, 86400); throw new Error('STAGE_NOT_FOUND'); }
  return found;
}
function stageTickets_(found) {
  return found.map(f => stageTicket_(f.row, f.show)).sort((a, b) => (a.date + ' ' + a.time).localeCompare(b.date + ' ' + b.time) || a.receipt.localeCompare(b.receipt));
}
function stageLookup_(d) { return {ok:true, bookings:stageTickets_(stageFindBookings_(d))}; }
function stageCancel_(d) {
  const receipt = clean_(d.receipt, 12).toUpperCase();
  if (!STAGE_RECEIPT_.test(receipt)) throw new Error('INVALID');
  const found = stageFindBookings_(d).find(f => f.row[0] === receipt);
  if (!found) throw new Error('STAGE_NOT_FOUND');
  const done = lock_(() => {
    const table = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_), at = table.rows.findIndex(r => r[0] === receipt && r[11] === found.row[11]);
    if (at < 0) throw new Error('STAGE_NOT_FOUND');
    const row = table.rows[at];
    if (!stageActive_(row) || stageStarted_(found.show, stageSessionOf_(row, found.show))) throw new Error('STAGE_CLOSED');
    const was = row.slice();
    row[6] = '취소'; row[9] = (row[9] ? row[9] + ' / ' : '') + '예매자 취소'; row[10] = now_();
    store_(table.sh.getRange(at + 2, 1, 1, STAGE_BOOKING_HEADERS_.length), row);
    dropStageCache_(found.show[0]);
    return {row:row, was:was, left:stageLeft_(found.show, table.rows, stageSessionOf_(row, found.show))};
  });
  stageMailBooker_(done.row, found.show, 'cancel');
  stageNotify_(found.show, done.was, done.left, 'cancel');
  return {ok:true, booking:stageTicket_(done.row, found.show)};
}
// A forgotten password: a six-digit number goes to the address, if it has bookings, and sets a new password for all of
// them. The answer is the same whether or not the address has bookings; the number lasts 15 minutes and five tries.
function stageForgot_(d) {
  const email = stageEmail_(d.email);
  if (!email) throw new Error('INVALID');
  const cache = CacheService.getScriptCache(), slot = 'stage-forgot:' + digest_(email);
  if (partnerHits_(cache, slot) >= 3 || partnerHits_(cache, 'stage-forgot-all') >= 100) throw new Error('RATE_LIMIT');
  partnerBump_(cache, slot, 3600); partnerBump_(cache, 'stage-forgot-all', 3600);
  if (!stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_).rows.some(r => r[11] === email)) return {ok:true};
  const hex = Utilities.getUuid().replace(/-/g,''), code = String(parseInt(hex.slice(0, 12), 16) % 1000000).padStart(6, '0');
  cache.put('stage-reset:' + digest_(email), JSON.stringify({check:stageHash_('reset', email + '|' + code), tries:0}), 900);
  stageMailCode_(email, code);
  return {ok:true};
}
function stageReset_(d) {
  const email = stageEmail_(d.email), code = clean_(d.code, 6), password = stageBookerPassword_(d.password);
  if (!email || !/^\d{6}$/.test(code) || !password) throw new Error('INVALID');
  const cache = CacheService.getScriptCache(), key = 'stage-reset:' + digest_(email);
  let saved = null;
  try { saved = JSON.parse(cache.get(key) || 'null'); } catch (err) {}
  if (!saved || saved.tries >= 5) { cache.remove(key); throw new Error('STAGE_CODE'); }
  if (!sameOfficeDigest_(stageHash_('reset', email + '|' + code), saved.check)) {
    saved.tries += 1; cache.put(key, JSON.stringify(saved), 900);
    throw new Error('STAGE_CODE');
  }
  cache.remove(key);
  const found = lock_(() => {
    const table = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_), shows = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows, seal = stageBookerSeal_(password), out = [];
    table.rows.forEach((r, at) => {
      if (r[11] !== email) return;
      r[17] = seal;
      store_(table.sh.getRange(at + 2, 18, 1, 1), [seal]);
      const show = shows.find(x => x[0] === r[1]);
      if (show) out.push({row:r, show:show});
    });
    return out;
  });
  cache.remove('stage-look-miss:' + digest_(email));
  return {ok:true, bookings:stageTickets_(found)};
}
function stageMailCode_(to, code) {
  try {
    const cache = CacheService.getScriptCache(), slot = 'stage-mail:' + digest_(to);
    if (partnerHits_(cache, slot) >= 6 || MailApp.getRemainingDailyQuota() <= 15) return false;
    MailApp.sendEmail({to:to, name:'부산민속예술보존협회', subject:'[송유당 예매] 비밀번호 다시 정하기 확인 번호',
      body:['송유당 예매 비밀번호를 다시 정하는 확인 번호입니다.', '', '확인 번호: ' + code, '', '15분 안에 예매 확인 화면에 넣고 새 비밀번호를 정하세요.',
        '새 비밀번호는 이 이메일로 한 모든 예매에 적용됩니다.', '', '직접 요청하지 않았다면 이 메일은 무시해 주세요. 지금 비밀번호는 그대로입니다.',
        '부산민속예술보존협회 · ' + STAGE_SITE_ + 'theater.html#lookup'].join('\n')});
    partnerBump_(cache, slot, 86400);
    return true;
  } catch (err) { return false; }
}

// --- Hiring groups: sign-in and their own shows ------------------------------------------------

function stageGroups_() { return stageTable_(STAGE_GROUPS_, STAGE_GROUP_HEADERS_); }
function stageLogin_(d) {
  const login = clean_(d.login, 30).toLowerCase(), password = typeof d.password === 'string' && d.password.length <= 64 ? d.password.trim() : '';
  if (!STAGE_LOGIN_.test(login) || !password) throw new Error('STAGE_LOGIN');
  const cache = CacheService.getScriptCache(), slot = 'stage-fail:' + stageHash_('login', login);
  if (partnerHits_(cache, slot) >= 5 || partnerHits_(cache, 'stage-fail-all') >= 60) throw new Error('STAGE_WAIT');
  const group = stageGroups_().rows.find(r => r[2] === login && r[5] === '사용');
  if (!group || !sameOfficeDigest_(stagePasswordHash_(group[4], password), group[3])) {
    partnerBump_(cache, slot, 900); partnerBump_(cache, 'stage-fail-all', 900);
    throw new Error(partnerHits_(cache, slot) >= 5 ? 'STAGE_WAIT' : 'STAGE_LOGIN');
  }
  cache.remove(slot);
  const token = officeToken_(), expires = Date.now() + STAGE_SESSION_SECONDS_ * 1000;
  cache.put('stage-session:' + stageHash_('session', token), JSON.stringify({g:group[0], e:expires}), STAGE_SESSION_SECONDS_);
  return {ok:true, session:token, expires:expires, name:group[1]};
}
function stageSession_(d) {
  const token = typeof d.session === 'string' ? d.session : '';
  if (!STAGE_TOKEN_.test(token)) throw new Error('STAGE_EXPIRED');
  const cache = CacheService.getScriptCache(), key = 'stage-session:' + stageHash_('session', token);
  let saved = null;
  try { saved = JSON.parse(cache.get(key) || 'null'); } catch (err) {}
  if (!saved || !(saved.e > Date.now())) throw new Error('STAGE_EXPIRED');
  // A group the office has stopped is turned away at its next request.
  const group = stageGroups_().rows.find(r => r[0] === saved.g && r[5] === '사용');
  if (!group) { cache.remove(key); throw new Error('STAGE_EXPIRED'); }
  return {key:key, group:group};
}
function stageBookingView_(r, show) {
  return {id:r[0], show:r[1], time:r[2], name:r[3], phone:r[4], count:Number(r[5]) || 0, status:r[6], memo:r[9], version:r[10],
    email:r[11], seats:r[12], amount:Number(r[13]) || 0, due:r[14], payer:r[15], session:show ? stageSessionOf_(r, show) : r[16]};
}
// Everything the editor needs, with each session's seats and the raw values of every field.
function stageShowAdmin_(r, bookings) {
  const view = stageView_(r, bookings, true);
  view.groupId = r[1]; view.capacity = Number(r[8]) || 0; view.held = Number(r[9]) || 0; view.booked = stageBooked_(r, bookings);
  view.state = r[15]; view.booking = r[16]; view.notify = r[17]; view.version = r[18]; view.created = r[19];
  view.bank = r[23]; view.account = r[24]; view.holder = r[25]; view.dueDays = Number(r[26]) || 3;
  view.runtime = r[30]; view.intermission = r[31]; view.opensAt = r[40];
  view.pending = bookings.reduce((n, b) => b[1] === r[0] && b[6] === '입금 대기' ? n + (Number(b[5]) || 0) : n, 0);
  if (!view.layout && r[20] === '지정석') view.layoutError = true;
  return view;
}
function stageByFirst_(a, b) { return (stageSessions_(a)[0] || '').localeCompare(stageSessions_(b)[0] || ''); }
function stageData_(d) {
  const me = stageSession_(d).group, today = stageNow_().day, recent = stageDayOffset_(today, -STAGE_KEEP_DAYS_);
  const bookings = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_).rows;
  const shows = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows.filter(r => r[1] === me[0] && stageLast_(r) >= recent);
  const byId = new Map(shows.map(r => [r[0], r]));
  return {ok:true, group:{name:me[1], login:me[2], email:me[6]}, today:today,
    shows:shows.sort(stageByFirst_).map(r => stageShowAdmin_(r, bookings)),
    bookings:bookings.filter(r => byId.has(r[1])).map(r => stageBookingView_(r, byId.get(r[1])))};
}
function stageOptionalInt_(value, low, high) {
  const s = String(value == null ? '' : value).trim();
  return s === '' ? '' : String(stageInt_(s, low, high));
}
// One validated row for the show sheet. The office may file a show under any group; a group only under itself.
function stageShowRow_(d, groupId, groupName, prior) {
  const today = stageNow_().day, title = clean_(d.title, 120);
  if (!title) throw new Error('INVALID');
  // Sessions: one or more dates and start times. A date already passed may stay only if it was saved before.
  const asked = Array.isArray(d.sessions) ? d.sessions : [{date:d.date, time:d.time}];
  if (asked.length < 1 || asked.length > STAGE_SESSIONS_MAX_) throw new Error('INVALID');
  const before = prior ? stageSessions_(prior) : [];
  const keys = [...new Set(asked.map(x => {
    const date = date_(clean_(x && x.date, 10)), time = clean_(x && x.time, 5);
    if (!date || !STAGE_TIME_.test(time)) throw new Error('INVALID');
    return date + ' ' + time;
  }))].sort();
  if (keys.some(k => k.slice(0, 10) < today && !before.includes(k))) throw new Error('DATE_PAST');
  // A chosen-seat show counts its seats from the plan: every seat in it, less the ones kept off sale.
  const mode = d.mode === '지정석' ? '지정석' : '선착순', layout = mode === '지정석' ? stageLayout_(d.layout) : null;
  if (d.mode && !['선착순','지정석'].includes(d.mode)) throw new Error('INVALID');
  const capacity = layout ? stageSeatCount_(layout) : stageInt_(d.capacity, 1, 2000);
  const held = layout ? layout.blocked.length : stageInt_(d.held || '0', 0, capacity), perMax = stageInt_(d.perMax, 1, 20);
  if (capacity > 2000 || held >= capacity && layout) throw new Error('INVALID');
  // Paid shows are paid by bank transfer straight to the group; the account goes to people who have booked.
  const price = /^\d{1,7}$/.test(String(d.price == null || d.price === '' ? '0' : d.price).trim()) ? Number(String(d.price || '0').trim()) : -1;
  if (price < 0 || price > 1000000) throw new Error('INVALID');
  const bank = clean_(d.bank, 30), account = clean_(d.account, 40).replace(/\s+/g, ''), holder = clean_(d.holder, 40);
  if (price > 0 && (!bank || !/^\d[\d-]{4,38}\d$/.test(account) || !holder)) throw new Error('INVALID');
  const dueDays = stageInt_(d.dueDays || '3', 1, 14);
  const poster = clean_(d.poster, 13);
  if (poster && !STAGE_POSTER_ID_.test(poster)) throw new Error('INVALID');
  const images = Array.isArray(d.images) ? d.images : [];
  if (images.length > STAGE_IMAGES_MAX_ || images.some(x => typeof x !== 'string' || !STAGE_POSTER_ID_.test(x))) throw new Error('INVALID');
  if (!['공개','비공개'].includes(d.state) || !['받기','마감'].includes(d.booking)) throw new Error('INVALID');
  const genre = clean_(d.genre, 20);
  if (genre && !STAGE_GENRES_.includes(genre)) throw new Error('INVALID');
  // Ticket opening: bookings start at this time; blank opens them as soon as the show is public.
  const opens = clean_(d.opensAt, 16).replace('T', ' ');
  if (opens && (!/^\d{4}-\d{2}-\d{2} ([01]\d|2[0-3]):[0-5]\d$/.test(opens) || !date_(opens.slice(0, 10)))) throw new Error('INVALID');
  const time0 = now_(), first = keys[0];
  return [prior ? prior[0] : stageId_('S'), groupId, title, clean_(d.titleEn, 160), clean_(d.group, 60) || groupName, first.slice(0, 10), first.slice(11),
    clean_(d.place, 80) || STAGE_PLACE_, capacity, held, perMax, clean_(d.about, 3000), clean_(d.guide, 1000), poster,
    d.banner === '예' ? '예' : '', d.state, d.booking, stageEmail_(d.notify), time0, prior ? prior[19] : time0,
    mode, layout ? JSON.stringify(layout) : '', String(price), price > 0 ? bank : '', price > 0 ? account : '', price > 0 ? holder : '', String(dueDays),
    JSON.stringify(keys.map(k => ({d:k.slice(0, 10), t:k.slice(11)}))), genre, clean_(d.age, 40), stageOptionalInt_(d.runtime, 1, 600),
    stageOptionalInt_(d.intermission, 0, 120), clean_(d.cast, 400), clean_(d.host, 120), clean_(d.organizer, 160), clean_(d.contact, 120),
    clean_(d.notice, 1500), clean_(d.discount, 800), clean_(d.refund, 1500), [...new Set(images)].join(' '), opens];
}
function stageWriteShow_(d, groupId, groupName, posterOwners) {
  return lock_(() => {
    ensureStageSheets_();
    const table = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_), at = d.id ? table.rows.findIndex(r => r[0] === d.id) : -1;
    if (d.id && (at < 0 || table.rows[at][18] !== d.version)) throw new Error('CONFLICT');
    const prior = at < 0 ? null : table.rows[at];
    if (prior && groupId !== null && prior[1] !== groupId) throw new Error('INVALID');
    const owner = groupId === null ? clean_(d.groupId, 13) : groupId;
    if (owner && !STAGE_GROUP_ID_.test(owner)) throw new Error('INVALID');
    let name = groupName;
    if (groupId === null) {
      const group = owner ? stageGroups_().rows.find(r => r[0] === owner) : null;
      if (owner && !group) throw new Error('INVALID');
      name = group ? group[1] : '부산민속예술보존협회';
    }
    // A group's shows always carry its own name; the office may write the presenting group as it likes.
    const row = stageShowRow_(groupId === null ? d : {...d, group:''}, owner, name, prior);
    // Pictures must have been uploaded by the same group (or the office) unless the show already had them.
    const kept = prior ? new Set([prior[13], ...stageImages_(prior)]) : new Set();
    const added = [row[13], ...stageImages_(row)].filter(x => x && !kept.has(x));
    if (added.some(x => !posterOwners.includes(posterOwner_(x)))) throw new Error('INVALID');
    // Once seats are booked the way of booking stays, every session with bookings stays, and a new seat plan must
    // still hold every booked seat.
    if (prior) {
      const live = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_).rows.filter(r => r[1] === prior[0] && stageActive_(r));
      if (live.length && (prior[20] === '지정석') !== (row[20] === '지정석')) throw new Error('STAGE_IN_USE');
      const keys = stageSessions_(row);
      if (live.some(r => !keys.includes(stageSessionOf_(r, prior)))) throw new Error('STAGE_IN_USE');
      if (live.length && row[20] === '지정석') {
        const layout = stageLayout_(row[21]);
        if (live.some(r => String(r[12] || '').split(/\s+/).some(x => x && !stageSeatOk_(layout, x)))) throw new Error('STAGE_IN_USE');
      }
    }
    if (!prior && groupId !== null && table.rows.filter(r => r[1] === groupId && stageLast_(r) >= stageNow_().day).length >= 40) throw new Error('RATE_LIMIT');
    store_(table.sh.getRange(at < 0 ? table.sh.getLastRow() + 1 : at + 2, 1, 1, STAGE_SHOW_HEADERS_.length), row);
    dropStageCache_(row[0]);
    return row[0];
  });
}
function stageSave_(d) {
  const me = stageSession_(d).group, show = d.show && typeof d.show === 'object' ? d.show : {};
  return {ok:true, id:stageWriteShow_(show, me[0], me[1], [me[0]])};
}
// The group or the office confirms a transfer ('입금 대기' to '예매'), cancels, or brings a cancelled booking back.
// The person who booked gets a mail for each of these; putting a confirmed booking back to '입금 대기' sends none.
function stageSetBooking_(d, groupId) {
  if (!STAGE_STATUSES_.includes(d.status)) throw new Error('INVALID');
  const done = lock_(() => {
    const table = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_), at = table.rows.findIndex(r => r[0] === d.id);
    if (at < 0 || table.rows[at][10] !== d.version) throw new Error('CONFLICT');
    const row = table.rows[at], show = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows.find(r => r[0] === row[1]);
    if (!show || groupId !== null && show[1] !== groupId) throw new Error('INVALID');
    const was = row[6], back = !stageActive_(row) && d.status !== '취소';
    // A booking with nothing to pay is never waiting for a transfer.
    if (d.status === '입금 대기' && !(Number(row[13]) > 0)) throw new Error('INVALID');
    // Bringing a cancelled booking back takes its seats again, so it may not oversell the session or a chosen seat.
    const session = stageSessionOf_(row, show);
    if (back && stageLeft_(show, table.rows, session) < (Number(row[5]) || 0)) throw new Error('STAGE_FULL');
    if (back && row[12]) {
      const taken = stageTaken_(show, table.rows, session, row[0]);
      if (row[12].split(/\s+/).some(x => taken.has(x))) throw new Error('SEAT_TAKEN');
    }
    row[6] = d.status; row[9] = clean_(d.memo, 300); row[10] = now_();
    if (back && d.status === '입금 대기') row[14] = stageDue_(show, session);
    store_(table.sh.getRange(at + 2, 1, 1, STAGE_BOOKING_HEADERS_.length), row);
    dropStageCache_(show[0]);
    return {row:row, show:show, was:was};
  });
  const now = done.row[6];
  let kind = '';
  if (done.was !== now) kind = now === '취소' ? 'cancel' : done.was === '취소' ? 'restore' : now === '예매' ? 'paid' : '';
  return {saved:true, mailed:kind ? stageMailBooker_(done.row, done.show, kind) : null};
}
function stagePasswordChange_(d) {
  const me = stageSession_(d).group;
  const current = typeof d.current === 'string' ? d.current.trim() : '', next = typeof d.next === 'string' ? d.next.trim() : '';
  if (next.length < 10 || next.length > 64) throw new Error('INVALID');
  if (!sameOfficeDigest_(stagePasswordHash_(me[4], current), me[3])) throw new Error('STAGE_LOGIN');
  return lock_(() => {
    const table = stageGroups_(), at = table.rows.findIndex(r => r[0] === me[0]), row = table.rows[at], salt = stageLetters_(16);
    row[3] = stagePasswordHash_(salt, next); row[4] = salt; row[9] = now_();
    store_(table.sh.getRange(at + 2, 1, 1, STAGE_GROUP_HEADERS_.length), row);
    return {ok:true};
  });
}
function stageAction_(d) {
  switch (d.action) {
    case 'stage-book': return stageBookSeats_(d);
    case 'stage-lookup': return stageLookup_(d);
    case 'stage-cancel': return stageCancel_(d);
    case 'stage-forgot': return stageForgot_(d);
    case 'stage-reset': return stageReset_(d);
    case 'stage-login': return lock_(() => stageLogin_(d));
    case 'stage-logout': {
      if (typeof d.session === 'string' && STAGE_TOKEN_.test(d.session)) CacheService.getScriptCache().remove('stage-session:' + stageHash_('session', d.session));
      return {ok:true};
    }
    case 'stage-data': return stageData_(d);
    case 'stage-save': return stageSave_(d);
    case 'stage-poster': return {ok:true, ...savePoster_(stageSession_(d).group[0], d)};
    case 'stage-booking': return {ok:true, ...stageSetBooking_(d, stageSession_(d).group[0])};
    case 'stage-password': return stagePasswordChange_(d);
    default: throw new Error('INVALID');
  }
}

// --- Office ------------------------------------------------------------------------------------

function officeStage_() {
  const bookings = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_).rows;
  const recent = stageDayOffset_(stageNow_().day, -STAGE_KEEP_DAYS_);
  return {groups:stageGroups_().rows.filter(r => STAGE_GROUP_ID_.test(r[0])).map(r => ({id:r[0], name:r[1], login:r[2], status:r[5], email:r[6], memo:r[7], time:r[8], version:r[9]})),
    shows:stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows.filter(r => STAGE_SHOW_ID_.test(r[0]) && stageLast_(r) >= recent)
      .sort(stageByFirst_).map(r => stageShowAdmin_(r, bookings))};
}
// Creating a group or resetting its password returns the new password once; only its keyed hash is kept.
function officeStageGroup_(d) {
  const name = clean_(d.name, 60), login = clean_(d.login, 30).toLowerCase(), email = stageEmail_(d.email), memo = clean_(d.memo, 500);
  if (!name || !STAGE_LOGIN_.test(login) || !['사용','중지'].includes(d.status)) throw new Error('INVALID');
  return lock_(() => {
    ensureStageSheets_();
    const table = stageGroups_(), at = d.id ? table.rows.findIndex(r => r[0] === d.id) : -1;
    if (d.id && (at < 0 || table.rows[at][9] !== d.version)) throw new Error('CONFLICT');
    if (table.rows.some((r, i) => i !== at && r[2] === login)) throw new Error('LOGIN_TAKEN');
    const time = now_(), row = at < 0 ? [stageId_('G'), '', '', '', '', '', '', '', time, ''] : table.rows[at].slice();
    row[1] = name; row[2] = login; row[5] = d.status; row[6] = email; row[7] = memo; row[9] = time;
    let password = '';
    if (at < 0 || d.reset === true) { password = stagePassword_(); row[4] = stageLetters_(16); row[3] = stagePasswordHash_(row[4], password); }
    store_(table.sh.getRange(at < 0 ? table.sh.getLastRow() + 1 : at + 2, 1, 1, STAGE_GROUP_HEADERS_.length), row);
    return {id:row[0], password:password};
  });
}
function officeStageShow_(d) { return {id:stageWriteShow_(d, null, '', ['office', clean_(d.groupId, 13)].filter(Boolean))}; }
function officeStageBookings_(d) {
  if (!STAGE_SHOW_ID_.test(d.show || '')) throw new Error('INVALID');
  const show = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows.find(r => r[0] === d.show);
  return stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_).rows.filter(r => r[1] === d.show).map(r => stageBookingView_(r, show));
}
function officeStageBooking_(d) { return stageSetBooking_(d, null); }
function officePoster_(d) { return savePoster_('office', d); }
function adminStageGroup(session, d) { requireOfficeSession_(session); return officeStageGroup_(d); }
function adminStageShow(session, d) { requireOfficeSession_(session); return officeStageShow_(d); }
function adminStageBookings(session, d) { requireOfficeSession_(session); return officeStageBookings_(d); }
function adminStageBooking(session, d) { requireOfficeSession_(session); return officeStageBooking_(d); }
function adminPoster(session, d) { requireOfficeSession_(session); return officePoster_(d); }

// Bookings go 30 days after their show's last session; pictures nobody uses go after three days. Runs with the daily
// clean-up.
function expireStage_() {
  const book = stageBook_(), shows = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows;
  const cutoff = stageDayOffset_(stageNow_().day, -STAGE_KEEP_DAYS_), dates = new Map(shows.map(r => [r[0], stageLast_(r)]));
  const bookings = book.getSheetByName(STAGE_BOOKINGS_);
  if (bookings) {
    const rows = rows_(bookings, STAGE_BOOKING_HEADERS_.length);
    for (let i = rows.length - 1; i >= 0; i--) { const day = dates.get(rows[i][1]); if (!day || day < cutoff) bookings.deleteRow(i + 2); }
  }
  const posters = book.getSheetByName(STAGE_POSTERS_), count = posters ? posters.getLastRow() - 1 : 0;
  if (count > 0) {
    const used = new Set(shows.filter(r => stageLast_(r) >= cutoff).flatMap(r => [r[13], ...stageImages_(r)]));
    const posts = sheet_('소식과 일정');
    if (posts) for (const r of postRows_(posts)) used.add(r[12]);
    const rows = posters.getRange(2,1,count,3).getDisplayValues(), old = Date.now() - 3 * 86400000;
    for (let i = rows.length - 1; i >= 0; i--) if (!used.has(rows[i][0]) && Date.parse(rows[i][2]) < old) posters.deleteRow(i + 2);
  }
}
