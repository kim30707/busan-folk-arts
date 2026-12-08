// Copies Google Search Console's search figures for the website into the office sheet once a week (tab
// "구글 검색 성과"), so the status board (board.html) can show the average Google position, impressions and clicks of
// every search phrase and how they changed since the week before.
// This is a separate Apps Script project from the public enquiry server, so reading Search Console never changes
// that server's permissions. Runtime.gs (not in the repository) holds spreadsheetId_(), as in the other projects.
// Set-up, once, by the owner of the Search Console property: open this project, run setup and allow access.
const GSC_SITE_ = 'https://kim30707.github.io/busan-folk-arts/';
const GSC_SHEET_ = '구글 검색 성과';
const GSC_HEADERS_ = ['가져온 날짜', '기간 시작', '기간 끝', '검색어', '페이지', '클릭', '노출', '클릭률(%)', '평균 순위'];
const GSC_KEEP_WEEKS_ = 104;

function setup() {
  for (const trigger of ScriptApp.getProjectTriggers()) if (trigger.getHandlerFunction() === 'syncSearchConsole') ScriptApp.deleteTrigger(trigger);
  ScriptApp.newTrigger('syncSearchConsole').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(7).inTimezone('Asia/Seoul').create();
  syncSearchConsole();
}

function gscDay_(offset) { return Utilities.formatDate(new Date(Date.now() + offset * 86400000), 'Asia/Seoul', 'yyyy-MM-dd'); }

// The last 28 days that Search Console has finished counting (it lags by about two days), by search phrase and page.
function syncSearchConsole() {
  const start = gscDay_(-30), end = gscDay_(-3), today = gscDay_(0);
  const response = UrlFetchApp.fetch('https://searchconsole.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(GSC_SITE_) + '/searchAnalytics/query', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    payload: JSON.stringify({ startDate: start, endDate: end, dimensions: ['query', 'page'], rowLimit: 2000, dataState: 'final' }),
  });
  if (response.getResponseCode() !== 200) throw new Error('Search Console ' + response.getResponseCode() + ': ' + response.getContentText().slice(0, 300));
  const rows = (JSON.parse(response.getContentText()).rows || []).map(r => [today, start, end, r.keys[0], r.keys[1].replace(GSC_SITE_, '/'),
    String(r.clicks), String(r.impressions), String(Math.round(r.ctr * 1000) / 10), String(Math.round(r.position * 10) / 10)]);
  const book = SpreadsheetApp.openById(spreadsheetId_());
  let sh = book.getSheetByName(GSC_SHEET_);
  if (!sh) { sh = book.insertSheet(GSC_SHEET_); sh.deleteColumns(GSC_HEADERS_.length + 1, sh.getMaxColumns() - GSC_HEADERS_.length); }
  sh.getRange(1, 1, 1, GSC_HEADERS_.length).setValues([GSC_HEADERS_]); sh.setFrozenRows(1);
  // A copy taken again on the same day replaces that day's copy; copies older than two years go.
  const last = sh.getLastRow(), days = last > 1 ? sh.getRange(2, 1, last - 1, 1).getDisplayValues().map(r => r[0]) : [];
  const old = gscDay_(-7 * GSC_KEEP_WEEKS_);
  for (let i = days.length - 1; i >= 0; i--) if (days[i] === today || days[i] < old) sh.deleteRow(i + 2);
  // With no search figures yet (a new site), one empty row still records that the copy ran.
  const values = rows.length ? rows : [[today, start, end, '', '', '0', '0', '0', '0']];
  const range = sh.getRange(sh.getLastRow() + 1, 1, values.length, GSC_HEADERS_.length);
  range.setNumberFormat('@'); range.setValues(values);
  return values.length;
}
