import { createHash } from 'node:crypto';
import { learning } from './learning.mjs';
import { readFileSync } from 'node:fs';
import { searchDescriptions, searchTitles } from './search-terms.mjs';
import { address, arts, board, cases, connection, content, email, hall, history, inquiry, map, media, notices, official, org, phone, sections, services, tel, tr } from './catalog.mjs';

export const browserAssetNames = ['site.css','portal.css','performance.css','performance.js','calendar.css','calendar.js','site.js','connection.js','site-content.js','editorial.css','editorial.js','frame.css','home.css','home.js','fees.css','partners.css','partners.js','theater.css','theater.js','show-render.js','visit.js','board.js','board.css','events.js','hall.css'];
const calendarTools=readFileSync(new URL('../backend/MonthCalendar.html',import.meta.url),'utf8');
const assetVersions = new Map(browserAssetNames.map(file => {
  const bytes = readFileSync(new URL(file, import.meta.url));
  return [file, createHash('sha256').update(bytes).digest('hex').slice(0,12)];
}));

export const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

export function context(lang, slug) {
  const v = (pair) => tr(lang, pair);
  return {
    lang, slug, v, t: (ko, en) => v([ko, en]), data: content[lang],
    asset(file) {
      const path = (lang === 'en' ? '../' : '') + file;
      const version = assetVersions.get(file);
      return version ? `${path}?v=${version}` : path;
    },
    home: (id) => (slug === 'index' ? '' : 'index.html') + '#' + id,
  };
}

export function photo(c, key, { sizes = '(max-width: 700px) 93vw, 50vw', high = false, decorative = false } = {}) {
  const item = media[key];
  const prefix = c.asset('media/' + key);
  const candidates = item.widths.map((w) => `${prefix}-${w}.webp ${w}w`).join(', ');
  return `<picture><source type="image/webp" srcset="${candidates}" sizes="${sizes}">
    <img src="${prefix}.jpg" width="${item.width}" height="${item.height}" alt="${decorative ? '' : escape(c.v(item.alt))}"
      ${high ? 'loading="eager" fetchpriority="high"' : 'loading="lazy" decoding="async"'}></picture>`;
}

export function photoCredit(c, key) {
  return `<figcaption>${c.t('제57주년 동래민속예술축제 · 2022.05.07', 'Dongnae Folk Arts Festival · 7 May 2022')}
    <a href="${escape(media[key].post)}">${c.t('협회 사진 기록', 'Association photo archive')}</a></figcaption>`;
}

export function button(href, title, variant = '') {
  return `<a class="button ${variant}" href="${escape(href)}">${escape(title)}</a>`;
}

export function heading(c, slug = c.slug) {
  if (arts[slug]) return c.v(arts[slug].name);
  if (services[slug]) return c.v(services[slug].title);
  if (sections[slug]) return c.v(sections[slug].name);
  if (slug === 'visit') return c.t('부산민속예술관 방문 안내', 'Visit the Busan Folk Arts Center');
  if (slug === 'inquire') return c.t('공연·교육·체험 문의', 'Performance, class & activity enquiries');
  return c.t('부산 동래 전통공연 초청·체험', 'Dongnae folk performances for events in Busan');
}

export function description(c) {
  if (arts[c.slug]) return c.v(learning[c.slug].desc);
  if (services[c.slug]) return c.data.services[c.slug].lead;
  if (sections[c.slug]) return c.v(sections[c.slug].desc);
  if (c.slug === 'visit') return c.t('부산 동래구 부산민속예술관의 주소, 온천장역에서 오는 길, 주차와 공연 관람 방법을 확인하세요.', 'Find the Busan Folk Arts Center in Dongnae, with directions from Oncheonjang Station, parking information and performance notices.');
  if (c.slug === 'inquire') return c.t('동래 전통공연, 체험, 교육을 장바구니처럼 골라 담고 시간·인원·예산과 함께 사무국에 문의하세요. 달력에서 문의 가능한 날짜도 확인할 수 있습니다.', 'Pick Dongnae performances, hands-on activities and classes like a basket, add the time, group size and budget, and send them to the office. The calendar shows open dates.');
  return c.t('국가무형유산 동래야류와 동래학춤·동래지신밟기·동래고무·동래한량춤. 학교·기업·관광·축제·해외 행사에 맞는 공연·체험·교육을 골라 부산민속예술보존협회에 바로 문의하세요.', 'Dongnae Yaryu mask theatre and four Busan heritage traditions. Choose performances, activities and classes for schools, companies, tour groups, festivals and events abroad, and enquire.');
}

