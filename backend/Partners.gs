// Travel-trade partners: application, office approval, email-code sign-in and the private rate sheet.
// Partner rates and download links live only in the operating sheet. The public site ships an empty
// frame and asks for them with a session token after the office has approved the address.
const PARTNER_SHEET_ = '여행사 파트너';
const PARTNER_RATES_ = '여행사 단가';
const PARTNER_FILES_ = '여행사 자료';
const PARTNER_STATUS_ = ['대기','승인','거절','해지'];
const PARTNER_MARKETS_ = ['inbound','domestic','school','mice','other'];
const PARTNER_CONSENT_ = '2026-12-07';
const PARTNER_PAGE_ = 'https://kim30707.github.io/busan-folk-arts/partners.html';
const PARTNER_COLUMNS_ = 17;
const PARTNER_HEADERS_ = ['신청번호','신청 시각','상태','회사명','관광사업자 등록번호','담당자','이메일','연락처','주요 고객','안내 언어','예상 단체 규모','요청 사항','동의 버전','처리 메모','처리 시각','수정 시각','중복 확인'];
const PARTNER_RATE_HEADERS_ = ['요금 키','프로그램','여행사 1인 요금','여행사 단체 1회','적용 조건','영문 적용 조건','수정 시각'];
const PARTNER_FILE_HEADERS_ = ['순서','자료 이름','영문 이름','설명','영문 설명','종류','링크 (https)','사용 (사용/중지)'];
const PARTNER_SESSION_DAYS_ = 7;
const PARTNER_TOKEN_ = /^(?:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}){2}$/i;
const PARTNER_MARKET_NAMES_ = {inbound:'외국인 단체(인바운드)', domestic:'국내 단체', school:'수학여행·교육여행', mice:'기업·MICE', other:'기타'};

// --- Shared helpers -------------------------------------------------------------------------

