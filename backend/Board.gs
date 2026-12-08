// The promotion status board (board.html): anonymous visit counts, the search checks the office records,
// and the promotions it posts. Visits carry no personal data: day, page, where the visit came from
// (search engine, AI answer, social app, promotion link or direct), device class and site language.
const BOARD_VISITS_ = '방문 기록';
const BOARD_VISIT_HEADERS_ = ['날짜','시각','종류','페이지','유입','유입 사이트','홍보 이름','홍보 매체','기기','언어'];
const BOARD_CHECKS_ = '검색 순위 기록';
const BOARD_CHECK_HEADERS_ = ['기록 ID','확인 날짜','카테고리','검색어','검색 엔진','결과','메모','기록 시각'];
const BOARD_PROMOS_ = '홍보 기록';
const BOARD_PROMO_HEADERS_ = ['기록 ID','올린 날짜','채널','내용','홍보 이름','링크','메모','기록 시각'];
// visit: the first page of a browser session; view: every page; the rest are things done on the site.
const BOARD_KINDS_ = ['visit','view','inquiry','hire','booking'];
const BOARD_SOURCES_ = ['naver','blog','google','daum','bing','other-search','ai','sns','official','campaign','direct','other'];
const BOARD_ENGINES_ = ['네이버','구글','다음','빙','챗GPT','제미나이','퍼플렉시티','기타'];
const BOARD_KEEP_DAYS_ = 400;

