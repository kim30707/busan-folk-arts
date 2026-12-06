// Only day-level availability is returned by the public endpoint.
function calendarToday_() {
  return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
}
function sheetDay_(value) {
  const day = value instanceof Date ? Utilities.formatDate(value, 'Asia/Seoul', 'yyyy-MM-dd') : value;
  if (!day) throw new Error('CALENDAR_UNAVAILABLE');
  return date_(day);
}
function calendarState_() {
  const overrides = sheet_('문의 일정'), events = sheet_('소식과 일정');
  if (!overrides || !events) throw new Error('CALENDAR_UNAVAILABLE');
  const today = calendarToday_(), days = {}, entries = {}, published = {};
  const eventCount = events.getLastRow() - 1;
  if (eventCount > 0) {
    for (const row of events.getRange(2,2,eventCount,8).getValues()) {
      if (row[7] !== '공개' || !['공연','교육'].includes(row[0])) continue;
      const date = sheetDay_(row[3]);
      if (date >= today) { days[date] = 'partial'; published[date] = true; }
    }
  }
  const count = overrides.getLastRow() - 1;
  if (count > 0) {
    const rows = overrides.getRange(2,1,count,3).getValues();
    rows.forEach((row,i) => {
      if (row.every(v => v === '')) return;
      const date = sheetDay_(row[0]);
      if (date < today) return;
      const state = row[1] === '마감' ? 'closed' : row[1] === '시간 협의' ? 'partial' : '';
      if (!state || entries[date]) throw new Error('CALENDAR_UNAVAILABLE');
      const stamp = row[2] instanceof Date ? row[2].toISOString() : String(row[2]);
      entries[date] = {state:state, version:state + '|' + stamp, row:i+2};
      days[date] = state;
    });
  }
  return {today:today, days:days, entries:entries, published:published};
}
function publicCalendar_() {
  const data = calendarState_();
  return {today:data.today, days:data.days};
}
function checkInquiryDay_(date) {
  if (!date) return;
  if (date < calendarToday_()) throw new Error('DATE_PAST');
  let data;
  try { data = publicCalendar_(); } catch (err) { throw new Error('CALENDAR_UNAVAILABLE'); }
  if (date < data.today) throw new Error('DATE_PAST');
  if (data.days[date] === 'closed') throw new Error('DATE_CLOSED');
}
function adminCalendar_() {
  const data = calendarState_();
  return {today:data.today, dates:Object.keys(data.days).sort().map(date => {
    const entry = data.entries[date];
    return {date:date, state:data.days[date], override:entry ? entry.state : '', version:entry ? entry.version : '', event:!!data.published[date]};
  })};
}
function applySchedule_(d) {
  const date = date_(clean_(d.date,10)), state = clean_(d.state,10), version = clean_(d.version,100);
  if (!date || !['default','partial','closed'].includes(state)) throw new Error('INVALID');
  const data = calendarState_(), entry = data.entries[date];
  if (date < data.today) throw new Error('DATE_PAST');
  if ((entry ? entry.version : '') !== version) throw new Error('SCHEDULE_CONFLICT');
  const sh = sheet_('문의 일정');
  if (state === 'default') {
    if (entry) sh.deleteRow(entry.row);
  } else {
    const row = entry ? entry.row : sh.getLastRow()+1;
    store_(sh.getRange(row,1,1,3),[date,state === 'closed' ? '마감' : '시간 협의',now_()]);
  }
  return true;
}
function adminSchedule(d) {
  owner_();
  try { return lock_(() => applySchedule_(d)); }
  catch(err){
    if(err.message==='SCHEDULE_CONFLICT')throw new Error('같은 날짜에 다른 변경이 있습니다. 새로고침해 주세요.');
    if(err.message==='DATE_PAST')throw new Error('오늘 이후 날짜를 선택해 주세요.');
    throw err;
  }
}

// Only the owner opening the bound spreadsheet can start this short-lived calendar session.
// The public intake endpoint can consume it solely to update one date. No private lists are returned.
function newCalendarTicket_(expires) {
  const remaining=Math.floor((expires-Date.now())/1000);
  if(remaining<1)return '';
  const token=Utilities.getUuid()+Utilities.getUuid();
  CacheService.getScriptCache().put('office-day:'+digest_(token),String(expires),Math.min(remaining,900));
  return token;
}
function sheetCalendarTicket_() {
  owner_();
  const active=SpreadsheetApp.getActiveSpreadsheet();
  if(!active || active.getId()!==spreadsheetId_())return '';
  return newCalendarTicket_(Date.now()+900000);
}
function useCalendarSession_(d) {
  const token=clean_(d.ticket,72);
  if(!/^(?:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}){2}$/i.test(token))throw new Error('SESSION_EXPIRED');
  return lock_(()=>{
    const cache=CacheService.getScriptCache(),key='office-day:'+digest_(token);
    const expires=Number(cache.get(key));
    if(!Number.isFinite(expires) || expires<=Date.now())throw new Error('SESSION_EXPIRED');
    if(d.action==='calendar-date')applySchedule_(d);
    else if(d.action!=='calendar-state')throw new Error('INVALID');
    cache.remove(key);
    return {ok:true,calendar:adminCalendar_(),ticket:newCalendarTicket_(expires)};
  });
}