function partnerPage_() {
  return PropertiesService.getScriptProperties().getProperty('PARTNER_PAGE') || PARTNER_PAGE_;
}
// Codes and session tokens are stored only as keyed hashes. The key is created by the owner and is
// read from the script cache, so anonymous requests do not spend the daily property-read quota.
function partnerSecret_() {
  const cache = CacheService.getScriptCache();
  let secret = cache.get('partner-secret');
  if (!secret) {
    secret = PropertiesService.getScriptProperties().getProperty('PARTNER_SECRET') || '-';
    cache.put('partner-secret', secret, secret === '-' ? 60 : 21600);
  }
  if (secret === '-') throw new Error('UNAVAILABLE');
  return secret;
}
// Fixed-window counters: the window starts at the first hit and a later hit does not extend it.
function partnerWindow_(cache, key) {
  let saved = null;
  try { saved = JSON.parse(cache.get(key) || 'null'); } catch (err) {}
  return saved && saved.e > Date.now() ? saved : null;
}
function partnerHits_(cache, key) { const saved = partnerWindow_(cache,key); return saved ? Number(saved.c) || 0 : 0; }
function partnerBump_(cache, key, seconds) {
  const now = Date.now(), saved = partnerWindow_(cache,key) || {c:0, e:now + seconds * 1000};
  saved.c = (Number(saved.c) || 0) + 1;
  cache.put(key, JSON.stringify(saved), Math.max(1, Math.ceil((saved.e - now) / 1000)));
}
function partnerHash_(kind, value) { return digest_(partnerSecret_() + '|' + kind + '|' + value); }
function partnerEmail_(value) {
  const email = clean_(value,160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('INVALID');
  return email;
}
function partnerTable_() {
  const sh = sheet_(PARTNER_SHEET_);
  if (!sh) throw new Error('UNAVAILABLE');
  return {sh:sh, rows:rows_(sh,PARTNER_COLUMNS_)};
}
function approvedPartner_(rows, email) { return rows.find(r => r[6] === email && r[2] === '승인'); }
function partnerAmount_(value) {
  const s = String(value == null ? '' : value).replace(/[,\s원₩]/g,'');
  return /^\d{1,10}$/.test(s) ? String(Number(s)) : '';
}
// An eight-digit code from the platform's random UUID generator.
function partnerCodeValue_() {
  return String(parseInt(Utilities.getUuid().replace(/-/g,'').slice(0,12),16) % 100000000).padStart(8,'0');
}
function partnerMail_(to, subject, lines) {
  MailApp.sendEmail({to:to, subject:subject, body:lines.join('\n'), name:'부산민속예술보존협회'});
}

// --- Sessions: ScriptProperties hold {partner id, expiry} under a hash of the token --------------

function partnerSessions_() {
  const all = PropertiesService.getScriptProperties().getProperties(), list = [];
  for (const key of Object.keys(all)) {
    if (key.indexOf('partner-session:') !== 0) continue;
    let saved = null;
    try { saved = JSON.parse(all[key]); } catch (err) {}
    list.push({key:key, id:saved && saved.p || '', expires:saved && Number(saved.e) || 0});
  }
  return list;
}
// The hashes of live sessions are listed in the cache, so a forged token is turned away without a
// property read. Every change to the sessions drops the list; it is rebuilt under the script lock.
function partnerSessionIndex_() {
  const cache = CacheService.getScriptCache();
  const value = cache.get('partner-session-index') || lock_(() => {
    const now = Date.now(), list = 'v:' + partnerSessions_().filter(s => s.expires > now).map(s => s.key.slice(16)).join(',');
    cache.put('partner-session-index', list, 21600);
    return list;
  });
  return new Set(value.slice(2).split(',').filter(Boolean));
}
function dropPartnerSessionIndex_() { CacheService.getScriptCache().remove('partner-session-index'); }
function savePartnerSession_(hash, id, expires) {
  const props = PropertiesService.getScriptProperties(), now = Date.now();
  const list = partnerSessions_();
  for (const s of list) if (s.expires <= now) props.deleteProperty(s.key);
  // Five devices at most per partner; the oldest sign-in makes way.
  const mine = list.filter(s => s.expires > now && s.id === id).sort((a,b) => a.expires - b.expires);
  while (mine.length >= 5) props.deleteProperty(mine.shift().key);
  props.setProperty('partner-session:' + hash, JSON.stringify({p:id, e:expires}));
  dropPartnerSessionIndex_();
}
function endPartnerSessions_(id) {
  const props = PropertiesService.getScriptProperties();
  for (const s of partnerSessions_()) if (s.id === id || s.expires <= Date.now()) props.deleteProperty(s.key);
  dropPartnerSessionIndex_();
}
function partnerSession_(d) {
  const token = typeof d.token === 'string' ? d.token : '';
  if (!PARTNER_TOKEN_.test(token)) throw new Error('SESSION_EXPIRED');
  const hash = partnerHash_('session', token);
  if (!partnerSessionIndex_().has(hash)) throw new Error('SESSION_EXPIRED');
  const props = PropertiesService.getScriptProperties(), key = 'partner-session:' + hash;
  let saved = null;
  try { saved = JSON.parse(props.getProperty(key) || 'null'); } catch (err) {}
  if (!saved || !(Number(saved.e) > Date.now())) {
    if (saved) props.deleteProperty(key);
    throw new Error('SESSION_EXPIRED');
  }
  const partner = partnerTable_().rows.find(r => r[0] === saved.p);
  if (!partner || partner[2] !== '승인') { props.deleteProperty(key); throw new Error('SESSION_EXPIRED'); }
  return {key:key, partner:partner, expires:Number(saved.e)};
}

// --- Public actions (anonymous web app) -----------------------------------------------------

function partnerAction_(d) {
  switch (d.action) {
    case 'partner-apply': return partnerApply_(d);
    case 'partner-code': return partnerCode_(d);
    case 'partner-verify': return partnerVerify_(d);
    case 'partner-data': return partnerData_(d);
    case 'partner-logout': return partnerLogout_(d);
    default: throw new Error('INVALID');
  }
}

function partnerApply_(d) {
  if (d.website || d.consent !== PARTNER_CONSENT_ || !/^[a-f0-9-]{36}$/i.test(d.requestId || '')) throw new Error('INVALID');
  const market = clean_(d.market,20);
  if (market && !PARTNER_MARKETS_.includes(market)) throw new Error('INVALID');
  const fields = [clean_(d.company,120), clean_(d.license,40), clean_(d.contact,60), partnerEmail_(d.email), clean_(d.phone,40),
    market, clean_(d.languages,80), clean_(d.groupSize,45), clean_(d.details,900)];
  if (!fields[0] || !fields[2]) throw new Error('INVALID');
  const key = digest_(d.requestId + JSON.stringify(fields)), started = Date.now();
  const created = lock_(() => {
    const table = partnerTable_(), rows = table.rows, email = fields[3];
    const cache = CacheService.getScriptCache(), tag = 'partner-applied:' + partnerHash_('mail', email);
    // The limits come first and count every submission, so the reply never shows whether an address
    // has already applied or been approved. A long waiting list closes applications until the office answers.
    if (partnerHits_(cache,'partner-applied') >= 30 || partnerHits_(cache,tag) >= 2
      || rows.filter(r => r[2] === '대기').length >= 300) throw new Error('RATE_LIMIT');
    partnerBump_(cache,'partner-applied',3600);
    partnerBump_(cache,tag,3600);
    if (rows.some(r => r[16] === key)) return false;
    // An address with an open application or an approved partnership gets the same reply and no new row.
    if (rows.some(r => r[6] === email && (r[2] === '대기' || r[2] === '승인'))) return false;
    const time = now_(), id = 'TP-' + Utilities.getUuid().slice(0,8).toUpperCase();
    ensureRetention_();
    store_(table.sh.getRange(table.sh.getLastRow()+1,1,1,PARTNER_COLUMNS_),
      [id,time,'대기',...fields,PARTNER_CONSENT_,'','',time,key]);
    return true;
  });
  // One short notice an hour at most, so a burst of applications cannot use up the mail quota.
  if (created) {
    try {
      const cache = CacheService.getScriptCache();
      if (!cache.get('partner-notified') && MailApp.getRemainingDailyQuota() > 20) {
        cache.put('partner-notified','1',3600);
        partnerMail_(Session.getEffectiveUser().getEmail(),'[홈페이지] 여행사 파트너 신청이 접수되었습니다',[
          '홈페이지에 새 여행사 파트너 신청이 있습니다.',
          '운영 시트에서 홈페이지 관리 → 관리자 열기 → 여행사 파트너 탭에서 확인하고 승인해 주세요.',
          '(이 알림은 한 시간에 한 번만 보냅니다.)']);
      }
    } catch (err) {}
  }
  // A new row and a known address answer after the same time.
  const wait = 2500 - (Date.now() - started);
  if (wait > 0) Utilities.sleep(wait);
  return {ok:true};
}

function partnerCode_(d) {
  const email = partnerEmail_(d.email), started = Date.now();
  const send = lock_(() => {
    const cache = CacheService.getScriptCache(), tag = partnerHash_('mail', email), key = 'partner-code:' + tag, now = Date.now();
    // Every refusal is decided before the partner lookup, so partners and other addresses get the same
    // answers. Twenty mails a day stay in reserve for approval notices.
    if (partnerHits_(cache,'partner-asked:' + tag) >= 3 || partnerHits_(cache,'partner-mailed:' + tag) >= 5
      || partnerHits_(cache,'partner-failed:' + tag) >= 10 || partnerHits_(cache,'partner-sent') >= 40
      || MailApp.getRemainingDailyQuota() < 20) throw new Error('RATE_LIMIT');
    partnerBump_(cache,'partner-asked:' + tag,900);
    let current = null;
    try { current = JSON.parse(cache.get(key) || 'null'); } catch (err) {}
    // A code sent within the last minute stays valid and no second mail goes out.
    if (current && current.e > now && now - (Number(current.s) || 0) < 60000) return null;
    partnerBump_(cache,'partner-mailed:' + tag,21600);
    const partner = approvedPartner_(partnerTable_().rows, email), expires = now + 600000;
    if (!partner) {
      // Other addresses hold a code nobody knows, so a guess is answered exactly as it is for a partner.
      cache.put(key, JSON.stringify({h:partnerHash_('code', Utilities.getUuid()), n:0, e:expires, s:now}), 600);
      return null;
    }
    partnerBump_(cache,'partner-sent',3600);
    const code = partnerCodeValue_();
    cache.put(key, JSON.stringify({h:partnerHash_('code', email + '|' + code), n:0, e:expires, s:now}), 600);
    return {code:code, company:partner[3]};
  });
  if (send) {
    partnerMail_(email,'[부산민속예술보존협회] 여행사 파트너 로그인 코드 ' + send.code,[
      send.company + ' 담당자님, 여행사 파트너 페이지 로그인 코드입니다.',
      '',
      '로그인 코드: ' + send.code,
      '',
      '10분 안에 입력해 주세요. 요청하지 않으셨다면 이 메일은 무시하셔도 됩니다.',
      partnerPage_(),
      '',
      'Your sign-in code for the Busan Folklore Conservation Association partner page is ' + send.code + '. It expires in 10 minutes.']);
  }
  // Every accepted request takes the same time, mail or no mail, so timing does not reveal partners.
  const wait = 2500 - (Date.now() - started);
  if (wait > 0) Utilities.sleep(wait);
  return {ok:true};
}

function partnerVerify_(d) {
  const email = partnerEmail_(d.email), code = typeof d.code === 'string' ? d.code.trim() : '';
  if (!/^\d{8}$/.test(code)) throw new Error('CODE_INVALID');
  return lock_(() => {
    const cache = CacheService.getScriptCache(), tag = partnerHash_('mail', email), key = 'partner-code:' + tag;
    // Ten wrong codes in six hours close the address to codes and guesses, whichever code they were for.
    if (partnerHits_(cache,'partner-failed:' + tag) >= 10) throw new Error('RATE_LIMIT');
    let saved = null;
    try { saved = JSON.parse(cache.get(key) || 'null'); } catch (err) {}
    if (!saved || !(saved.e > Date.now())) { cache.remove(key); throw new Error('CODE_EXPIRED'); }
    if (saved.h !== partnerHash_('code', email + '|' + code)) {
      partnerBump_(cache,'partner-failed:' + tag,21600);
      saved.n += 1;
      const left = Math.floor((saved.e - Date.now()) / 1000);
      if (saved.n >= 5 || left < 1) { cache.remove(key); throw new Error('CODE_EXPIRED'); }
      cache.put(key, JSON.stringify(saved), left);
      throw new Error('CODE_INVALID');
    }
    cache.remove(key);
    const partner = approvedPartner_(partnerTable_().rows, email);
    if (!partner) throw new Error('CODE_EXPIRED');
    const token = Utilities.getUuid() + Utilities.getUuid(), expires = Date.now() + PARTNER_SESSION_DAYS_ * 86400000;
    savePartnerSession_(partnerHash_('session', token), partner[0], expires);
    return {ok:true, token:token, expires:expires};
  });
}

function partnerData_(d) {
  const session = partnerSession_(d), partner = session.partner;
  const listed = new Map(prices_().map(r => [r.key, r]));
  const rateSheet = sheet_(PARTNER_RATES_), fileSheet = sheet_(PARTNER_FILES_);
  let updated = 0;
  const rates = rateSheet ? rows_(rateSheet,7).filter(r => r[0]).map(r => {
    const stamped = Date.parse(r[6]);
    if (stamped > updated) updated = stamped;
    const pub = listed.get(r[0]) || {};
    return {key:r[0], name:r[1] || pub.name || r[0], admission:partnerAmount_(r[2]), invitation:partnerAmount_(r[3]),
      note:r[4], noteEn:r[5], listedAdmission:partnerAmount_(pub.admission), listedInvitation:partnerAmount_(pub.invitation)};
  }) : [];
  const files = fileSheet ? rows_(fileSheet,8)
    .filter(r => r[1] && r[7] !== '중지' && /^https:\/\/[^\s<>"']+$/i.test(r[6]))
    .sort((a,b) => (Number(a[0]) || 999) - (Number(b[0]) || 999))
    .map(r => ({title:r[1], titleEn:r[2], about:r[3], aboutEn:r[4], kind:r[5], url:r[6]})) : [];
  return {ok:true, partner:{company:partner[3], contact:partner[5]}, expires:session.expires, updated:updated, rates:rates, files:files};
}

function partnerLogout_(d) {
  const token = typeof d.token === 'string' ? d.token : '';
  if (!PARTNER_TOKEN_.test(token)) return {ok:true};
  try {
    const hash = partnerHash_('session', token);
    if (partnerSessionIndex_().has(hash)) lock_(() => {
      PropertiesService.getScriptProperties().deleteProperty('partner-session:' + hash);
      dropPartnerSessionIndex_();
    });
  } catch (err) {}
  return {ok:true};
}

// A hand edit to a programme row in the partner rate tab stamps the row, so partners see when rates changed.
function onEdit(e) {
  try {
    const range = e && e.range, sh = range && range.getSheet();
    if (!sh || sh.getName() !== PARTNER_RATES_ || range.getColumn() > 6 || range.getLastRow() < 2) return;
    const top = Math.max(2, range.getRow()), count = range.getLastRow() - top + 1;
    sh.getRange(top,7,count,1).setNumberFormat('@').setValues(Array.from({length:count}, () => [now_()]));
  } catch (err) {}
}

// --- Owner actions (sheet menu and owner deployment) ------------------------------------------

function ensurePartnerSheets_() {
  const book = SpreadsheetApp.openById(spreadsheetId_());
  for (const [name, headers] of [[PARTNER_SHEET_,PARTNER_HEADERS_],[PARTNER_RATES_,PARTNER_RATE_HEADERS_],[PARTNER_FILES_,PARTNER_FILE_HEADERS_]]) {
    if (book.getSheetByName(name)) continue;
    const sh = book.insertSheet(name);
    sh.getRange(1,1,1,headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
    // The rate tab starts with every public programme so the office only types the partner amounts.
    if (name === PARTNER_RATES_) {
      const rows = prices_().map(r => [r.key, r.name, '', '', '', '', now_()]);
      if (rows.length) { const range = sh.getRange(2,1,rows.length,7); range.setNumberFormat('@'); range.setValues(rows); }
    }
  }
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('PARTNER_SECRET')) props.setProperty('PARTNER_SECRET', Utilities.getUuid() + Utilities.getUuid());
  CacheService.getScriptCache().remove('partner-secret');
}

function partnerList_() {
  const sh = sheet_(PARTNER_SHEET_);
  if (!sh) return {ready:false, partners:[], rates:0, files:0};
  const rateSheet = sheet_(PARTNER_RATES_), fileSheet = sheet_(PARTNER_FILES_);
  return {
    ready:true,
    partners:rows_(sh,PARTNER_COLUMNS_).reverse().map(r => ({
      id:r[0], time:r[1], status:r[2], company:r[3], license:r[4], contact:r[5], email:r[6], phone:r[7],
      market:PARTNER_MARKET_NAMES_[r[8]] || r[8], languages:r[9], groupSize:r[10], details:r[11], memo:r[13], decided:r[14], version:r[15],
    })),
    rates:rateSheet ? rows_(rateSheet,7).filter(r => r[0] && (partnerAmount_(r[2]) || partnerAmount_(r[3]))).length : 0,
    files:fileSheet ? rows_(fileSheet,8).filter(r => r[1] && r[7] !== '중지' && /^https:\/\//i.test(r[6])).length : 0,
  };
}

function adminPartner(session,d) {
  requireOfficeSession_(session);
  return officePartner_(d);
}
function officePartner_(d) {
  if (!PARTNER_STATUS_.includes(d.status)) throw new Error('처리 상태를 확인해 주세요.');
  const result = lock_(() => {
    const table = partnerTable_(), rows = table.rows, idx = rows.findIndex(r => r[0] === d.id);
    if (idx < 0 || rows[idx][15] !== d.version) throw new Error('다른 변경이 있습니다. 새로고침 후 다시 시도해 주세요.');
    const row = rows[idx], before = row[2];
    if (d.status === '승인' && before !== '승인' && rows.some((r,i) => i !== idx && r[6] === row[6] && r[2] === '승인'))
      throw new Error('같은 이메일로 승인된 파트너가 이미 있습니다.');
    row[2] = d.status; row[13] = clean_(d.memo,800);
    if (before !== d.status) row[14] = now_();
    row[15] = now_();
    store_(table.sh.getRange(idx+2,1,1,PARTNER_COLUMNS_),row);
    if (d.status !== '승인') endPartnerSessions_(row[0]);
    return {approved:d.status === '승인' && before !== '승인', email:row[6], company:row[3], contact:row[5]};
  });
  if (!result.approved) return {mailed:false};
  try {
    partnerMail_(result.email,'[부산민속예술보존협회] 여행사 파트너 승인 안내',[
      result.company + ' ' + result.contact + ' 님, 여행사 파트너 신청이 승인되었습니다.',
      '',
      '아래 파트너 페이지에서 신청하신 이메일을 입력하면 로그인 코드가 메일로 옵니다.',
      '로그인하면 여행사 단가와 홍보자료를 확인하고 내려받을 수 있습니다.',
      partnerPage_(),
      '',
      '여행사 단가는 승인된 파트너에게만 안내하는 자료입니다. 외부 게시와 공유를 삼가 주세요.',
      '',
      'Your travel-trade partnership with the Busan Folklore Conservation Association has been approved.',
      'Enter your email on the partner page to receive a sign-in code.']);
    return {mailed:true};
  } catch (err) {
    return {mailed:false};
  }
}

// Declined, ended and unanswered applications are removed 90 days after their last decision.
function expirePartners_() {
  const sh = sheet_(PARTNER_SHEET_);
  if (!sh) return;
  const rows = rows_(sh,PARTNER_COLUMNS_), cutoff = Date.now() - 90*86400000;
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    if (r[2] === '승인') continue;
    if (Date.parse(r[14] || r[1]) < cutoff) { endPartnerSessions_(r[0]); sh.deleteRow(i+2); }
  }
}