function header(c) {
  const { t, v, slug, asset } = c;
  // The association's menu (December 2026): heritage, promotion hall, programmes, performance calendar, the association and directions,
  // then two boxed enquiry buttons and a small link to nearby trips. Two items open a short list of their own pages.
  const sub = (items) => `<span class="nav-sub">${items.map(([url, title]) => `<a href="${url}">${title}</a>`).join('')}</span>`;
  const navItems = [
    ['traditions.html', t('무형유산 소개', 'Heritage'), sub(Object.entries(arts).map(([key, item]) => [key + '.html', escape(v(item.name))]))],
    ['films.html', t('홍보관', 'Media'), sub([['films.html#video', t('영상', 'Films')], ['films.html#photos', t('사진', 'Photos')], ['films.html#activities', t('활동', 'Activities')], ['films.html#press', t('언론보도', 'Press')]])],
    ['programs.html', t('공연·교육·체험 안내', 'Programmes'), sub([['programs.html#shows', t('공연', 'Performances')], ['programs.html#activities', t('체험', 'Activities')], ['programs.html#classes', t('교육', 'Classes')]])],
    ['news.html', t('공연·행사 일정', 'Performance calendar')],
    ['about.html', t('협회소개', 'About')],
    ['visit.html', t('오시는길', 'Visit')],
  ];
  const current = (c.page?.nav ?? (arts[slug] ? 'traditions' : slug)) + '.html';
  const navLinks = navItems.map(([url, title, list]) => {
    const link = `<a href="${url}"${url === current ? ' aria-current="page"' : ''}>${title}</a>`;
    return list ? `<span class="nav-group">${link}${list}</span>` : link;
  }).join('');
  const here = (page) => slug === page ? ' aria-current="page"' : '';
  return `<a class="skip" href="#main">${t('본문 바로가기', 'Skip to main content')}</a>
    <header class="mast"><div class="wrap mast-inner">
      <a class="brand" href="index.html" aria-label="${escape(v(org))} · ${t('홈', 'Home')}">
        <img src="${asset('media/association.png')}" alt="${escape(v(org))}" width="870" height="156"></a>
      <nav id="main-nav" class="main-nav" aria-label="${t('주 메뉴', 'Main navigation')}">${navLinks}
        <a class="mobile-contact" href="inquire.html">${t('공연·교육·체험 문의', 'Book a performance or class')}</a><a class="mobile-contact trade-contact" href="partners.html">${t('여행사 문의', 'Travel trade')}</a><a class="nav-extra" href="routes.html"${here('routes')}>${t('주변 연계 여행', 'Nearby trips')}</a></nav>
      <div class="mast-actions">
        <a class="top-contact" href="inquire.html"${here('inquire')}>${t('공연·교육·체험 문의', 'Book a performance or class')}</a>
        <a class="top-contact trade-contact" href="partners.html"${here('partners')}>${t('여행사 문의', 'Travel trade')}</a>
        <a class="trip-link" href="routes.html"${here('routes')}>${t('주변 연계 여행', 'Nearby trips')}</a>
        <a class="language" data-language href="${c.page?.language ?? (c.lang === 'ko' ? 'en/' : '../') + slug + '.html'}"
          hreflang="${t('en','ko')}" lang="${t('en','ko')}" aria-label="${t('View this page in English', '이 페이지를 한국어로 보기')}"><span class="globe" aria-hidden="true"></span>${t('EN', '한국어')}</a>
        <button type="button" class="menu-button" aria-expanded="false" aria-controls="main-nav" aria-label="${t('메뉴', 'Menu')}"><i></i><i></i><i></i></button>
      </div></div></header>`;
}

