import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { arts, connection, email, hall, map, media, official, org, pages, retiredServices, sections, services } from './src/catalog.mjs';
import { browserAssetNames, context, description, documentShell, escape, heading } from './src/layout.mjs';
import { landing, homeQuestions } from './src/landing.mjs';
import { programme, programmeFacts, tradition, visit } from './src/pages.mjs';
import { editorialPage } from './src/editorial.mjs';
import { audiences, learning, artQuestions } from './src/learning.mjs';

import { venueCalendar } from './scripts/venue-calendar.mjs';
import { officialBoard } from './scripts/official-board.mjs';
import { useOfficialBoard } from './src/news.mjs';
import { enquiries } from './src/enquiry.mjs';
import { portal } from './src/portal.mjs';
import { fees } from './src/pricing.mjs';
import { recentFilms } from './src/films.mjs';
import { pageModified } from './src/freshness.mjs';
import { briefingPage } from './src/briefing.mjs';
import { stagePage } from './src/stage-page.mjs';
import { ShowRender, showContent, showFile, useStage } from './src/theater.mjs';
import { stageShows } from './scripts/stage-shows.mjs';
import { activities, lessonFor, targetOrder, targets } from './src/offer.mjs';
import { searchTerms } from './src/search-terms.mjs';
import { boardPage } from './src/board.mjs';
import { manualPage } from './src/manual.mjs';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { commonPage, editablePage, photoChoices } from './src/office-catalog.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
if (args.length && (args[0] !== '--out' || args.length !== 2)) throw new Error('Usage: node build.mjs [--out directory]');
const output = resolve(root, args[1] || 'dist');
const languages = ['ko', 'en'];
const fileName = (lang, slug) => (lang === 'en' ? 'en/' : '') + slug + '.html';
const rawBase = process.env.SITE_URL?.trim();
let base;
if (rawBase) {
  base = new URL(rawBase);
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) {
    throw new Error('SITE_URL must be the HTTPS site root, without credentials, query or fragment.');
  }
  if (!base.pathname.endsWith('/')) base.pathname += '/';
}
const canonical = (lang, slug) => new URL((lang === 'en' ? 'en/' : '') + (slug === 'index' ? '' : slug + '.html'), base).href;
const alternates = (slug) => [...languages, 'x-default'].map(lang => ({
  lang, url: canonical(lang === 'x-default' ? 'ko' : lang, slug),
}));

