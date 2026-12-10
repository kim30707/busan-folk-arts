// Runtime.gs in the deployment supplies the private spreadsheet ID.
const STATUS_ = ['접수','검토중','회신완료','종료'];
const KINDS_ = ['공지','공연','교육','언론보도'];
// 'rental' is an enquiry about hiring Songyudang, sent from the hire page (rental.html).
const PROGRAMS_ = ['general','schools','experiences','outreach','festivals','venues','international','groups','visit','rental','yaryu','hakchum','jisinbalgi','gomu','hallyangchum'];
const CONSENT_VERSION_ = '2026-12-06';
// The association asked (December 2026) to receive every enquiry at its office mailbox as well as in the sheet.
const INQUIRY_MAIL_ = '92@pusanminsok.or.kr';
const PROGRAM_NAMES_ = {general:'일반 문의',schools:'학교',experiences:'관광·체험',outreach:'방문공연',festivals:'축제',venues:'공연장',
  international:'해외 초청',groups:'기업·단체',visit:'예술관 방문',rental:'송유당 대관',yaryu:'동래야류',hakchum:'동래학춤',jisinbalgi:'동래지신밟기',
  gomu:'동래고무',hallyangchum:'동래한량춤'};

function sheet_(name) { return SpreadsheetApp.openById(spreadsheetId_()).getSheetByName(name); }
function now_() { return new Date().toISOString(); }
function rows_(sheet, columns) {
  const count = sheet.getLastRow() - 1;
  return count > 0 ? sheet.getRange(2,1,count,columns).getDisplayValues() : [];
}
function json_(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function owner_() {
  const active = Session.getActiveUser().getEmail().toLowerCase();
  if (!active || active !== Session.getEffectiveUser().getEmail().toLowerCase()) throw new Error('관리자 Google 계정으로 로그인해 주세요.');
  const owner = SpreadsheetApp.openById(spreadsheetId_()).getOwner();
  if (!owner || active !== owner.getEmail().toLowerCase()) throw new Error('협회 운영 시트 소유자 계정으로 로그인해 주세요.');
  return active;
}
function clean_(v,max) {
  if (v == null) return '';
  if (typeof v !== 'string' || v.length > max) throw new Error('INVALID');
  return v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim();
}
function date_(s) {
  if (!s) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error('INVALID');
  const d = new Date(s + 'T12:00:00Z');
  if (isNaN(d.getTime()) || d.toISOString().slice(0,10) !== s) throw new Error('INVALID');
  return s;
}
function store_(range, row) {
  // Plain text also keeps dates, phone numbers and user input from becoming formulas.
  range.setNumberFormat('@');
  range.setValues([row.map(s => /^[\s]*[=+\-@']/.test(String(s)) ? "'" + s : s)]);
}
function lock_(work) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(9000)) throw new Error('BUSY');
  try { const result = work(); SpreadsheetApp.flush(); return result; } finally { lock.releaseLock(); }
}
function digest_(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,value,Utilities.Charset.UTF_8)
    .map(n => ('0' + ((n + 256) % 256).toString(16)).slice(-2)).join('');
}
// '소식과 일정' columns: id, kind, ko, en, date, place, bodyKo, bodyEn, state, version, then
// '첫 화면' (예 when the post leads the home banner), '배너 사진' (a site photo key) and '포스터' (an uploaded poster), then the
// calendar-card fields: '일정 분류', '끝나는 날', '시각', '관람 연령', '관람료', '링크' (ticket or article URL) and '문의'.
const POST_COLUMNS_ = 20;
const POST_CATEGORIES_ = ['송유당 공연','협회 일정','보존회 기획공연','외부 행사'];
const POST_HEADERS_ = ['첫 화면','배너 사진','포스터','일정 분류','끝나는 날','시각','관람 연령','관람료','링크','문의'];
const POST_LINK_ = /^https:\/\/[^\s"'<>`]+$/;
const POST_PHOTO_ = /^[a-z0-9-]{1,48}$/;
function postRows_(sheet) {
  const width = Math.min(POST_COLUMNS_, sheet.getMaxColumns());
  return rows_(sheet,width).map(r => r.concat(new Array(POST_COLUMNS_-width).fill('')));
}
function publicFeed_() {
  return postRows_(sheet_('소식과 일정')).filter(r => r[8] === '공개').reverse().map(r => ({
    id:r[0], kind:r[1], ko:r[2], en:r[3], date:r[4], place:r[5], bodyKo:r[6], bodyEn:r[7],
    banner:r[10] === '예', photo:POST_PHOTO_.test(r[11]) ? r[11] : '', poster:STAGE_POSTER_ID_.test(r[12]) ? r[12] : '',
    category:POST_CATEGORIES_.includes(r[13]) ? r[13] : '', end:r[14], time:r[15], age:r[16], fee:r[17],
    link:POST_LINK_.test(r[18]) ? r[18] : '', contact:r[19],
  }));
}
function prices_() {
  return rows_(sheet_('공연요금'),7).filter(r => r[0]).map(r => ({
    key:r[0], name:r[1], admission:r[2], invitation:r[3], note:r[4], noteEn:r[5], version:r[6],
  }));
}
function adminPage_(preferredDate,challenge) {
  const view=HtmlService.createTemplateFromFile('Admin');
  view.monthCalendar=HtmlService.createHtmlOutputFromFile('MonthCalendar').getContent();
  view.stageEditor=HtmlService.createHtmlOutputFromFile('StageEditor').getContent();
  view.officePanel=HtmlService.createHtmlOutputFromFile('OfficePanel').getContent();
  view.officeStyle=HtmlService.createHtmlOutputFromFile('OfficeStyle').getContent();
  view.initialDay='';
  if (typeof preferredDate==='string') {
    try { view.initialDay=date_(preferredDate); } catch (err) {}
  }
  view.sheetChallenge=challenge || '';
  view.officeMode='google';
  view.pairUrl=officePairUrl_();
  return view.evaluate();
}
// A new enquiry is mailed to the office; replying to that mail answers the person who asked. The enquiry is already stored,
// so a mail that cannot be sent never fails it. A few mails are held back for bookings, and a burst stops after thirty.
function inquiryMail_(id, fields) {
  const [program, organization, date, place, attendees, reply, details] = fields;
  const cache = CacheService.getScriptCache();
  try {
    if (partnerHits_(cache,'inquiry-mail') >= 30 || MailApp.getRemainingDailyQuota() <= 25) return;
    const kind = program === 'rental' ? '대관 문의' : '공연 문의';
    const one = v => v.replace(/\s+/g,' ').slice(0,60);
    const mail = {to:INQUIRY_MAIL_, name:'부산민속예술보존협회 홈페이지',
      subject:['[홈페이지 ' + kind + ']', PROGRAM_NAMES_[program], one(organization), date].filter(Boolean).join(' · '),
      body:['홈페이지에 새 ' + kind + '가 접수되었습니다.', '',
        '접수번호: ' + id, '문의 종류: ' + PROGRAM_NAMES_[program], '기관·단체: ' + (organization || '-'), '희망일: ' + (date || '-'),
        '장소: ' + (place || '-'), '인원: ' + (attendees || '-'), '회신 이메일: ' + reply, '', '문의 내용', details, '',
        '이 메일에 답장하면 문의하신 분에게 갑니다. 문의 내용 속 링크는 확인한 뒤 여세요.',
        '처리 상태와 메모: ' + OFFICE_WEB_ + ' → 공연문의'].join('\n')};
    if (/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(reply)) mail.replyTo = reply;
    MailApp.sendEmail(mail);
    partnerBump_(cache,'inquiry-mail',21600);
  } catch (err) {}
}
function doGet(e) {
  const view = e && e.parameter && e.parameter.view;
  if (view === 'admin' || view === 'authorize') {
    if (view === 'authorize') ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
    owner_();
    return adminPage_(e.parameter.date).setTitle('부산민속예술보존협회 관리자').addMetaTag('viewport','width=device-width, initial-scale=1');
  }
  try {
    if (view === 'availability') return json_({ok:true, service:'busan-folk-arts', calendar:publicCalendar_()});
    if (view === 'stage' && e.parameter.id) {
      try { return json_({ok:true, service:'busan-folk-arts', today:stageNow_().day, show:publicShow_(e.parameter.id)}); }
      catch (err) { return json_({ok:false, code:err.message === 'NOT_FOUND' ? 'NOT_FOUND' : 'UNAVAILABLE'}); }
    }
    if (view === 'stage') return json_({ok:true, service:'busan-folk-arts', today:stageNow_().day, shows:publicShows_()});
    if (view === 'poster') {
      try { return json_({ok:true, service:'busan-folk-arts', poster:stagePoster_(e.parameter.id)}); }
      catch (err) { return json_({ok:false, code:err.message === 'NOT_FOUND' || err.message === 'INVALID' ? 'NOT_FOUND' : 'UNAVAILABLE'}); }
    }
    return json_({ok:true, service:'busan-folk-arts', posts:publicFeed_(), prices:[], content:siteContent_(e && e.parameter && e.parameter.page), stage:publicShowsSafe_()});
  }
  catch (err) { return json_({ok:false,code:'UNAVAILABLE'}); }
}
function doPost(e) {
  try {
    if (!e || !e.postData || e.postData.contents.length > 600000) throw new Error('INVALID');
    const d = JSON.parse(e.postData.contents);
    // Only a resized poster, or a show with its ticket-site details, may be larger than an ordinary form.
    const big = d.action === 'stage-poster' || d.action === 'office-web-command' && d.operation === 'adminPoster';
    const show = d.action === 'stage-save' || d.action === 'office-web-command' && d.operation === 'adminStageShow';
    if (e.postData.contents.length > (big ? 600000 : show ? 40000 : 13500)) throw new Error('INVALID');
    if (typeof d.action==='string' && d.action.indexOf('office-web-')===0) {
      try { return json_(webOffice_(d)); }
      catch(error) {
        const codes=['INVALID','BUSY','OFFICE_LINK_REQUIRED','OFFICE_EXPIRED','OFFICE_PASSWORD','OFFICE_WAIT','CONFLICT','DATE_PAST','SCHEDULE_CONFLICT','INVALID_AMOUNT','INVALID_LINK','RATE_LIMIT','POSTER_INVALID','LOGIN_TAKEN','STAGE_FULL','SEAT_TAKEN','STAGE_SOON','STAGE_IN_USE'];
        const msg=String(error.message || '');
        const code=codes.includes(msg) ? msg : /다른 변경|새로고침/.test(msg) ? 'CONFLICT' : /0 이상의/.test(msg) ? 'INVALID_AMOUNT' : /확인해 주세요|입력하세요|이미 있습니다/.test(msg) ? 'INVALID' : 'UNAVAILABLE';
        return json_({ok:false,code:code});
      }
    }
    if (d.action === 'office-calendar-login') return json_(unlockSheetCalendar_(d));
    if (d.action === 'calendar-date' || d.action === 'calendar-state') return json_(useCalendarSession_(d));
    if (typeof d.action === 'string' && d.action.indexOf('partner-') === 0) return json_(partnerAction_(d));
    if (typeof d.action === 'string' && d.action.indexOf('stage-') === 0) {
      try { return json_(stageAction_(d)); }
      catch (error) {
        const codes = ['INVALID','BUSY','RATE_LIMIT','DATE_PAST','CONFLICT','STAGE_CLOSED','STAGE_FULL','STAGE_LIMIT','STAGE_LOGIN','STAGE_WAIT','STAGE_EXPIRED','STAGE_NOT_FOUND','POSTER_INVALID','SEAT_TAKEN','STAGE_SOON','STAGE_IN_USE','STAGE_CODE'];
        return json_({ok:false, code:codes.includes(error.message) ? error.message : 'UNAVAILABLE'});
      }
    }
    // An anonymous page view or site action for the status board (Board.gs).
    if (d.action === 'hit') { try { return json_(boardHit_(d)); } catch (error) { return json_({ok:false, code:'INVALID'}); } }
    if (d.action !== 'inquiry' || d.website || d.consent !== CONSENT_VERSION_ || !PROGRAMS_.includes(d.program) ||
        !/^[a-f0-9-]{36}$/i.test(d.requestId || '')) throw new Error('INVALID');
    const reply = clean_(d.reply,160).toLowerCase(), details = clean_(d.details,900);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reply) || !details) throw new Error('INVALID');
    const fields = [d.program,clean_(d.organization,120),date_(clean_(d.date,10)),clean_(d.place,120),clean_(d.attendees,45),reply,details];
    const key = digest_(d.requestId + JSON.stringify(fields));
    const result = lock_(() => {
      const sh = sheet_('공연문의'), rows = rows_(sh,13);
      const prior = rows.find(r => r[11] === key);
      if (prior) return {id:prior[0]};
      // A theatre hire is checked against the theatre's own schedule by the office, not the performance calendar.
      if (d.program === 'rental') { if (fields[2] && fields[2] < stageNow_().day) throw new Error('DATE_PAST'); }
      else checkInquiryDay_(fields[2]);
      const recent = Date.now() - 3600000;
      const hourly = rows.filter(r => Date.parse(r[1]) >= recent);
      if (hourly.length >= 120 || hourly.filter(r => r[8] === reply).length >= 4) throw new Error('RATE_LIMIT');
      const time = now_(), id = 'DA-' + Utilities.getUuid().slice(0,13).toUpperCase();
      ensureRetention_();
      store_(sh.getRange(sh.getLastRow()+1,1,1,14),[id,time,'접수',...fields,'',key,time,CONSENT_VERSION_]);
      return {id:id, fresh:true};
    });
    if (result.fresh) inquiryMail_(result.id, fields);
    return json_({ok:true,receipt:result.id});
  } catch (err) {
    return json_({ok:false,code:['INVALID','BUSY','RATE_LIMIT','DATE_CLOSED','DATE_PAST','CALENDAR_UNAVAILABLE','SESSION_EXPIRED','SCHEDULE_CONFLICT','CODE_INVALID','CODE_EXPIRED','OFFICE_PASSWORD','OFFICE_WAIT'].includes(err.message) ? err.message : 'UNAVAILABLE'});
  }
}
function onOpen() {
  SpreadsheetApp.getUi().createMenu('홈페이지 관리').addItem('관리자 열기','openManagement').addToUi();
}
function openManagement() {
  owner_();
  const html = adminPage_('',sheetLoginChallenge_()).setWidth(1020).setHeight(720);
  SpreadsheetApp.getUi().showModalDialog(html,'홈페이지 관리');
}
function ensureRetention_() {
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'expireInquiries_'))
    ScriptApp.newTrigger('expireInquiries_').timeBased().everyDays(1).atHour(3).inTimezone('Asia/Seoul').create();
}
function enableManagement(session) {
  requireOfficeSession_(session);
  lock_(ensureRetention_);
  lock_(ensurePartnerSheets_);
  lock_(ensureStageSheets_);
  lock_(ensureBoardSheets_);
  expireInquiries_();
  return true;
}
function expireInquiries_() {
  lock_(() => {
    const sh = sheet_('공연문의'), rows = rows_(sh,13), cutoff = Date.now() - 90*86400000;
    for (let i=rows.length-1;i>=0;i--) if (Date.parse(rows[i][1]) < cutoff) sh.deleteRow(i+2);
    expirePartners_();
    expireStage_();
    expireBoard_();
  });
}
function adminLoad(session) {
  requireOfficeSession_(session);
  return officeLoad_();
}
function officeLoad_() {
  let calendar;
  try { calendar = adminCalendar_(); } catch (err) { calendar = {error:true}; }
  return { inquiries:rows_(sheet_('공연문의'),13).reverse().map(r => ({
    id:r[0], time:r[1], status:r[2], program:r[3], org:r[4], date:r[5], place:r[6], attendees:r[7], reply:r[8], details:r[9], memo:r[10], version:r[12],
  })), posts:postRows_(sheet_('소식과 일정')).reverse().map(r => ({
    id:r[0], kind:r[1], ko:r[2], en:r[3], date:r[4], place:r[5], bodyKo:r[6], bodyEn:r[7], state:r[8], version:r[9],
    banner:r[10], photo:r[11], poster:r[12],
    category:r[13], end:r[14], time:r[15], age:r[16], fee:r[17], link:r[18], contact:r[19],
  })), prices:prices_(), calendar:calendar, partners:partnerList_(), trade:officeTrade_(), content:siteContent_(), stage:officeStage_() };
}
function adminPrice(session,d) {
  requireOfficeSession_(session);
  return officePrice_(d);
}
function officePrice_(d) {
  function amount(v) {
    const s = clean_(v,10);
    if (s === '') return '';
    if (!/^\d{1,10}$/.test(s)) throw new Error('금액은 0 이상의 원 단위 정수로 입력하세요.');
    return String(Number(s));
  }
  return lock_(() => {
    const sh=sheet_('공연요금'), rows=rows_(sh,7), idx=rows.findIndex(r => r[0] === d.key);
    if (idx < 0 || rows[idx][6] !== d.version) throw new Error('다른 변경이 있습니다. 새로고침해 주세요.');
    store_(sh.getRange(idx+2,3,1,5),[amount(d.admission),amount(d.invitation),clean_(d.note,300),clean_(d.noteEn,350),now_()]);
    return true;
  });
}
function adminInquiry(session,d) {
  requireOfficeSession_(session);
  return officeInquiry_(d);
}
function officeInquiry_(d) {
  if (!STATUS_.includes(d.status)) throw new Error('처리 상태를 확인해 주세요.');
  return lock_(() => {
    const sh = sheet_('공연문의'), rows = rows_(sh,13), idx = rows.findIndex(r => r[0] === d.id);
    if (idx < 0 || rows[idx][12] !== d.version) throw new Error('다른 변경이 있습니다. 새로고침 후 다시 시도해 주세요.');
    const row = rows[idx]; row[2] = d.status; row[10] = clean_(d.memo,800); row[12] = now_();
    store_(sh.getRange(idx+2,1,1,13),row);
    return true;
  });
}
function adminPost(session,d) {
  requireOfficeSession_(session);
  return officePost_(d);
}
function officePost_(d) {
  if (!KINDS_.includes(d.kind) || !['공개','비공개'].includes(d.state)) throw new Error('분류와 공개 상태를 확인해 주세요.');
  const title = clean_(d.ko,160), body = clean_(d.bodyKo,4500), date = date_(clean_(d.date,10));
  if (!title || !body || !date) throw new Error('제목, 일자와 본문을 입력해 주세요.');
  const banner = d.banner === '예' ? '예' : '', photo = clean_(d.photo,48), poster = clean_(d.poster,13);
  if (photo && !POST_PHOTO_.test(photo)) throw new Error('INVALID');
  if (poster && !STAGE_POSTER_ID_.test(poster)) throw new Error('INVALID');
  const category = clean_(d.category,20), end = date_(clean_(d.end,10)), time = clean_(d.time,40), age = clean_(d.age,40);
  const fee = clean_(d.fee,60), link = clean_(d.link,300), contact = clean_(d.contact,60);
  if (category && !POST_CATEGORIES_.includes(category)) throw new Error('INVALID');
  if (end && end < date) throw new Error('INVALID');
  if (link && !POST_LINK_.test(link)) throw new Error('INVALID');
  return lock_(() => {
    const sh = sheet_('소식과 일정');
    if (sh.getMaxColumns() < POST_COLUMNS_) sh.insertColumnsAfter(sh.getMaxColumns(), POST_COLUMNS_ - sh.getMaxColumns());
    const heads = sh.getRange(1,11,1,POST_HEADERS_.length).getDisplayValues()[0];
    if (!heads.join('')) store_(sh.getRange(1,11,1,POST_HEADERS_.length),POST_HEADERS_);
    else if (heads.some(h => !h)) {
      // Older sheets: fill only the header cells that are still empty.
      POST_HEADERS_.forEach((name,i) => { if (!heads[i]) store_(sh.getRange(1,11+i,1,1),[name]); });
    }
    const rows = postRows_(sh), idx = rows.findIndex(r => r[0] === d.id);
    if (d.id && (idx < 0 || rows[idx][9] !== d.version)) throw new Error('다른 변경이 있습니다. 새로고침해 주세요.');
    const id = d.id || Utilities.getUuid(), row = [id,d.kind,title,clean_(d.en,160),date,clean_(d.place,160),body,clean_(d.bodyEn,4500),d.state,now_(),banner,photo,poster,category,end,time,age,fee,link,contact];
    store_(sh.getRange(idx < 0 ? sh.getLastRow()+1 : idx+2,1,1,POST_COLUMNS_),row);
    return id;
  });
}