export function crumbs(c) {
  return `<nav class="breadcrumbs" aria-label="${c.t('현재 위치', 'Breadcrumb')}"><a href="index.html">${c.t('홈', 'Home')}</a>
    <span aria-hidden="true">/</span><span aria-current="page">${escape(heading(c))}</span></nav>`;
}

export function questions(c, pairs) {
  return `<section class="wrap questions section-pad"><div class="question-heading"><h2>${c.t('자주 묻는 질문', 'Common questions')}</h2></div>
    <div class="qa">${pairs.map(([q, answer]) => `<details><summary>${escape(q)}</summary><p>${escape(answer)}</p></details>`).join('')}</div></section>`;
}

export function records(c, keys) {
  return `<ul class="records">${keys.map((key) => {
    const [date, title, url] = cases[key];
    return `<li><span class="record-date">${date}</span>${url ? `<a href="${escape(url)}">${escape(c.v(title))}</a>` : `<span>${escape(c.v(title))}</span>`}</li>`;
  }).join('')}</ul>`;
}

export function contactBand(c, key = 'general') {
  return `<section class="contact-band"><div class="wrap contact-inner"><div><h2>${c.t('공연을 초청하고 싶으신가요?', 'Would you like to host a performance?')}</h2>
    <p>${c.t('희망 날짜와 장소, 관객 규모를 알려주시면 가능한 구성을 함께 살펴봅니다.', 'Share a date, a setting and an audience size to discuss a programme with the association.')}</p></div>
    ${button(inquiry(key), c.t('초청·체험 문의', 'Plan an enquiry'), 'light')}</div></section>`;
}

function footer(c) {
  const {t,v} = c;
  return `<footer class="footer"><div class="wrap footer-main"><div><p class="footer-name">${escape(v(org))}</p>
    <p>${escape(v(hall))} · ${escape(v(address))}</p>
    <div class="footer-contact"><a href="${tel}">${c.lang === 'en' ? '+82 51 555 0092' : phone}</a><a href="mailto:${email}">${email}</a></div></div>
    <nav aria-label="${t('관련 사이트', 'Official resources')}">
      <a href="${official}">${t('협회 공식 홈페이지', 'Association website')}</a><a href="${escape(notices)}">${t('공식 공연 일정', 'Performance notices')}</a>
      <a href="${escape(history)}">${t('협회 연혁', 'Association history')}</a><a href="${escape(map)}">${t('오시는 길', 'Official directions')}</a></nav>
    </div><div class="wrap footer-utility"><a href="programs.html">${t('공연·교육·체험 프로그램','Programmes')}</a><a href="films.html">${t('홍보관','Media')}</a><a href="routes.html">${t('주변 연계 여행','Nearby trips')}</a><a href="theater.html">${t('송유당 공연안내·예매','Songyudang shows & tickets')}</a><a href="rental.html">${t('부산민속예술관 대관','Hire the arts centre')}</a><a href="partners.html">${t('여행사 파트너','Travel trade partners')}</a><a href="privacy.html">${t('문의 개인정보 안내','Enquiry privacy')}</a><a href="admin.html">${t('관리자','Administration')}</a></div><div class="wrap footer-line"><span>${t('부산 동래 전통예술 · 공연 및 관람 안내', 'Dongnae folk arts · Performance and visitor guide')}</span>
    <a href="#top">${t('맨 위로', 'Back to top')}</a></div></footer>`;
}

// Brand faces load without blocking the first paint; system faces stand in until they arrive.
const fontSheets = [
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css',
  'https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@600;700;800&display=swap',
];
const fontLinks = '<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
  fontSheets.map(href => `<link rel="stylesheet" href="${href}" media="print" onload="this.media='all'">`).join('') +
  `<noscript>${fontSheets.map(href => `<link rel="stylesheet" href="${href}">`).join('')}</noscript>`;