const verificationNames = {google:'google-site-verification', naver:'naver-site-verification', bing:'msvalidate.01'};
const verificationTags = Object.entries(connection.searchVerification || {}).filter(([key, value]) => {
  if (!value) return false;
  if (!verificationNames[key] || !/^[A-Za-z0-9_-]{8,100}$/.test(value)) throw new Error('Check searchVerification.' + key + ' in src/content/connection.json');
  return true;
}).map(([key, value]) => `<meta name="${verificationNames[key]}" content="${value}">`);
function publicMeta(c) {
  if (!base) return '<meta name="robots" content="noindex, nofollow">';
  if (c.slug === 'admin') return '<meta name="robots" content="noindex, nofollow, noarchive">';
  const site = base.href;
  const page = canonical(c.lang, c.slug);
  const id = (key) => ({'@id': site + '#' + key});
  const selectedImage = learning[c.slug]?.hero ?? services[c.slug]?.photo ?? (c.slug === 'visit' ? 'hall' : ['theater','rental'].includes(c.slug) ? 'songyudang' : 'fan-close');
  const graph = [
    // Both English names are in use. The office has yet to confirm which is official.
    { '@type':'PerformingGroup', ...id('association'), name:org[0], alternateName:[org[1], 'Busan Folk Arts Preservation Association'], url:official, sameAs:[...new Set([official, connection.youtube, 'https://www.youtube.com/@busanminsok', 'https://www.instagram.com/busanminsok/', 'https://www.facebook.com/pusanfolkart2019'])],
      foundingDate:'1965', logo:new URL('media/association.png',base).href, image:new URL('media/fan-close.jpg',base).href,
      description:c.t('부산 동래의 국가무형유산 동래야류와 부산시 무형유산 동래학춤·동래지신밟기·동래고무·동래한량춤을 전승하고 공연·체험·초청 공연을 운영하는 단체','Keeps Dongnae Yaryu (national intangible heritage) and four Busan intangible heritage traditions, and presents performances, workshops and invited shows.'),
      knowsAbout:Object.values(arts).flatMap(item => item.name), areaServed:[{'@type':'City',name:c.t('부산광역시','Busan')},{'@type':'Country',name:'KR'}],
      telephone:'+82-51-555-0092', email, location:id('arts-center'),
      contactPoint:[{'@type':'ContactPoint',contactType:c.t('공연·체험 초청 문의','Performance and workshop bookings'),telephone:'+82-51-555-0092',email,availableLanguage:['ko'],areaServed:'KR',url:canonical(c.lang,'inquire')}] },
    { '@type':'Place', ...id('arts-center'), name:hall[0], alternateName:hall[1], hasMap: map,
      address:{'@type':'PostalAddress', streetAddress:'우장춘로 195-46', addressLocality:'동래구', addressRegion:'부산광역시', addressCountry:'KR'} },
    { '@type':'WebSite', ...id('website'), url:site, name:c.v(org), inLanguage:languages, publisher:id('association') },
    { '@type':'WebPage', '@id':page + '#webpage', url:page, name:heading(c), description:description(c),
      inLanguage:c.lang, isPartOf:id('website'), publisher:id('association'),
      ...(c.slug === 'visit' ? { about:id('arts-center') } : {}),
      ...(arts[c.slug] ? { mainEntity:{'@id':page+'#tradition'} } : {}),
      ...(c.slug === 'index' ? {} : { breadcrumb:{'@id':page + '#breadcrumb'} }) },
  ];
  if (c.slug === 'index') {
    graph.push({'@type':'ItemList','@id':page+'#traditions',name:c.t('동래 다섯 마당','Five traditions of Dongnae'),itemListElement:Object.entries(arts).map(([key,item],i)=>({'@type':'ListItem',position:i+1,name:c.v(item.name),url:canonical(c.lang,key)}))});
    graph.push({'@type':'FAQPage','@id':page+'#faq',inLanguage:c.lang,mainEntity:homeQuestions(c).map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))});
    graph[3].about = id('association');
    graph[3].mainEntity = id('association');
  }
  if (c.slug === 'rental' || c.slug === 'theater') {
    graph.push({
      '@type':'PerformingArtsTheater', ...id('songyudang'),
      name:c.t('송유당', 'Songyudang'), alternateName:c.t('부산민속예술관 송유당', 'Songyudang theatre'),
      containedInPlace:id('arts-center'), url:canonical(c.lang, 'theater'),
    });
    graph[3].about = c.slug === 'rental' ? [id('arts-center'), id('songyudang')] : id('songyudang');
  }
  const modified = modifiedDate(c.slug,c.lang);
  if (modified) graph[3].dateModified = modified;
  if (c.slug !== 'index') graph.push({ '@type':'BreadcrumbList','@id':page + '#breadcrumb',itemListElement:[
    { '@type':'ListItem', position:1, name:c.t('홈','Home'), item:canonical(c.lang,'index') },
    { '@type':'ListItem', position:2, name:heading(c), item:page },
  ]});
  const item=arts[c.slug], service=services[c.slug];
  if (item) {
    const guide = learning[c.slug];
    graph.push({
      '@type':'CreativeWork','@id':page+'#tradition',name:c.v(item.name),
      alternateName:c.lang==='ko'?item.name[1]:item.name[0],description:c.v(guide.meaning),
      genre:c.v(item.kind),inLanguage:c.lang,spatialCoverage:id('arts-center'),mainEntityOfPage:page,
      teaches:c.v(guide.learn),audience:Object.values(audiences).map(label=>({'@type':'Audience',audienceType:c.v(label)})),
      citation:new URL('bbs/content.php?co_id='+item.intro,official).href,
      image:new URL('media/'+selectedImage+'.jpg',base).href,
      subjectOf:{'@type':'CreativeWork',name:c.v(item.name),url:'https://www.youtube.com/watch?v='+item.video}
    });
  }
  if (service) graph.push({'@type':'Service','@id':page+'#programme',name:c.v(service.title),description:c.data.services[c.slug].lead,provider:id('association'),areaServed:'Busan',url:page,mainEntityOfPage:page});
  const faqs=item?[...artQuestions(c),...c.data.heritage[c.slug].facts]:service?programmeFacts(c):[];
  if(faqs.length) graph.push({'@type':'FAQPage','@id':page+'#faq',inLanguage:c.lang,mainEntity:faqs.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))});
  if(['traditions','programs'].includes(c.slug)) graph.push({'@type':'ItemList','@id':page+'#list',itemListElement:Object.entries(c.slug==='traditions'?arts:services).map(([key,item],i)=>({'@type':'ListItem',position:i+1,name:c.v(item.name),url:canonical(c.lang,key)}))});
  if (c.slug === 'films') {
    const films=[
      ['shorts',c.t('동래의 다섯 마당 · 쇼츠','Five traditions · short film'),24],
      ['highlights',c.t('다섯 종목의 공연 장면 · 하이라이트','Five performance scenes · highlights'),44],
      ['ad',c.t('동래의 마당을 초대하세요 · 공연 초청 광고','Invite Dongnae to your stage · promotional film'),20]
    ];
    for (const [key,name,seconds] of films) graph.push({
      '@type':'VideoObject','@id':page+'#'+key,name,
      description:c.t('2022년 5월 7일 동래민속예술축제 현장사진으로 만든 '+name+'.',name+' edited from photographs taken at the Dongnae Folk Arts Festival on 7 May 2022.'),
      contentUrl:new URL('media/films/'+key+'.mp4',base).href,
      thumbnailUrl:new URL('media/films/'+key+'-poster.jpg',base).href,
      uploadDate:'2026-12-06T16:25:32+09:00',duration:'PT'+seconds+'S',
      inLanguage:'ko',publisher:id('association'),isPartOf:{'@id':page+'#webpage'}
    });
    for (const [key,title,date,seconds] of recentFilms) graph.push({
      '@type':'VideoObject','@id':page+'#'+key,name:c.v(title),
      description:c.t(date+' 협회 공연 현장 영상.','Association footage from '+date+'.'),
      contentUrl:new URL('media/films/'+key+'.mp4',base).href,
      thumbnailUrl:new URL('media/films/'+key+'-poster.jpg',base).href,
      uploadDate:'2026-12-07T17:00:00+09:00',duration:'PT'+seconds+'S',
      publisher:id('association'),isPartOf:{'@id':page+'#webpage'}
    });
  }
  const json = JSON.stringify({'@context':'https://schema.org', '@graph':graph}).replace(/</g, '\\u003c');
  return [
    `<link rel="canonical" href="${escape(page)}">`,
    // Search engine ownership tags on every public page, from src/content/connection.json (searchVerification). Each stays
    // out until the owner copies its value from Google Search Console, Naver Search Advisor or Bing Webmaster Tools.
    ...verificationTags,
    `<link rel="alternate" type="application/rss+xml" title="${escape(c.t('부산민속예술보존협회 공연·소식','Busan Folklore Conservation Association news'))}" href="${escape(new URL('rss.xml',base).href)}">`,
    ...alternates(c.slug).map(({lang,url}) => `<link rel="alternate" hreflang="${lang}" href="${escape(url)}">`),
    `<meta property="og:url" content="${escape(page)}">`,
    `<meta property="og:image" content="${escape(new URL(`media/${selectedImage}.jpg`,base).href)}">`,
    `<meta property="og:image:alt" content="${escape(c.v(media[selectedImage].alt))}">`,
    `<meta property="og:image:width" content="${media[selectedImage].width}"><meta property="og:image:height" content="${media[selectedImage].height}">`,
    `<script type="application/ld+json">${json}</script>`,
  ].join('\n');
}

