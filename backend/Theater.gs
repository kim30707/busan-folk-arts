// Songyudang, the theatre of the Busan Folk Arts Center (association call, 7 December 2026).
// Groups that hire the theatre put up their own free shows; audiences book seats first come, first served.
// Each hiring group signs in with its own login and sees only its own shows and bookings. The office manages
// every group, show and booking from the administrator page. Posters are kept in the operating sheet as text,
// so the web app needs no Drive permission.
const STAGE_SHOWS_ = '송유당 공연';
const STAGE_BOOKINGS_ = '송유당 예매';
const STAGE_GROUPS_ = '송유당 단체';
const STAGE_POSTERS_ = '포스터 파일';
const STAGE_SHOW_HEADERS_ = ['공연 ID','단체 ID','공연명','영문 공연명','여는 단체','공연일','시작 시각','장소','좌석 수','막아 둔 좌석','1회 최대 매수','소개','관람 안내','포스터','첫 화면 배너','공개 상태','예매','알림 메일','수정 시각','등록 시각'];
const STAGE_BOOKING_HEADERS_ = ['예매번호','공연 ID','신청 시각','이름','연락처','매수','상태','동의 버전','중복 확인','메모','수정 시각'];
const STAGE_GROUP_HEADERS_ = ['단체 ID','단체명','아이디','비밀번호 확인값','소금값','상태','담당자 메일','메모','등록 시각','수정 시각'];
const STAGE_POSTER_HEADERS_ = ['포스터 ID','올린 곳','올린 시각','형식','너비','높이','조각 수','파일 1','파일 2','파일 3','파일 4','파일 5','파일 6','파일 7','파일 8','파일 9','파일 10','파일 11','파일 12'];
const STAGE_CONSENT_ = '2026-12-09';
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
function stageTable_(name, headers) {
  const sh = stageBook_().getSheetByName(name);
  return {sh:sh, rows:sh ? rows_(sh, headers.length) : []};
}
function ensureStageSheets_() {
  const book = stageBook_();
  for (const [name, headers] of [[STAGE_SHOWS_,STAGE_SHOW_HEADERS_],[STAGE_BOOKINGS_,STAGE_BOOKING_HEADERS_],[STAGE_GROUPS_,STAGE_GROUP_HEADERS_],[STAGE_POSTERS_,STAGE_POSTER_HEADERS_]]) {
    let sh = book.getSheetByName(name);
    if (!sh) sh = book.insertSheet(name);
    if (sh.getMaxColumns() < headers.length) sh.insertColumnsAfter(sh.getMaxColumns(), headers.length - sh.getMaxColumns());
    if (!sh.getRange(1,1,1,1).getDisplayValues()[0][0]) { store_(sh.getRange(1,1,1,headers.length), headers); sh.setFrozenRows(1); }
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
function stageBooked_(showId, bookings) {
  return bookings.reduce((n, r) => r[1] === showId && r[6] === '예매' ? n + (Number(r[5]) || 0) : n, 0);
}
function stageLeft_(show, bookings) {
  return Math.max(0, (Number(show[8]) || 0) - (Number(show[9]) || 0) - stageBooked_(show[0], bookings));
}
function stageStarted_(show) { return show[5] + ' ' + show[6] <= stageNow_().stamp; }
function dropStageCache_() { CacheService.getScriptCache().remove('stage-public'); }

// --- Public listing and posters ---------------------------------------------------------------

function stageView_(show, bookings) {
  const left = stageLeft_(show, bookings);
  return {id:show[0], title:show[2], titleEn:show[3], group:show[4], date:show[5], time:show[6], place:show[7] || STAGE_PLACE_,
    about:show[11], guide:show[12], poster:STAGE_POSTER_ID_.test(show[13]) ? show[13] : '', banner:show[14] === '예',
    seats:Math.max(0, (Number(show[8]) || 0) - (Number(show[9]) || 0)), left:left, perMax:Number(show[10]) || 1,
    open:show[16] === '받기' && left > 0 && !stageStarted_(show), closed:show[16] !== '받기' || stageStarted_(show)};
}
function publicShows_() {
  const cache = CacheService.getScriptCache(), saved = cache.get('stage-public');
  if (saved) return JSON.parse(saved);
  const today = stageNow_().day, shows = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows;
  const bookings = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_).rows;
  const list = shows.filter(r => STAGE_SHOW_ID_.test(r[0]) && r[15] === '공개' && r[5] >= today)
    .sort((a,b) => (a[5] + a[6]).localeCompare(b[5] + b[6])).slice(0, 40).map(r => stageView_(r, bookings));
  cache.put('stage-public', JSON.stringify(list), 60);
  return list;
}
function publicShowsSafe_() { try { return publicShows_(); } catch (err) { return []; } }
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
function stageBookSeats_(d) {
  if (d.website || d.consent !== STAGE_CONSENT_ || !/^[a-f0-9-]{36}$/i.test(d.requestId || '') || !STAGE_SHOW_ID_.test(d.show || '')) throw new Error('INVALID');
  const name = clean_(d.name, 30), phone = stagePhone_(d.phone), count = stageInt_(d.count, 1, 20);
  if (!name) throw new Error('INVALID');
  const key = digest_('stage-book|' + d.requestId + '|' + d.show + '|' + phone);
  const result = lock_(() => {
    const shows = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_), table = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_);
    const show = shows.rows.find(r => r[0] === d.show);
    if (!show || !table.sh || show[15] !== '공개') throw new Error('INVALID');
    const prior = table.rows.find(r => r[8] === key);
    if (prior) return {receipt:prior[0], count:Number(prior[5]), left:stageLeft_(show, table.rows), show:show};
    if (show[16] !== '받기' || stageStarted_(show)) throw new Error('STAGE_CLOSED');
    if (count > (Number(show[10]) || 1)) throw new Error('INVALID');
    const mine = table.rows.filter(r => r[1] === show[0] && r[6] === '예매' && r[4] === phone).reduce((n, r) => n + Number(r[5]), 0);
    if (mine + count > (Number(show[10]) || 1)) throw new Error('STAGE_LIMIT');
    const hour = Date.now() - 3600000;
    if (table.rows.filter(r => Date.parse(r[2]) >= hour).length >= 600) throw new Error('RATE_LIMIT');
    const left = stageLeft_(show, table.rows);
    if (left < 1) throw new Error('STAGE_FULL');
    if (count > left) return {short:true, left:left};
    const time = now_(), receipt = stageReceipt_(table.rows);
    store_(table.sh.getRange(table.sh.getLastRow() + 1, 1, 1, STAGE_BOOKING_HEADERS_.length),
      [receipt, show[0], time, name, phone, count, '예매', STAGE_CONSENT_, key, '', time]);
    dropStageCache_();
    return {receipt:receipt, count:count, left:left - count, show:show, fresh:true};
  });
  if (result.short) return {ok:false, code:'STAGE_SHORT', left:result.left};
  if (result.fresh) stageNotify_(result.show, result.count, result.left);
  return {ok:true, receipt:result.receipt, count:result.count, left:result.left,
    show:{title:result.show[2], date:result.show[5], time:result.show[6], place:result.show[7] || STAGE_PLACE_}};
}
// The hiring group hears of each booking without the audience's name or number; it reads those after signing in.
function stageNotify_(show, count, left) {
  const to = show[17];
  if (!to) return;
  try {
    if (typeof MailApp.getRemainingDailyQuota === 'function' && MailApp.getRemainingDailyQuota() <= 25) return;
    MailApp.sendEmail({to:to, name:'부산민속예술보존협회', subject:'[송유당 예매] ' + show[2] + ' · ' + count + '매' + (left < 1 ? ' · 매진' : ''),
      body:[show[2], show[5] + ' ' + show[6] + ' · ' + (show[7] || STAGE_PLACE_), '', '새 예매 ' + count + '매가 들어왔습니다. 남은 좌석은 ' + left + '석입니다.' + (left < 1 ? ' 좌석이 모두 찼습니다.' : ''),
        '예매자 명단은 공연 단체 화면에서 확인하세요.', 'https://kim30707.github.io/busan-folk-arts/stage.html'].join('\n')});
  } catch (err) {}
}
function stageFindBooking_(d) {
  const receipt = clean_(d.receipt, 12).toUpperCase(), phone = stagePhone_(d.phone);
  if (!STAGE_RECEIPT_.test(receipt)) throw new Error('INVALID');
  const cache = CacheService.getScriptCache(), slot = 'stage-look:' + digest_(receipt);
  if (partnerHits_(cache, slot) >= 8 || partnerHits_(cache, 'stage-look-all') >= 400) throw new Error('RATE_LIMIT');
  partnerBump_(cache, slot, 600); partnerBump_(cache, 'stage-look-all', 600);
  const table = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_), at = table.rows.findIndex(r => r[0] === receipt && r[4] === phone);
  if (at < 0) throw new Error('STAGE_NOT_FOUND');
  const show = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows.find(r => r[0] === table.rows[at][1]);
  if (!show) throw new Error('STAGE_NOT_FOUND');
  return {table:table, at:at, row:table.rows[at], show:show};
}
function stageLookup_(d) {
  const found = stageFindBooking_(d), r = found.row, s = found.show;
  return {ok:true, booking:{receipt:r[0], count:Number(r[5]), status:r[6], title:s[2], titleEn:s[3], date:s[5], time:s[6], place:s[7] || STAGE_PLACE_,
    cancellable:r[6] === '예매' && !stageStarted_(s)}};
}
function stageCancel_(d) {
  const found = stageFindBooking_(d);
  return lock_(() => {
    const table = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_), at = table.rows.findIndex(r => r[0] === found.row[0] && r[4] === found.row[4]);
    if (at < 0) throw new Error('STAGE_NOT_FOUND');
    const row = table.rows[at];
    if (row[6] !== '예매' || stageStarted_(found.show)) throw new Error('STAGE_CLOSED');
    row[6] = '취소'; row[9] = (row[9] ? row[9] + ' / ' : '') + '예매자 취소'; row[10] = now_();
    store_(table.sh.getRange(at + 2, 1, 1, STAGE_BOOKING_HEADERS_.length), row);
    dropStageCache_();
    return {ok:true};
  });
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
function stageBookingView_(r) {
  return {id:r[0], show:r[1], time:r[2], name:r[3], phone:r[4], count:Number(r[5]) || 0, status:r[6], memo:r[9], version:r[10]};
}
function stageShowAdmin_(r, bookings) {
  const view = stageView_(r, bookings);
  view.groupId = r[1]; view.capacity = Number(r[8]) || 0; view.held = Number(r[9]) || 0; view.booked = stageBooked_(r[0], bookings);
  view.state = r[15]; view.booking = r[16]; view.notify = r[17]; view.version = r[18]; view.created = r[19];
  return view;
}
function stageData_(d) {
  const me = stageSession_(d).group, today = stageNow_().day, recent = stageDayOffset_(today, -STAGE_KEEP_DAYS_);
  const bookings = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_).rows;
  const shows = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows.filter(r => r[1] === me[0] && r[5] >= recent);
  const ids = new Set(shows.map(r => r[0]));
  return {ok:true, group:{name:me[1], login:me[2], email:me[6]}, today:today,
    shows:shows.sort((a,b) => (a[5] + a[6]).localeCompare(b[5] + b[6])).map(r => stageShowAdmin_(r, bookings)),
    bookings:bookings.filter(r => ids.has(r[1])).map(stageBookingView_)};
}
// One validated row for the show sheet. The office may file a show under any group; a group only under itself.
function stageShowRow_(d, groupId, groupName, prior) {
  const today = stageNow_().day;
  const title = clean_(d.title, 120), date = date_(clean_(d.date, 10)), time = clean_(d.time, 5);
  if (!title || !date || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('INVALID');
  if ((!prior || prior[5] !== date) && date < today) throw new Error('DATE_PAST');
  const capacity = stageInt_(d.capacity, 1, 2000), held = stageInt_(d.held || '0', 0, capacity), perMax = stageInt_(d.perMax, 1, 20);
  const poster = clean_(d.poster, 13);
  if (poster && !STAGE_POSTER_ID_.test(poster)) throw new Error('INVALID');
  if (!['공개','비공개'].includes(d.state) || !['받기','마감'].includes(d.booking)) throw new Error('INVALID');
  const time0 = now_();
  return [prior ? prior[0] : stageId_('S'), groupId, title, clean_(d.titleEn, 160), clean_(d.group, 60) || groupName, date, time,
    clean_(d.place, 80) || STAGE_PLACE_, capacity, held, perMax, clean_(d.about, 3000), clean_(d.guide, 600), poster,
    d.banner === '예' ? '예' : '', d.state, d.booking, stageEmail_(d.notify), time0, prior ? prior[19] : time0];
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
    if (row[13] && (!prior || prior[13] !== row[13]) && !posterOwners.includes(posterOwner_(row[13]))) throw new Error('INVALID');
    if (!prior && groupId !== null && table.rows.filter(r => r[1] === groupId && r[5] >= stageNow_().day).length >= 40) throw new Error('RATE_LIMIT');
    store_(table.sh.getRange(at < 0 ? table.sh.getLastRow() + 1 : at + 2, 1, 1, STAGE_SHOW_HEADERS_.length), row);
    dropStageCache_();
    return row[0];
  });
}
function stageSave_(d) {
  const me = stageSession_(d).group, show = d.show && typeof d.show === 'object' ? d.show : {};
  return {ok:true, id:stageWriteShow_(show, me[0], me[1], [me[0]])};
}
function stageSetBooking_(d, groupId) {
  if (!['예매','취소'].includes(d.status)) throw new Error('INVALID');
  return lock_(() => {
    const table = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_), at = table.rows.findIndex(r => r[0] === d.id);
    if (at < 0 || table.rows[at][10] !== d.version) throw new Error('CONFLICT');
    const row = table.rows[at], show = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows.find(r => r[0] === row[1]);
    if (groupId !== null && (!show || show[1] !== groupId)) throw new Error('INVALID');
    // Bringing a cancelled booking back takes seats again, so it may not oversell the show.
    if (d.status === '예매' && row[6] !== '예매' && (!show || stageLeft_(show, table.rows) < (Number(row[5]) || 0))) throw new Error('STAGE_FULL');
    row[6] = d.status; row[9] = clean_(d.memo, 300); row[10] = now_();
    store_(table.sh.getRange(at + 2, 1, 1, STAGE_BOOKING_HEADERS_.length), row);
    dropStageCache_();
    return true;
  });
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
    case 'stage-login': return lock_(() => stageLogin_(d));
    case 'stage-logout': {
      if (typeof d.session === 'string' && STAGE_TOKEN_.test(d.session)) CacheService.getScriptCache().remove('stage-session:' + stageHash_('session', d.session));
      return {ok:true};
    }
    case 'stage-data': return stageData_(d);
    case 'stage-save': return stageSave_(d);
    case 'stage-poster': return {ok:true, ...savePoster_(stageSession_(d).group[0], d)};
    case 'stage-booking': return {ok:stageSetBooking_(d, stageSession_(d).group[0])};
    case 'stage-password': return stagePasswordChange_(d);
    default: throw new Error('INVALID');
  }
}