// A thumb-reach bar on phones: call, plan a nearby trip or open the enquiry calendar from any page.
function actionBar(c) {
  if (['inquire','admin'].includes(c.slug)) return '';
  const {t} = c;
  return `<nav class="action-bar" aria-label="${t('빠른 문의','Quick contact')}"><a href="${tel}"><span class="ab-icon ab-call" aria-hidden="true"></span>${t('전화','Call')}</a>
    <a href="routes.html"><span class="ab-icon ab-trip" aria-hidden="true"></span>${t('연계 여행','Trips')}</a>
    ${c.slug === 'show' ? `<a class="ab-primary" data-show-shortcut href="theater.html"><span data-shortcut-label>${t('공연 목록 보기','See all shows')}</span><span aria-hidden="true">→</span></a>`
      : `<a class="ab-primary" href="inquire.html#basket">${t('공연·교육·체험 문의','Enquire')}<span aria-hidden="true">→</span></a>`}</nav>`;
}

export function documentShell(c, body, metadata, editorial = false) {
  const ko = c.lang === 'ko';
  const title = `${c.page?.title ?? (ko ? searchTitles[c.slug] : undefined) ?? (arts[c.slug] ? c.v(learning[c.slug].search) : heading(c))} | ${c.v(org)}`;
  const summary = c.page?.description ?? (ko ? searchDescriptions[c.slug] : undefined) ?? description(c);
  return `<!doctype html>
<html lang="${c.lang}" id="top"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f8fafc">
<title>${escape(title)}</title><meta name="description" content="${escape(summary)}">
<meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(summary)}">
<meta name="twitter:card" content="summary_large_image"><meta property="og:type" content="website"><meta property="og:site_name" content="${escape(c.v(org))}">
<meta property="og:locale" content="${c.t('ko_KR','en_US')}"><meta property="og:locale:alternate" content="${c.t('en_US','ko_KR')}">
<meta name="association-api" content="${escape(connection.publicApi)}">${metadata}<link rel="icon" href="${c.asset('media/symbol.png')}" type="image/png">
${fontLinks}
<link rel="stylesheet" href="${c.asset('site.css')}"><link rel="stylesheet" href="${c.asset('portal.css')}"><link rel="stylesheet" href="${c.asset('frame.css')}">${['index','traditions','about'].includes(c.slug) ? `<link rel="stylesheet" href="${c.asset('home.css')}"><script defer src="${c.asset('home.js')}"></script>` : ''}${arts[c.slug] ? `<link rel="stylesheet" href="${c.asset('performance.css')}"><script defer src="${c.asset('performance.js')}"></script>` : ''}${c.slug === 'inquire' ? `<link rel="stylesheet" href="${c.asset('fees.css')}">` : ''}${['inquire','admin'].includes(c.slug) ? `${calendarTools}<link rel="stylesheet" href="${c.asset('calendar.css')}"><script defer src="${c.asset('calendar.js')}"></script>` : ''}${c.slug === 'partners' ? `<link rel="stylesheet" href="${c.asset('partners.css')}"><script defer src="${c.asset('partners.js')}"></script>` : ''}${['theater','rental','show'].includes(c.slug) ? `<link rel="stylesheet" href="${c.asset('theater.css')}">${c.slug === 'rental' ? '' : `<script defer src="${c.asset('show-render.js')}"></script>`}<script defer src="${c.asset('theater.js')}"></script>` : ''}${connection.visitCounting ? `<script defer src="${c.asset('visit.js')}"></script>` : ''}${['index','news','rental'].includes(c.slug) ? `<script defer src="${c.asset('events.js')}"></script>` : ''}<script src="${c.asset('site.js')}" defer></script><script defer src="${c.asset('site-content.js')}"></script><script src="${c.asset('connection.js')}" defer></script>
${editorial ? `<link rel="stylesheet" href="${c.asset('editorial.css')}"><script defer src="${c.asset('editorial.js')}"></script>` : ''}<link rel="stylesheet" href="${c.asset('hall.css')}">
</head><body class="page-${c.slug}">${header(c)}<main id="main" tabindex="-1">${body}</main>${footer(c)}${actionBar(c)}</body></html>
`;
}