// RSS for search engines that collect new documents from a feed (Naver Search Advisor): each Songyudang show page,
// then the main pages with the day their content last changed.
function newsFeed() {
  const c = context('ko', 'index'), when = day => new Date(day + 'T09:00:00+09:00').toUTCString();
  const item = (title, link, text, day) => `  <item><title>${escape(title)}</title><link>${escape(link)}</link><guid isPermaLink="true">${escape(link)}</guid><description>${escape(text)}</description>${day ? `<pubDate>${when(day)}</pubDate>` : ''}</item>`;
  const items = stage.shows.map(show => item(show.title + ' · 송유당 공연', absolute(showFile(show.id)), showDescription(show), ''));
  for (const slug of ['index', ...Object.keys(arts), ...Object.keys(services), 'theater', 'rental', 'traditions', 'programs', 'films', 'visit']) {
    const page = context('ko', slug);
    items.push(item(slug === 'index' ? org[0] : heading(page), canonical('ko', slug), description(page), modifiedDate(slug, 'ko')));
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>\n  <title>${escape(org[0])} · 공연과 소식</title><link>${escape(base.href)}</link>\n  <description>${escape(description(c))}</description><language>ko</language><lastBuildDate>${new Date().toUTCString()}</lastBuildDate>\n${items.join('\n')}\n</channel></rss>\n`;
}

// A plain-text fact sheet for answer engines; every line repeats what the public pages already show.
function answerSheet(site) {
  const url = (slug, lang = 'ko') => canonical(lang, slug);
  const lines = [
    '# 부산민속예술보존협회 (Busan Folklore Conservation Association)',
    '',
    '> 부산 동래의 무형유산 다섯 종목을 보존·전승하는 단체입니다. 학교·교육기관, 기업·단체, 관광·여행, 축제·행사, 해외초청·국제교류 자리에 공연·체험·교육을 운영합니다. 시간과 인원, 비용은 사무국과 협의합니다. 부산민속예술관(부산광역시 동래구 우장춘로 195-46, 금강공원)을 거점으로 합니다. 1965년 창립.',
    '',
    '## 연락처',
    `- 전화: ${siteContent.find(x=>x.page==='global'&&x.field==='phone')?.value||'051-555-0092'}`,
    `- 이메일: ${siteContent.find(x=>x.page==='global'&&x.field==='email')?.value||email}`,
    `- 공연·교육·체험 문의(골라 담아 한 번에 문의): ${url('inquire')}`,
    `- 협회 공식 홈페이지: ${official}`,
    '',
    '## 전승 종목',
    ...Object.entries(arts).map(([key,item]) => `- [${item.name[0]} ${item.name[1]}](${url(key)}): ${item.kind[0]} · ${key === 'yaryu' ? '국가무형유산' : '부산광역시 무형유산'}`),
    '',
    '## 대상별 초청',
    ...targetOrder.map(key => `- [${targets[key].name[0]}](${url(key)}): ` + targets[key].formats.map(f => f[1][0]).join(', ')),
    '',
    '## 체험 프로그램 (*유아추천)',
    ...activities.map(item => `- ${item.name[0]}${item.kids ? ' *유아추천' : ''}`),
    '',
    '## 교육 프로그램',
    ...Object.entries(arts).map(([key,item]) => `- ${lessonFor(key,item.name).name[0]}`),
    '',
    '## 자주 쓰는 페이지',
    `- 공연·교육·체험 프로그램 안내: ${url('programs')}`,
    `- 주변 연계 여행: ${url('routes')}`,
    `- 송유당 공연안내 및 예매(공연별 상세 페이지, 무료·유료, 선착순·지정석): ${url('theater')}`,
    `- 대관 안내(송유당·연습실·야외 놀이마당, 대관 캘린더): ${url('rental')}`,
    `- 오시는 길·주차: ${url('visit')}`,
    `- 홍보관(공식 영상·사진·활동·언론보도): ${url('films')}`,
    `- 공연·행사 일정(달력): ${url('news')}`,
    `- 협회소개: ${url('about')}`,
    `- English: ${url('index','en')}`,
    '',
    ...(stage.shows.length ? ['', '## 송유당 공연 (이 파일을 만든 날 기준)', ...stage.shows.map(show => `- [${show.title}](${new URL(showFile(show.id), site).href}): ` +
      [ShowRender.period(show, stageTextFor('ko')) + (show.count > 1 ? ` ${show.count}회` : ` ${show.time}`), show.place, show.group, show.genre, ShowRender.price(show, stageTextFor('ko'))].filter(Boolean).join(' · '))] : []),
    '',
    '## 참고',
    '- 문의만으로 날짜가 예약되지 않으며 사무국 회신 후 확정됩니다.',
    '- 시간과 인원은 사무국과 협의하여 진행 가능합니다.',
    '',
  ];
  return lines.join('\n');
}

function render(c) {
  if (c.slug === 'index') return landing(c,venueDates);
  if (arts[c.slug]) return tradition(c);
  if (services[c.slug]) return programme(c);
  if (sections[c.slug]) return portal(c,venueDates);
  if (c.slug === 'visit') return visit(c);
  if (c.slug === 'inquire') return enquiries(c,venueDates);
  throw new Error('Unmapped page: ' + c.slug);
}

// Public pages use the office’s published copy. Operational rates are read only in authenticated screens.
let siteContent=[];
function modifiedDate(slug,lang){
  let latest=pageModified(slug)||'';
  for(const row of siteContent){
    if(row.page!=='global' && row.page!==lang+'.'+slug)continue;
    const day=String(row.version||'').slice(0,10);
    if(/^\d{4}-\d{2}-\d{2}$/.test(day)&&day>latest)latest=day;
  }
  return latest;
}
if (process.env.SYNC_FEES === '1') {
  const resp=await fetch(connection.publicApi,{signal:AbortSignal.timeout(30000)});
  if (!resp.ok) throw Error('Cannot read published office content: '+resp.status);
  const data=await resp.json();
  if(data.service!=='busan-folk-arts'||!data.ok||!Array.isArray(data.content))throw Error('Unexpected public content response');
  siteContent=data.content;
}
let venueDates = JSON.parse(await readFile(join(root,'src/content/venue-calendar.json'),'utf8'));
if (process.env.SYNC_VENUE === '1') {
  try { venueDates = await venueCalendar(); }
  catch (error) { console.warn('Venue schedule could not be refreshed. Keeping the dated snapshot.',error.message); }
}
// New posts on the association's own website. Deployments refresh them; a failed read keeps the dated snapshot.
let officialPosts = JSON.parse(await readFile(join(root,'src/content/official-board.json'),'utf8'));
if (process.env.SYNC_BOARD === '1') {
  try { officialPosts = await officialBoard(); }
  catch (error) { console.warn('Official board could not be refreshed. Keeping the dated snapshot.',error.message); }
}
useOfficialBoard(officialPosts);
// Songyudang shows for the tickets page and their own pages. Deployments read the public feed; when that fails the
// tickets page lists the shows live in the browser. STAGE_SNAPSHOT names a saved feed for checking the pages locally.
let stage = {today:new Date(Date.now()+9*3600000).toISOString().slice(0,10), shows:[], pictures:{}};
if (process.env.STAGE_SNAPSHOT) stage = JSON.parse(await readFile(resolve(process.env.STAGE_SNAPSHOT),'utf8'));
else if (process.env.SYNC_STAGE === '1') {
  try { stage = await stageShows(connection.publicApi); }
  catch (error) { console.warn('Songyudang shows could not be read. The tickets page will list them live.',error.message); }
}
const stageFiles=Object.fromEntries(Object.entries(stage.pictures).map(([id,p])=>[id,{src:'show-media/'+id+'.jpg',width:p.width,height:p.height}]));
useStage({today:stage.today, shows:stage.shows, files:stageFiles});
// Render and validate shared content before touching the output.
const [adminTemplate,monthCalendar,officePanel,officeStyle,stageEditor]=await Promise.all(['Admin','MonthCalendar','OfficePanel','OfficeStyle','StageEditor'].map(name=>readFile(join(root,'backend',name+'.html'),'utf8')));
function officePage(lang){
  const values={initialDay:'',sheetChallenge:'',officeMode:'web',pairUrl:'',monthCalendar,officePanel,officeStyle,stageEditor};
  const html=adminTemplate.replace(/<\?!=?\s*(\w+)\s*\?>|<\?=\s*(\w+)\s*\?>/g,(_,raw,escaped)=>{
    const key=raw||escaped;if(!Object.hasOwn(values,key))throw Error('Unknown office template value '+key);return values[key];
  });
  return html.replace('data-office-mode="web"',`data-office-mode="web" data-site-root="${lang==='en'?'../':'./'}"`);
}
// Retired pages: the public price table, and the community-event and theatre audiences the association folded into
// festivals and events (December 2026). Old links and bookmarks land on the page that replaced them.
function retiredPage(lang,target,koTitle,enTitle){
  const ko=lang==='ko';
  return `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, follow"><meta http-equiv="refresh" content="0; url=${target}.html">
${base?`<link rel="canonical" href="${escape(canonical(lang,target))}">`:''}
<title>${ko?koTitle+'(으)로 이동합니다':'Moving to '+enTitle}</title></head>
<body><p><a href="${target}.html">${ko?koTitle+'(으)로 이동':'Go to '+enTitle}</a></p></body></html>
`;
}
const catalog=[commonPage];
const entries = languages.flatMap(lang => pages.map(slug => {
  if(slug==='admin')return [fileName(lang,slug),officePage(lang)];
  if(slug==='fees')return [fileName(lang,slug),retiredPage(lang,'programs','공연·교육·체험 프로그램 안내','the programme guide')];
  if(retiredServices[slug])return [fileName(lang,slug),retiredPage(lang,retiredServices[slug],services[retiredServices[slug]].title[0],services[retiredServices[slug]].title[1])];
  const c = context(lang,slug);
  const editorial = editorialPage(c);
  const title=slug==='index'?c.t('홈 첫 화면','Home'):heading(c);
  const editable=editablePage(c,documentShell(c,editorial ?? render(c),publicMeta(c),editorial !== null),siteContent,title);
  catalog.push(editable.catalog);return [fileName(lang,slug),editable.html];
}));
// One page per listed show, with the show's own title, description, poster and Event data for search engines.
const absolute = path => base ? new URL(path, base).href : path;
const plain = (text, n) => { const s = String(text || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
function showDescription(show) {
  const text = stageTextFor('ko');
  return plain([ShowRender.period(show, text) + (show.count > 1 ? ' ' + show.count + '회' : ' ' + show.time), show.place, show.genre, show.age,
    ShowRender.price(show, text), show.about].filter(Boolean).join(' · '), 160);
}
function stageTextFor(lang) { return JSON.parse(showContent(context(lang,'show'), null).match(/id="stage-text">([\s\S]*?)<\/script>/)[1]); }
const addressOf = place => /송유당|민속예술관/.test(place || '') ? {'@type':'PostalAddress', streetAddress:'우장춘로 195-46', addressLocality:'동래구', addressRegion:'부산광역시', addressCountry:'KR'} : place;
function showMeta(c, show, file) {
  if (!base) return '<meta name="robots" content="noindex, nofollow">';
  const page = absolute(file), image = show.poster && stageFiles[show.poster] ? absolute(stageFiles[show.poster].src) : absolute('media/songyudang.jpg');
  const sessions = ShowRender.sessions(show), live = sessions.filter(x => !x.started);
  const zone = '+09:00', end = (date, time) => {
    if (!show.runtime) return null;
    const at = new Date(Date.parse(date + 'T' + time + ':00' + zone) + show.runtime * 60000 + 9 * 3600000).toISOString();
    return at.slice(0, 16) + ':00' + zone;
  };
  const availability = x => show.soon ? 'https://schema.org/PreOrder' : x.open ? 'https://schema.org/InStock' : !show.closed && x.left < 1 ? 'https://schema.org/SoldOut' : null;
  const events = (live.length ? live : sessions).map((x, i) => ({
    '@type':'Event', '@id':page + '#session-' + (i + 1), name:show.title, ...(show.titleEn ? {alternateName:show.titleEn} : {}),
    startDate:x.date + 'T' + x.time + ':00' + zone, ...(end(x.date, x.time) ? {endDate:end(x.date, x.time)} : {}),
    eventStatus:'https://schema.org/EventScheduled', eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',
    location:{'@type':'Place', name:show.place, address:addressOf(show.place)}, image:[image],
    description:plain(show.about || showDescription(show), 300), inLanguage:'ko', url:page,
    ...(show.genre ? {genre:show.genre} : {}), ...(show.age ? {typicalAgeRange:show.age} : {}),
    performer:{'@type':'PerformingGroup', name:show.group}, organizer:{'@type':'Organization', name:show.host || show.group},
    offers:{'@type':'Offer', url:page, price:String(show.price || 0), priceCurrency:'KRW', ...(availability(x) ? {availability:availability(x)} : {}),
      ...(show.soon ? {validFrom:show.opensAt.replace(' ', 'T') + ':00' + zone} : {})},
  }));
  const graph = [...events, {'@type':'BreadcrumbList', itemListElement:[
    {'@type':'ListItem', position:1, name:'홈', item:canonical('ko','index')},
    {'@type':'ListItem', position:2, name:'공연안내 및 예매', item:canonical('ko','theater')},
    {'@type':'ListItem', position:3, name:show.title, item:page}]}];
  const json = JSON.stringify({'@context':'https://schema.org', '@graph':graph}).replace(/</g, '\\u003c');
  return [`<link rel="canonical" href="${escape(page)}">`, `<meta property="og:url" content="${escape(page)}">`,
    `<meta property="og:image" content="${escape(image)}">`, `<meta property="og:type" content="website">`,
    `<script type="application/ld+json">${json}</script>`].join('\n');
}
function showPage(show) {
  const c = context('ko','show'), file = showFile(show.id);
  c.page = {title:show.title + ' · 송유당 공연 예매', description:showDescription(show), nav:'theater', language:'en/show.html?id=' + show.id};
  return editablePage(c, documentShell(c, showContent(c, show), showMeta(c, show, file)), siteContent.filter(x => x.page === 'global'), show.title).html;
}
function liveShowPage(lang) {
  const c = context(lang,'show');
  c.page = {title:c.t('공연 상세','Show details'), description:c.t('송유당 공연의 상세 정보와 회차, 남은 좌석을 보고 예매합니다.','Details, sessions and seats left for a Songyudang show.'),
    nav:'theater', language:lang === 'ko' ? 'en/show.html' : '../show.html'};
  return editablePage(c, documentShell(c, showContent(c, null), '<meta name="robots" content="noindex, follow">'), siteContent.filter(x => x.page === 'global'), c.page.title).html;
}
const source = join(root,'src');
await mkdir(join(output,'en'),{recursive:true});
// Show pages from an earlier local build are cleared first; the shows on sale now are written below.
for (const old of (await import('node:fs')).readdirSync(output).filter(name => /^show-S[A-F0-9]{12}\.html$/.test(name))) await rm(join(output, old), {force:true});
await rm(join(output,'show-media'), {recursive:true, force:true});
await mkdir(join(output,'show-media'), {recursive:true});
await Promise.all(Object.entries(stage.pictures).map(([id,p]) => writeFile(join(output,'show-media',id+'.jpg'), Buffer.from(p.data,'base64'))));
await Promise.all([...stage.shows.map(show => writeFile(join(output, showFile(show.id)), showPage(show))),
  writeFile(join(output,'show.html'), liveShowPage('ko')), writeFile(join(output,'en','show.html'), liveShowPage('en'))]);
// A show's page goes when the show has passed. Its old address (shared links, search results) then lands on the live
// show page, which says the show has ended; any other missing address gets a short note with a way home.
const siteRoot = base ? base.pathname : '/';
await writeFile(join(output,'404.html'), `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>페이지를 찾지 못했습니다 | ${escape(org[0])}</title>
<script>(()=>{const m=location.pathname.match(/^(.*\\/)(en\\/)?show-(S[A-F0-9]{12})\\.html$/);if(m)location.replace(m[1]+(m[2]||'')+'show.html?id='+m[3]);})();</script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.7 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#16233a;background:#f6f8fb}main{max-width:30rem;padding:2rem}a{color:#b8322a;font-weight:700}</style></head>
<body><main><h1>페이지를 찾지 못했습니다</h1><p>주소가 바뀌었거나 끝난 공연의 페이지일 수 있습니다.</p>
<p><a href="${escape(siteRoot)}">홈으로</a> · <a href="${escape(siteRoot)}theater.html">공연안내·예매</a> · <a href="${escape(siteRoot)}en/" lang="en">English</a></p></main></body></html>
`);
await writeFile(join(output,'office-catalog.json'),JSON.stringify({pages:catalog,photos:photoChoices}));
await writeFile(join(output,'venue-calendar.json'),JSON.stringify(venueDates)+'\n');
await cp(join(source,'media'),join(output,'media'),{recursive:true});
await Promise.all(browserAssetNames.map(name => cp(join(source,name),join(output,name))));
await Promise.all(entries.map(([file,html]) => writeFile(join(output,file),html)));
// A one-page request for the association office. Unlinked, noindex and left out of the sitemap.
await writeFile(join(output,'briefing.html'),briefingPage());
// The performer groups' Songyudang page. Linked only from the theatre page, noindex and left out of the sitemap.
const stageScript=await readFile(join(source,'stage-app.js'));
await writeFile(join(output,'stage-app.js'),stageScript);
await writeFile(join(output,'stage.html'),stagePage(createHash('sha256').update(stageScript).digest('hex').slice(0,10)));
// The office's user manual: a page to read and the PDF printed from it by scripts/manual-pdf.mjs. Unlinked, noindex.
await writeFile(join(output,'manual.html'),manualPage());
// Where each planned search phrase (src/content/search-keywords.json) stands on its page. Search engines match words,
// not the exact phrase, so a phrase counts when all of its words are there: in the title, in the main heading or
// description, elsewhere in the page text, only some of its words, or none.
function keywordCoverage() {
  const page = file => entries.find(([name]) => name === file)?.[1] || '';
  const unescape = text => text.replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
  const plain = html => unescape(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,' ').replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').toLowerCase();
  const parts = html => ({ title: plain(html.match(/<title[^>]*>[^<]*/)?.[0] || ''),
    head: plain((html.match(/<h1[\s\S]*?<\/h1>/)?.[0] || '') + ' ' + (html.match(/<meta name="description" content="([^"]*)"/)?.[1] || '')),
    text: plain(html.match(/<main[\s\S]*<\/main>/)?.[0] || html) });
  const words = phrase => phrase.toLowerCase().split(/[\s·]+/).filter(Boolean);
  const place = (p, phrase) => { const w = words(phrase), all = t => w.every(x => t.includes(x));
    return all(p.title) ? 'title' : all(p.head) ? 'head' : all(p.text) ? 'text' : w.some(x => p.text.includes(x)) ? 'part' : 'none'; };
  return Object.fromEntries(searchTerms.map(({ key, page: slug, main, mainEn, ko, en }) => {
    const k = parts(page(fileName('ko', slug))), e = parts(page(fileName('en', slug)));
    return [key, { main: place(k, main), mainEn: place(e, mainEn), ko: ko.map(x => place(k, x)), en: en.map(x => place(e, x)) }];
  }));
}
const coverage = keywordCoverage();
for (const { key, page, main } of searchTerms) {
  if (!['title','head'].includes(coverage[key].main)) console.warn(`Main search phrase “${main}” is not in the title, heading or description of ${page}.html`);
}
// The office's promotion status board; noindex and left out of the sitemap.
await writeFile(join(output,'board.html'),boardPage(base ? base.href : './', coverage));
if(existsSync(join(source,'docs','manual.pdf')))await cp(join(source,'docs','manual.pdf'),join(output,'manual.pdf'));
else console.warn('src/docs/manual.pdf is missing; run node scripts/manual-pdf.mjs');
// The hire application form, downloaded straight from the hire page.
await mkdir(join(output,'docs'),{recursive:true});await cp(join(source,'docs','hire-form.hwp'),join(output,'docs','hire-form.hwp'));
if (base) {
  const sitemapEntries = languages.flatMap(lang => pages.filter(slug=>slug!=='admin'&&slug!=='fees'&&!retiredServices[slug]).map(slug => ({
    location: canonical(lang, slug),
    modified: modifiedDate(slug, lang),
    translations: alternates(slug),
  })));
  for (const show of stage.shows) {
    sitemapEntries.push({ location: absolute(showFile(show.id)), translations: [] });
  }
  const xml = sitemapEntries.map(({ location, modified, translations }) => {
    const lastmod = modified ? `<lastmod>${escape(modified)}</lastmod>` : '';
    const links = translations.map(link =>
      `<xhtml:link rel="alternate" hreflang="${link.lang}" href="${escape(link.url)}"/>`).join('');
    return `  <url><loc>${escape(location)}</loc>${lastmod}${links}</url>`;
  });
  await writeFile(join(output,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + xml.join('\n') + '\n</urlset>\n');
  await writeFile(join(output, 'sitemap.txt'), sitemapEntries.map(entry => entry.location).join('\n') + '\n');
  // IndexNow key (scripts/indexnow.mjs) and the Google Search Console file of the site owner's account.
  await writeFile(join(output,'a903ee91c43c4a79a7c035fff02e0786.txt'),'a903ee91c43c4a79a7c035fff02e0786');
  await writeFile(join(output,'googled043580853a1c793.html'),'google-site-verification: googled043580853a1c793.html');
  await writeFile(join(output,'rss.xml'),newsFeed());
  await writeFile(join(output,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${new URL('sitemap.xml',base).href}\n`);
  await writeFile(join(output,'llms.txt'),answerSheet(base));
} else {
  await rm(join(output,'sitemap.xml'),{force:true});
  await rm(join(output,'sitemap.txt'),{force:true});
  await writeFile(join(output,'robots.txt'),'User-agent: *\nDisallow: /\n');
}
console.log(`${entries.length} pages · ${base ? base.href : 'local preview'} · ${output}`);