// --- Office ------------------------------------------------------------------------------------

function officeStage_() {
  const bookings = stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_).rows;
  const recent = stageDayOffset_(stageNow_().day, -STAGE_KEEP_DAYS_);
  return {groups:stageGroups_().rows.filter(r => STAGE_GROUP_ID_.test(r[0])).map(r => ({id:r[0], name:r[1], login:r[2], status:r[5], email:r[6], memo:r[7], time:r[8], version:r[9]})),
    shows:stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows.filter(r => STAGE_SHOW_ID_.test(r[0]) && r[5] >= recent)
      .sort((a,b) => (a[5] + a[6]).localeCompare(b[5] + b[6])).map(r => stageShowAdmin_(r, bookings))};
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
  return stageTable_(STAGE_BOOKINGS_, STAGE_BOOKING_HEADERS_).rows.filter(r => r[1] === d.show).map(stageBookingView_);
}
function officeStageBooking_(d) { return stageSetBooking_(d, null); }
function officePoster_(d) { return savePoster_('office', d); }
function adminStageGroup(session, d) { requireOfficeSession_(session); return officeStageGroup_(d); }
function adminStageShow(session, d) { requireOfficeSession_(session); return officeStageShow_(d); }
function adminStageBookings(session, d) { requireOfficeSession_(session); return officeStageBookings_(d); }
function adminStageBooking(session, d) { requireOfficeSession_(session); return officeStageBooking_(d); }
function adminPoster(session, d) { requireOfficeSession_(session); return officePoster_(d); }

