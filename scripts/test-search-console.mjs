// The weekly Search Console copy (backend/search-console/Code.gs), run against a fake Search Console and sheet.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../backend/search-console/Code.gs', import.meta.url), 'utf8');

function fixture(reply, existing = []) {
  const data = existing.map(r => [...r]), requests = [];
  let now = Date.parse('2026-12-14T00:00:00Z');
  const sheet = {
    getLastRow: () => data.length, getMaxColumns: () => 26, deleteColumns() {}, setFrozenRows() {},
    deleteRow: at => data.splice(at - 1, 1),
    getRange: (row, col, h, w) => ({
      setNumberFormat() { return this; },
      setValues(values) { values.forEach((cells, i) => { data[row - 1 + i] = [...cells]; }); return this; },
      getDisplayValues: () => Array.from({ length: h }, (_, i) => data[row - 1 + i].slice(col - 1, col - 1 + w).map(String)),
    }),
  };
  const ctx = vm.createContext({
    Date: class extends Date { static now() { return now; } },
    spreadsheetId_: () => 'book',
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => data.length ? sheet : null, insertSheet: () => sheet }) },
    ScriptApp: { getOAuthToken: () => 'token' },
    Utilities: { formatDate: (date, zone, pattern) => new Date(date.getTime() + 9 * 3600000).toISOString().slice(0, 10) },
    UrlFetchApp: { fetch: (url, options) => { requests.push({ url, ...options, body: JSON.parse(options.payload) }); return { getResponseCode: () => reply.code ?? 200, getContentText: () => JSON.stringify(reply.body ?? {}) }; } },
  });
  vm.runInContext(source, ctx);
  return { ctx, data, requests };
}

test('the last 28 finished days are copied by search phrase and page', () => {
  const f = fixture({ body: { rows: [{ keys: ['동래학춤', 'https://kim30707.github.io/busan-folk-arts/hakchum.html'], clicks: 3, impressions: 40, ctr: 0.075, position: 5.04 }] } });
  assert.equal(f.ctx.syncSearchConsole(), 1);
  const [request] = f.requests;
  assert.match(request.url, /sites\/https%3A%2F%2Fkim30707\.github\.io%2Fbusan-folk-arts%2F\/searchAnalytics\/query$/);
  assert.equal(request.headers.Authorization, 'Bearer token');
  assert.deepEqual([request.body.startDate, request.body.endDate, request.body.dimensions], ['2026-11-14', '2026-12-11', ['query', 'page']]);
  assert.deepEqual(f.data[0].slice(0, 4), ['가져온 날짜', '기간 시작', '기간 끝', '검색어']);
  assert.deepEqual(f.data[1], ['2026-12-14', '2026-11-14', '2026-12-11', '동래학춤', '/hakchum.html', '3', '40', '7.5', '5']);
});

test('a copy taken again the same day replaces it, old copies go, and an empty answer still records the run', () => {
  const header = ['가져온 날짜', '기간 시작', '기간 끝', '검색어', '페이지', '클릭', '노출', '클릭률(%)', '평균 순위'];
  const f = fixture({ body: {} }, [header, ['2024-01-01', '', '', '옛 검색어', '/', '1', '1', '100', '1'], ['2026-12-07', '', '', '동래학춤', '/', '1', '10', '10', '8'], ['2026-12-14', '', '', '중복', '/', '1', '1', '100', '1']]);
  f.ctx.syncSearchConsole();
  assert.deepEqual(f.data.map(r => r[0]), ['가져온 날짜', '2026-12-07', '2026-12-14']);
  assert.equal(f.data[2][3], '', 'no search figures yet: one empty row for the run');
});

test('a Search Console refusal stops the copy with its reason', () => {
  const f = fixture({ code: 403, body: { error: { message: 'User does not have sufficient permission' } } });
  assert.throws(() => f.ctx.syncSearchConsole(), /Search Console 403/);
  assert.equal(f.data.length, 0);
});