function boardSheet_(name, headers) {
  const book = SpreadsheetApp.openById(spreadsheetId_());
  let sh = book.getSheetByName(name);
  if (!sh) {
    sh = book.insertSheet(name);
    // Every row of a sheet counts toward the workbook's cell limit with all of its columns; keep only the ones used.
    if (sh.getMaxColumns() > headers.length) sh.deleteColumns(headers.length + 1, sh.getMaxColumns() - headers.length);
  }
  if (sh.getMaxColumns() < headers.length) sh.insertColumnsAfter(sh.getMaxColumns(), headers.length - sh.getMaxColumns());
  if (sh.getRange(1,1,1,headers.length).getDisplayValues()[0].join('\u0001') !== headers.join('\u0001')) { store_(sh.getRange(1,1,1,headers.length), headers); sh.setFrozenRows(1); }
  return sh;
}
function ensureBoardSheets_() {
  boardSheet_(BOARD_VISITS_, BOARD_VISIT_HEADERS_);
  boardSheet_(BOARD_CHECKS_, BOARD_CHECK_HEADERS_);
  boardSheet_(BOARD_PROMOS_, BOARD_PROMO_HEADERS_);
}
function boardText_(value, max) {
  // Short labels only; anything that could start a formula loses that first character.
  const text = typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0, max) : '';
  return text.replace(/^[=+\-@']+/, '');
}

// One page view or action from the public site. A hit never fails loudly and never takes the script lock, so
// bookings and enquiries are not kept waiting: appendRow adds the row on its own. The sheet keeps at most
// BOARD_DAY_CAP_ rows a day and BOARD_MAX_ROWS_ rows in all, so a flood of fake hits cannot fill the workbook.
const BOARD_DAY_CAP_ = 2000;
const BOARD_MAX_ROWS_ = 300000;
function boardHit_(d) {
  const kind = BOARD_KINDS_.includes(d.kind) ? d.kind : '';
  const page = typeof d.page === 'string' && /^(en\/)?[a-z0-9-]{1,40}$/i.test(d.page) ? d.page.toLowerCase() : '';
  const source = BOARD_SOURCES_.includes(d.source) ? d.source : '';
  if (!kind || !page || !source) throw new Error('INVALID');
  const host = typeof d.host === 'string' && /^[a-z0-9.-]{0,80}$/i.test(d.host) ? d.host.toLowerCase() : '';
  const device = ['mobile','tablet','desktop'].includes(d.device) ? d.device : 'desktop';
  const lang = d.lang === 'en' ? 'en' : 'ko';
  const today = stageNow_().day, cache = CacheService.getScriptCache(), key = 'board-day:' + today;
  const sh = boardSheet_(BOARD_VISITS_, BOARD_VISIT_HEADERS_), last = sh.getLastRow();
  let count = cache.get(key);
  if (count == null) {
    // The cache forgets after six quiet hours; count today's rows at the bottom of the sheet again.
    const take = Math.min(last - 1, BOARD_DAY_CAP_ + 10);
    count = take > 0 ? sh.getRange(last - take + 1, 1, take, 1).getDisplayValues().filter(r => r[0] === today).length : 0;
  }
  count = Number(count);
  if (count >= BOARD_DAY_CAP_ || last > BOARD_MAX_ROWS_) return {ok:true};
  cache.put(key, String(count + 1), 21600);
  // A leading apostrophe keeps every cell plain text, so days stay 2026-12-09 and nothing becomes a formula.
  sh.appendRow([today, now_(), kind, page, source, host, boardText_(d.campaign, 60), boardText_(d.medium, 40), device, lang].map(v => "'" + v));
  return {ok:true};
}

// The newest rows first are not needed; visits are read from the bottom of the sheet back to the first day asked for.
function boardVisits_(fromDay) {
  const sh = boardSheet_(BOARD_VISITS_, BOARD_VISIT_HEADERS_), last = sh.getLastRow();
  if (last < 2) return [];
  const take = Math.min(last - 1, 80000);
  return sh.getRange(last - take + 1, 1, take, BOARD_VISIT_HEADERS_.length).getDisplayValues().filter(r => r[0] >= fromDay);
}
function boardRecords_(name, headers, limit) {
  const sh = boardSheet_(name, headers), last = sh.getLastRow();
  if (last < 2) return [];
  const take = Math.min(last - 1, limit);
  return sh.getRange(last - take + 1, 1, take, headers.length).getDisplayValues().reverse();
}
function boardTally_(rows) {
  // The first page of a visit is also a page view.
  const total = {visits:0, views:0, inquiry:0, hire:0, booking:0};
  for (const r of rows) { if (r[2] === 'visit') total.visits++; if (r[2] === 'visit' || r[2] === 'view') total.views++; else total[r[2]]++; }
  return total;
}
function boardGroup_(rows, keyOf) {
  const groups = {};
  for (const r of rows) {
    const key = keyOf(r);
    if (!key) continue;
    const g = groups[key] || (groups[key] = {key:key, visits:0, views:0, actions:0});
    if (r[2] === 'visit') g.visits++;
    if (r[2] === 'visit' || r[2] === 'view') g.views++; else g.actions++;
  }
  return Object.values(groups).sort((a, b) => b.visits - a.visits || b.views - a.views || b.actions - a.actions);
}

// Everything the status board shows for the last `days` days, with the period before it for comparison.
function officeBoard_(d) {
  const days = [7, 30, 90, 365].includes(Number(d.days)) ? Number(d.days) : 30;
  const today = stageNow_().day, from = stageDayOffset_(today, 1 - days), before = stageDayOffset_(from, -days);
  const all = boardVisits_(before), rows = all.filter(r => r[0] >= from), earlier = all.filter(r => r[0] < from);
  const daily = [];
  for (let day = from; day <= today; day = stageDayOffset_(day, 1)) daily.push(Object.assign({day:day}, boardTally_(rows.filter(r => r[0] === day))));
  // Enquiries are kept 90 days, so a longer period counts only what is still in the sheet.
  const kstDay = iso => { const t = Date.parse(iso); return isNaN(t) ? '' : new Date(t + 9 * 3600000).toISOString().slice(0,10); };
  const inquiries = sheet_('공연문의');
  const listed = (inquiries ? rows_(inquiries, 13) : []).map(r => [kstDay(r[1]), r]).filter(x => x[0]);
  const enquiries = listed.filter(x => x[0] >= from).map(x => x[1]);
  const priorEnquiries = listed.filter(x => x[0] >= before && x[0] < from).length;
  const byProgram = {}, byStatus = {};
  for (const r of enquiries) { byProgram[r[3]] = (byProgram[r[3]] || 0) + 1; byStatus[r[2]] = (byStatus[r[2]] || 0) + 1; }
  return {
    days:days, from:from, to:today, total:boardTally_(rows), earlier:boardTally_(earlier), daily:daily,
    sources:boardGroup_(rows, r => r[4]), pages:boardGroup_(rows, r => r[3]).slice(0, 30),
    sites:boardGroup_(rows.filter(r => r[2] === 'visit' && r[5]), r => r[5]).slice(0, 15),
    campaigns:boardGroup_(rows.filter(r => r[6]), r => r[6] + '\u0001' + r[7]).slice(0, 30),
    devices:boardGroup_(rows.filter(r => r[2] === 'visit'), r => r[8]), languages:boardGroup_(rows.filter(r => r[2] === 'visit'), r => r[9]),
    enquiries:{total:enquiries.length, earlier:priorEnquiries, byProgram:byProgram, byStatus:byStatus},
    checks:boardRecords_(BOARD_CHECKS_, BOARD_CHECK_HEADERS_, 400).map(r => ({id:r[0], day:r[1], category:r[2], term:r[3], engine:r[4], result:r[5], memo:r[6]})),
    google:boardGoogle_(),
    promos:boardRecords_(BOARD_PROMOS_, BOARD_PROMO_HEADERS_, 300).map(r => ({id:r[0], day:r[1], channel:r[2], text:r[3], campaign:r[4], link:r[5], memo:r[6]})),
  };
}

// Google Search Console figures, copied weekly by the separate script in backend/search-console: the latest copy
// by search phrase (average position weighted by impressions over its pages) and the position in the copy before.
const BOARD_GOOGLE_ = '구글 검색 성과';
function boardGoogle_() {
  const sh = SpreadsheetApp.openById(spreadsheetId_()).getSheetByName(BOARD_GOOGLE_);
  if (!sh || sh.getLastRow() < 2) return null;
  const take = Math.min(sh.getLastRow() - 1, 8000);
  const rows = sh.getRange(sh.getLastRow() - take + 1, 1, take, 9).getDisplayValues();
  const copies = rows.map(r => r[0]).filter((day, i, all) => /^\d{4}-\d{2}-\d{2}$/.test(day) && all.indexOf(day) === i).sort();
  if (!copies.length) return null;
  const latest = copies[copies.length - 1], previous = copies[copies.length - 2] || '';
  const sum = day => {
    const found = {};
    for (const r of rows) {
      if (r[0] !== day || !r[3]) continue;
      const q = found[r[3]] || (found[r[3]] = {clicks:0, impressions:0, weighted:0, pages:{}}), shown = Number(r[6]) || 0;
      q.clicks += Number(r[5]) || 0; q.impressions += shown; q.weighted += (Number(r[8]) || 0) * shown; q.pages[r[4]] = (q.pages[r[4]] || 0) + shown;
    }
    return found;
  };
  const place = q => q && q.impressions ? Math.round(q.weighted / q.impressions * 10) / 10 : null;
  const now = sum(latest), before = previous ? sum(previous) : {}, span = rows.find(r => r[0] === latest);
  const queries = Object.keys(now).map(query => ({query:query, clicks:now[query].clicks, impressions:now[query].impressions, position:place(now[query]),
    before:place(before[query]), page:Object.keys(now[query].pages).sort((a, b) => now[query].pages[b] - now[query].pages[a])[0]}))
    .sort((a, b) => b.impressions - a.impressions).slice(0, 500);
  return {copied:latest, from:span[1], to:span[2], previous:previous, queries:queries};
}

// A search check the office made by hand: where the site stood for one phrase on one engine or AI.
function officeBoardCheck_(d) {
  return lock_(() => {
    const sh = boardSheet_(BOARD_CHECKS_, BOARD_CHECK_HEADERS_);
    if (d.remove) return boardRemove_(sh, BOARD_CHECK_HEADERS_, d.remove);
    const day = date_(clean_(d.day, 10)), engine = clean_(d.engine, 20), term = boardText_(d.term, 80), result = boardText_(d.result, 30);
    if (!day || !term || !result || !BOARD_ENGINES_.includes(engine)) throw new Error('INVALID');
    const id = stageId_('C');
    store_(sh.getRange(sh.getLastRow() + 1, 1, 1, BOARD_CHECK_HEADERS_.length), [id, day, boardText_(d.category, 40), term, engine, result, boardText_(d.memo, 300), now_()]);
    return {id:id};
  });
}
// A promotion the office posted (Instagram, a newsletter, a poster QR code) and the tracked link it used.
function officeBoardPromo_(d) {
  return lock_(() => {
    const sh = boardSheet_(BOARD_PROMOS_, BOARD_PROMO_HEADERS_);
    if (d.remove) return boardRemove_(sh, BOARD_PROMO_HEADERS_, d.remove);
    const day = date_(clean_(d.day, 10)), channel = boardText_(d.channel, 40), text = boardText_(d.text, 200);
    const link = clean_(d.link, 500);
    if (!day || !channel || !text || link && !/^https:\/\/[^\s]+$/.test(link)) throw new Error('INVALID');
    const id = stageId_('P');
    store_(sh.getRange(sh.getLastRow() + 1, 1, 1, BOARD_PROMO_HEADERS_.length), [id, day, channel, text, boardText_(d.campaign, 60), link, boardText_(d.memo, 300), now_()]);
    return {id:id};
  });
}
function boardRemove_(sh, headers, id) {
  if (typeof id !== 'string' || !/^[CP][A-Z0-9]{12}$/.test(id)) throw new Error('INVALID');
  const rows = rows_(sh, headers.length), at = rows.findIndex(r => r[0] === id);
  if (at < 0) throw new Error('INVALID');
  sh.deleteRow(at + 2);
  return {removed:id};
}
// Run with the daily inquiry clean-up: visit rows older than about thirteen months go.
function expireBoard_() {
  const sh = SpreadsheetApp.openById(spreadsheetId_()).getSheetByName(BOARD_VISITS_);
  if (!sh || sh.getLastRow() < 2) return;
  const cutoff = stageDayOffset_(stageNow_().day, -BOARD_KEEP_DAYS_);
  const days = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues();
  let old = 0;
  while (old < days.length && days[old][0] < cutoff) old++;
  if (old) sh.deleteRows(2, old);
}
