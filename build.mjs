import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { arts, connection, email, hall, map, media, official, org, pages, sections, services } from './src/catalog.mjs';
import { browserAssetNames, context, description, documentShell, escape, heading } from './src/layout.mjs';
import { home } from './src/home.mjs';
import { programme, tradition, visit } from './src/pages.mjs';
import { editorialPage } from './src/editorial.mjs';
import { audiences, learning, artQuestions } from './src/learning.mjs';

import { venueCalendar } from './scripts/venue-calendar.mjs';
import { enquiries } from './src/enquiry.mjs';
import { portal } from './src/portal.mjs';
import { fees, selection } from './src/pricing.mjs';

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

function programmeOffers(c, page, seller) {
  const types = [
    ['admission', c.t('1인 관람·체험', 'Per participant')],
    ['invitation', c.t('단체·초청 1회', 'Per engagement')],
  ];
  return selection(c.slug).flatMap(row => types
    .filter(([field]) => Number.isInteger(row[field]))
    .map(([field, label]) => ({
      '@type': 'Offer',
      name: c.v(row.name) + ' · ' + label,
      description: c.v(row.note),
      price: row[field],
      priceCurrency: 'KRW',
      url: page + '#fees',
      seller,
    })));
}

function publicMeta(c) {
  if (!base) return '<meta name="robots" content="noindex, nofollow">';
  if (c.slug === 'admin') return '<meta name="robots" content="noindex, nofollow, noarchive">';
  const site = base.href;
  const page = canonical(c.lang, c.slug);
  const id = (key) => ({'@id': site + '#' + key});
  const selectedImage = learning[c.slug]?.hero ?? services[c.slug]?.photo ?? (c.slug === 'visit' ? 'hall' : 'fan-close');
  const graph = [
    { '@type':'PerformingGroup', ...id('association'), name:org[0], alternateName:org[1], url:official, sameAs:[connection.youtube],
      telephone:'+82-51-555-0092', email, location:id('arts-center') },
    { '@type':'Place', ...id('arts-center'), name:hall[0], alternateName:hall[1], hasMap: map,
      address:{'@type':'PostalAddress', streetAddress:'우장춘로 195-46', addressLocality:'동래구', addressRegion:'부산광역시', addressCountry:'KR'} },
    { '@type':'WebSite', ...id('website'), url:site, name:c.v(org), inLanguage:languages, publisher:id('association') },
    { '@type':'WebPage', '@id':page + '#webpage', url:page, name:heading(c), description:description(c),
      inLanguage:c.lang, isPartOf:id('website'), publisher:id('association'),
      ...(c.slug === 'visit' ? { about:id('arts-center') } : {}),
      ...(arts[c.slug] ? { mainEntity:{'@id':page+'#tradition'} } : {}),
      ...(c.slug === 'index' ? {} : { breadcrumb:{'@id':page + '#breadcrumb'} }) },
  ];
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
      image:new URL('media/'+selectedImage+'.jpg',base).href,offers:programmeOffers(c,page,id('association')),
      subjectOf:{'@type':'CreativeWork',name:c.v(item.name),url:'https://www.youtube.com/watch?v='+item.video}
    });
  }
  if (service) graph.push({'@type':'Service','@id':page+'#programme',name:c.v(service.title),description:c.data.services[c.slug].lead,provider:id('association'),areaServed:'Busan',url:page,mainEntityOfPage:page,offers:programmeOffers(c,page,id('association'))});
  const faqs=item?[...artQuestions(c),...c.data.heritage[c.slug].facts]:service?c.data.services[c.slug].facts:[];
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
  }
  const json = JSON.stringify({'@context':'https://schema.org', '@graph':graph}).replace(/</g, '\\u003c');
  return [
    `<link rel="canonical" href="${escape(page)}">`,
    ...alternates(c.slug).map(({lang,url}) => `<link rel="alternate" hreflang="${lang}" href="${escape(url)}">`),
    `<meta property="og:url" content="${escape(page)}">`,
    `<meta property="og:image" content="${escape(new URL(`media/${selectedImage}.jpg`,base).href)}">`,
    `<meta property="og:image:alt" content="${escape(c.v(media[selectedImage].alt))}">`,
    `<script type="application/ld+json">${json}</script>`,
  ].join('\n');
}

function render(c) {
  if (c.slug === 'index') return home(c);
  if (arts[c.slug]) return tradition(c);
  if (services[c.slug]) return programme(c);
  if (sections[c.slug]) return portal(c,venueDates);
  if (c.slug === 'visit') return visit(c);
  if (c.slug === 'inquire') return enquiries(c,venueDates);
  throw new Error('Unmapped page: ' + c.slug);
}

// A deployment can refresh the search-readable price snapshot from the public fee feed.
if (process.env.SYNC_FEES === '1') {
  const resp=await fetch(connection.publicApi,{signal:AbortSignal.timeout(30000)});
  if (!resp.ok) throw Error('Cannot read public prices: '+resp.status);
  const data=await resp.json();
  if(data.service!=='busan-folk-arts'||!data.ok||!Array.isArray(data.prices))throw Error('Unexpected public price response');
  const byKey=new Map(data.prices.map(row=>[row.key,row]));
  for(const item of fees) {
    const live=byKey.get(item.key);
    if(!live)throw Error('Missing public price '+item.key);
    for(const key of ['admission','invitation']) {
      if(live[key]!==''&&!/^\d{1,10}$/.test(live[key]))throw Error('Invalid fee '+item.key);
      if(live[key]!==''||item[key]!==null)item[key]=live[key]===''?'':Number(live[key]);
    }
    item.note=[live.note,live.noteEn||live.note];
  }
}
let venueDates = JSON.parse(await readFile(join(root,'src/content/venue-calendar.json'),'utf8'));
if (process.env.SYNC_VENUE === '1') {
  try { venueDates = await venueCalendar(); }
  catch (error) { console.warn('Venue schedule could not be refreshed. Keeping the dated snapshot.',error.message); }
}
// Render and validate shared content before touching the output.
const entries = languages.flatMap(lang => pages.map(slug => {
  const c = context(lang,slug);
  const editorial = editorialPage(c);
  return [fileName(lang,slug), documentShell(c,editorial ?? render(c),publicMeta(c),editorial !== null)];
}));
const source = join(root,'src');
await mkdir(join(output,'en'),{recursive:true});
await writeFile(join(output,'venue-calendar.json'),JSON.stringify(venueDates)+'\n');
await cp(join(source,'media'),join(output,'media'),{recursive:true});
await Promise.all(browserAssetNames.map(name => cp(join(source,name),join(output,name))));
await Promise.all(entries.map(([file,html]) => writeFile(join(output,file),html)));
if (base) {
  const xml = languages.flatMap(lang => pages.filter(slug=>slug!=='admin').map(slug =>
    `  <url><loc>${escape(canonical(lang,slug))}</loc>${alternates(slug).map(a => `<xhtml:link rel="alternate" hreflang="${a.lang}" href="${escape(a.url)}"/>`).join('')}</url>`));
  await writeFile(join(output,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + xml.join('\n') + '\n</urlset>\n');
  await writeFile(join(output,'a903ee91c43c4a79a7c035fff02e0786.txt'),'a903ee91c43c4a79a7c035fff02e0786');
  await writeFile(join(output,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${new URL('sitemap.xml',base).href}\n`);
} else {
  await rm(join(output,'sitemap.xml'),{force:true});
  await writeFile(join(output,'robots.txt'),'User-agent: *\nDisallow: /\n');
}
console.log(`${entries.length} pages · ${base ? base.href : 'local preview'} · ${output}`);
