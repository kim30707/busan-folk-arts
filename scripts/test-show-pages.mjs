import assert from 'node:assert/strict';
import test from 'node:test';
import { context } from '../src/layout.mjs';
import { ShowRender, showContent, theaterContent } from '../src/theater.mjs';

// A show as the public feed gives it (backend/Theater.gs stageView_ with full detail).
const show = (extra = {}) => ({
  id: 'SABCDEF012345', title: '동래 탈놀이 <script>alert(1)</script>', titleEn: 'Mask "play"', group: '극단 마당', genre: '전통연희',
  date: '2026-12-15', time: '15:00', first: '2026-12-15', until: '2026-12-16', count: 2, place: '부산민속예술관 송유당',
  poster: 'P0123456789AB', banner: false, seats: 185, left: 180, perMax: 4, open: true, closed: false, soon: false, opensAt: '',
  mode: '지정석', price: 20000, age: '만 7세 이상', runtime: 90, intermission: 15,
  sessions: [
    { key: '2026-12-15 15:00', date: '2026-12-15', time: '15:00', left: 0, open: false, started: false, taken: [] },
    { key: '2026-12-16 15:00', date: '2026-12-16', time: '15:00', left: 180, open: true, started: false, taken: ['C5'] },
  ],
  about: '첫 줄\n둘째 줄\n\n<img src=x onerror=alert(1)>', guide: '', cast: '김탈꾼', host: '', organizer: '', contact: '051-000-0000',
  notice: '', discount: '', refund: '', images: ['P0123456789AC'], dueDays: 2,
  layout: { lines: [{ row: 'B', blocks: [2, 9, 0] }], blocked: [], hall: 'songyudang' }, ...extra,
});
const stage = { today: '2026-12-09', shows: [show()], files: { P0123456789AB: { src: 'show-media/P0123456789AB.jpg', width: 600, height: 848 } } };

test('show cards and pages escape what groups write', () => {
  const c = context('ko', 'show');
  const page = showContent(c, show(), stage), list = theaterContent(context('ko', 'theater'), stage);
  for (const html of [page, list]) {
    assert.ok(!html.includes('<script>alert(1)</script>'), 'title is escaped');
    assert.ok(!html.includes('<img src=x'), 'description is escaped');
  }
  assert.match(page, /<p>첫 줄<br>둘째 줄<\/p><p>&lt;img src=x onerror=alert\(1\)&gt;<\/p>/, 'blank lines make paragraphs, line breaks stay');
  // The saved show data is inert JSON inside the page.
  const data = page.match(/<script type="application\/json" id="show-data">([\s\S]*?)<\/script>/)[1];
  assert.ok(!data.includes('</script'), 'no closing tag inside the data');
  assert.equal(JSON.parse(data).title, show().title);
});

test('the show page offers each session with its seats, and the list links to the built page', () => {
  const page = showContent(context('ko', 'show'), show(), stage);
  assert.match(page, /data-session="2026-12-15 15:00" aria-pressed="false" disabled><b>12\.15 \(화\) 15:00<\/b><small>매진<\/small>/);
  assert.match(page, /data-session="2026-12-16 15:00" aria-pressed="false"><b>12\.16 \(수\) 15:00<\/b><small>남은 좌석 180석<\/small>/);
  assert.match(page, /src="show-media\/P0123456789AB\.jpg" width="600" height="848"/, 'a saved poster is shown at once');
  assert.match(page, /data-poster="P0123456789AC"/, 'a picture the build did not save is painted by the page');
  assert.match(page, /휠체어석은 온라인으로 판매하지 않습니다/);
  const list = theaterContent(context('ko', 'theater'), stage);
  assert.match(list, /href="show-SABCDEF012345\.html"/);
  assert.match(list, /D-6/);
  const en = theaterContent(context('en', 'theater'), stage);
  assert.match(en, /href="show\.html\?id=SABCDEF012345"/, 'English readers use the live page');
  assert.match(en, /src="\.\.\/show-media\/P0123456789AB\.jpg"/);
});

test('sale states read like a ticket site', () => {
  const text = JSON.parse(showContent(context('ko', 'show'), null).match(/id="stage-text">([\s\S]*?)<\/script>/)[1]);
  assert.equal(ShowRender.state(show(), text).label, '예매 중');
  assert.equal(ShowRender.state(show({ soon: true, opensAt: '2026-12-12 10:00' }), text).label, '12.12 10:00 오픈');
  assert.equal(ShowRender.state(show({ open: false }), text).label, '매진');
  assert.equal(ShowRender.state(show({ open: false, closed: true }), text).label, '예매 마감');
  assert.equal(ShowRender.dday(show(), '2026-12-15', text), 'D-DAY');
  assert.equal(ShowRender.dday(show({ date: '2026-12-16' }), '2026-12-16', text), '공연 중', 'between the first and last session');
  assert.equal(ShowRender.period(show(), text), '2026.12.15 (화) ~ 12.16 (수)');
  assert.equal(ShowRender.price(show({ price: 0 }), text), '무료');
});