// Bookings go 30 days after their show; posters nobody uses go after three days. Runs with the daily clean-up.
function expireStage_() {
  const book = stageBook_(), shows = stageTable_(STAGE_SHOWS_, STAGE_SHOW_HEADERS_).rows;
  const cutoff = stageDayOffset_(stageNow_().day, -STAGE_KEEP_DAYS_), dates = new Map(shows.map(r => [r[0], r[5]]));
  const bookings = book.getSheetByName(STAGE_BOOKINGS_);
  if (bookings) {
    const rows = rows_(bookings, STAGE_BOOKING_HEADERS_.length);
    for (let i = rows.length - 1; i >= 0; i--) { const day = dates.get(rows[i][1]); if (!day || day < cutoff) bookings.deleteRow(i + 2); }
  }
  const posters = book.getSheetByName(STAGE_POSTERS_), count = posters ? posters.getLastRow() - 1 : 0;
  if (count > 0) {
    const used = new Set(shows.filter(r => r[5] >= cutoff).map(r => r[13]));
    const posts = sheet_('소식과 일정');
    if (posts) for (const r of postRows_(posts)) used.add(r[12]);
    const rows = posters.getRange(2,1,count,3).getDisplayValues(), old = Date.now() - 3 * 86400000;
    for (let i = rows.length - 1; i >= 0; i--) if (!used.has(rows[i][0]) && Date.parse(rows[i][2]) < old) posters.deleteRow(i + 2);
  }
}
