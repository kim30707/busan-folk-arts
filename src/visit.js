'use strict';
// Anonymous visit counting for the office status board (board.html). Nothing identifies the visitor: no cookie,
// no ID, no address. Each page sends the page name, where this browser tab first came from (search engine, AI
// answer, social app, a promotion link or direct), the device class and the site language. Enquiries, hire
// enquiries and bookings send one more line when they succeed, so the board can tell which sources bring them.
(function () {
  const api = document.querySelector('meta[name="association-api"]')?.content || '';
  const agent = navigator.userAgent || '';
  const quiet = () => { try { return localStorage.getItem('folkNoCount') === '1' || !!localStorage.getItem('folkOfficeDevice'); } catch (error) { return false; } };
  // Robots, test browsers, visitors who asked not to be tracked, the office's own devices and local previews are left out.
  if (!/^https:\/\/script\.google\.com\//.test(api) || location.protocol !== 'https:' || navigator.webdriver ||
      /bot\b|bot\/|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|yeti\/|daumoa|petalbot/i.test(agent) ||
      navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || quiet()) return;

  const pageName = () => {
    const path = location.pathname, english = /\/en\/[^/]*$/.test(path);
    let name = (path.split('/').pop() || 'index').replace(/\.html$/, '').toLowerCase();
    const show = new URLSearchParams(location.search).get('id') || '';
    if (name === 'show' && /^S[A-F0-9]{12}$/.test(show)) name = 'show-' + show.toLowerCase();
    return /^[a-z0-9-]{1,40}$/.test(name) ? (english ? 'en/' : '') + name : '';
  };
  const page = pageName();
  if (!page || ['admin', 'board', 'stage', 'briefing', 'manual', '404'].includes(page.replace(/^en\//, ''))) return;

  // Where the visit came from, worked out once per tab from the referring site or a promotion link (utm_source).
  const AI = /(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|gemini\.google\.com|bard\.google\.com|copilot\.microsoft\.com|claude\.ai|wrtn\.ai|you\.com|phind\.com|grok\.com|deepseek\.com|clova-x\.naver\.com|cue\.search\.naver\.com|liner\.com)$/;
  const SEARCH = /(^|\.)(duckduckgo\.com|search\.yahoo\.com|yandex\.[a-z.]+|ecosia\.org|baidu\.com|zum\.com|nate\.com|search\.brave\.com|naver\.me)$/;
  const BLOG = /(^|\.)(blog\.naver\.com|cafe\.naver\.com|post\.naver\.com|in\.naver\.com|tistory\.com|brunch\.co\.kr|cafe\.daum\.net|blog\.daum\.net|velog\.io|medium\.com)$/;
  const SNS = /(^|\.)(instagram\.com|facebook\.com|fb\.com|youtube\.com|youtu\.be|band\.us|kakao\.com|t\.co|x\.com|twitter\.com|threads\.net|threads\.com|linkedin\.com|tiktok\.com|pinterest\.com)$/;
  function classify(referrer, search) {
    const query = new URLSearchParams(search), utm = (query.get('utm_source') || '').toLowerCase().slice(0, 80);
    const campaign = (query.get('utm_campaign') || '').slice(0, 60), medium = (query.get('utm_medium') || '').slice(0, 40);
    let host = '';
    try { host = referrer ? new URL(referrer).hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '') : ''; } catch (error) { host = ''; }
    if (host === location.hostname) host = 'self';
    if (utm) {
      const clean = utm.replace(/[^a-z0-9.-]/g, '');
      if (AI.test(clean) || /^(chatgpt|perplexity|gemini|copilot|claude)/.test(clean)) return { source: 'ai', host: clean };
      return { source: 'campaign', host: host === 'self' ? '' : host, campaign: campaign || utm, medium: medium || '' };
    }
    if (!host) {
      // In-app browsers of messaging and social apps often send no referring page; their name is in the user agent.
      const app = /KAKAOTALK/i.test(agent) ? 'kakaotalk' : /Instagram/.test(agent) ? 'instagram' : /FBAN|FBAV/.test(agent) ? 'facebook' : /BAND\//.test(agent) ? 'band' : /Line\//.test(agent) ? 'line' : '';
      return app ? { source: 'sns', host: app } : { source: 'direct', host: '' };
    }
    if (host === 'self') return { source: 'direct', host: '', inside: true };
    if (AI.test(host)) return { source: 'ai', host };
    if (/(^|\.)busanminsok\.or\.kr$/.test(host)) return { source: 'official', host };
    if (BLOG.test(host)) return { source: 'blog', host };
    if (/(^|\.)naver\.com$/.test(host)) return { source: 'naver', host };
    if (/(^|\.)daum\.net$/.test(host) || host === 'search.kakao.com') return { source: 'daum', host };
    if (/(^|\.)google\.[a-z.]+$/.test(host) || host === 'com.google.android.googlequicksearchbox') return { source: 'google', host };
    if (/(^|\.)bing\.com$/.test(host)) return { source: 'bing', host };
    if (SEARCH.test(host)) return { source: 'other-search', host };
    if (SNS.test(host)) return { source: 'sns', host };
    return { source: 'other', host };
  }

  let first = false, origin = null;
  try { origin = JSON.parse(sessionStorage.getItem('folkVisit') || 'null'); } catch (error) { origin = null; }
  if (!origin || typeof origin.source !== 'string') {
    origin = classify(document.referrer, location.search);
    // A tab opened from another page of this site is not a new visit.
    first = !origin.inside;
    delete origin.inside;
    try { sessionStorage.setItem('folkVisit', JSON.stringify(origin)); } catch (error) { /* private mode: still counted once */ }
  }
  const device = /iPad|Tablet/i.test(agent) || /Macintosh/.test(agent) && navigator.maxTouchPoints > 1 ? 'tablet'
    : /Mobi|Android|iPhone/i.test(agent) ? 'mobile' : 'desktop';
  function send(kind) {
    const body = JSON.stringify({ action: 'hit', kind, page, source: origin.source, host: origin.host || '', campaign: origin.campaign || '',
      medium: origin.medium || '', device, lang: document.documentElement.lang === 'en' ? 'en' : 'ko' });
    try {
      fetch(api, { method: 'POST', mode: 'no-cors', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body }).catch(() => {});
    } catch (error) { /* counting never gets in the way of the page */ }
  }
  // A page the browser prerenders is counted only when the visitor actually opens it.
  const go = () => send(first ? 'visit' : 'view');
  if (document.prerendering) document.addEventListener('prerenderingchange', go, { once: true });
  else go();
  document.addEventListener('association-done', event => {
    if (['inquiry', 'hire', 'booking'].includes(event.detail)) send(event.detail);
  });
})();
