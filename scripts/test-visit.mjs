// The anonymous visit counter (src/visit.js): where a visit came from, which pages are left out, and that nothing
// is sent from robots, local previews or the office's own devices.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src/visit.js', import.meta.url), 'utf8');
const api = 'https://script.google.com/macros/s/example/exec';
const phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';

function load({ path = '/busan-folk-arts/index.html', search = '', referrer = '', agent = phone, protocol = 'https:', session, local = {}, webdriver = false } = {}) {
  const sent = [], listeners = {}, store = session ?? new Map(), saved = new Map(Object.entries(local));
  const storage = map => ({ getItem: k => map.has(k) ? map.get(k) : null, setItem: (k, v) => map.set(k, String(v)) });
  vm.runInNewContext(source, {
    URL, URLSearchParams, JSON,
    document: { querySelector: () => ({ content: api }), referrer, documentElement: { lang: path.includes('/en/') ? 'en' : 'ko' }, prerendering: false,
      addEventListener: (type, fn) => { listeners[type] = fn; } },
    location: { pathname: path, search, protocol, hostname: 'kim30707.github.io' },
    navigator: { userAgent: agent, webdriver, maxTouchPoints: 5 },
    sessionStorage: storage(store), localStorage: storage(saved),
    fetch: (url, init) => { sent.push({ url, ...JSON.parse(init.body), credentials: init.credentials }); return Promise.resolve(); },
  });
  return { sent, session: store, done: kind => listeners['association-done']?.({ detail: kind }) };
}

test('the first page of a visit names its source; later pages carry the same source', () => {
  const first = load({ referrer: 'https://m.search.naver.com/search.naver?query=%EB%8F%99%EB%9E%98%ED%95%99%EC%B6%A4' });
  assert.deepEqual(first.sent.map(x => [x.kind, x.page, x.source, x.host, x.device, x.lang]), [['visit', 'index', 'naver', 'search.naver.com', 'mobile', 'ko']]);
  assert.equal(first.sent[0].credentials, 'omit', 'no cookies go with the count');
  assert.ok(!JSON.stringify(first.sent).includes('query'), 'the search words in the referring address are not sent');
  const next = load({ path: '/busan-folk-arts/en/hakchum.html', referrer: 'https://kim30707.github.io/busan-folk-arts/', session: first.session });
  assert.deepEqual(next.sent.map(x => [x.kind, x.page, x.source]), [['view', 'en/hakchum', 'naver']]);
  next.done('inquiry');
  assert.deepEqual(next.sent.at(-1).kind, 'inquiry');
  next.done('something');
  assert.equal(next.sent.length, 2, 'only the known actions');
});

test('search engines, AI answers, blogs, social apps and promotion links are told apart', () => {
  const kind = options => { const { sent } = load(options); return [sent[0].source, sent[0].host, sent[0].campaign]; };
  assert.deepEqual(kind({ referrer: 'https://www.google.co.kr/' }), ['google', 'google.co.kr', '']);
  assert.deepEqual(kind({ referrer: 'https://m.blog.naver.com/someone/123' }), ['blog', 'blog.naver.com', '']);
  assert.deepEqual(kind({ referrer: 'https://search.daum.net/search?q=x' }), ['daum', 'search.daum.net', '']);
  assert.deepEqual(kind({ referrer: 'https://www.bing.com/' }), ['bing', 'bing.com', '']);
  assert.deepEqual(kind({ referrer: 'https://chatgpt.com/' }), ['ai', 'chatgpt.com', '']);
  assert.deepEqual(kind({ referrer: 'https://www.perplexity.ai/' }), ['ai', 'perplexity.ai', '']);
  assert.deepEqual(kind({ referrer: 'https://gemini.google.com/' }), ['ai', 'gemini.google.com', '']);
  assert.deepEqual(kind({ search: '?utm_source=chatgpt.com' }), ['ai', 'chatgpt.com', '']);
  assert.deepEqual(kind({ referrer: 'https://www.busanminsok.or.kr/board.php' }), ['official', 'busanminsok.or.kr', '']);
  assert.deepEqual(kind({ referrer: 'https://l.instagram.com/' }), ['sns', 'l.instagram.com', '']);
  assert.deepEqual(kind({ agent: phone + ' KAKAOTALK 10.0' }), ['sns', 'kakaotalk', '']);
  assert.deepEqual(kind({ search: '?utm_source=instagram&utm_medium=social&utm_campaign=송년공연' }), ['campaign', '', '송년공연']);
  assert.deepEqual(kind({ referrer: 'https://example.org/page' }), ['other', 'example.org', '']);
  assert.deepEqual(kind({}), ['direct', '', '']);
  const show = load({ path: '/busan-folk-arts/show.html', search: '?id=SABCDEF012345' });
  assert.equal(show.sent[0].page, 'show-sabcdef012345');
  const tab = load({ referrer: 'https://kim30707.github.io/busan-folk-arts/theater.html' });
  assert.deepEqual([tab.sent[0].kind, tab.sent[0].source], ['view', 'direct'], 'a tab opened from this site is not a new visit');
});

test('robots, local previews, office pages and the office\'s own devices are not counted', () => {
  assert.equal(load({ agent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' }).sent.length, 0);
  assert.equal(load({ agent: 'Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)' }).sent.length, 0);
  assert.equal(load({ webdriver: true }).sent.length, 0);
  assert.equal(load({ protocol: 'http:' }).sent.length, 0);
  assert.equal(load({ path: '/busan-folk-arts/admin.html' }).sent.length, 0);
  assert.equal(load({ local: { folkNoCount: '1' } }).sent.length, 0);
  assert.equal(load({ local: { folkOfficeDevice: 'token' } }).sent.length, 0);
});
