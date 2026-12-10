// The home page is the enquiry desk: it answers who, what, which format and when before anyone writes.
// Every fact here is taken from the catalog, the programme list or the association's own records. No prices are shown.
import { address, arts, cases, connection, email, hall, history, inquiry, level, map, org, phone, services, tel } from './catalog.mjs';
import { escape, photo } from './layout.mjs';
import { targets } from './offer.mjs';
import { eventsBlock } from './events.mjs';
import { learning } from './learning.mjs';
import { officialLead } from './news.mjs';

// Five colours taken from the association's own five-bar emblem.
// The same five colours as the tradition pages, the fee board and the traditions index.
export const tone = { yaryu:'#852b52', hakchum:'#126469', jisinbalgi:'#234cad', gomu:'#59347f', hallyangchum:'#166451' };
// On dark grounds the charcoal bar reads as the white robe of the crane dance.
const toneDark = { ...tone, yaryu:'#ef86ad', hakchum:'#5cc8c6', jisinbalgi:'#86a6f5', gomu:'#b796ec', hallyangchum:'#5cc99c' };
const bars = (set) => Object.values(set).map(x => `<i style="--tone:${x}"></i>`).join('');
// The association's order. Yaryu, Jisinbalgi and Gomu use photographs from the 2026 festival; the crane and fan dances keep 2022.
const heroOrder = [
  ['yaryu','mask-2026'], ['hakchum','crane'], ['jisinbalgi','village-2026'], ['gomu','drum-2026'], ['hallyangchum','fan-close'],
];
const purposePhoto = { schools:'mask-play', groups:'fan', experiences:'crane-line', festivals:'village-drums', international:'mask-yard' };
const purposeLine = {
  schools:['강당 공연부터 예술관 현장체험까지','From the school hall to a field trip'],
  experiences:['공연 관람과 의상·장단·탈 체험','Performances with costumes, rhythm and masks'],
  festivals:['지역축제·개폐막·기념행사·문화행사','Festivals, openings, ceremonies and cultural events'],
  international:['해외 무대와 방문단 관람','Touring abroad and delegation visits'],
  groups:['기업 환영 무대와 단체 관람','Welcome sets and group visits'],
};
// Simple line pictograms; each is drawn on a 24px grid.
const icons = {
  schools:'<path d="M3 9.5 12 5l9 4.5-9 4.5z"/><path d="M7 11.6V16c1.4 1.3 3 2 5 2s3.6-.7 5-2v-4.4"/><path d="M21 9.5V15"/>',
  experiences:'<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  festivals:'<path d="M5 21V4"/><path d="M5 4.5h12l-2.6 4 2.6 4H5"/>',
  international:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.2-3.6-8.5S9.6 5.9 12 3.5z"/>',
  groups:'<circle cx="8.5" cy="9" r="2.6"/><circle cx="16" cy="9.5" r="2.2"/><path d="M3.8 19c.6-3 2.4-4.6 4.7-4.6s4.1 1.6 4.7 4.6M14 14.6c2.6-.4 4.6 1 5.2 4.4"/>',
};
const icon = (key) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icons[key]}</svg>`;
const ext = '<span class="lp-ext" aria-hidden="true">↗</span>';

function hero(c) {
  const {t,v} = c;
  const slides = heroOrder.map(([art,image],i) => {
    const picture = photo(c,image,{sizes:'100vw',high:i===0,decorative:true});
    return `<div class="lp-slide${i?'':' is-on'}" data-slide="${i}" data-art="${art}">${i ? `<template>${picture}</template>` : picture}</div>`;
  }).join('');
  const panels = heroOrder.map(([art]) => ({
    name:v(arts[art].name), intro:v(arts[art].line), href:art+'.html', label:t('공연 상세 보기','Performance details')
  }));
  panels.push({name:t('동래의 다섯 마당','The five arts of Dongnae'), intro:t('탈놀이와 춤, 풍물로 만나는 부산의 전통공연.','Meet Busan’s living traditions through masks, dance and percussion.'),
    href:'traditions.html', label:t('다섯 공연 둘러보기','Explore the five traditions')});
  const panelAttrs=i=>'data-hero-panel="'+(i===heroOrder.length?'news':i)+'"'+(i?' hidden':'');
  const words=field=>panels.map((panel,i)=>`<span ${panelAttrs(i)}>${escape(panel[field])}</span>`).join('');
  const picks = heroOrder.map(([art],i) => {
    const name = v(arts[art].name), pre = c.t('동래','Dongnae ');
    const rest = name.startsWith(pre) ? name.slice(pre.length) : name;
    return `<div class="lp-pick" style="--tone:${toneDark[art]}">
      <button type="button" class="lp-mark" data-go="${i}" aria-pressed="${i===0}"><span class="lp-mark-bar" aria-hidden="true"><i></i></span>
        <span class="lp-mark-name">${name.startsWith(pre) ? `<span class="lp-mark-pre">${escape(pre)}</span>` : ''}${escape(rest)}</span>
        <span class="lp-mark-kind">${escape(v(arts[art].kind))} · ${escape(v(level(art)))}</span></button>

    </div>`;
  }).join('');
  return `<section class="lp-hero" aria-labelledby="lp-title" data-hero>
    <div class="lp-slides">${slides}</div><div class="lp-hero-shade" aria-hidden="true"></div>
    <div class="lp-wrap lp-hero-news" data-hero-news data-official="${escape(JSON.stringify(officialLead()))}" hidden></div>
    <div class="lp-wrap lp-hero-grid">
      <div class="lp-hero-copy">
        <p class="lp-kicker" data-enter="1"><span class="lp-bars" aria-hidden="true">${bars(toneDark)}</span>${escape(v(org))} · ${t('부산 동래','Dongnae, Busan')}</p>
        <h1 id="lp-title" data-enter="2">${words('name')}</h1>
        <p class="lp-lead" data-enter="3">${words('intro')}</p>
        <div class="lp-actions" data-enter="4">
          ${panels.map((panel,i)=>`<a class="lp-btn lp-btn-red" ${panelAttrs(i)} href="${panel.href}">${escape(panel.label)}<span aria-hidden="true">→</span></a>`).join('')}
          <a class="lp-btn lp-btn-ghost" href="inquire.html#basket">${t('공연·교육·체험 문의','Book a performance or class')}</a>
        </div>
        <div class="lp-hero-links"><a class="lp-visit-link" href="#finder">${t('행사별 추천 구성','Formats by event')}</a><a class="lp-visit-link" href="theater.html">${t('송유당 공연·예매','Songyudang tickets')}</a></div>
      </div>
    </div>
    <div class="lp-wrap lp-picks" role="group" aria-label="${t('대표 공연 고르기','Choose a featured tradition')}" data-enter="5">${picks}</div>
    <div class="lp-wrap lp-hero-foot"><p class="lp-credit">${t('사진: 동래민속예술축제(2026.09·2022.05) · 부산민속예술보존협회','Photographs: Dongnae Folk Arts Festival, September 2026 and May 2022 · Busan Folklore Conservation Association')}</p>
      <button type="button" class="lp-pause" data-pause aria-pressed="false"><span class="lp-pause-icon" aria-hidden="true"></span><span data-pause-label>${t('움직임 멈춤','Pause motion')}</span></button></div>
  </section>`;
}

function ticker(c) {
  const rows = Object.values(cases).sort((a,b) => b[0].localeCompare(a[0]))
    .map(([date,title]) => `<span><b>${date}</b>${escape(c.v(title))}</span>`).join('');
  return `<div class="lp-ticker" aria-hidden="true"><div class="lp-ticker-track">${rows}${rows}</div></div>`;
}

function head(c, id, kicker, title, lead = '') {
  return `<div class="lp-head"><p class="lp-eyebrow">${kicker}</p><h2 id="${id}-title">${title}</h2>${lead ? `<p class="lp-sub">${lead}</p>` : ''}</div>`;
}

// The last day of a record's date: "2026.09.19–20", "2026.10.31–11.01", "2025.07.11" or a bare year.
function endOf(date) {
  const [y, m = '12', d = '31'] = date.split('–')[0].split('.');
  const tail = (date.split('–')[1] || '').split('.');
  const month = tail.length === 2 ? tail[0] : m, day = tail.length === 2 ? tail[1] : tail[0] || d;
  return new Date(`${y}-${month.padStart(2,'0')}-${day.padStart(2,'0')}T23:59:59+09:00`);
}
const builtAt = new Date();
// A one-line rolling banner of the programme's stage records from the last twelve months, newest first.
// If a programme has none that recent, its two latest records are shown under a plain "recent" label.
function rolling(c, key) {
  const {t,v} = c;
  const all = services[key].cases.map(k => cases[k]).sort((a,b) => endOf(b[0]) - endOf(a[0]));
  const year = all.filter(([date]) => builtAt - endOf(date) <= 365 * 864e5);
  const items = year.length ? year : all.slice(0,2);
  const label = year.length ? t('최근 1년 기록','Past 12 months') : t('최근 기록','Recent');
  return `<div class="lp-roll" data-roll><span class="lp-roll-label">${label}</span><div class="lp-roll-window"><ul class="lp-roll-list">${items.map(([date,title,url]) =>
    `<li><a href="${escape(url || 'about.html#record')}"><time>${date}</time> ${escape(v(title))}</a></li>`).join('')}</ul></div></div>`;
}

// Photographs the association sent from its 2026 stages, newest first.
function stages(c) {
  const {t,v} = c;
  const list = Object.values(cases).filter(row => row[3]).sort((a,b) => endOf(b[0]) - endOf(a[0]));
  const card = ([date,title,url,image]) => {
    const inner = `<figure class="lp-stage-photo">${photo(c,image,{sizes:'(max-width: 700px) 46vw, (max-width: 1100px) 31vw, 360px'})}</figure><span class="lp-stage-body"><time>${date}</time><b>${escape(v(title))}</b></span>`;
    return url ? `<a class="lp-stage" href="${escape(url)}">${inner}</a>` : `<article class="lp-stage">${inner}</article>`;
  };
  return `<section class="lp-sec lp-stages" id="stages" aria-labelledby="stages-title"><div class="lp-wrap">
    ${head(c,'stages',t('무대기록','On stage'),t('올해 다녀온 무대','Where we performed this year'),t('축제와 학술대회, 박람회와 공원까지. 협회가 보내온 현장 사진입니다.','Festivals, a conference, a heritage fair and a city park, in the association’s own photographs.'))}
    <div class="lp-stage-grid" data-reveal>${list.map(card).join('')}</div>
    <a class="lp-arts-more lp-stages-more" href="about.html#record">${t('전체 공연 기록 보기','See the full stage record')} →</a></div></section>`;
}

function finder(c) {
  const {t,v} = c;
  const keys = Object.keys(services);
  const tabs = keys.map((key,i) => `<button type="button" role="tab" id="tab-${key}" aria-controls="panel-${key}" aria-selected="${i===0}" tabindex="${i?-1:0}" class="lp-tab">${icon(key)}<span>${escape(v(services[key].name))}</span></button>`).join('');
  const panels = keys.map((key,i) => {
    const item = services[key], ask = `inquire.html?target=${key}#basket`;
    const list = `<ul class="lp-offers" aria-label="${escape(v(item.title))} · ${t('진행 형태','Formats')}">${targets[key].formats.map(([fk,name,line]) => `<li><a href="${ask}">${escape(v(name))}<span aria-hidden="true">→</span></a><small>${escape(v(line))}</small></li>`).join('')}</ul>`;
    return `<div class="lp-panel" role="tabpanel" id="panel-${key}" aria-labelledby="tab-${key}"${i?' hidden':''}>
      <figure class="lp-panel-photo">${photo(c,purposePhoto[key],{sizes:'(max-width: 860px) 92vw, 46vw'})}
        <div class="lp-chips">${item.related.map(a => `<a href="${a}.html" style="--tone:${tone[a]}">${escape(v(arts[a].name))}</a>`).join('')}</div></figure>
      <div class="lp-panel-body">
        <h3>${escape(v(item.title))}</h3><p class="lp-panel-line">${escape(v(purposeLine[key]))}</p>
        ${list}
        <a class="lp-more" href="programs.html">${t('공연·체험·교육 프로그램 보기','See performances, activities and classes')} →</a>
        ${rolling(c,key)}
        <div class="lp-panel-actions"><a class="lp-btn lp-btn-red" href="${ask}">${t('이 대상으로 문의','Enquire for this audience')}<span aria-hidden="true">→</span></a><a class="lp-btn lp-btn-line" href="${key}.html">${t('자세히 보기','Details')}</a></div>
      </div></div>`;
  }).join('');
  return `<section class="lp-sec lp-finder" id="finder" aria-labelledby="finder-title"><div class="lp-wrap">
    ${head(c,'finder',t('행사별 추천 구성','Find your format'),t('어떤 자리를 준비하시나요?','Who is it for?'),t('대상을 고르면 진행 형태와 최근 무대 기록이 바로 나옵니다.','Choose an audience to see its formats and recent stages.'))}
    <div class="lp-tabs" role="tablist" aria-label="${t('행사 유형','Event type')}">${tabs}</div>
    <div class="lp-panels">${panels}</div></div></section>`;
}

function traditions(c) {
  const {t,v} = c;
  const items = Object.entries(arts).map(([slug,item],i) => {
    return `<a class="lp-art" href="${slug}.html" style="--tone:${tone[slug]}">
      ${photo(c,item.photos[0],{sizes:'(max-width: 860px) 80vw, 44vw',decorative:true})}
      <span class="lp-art-shade" aria-hidden="true"></span><span class="lp-art-vert" aria-hidden="true">${escape(v(item.name))}</span>
      <span class="lp-art-num" aria-hidden="true">0${i+1}</span>
      <span class="lp-art-body">
        <span class="lp-art-grade">${escape(v(level(slug)))}</span>
        <span class="lp-art-name">${escape(v(item.name))}</span>
        <span class="lp-art-kind">${escape(v(item.kind))}</span>
        <span class="lp-art-line">${escape(v(item.line))}</span>
        <span class="lp-art-go">${t('공연 상세','Performance details')} →</span>
      </span></a>`;
  }).join('');
  return `<section class="lp-sec lp-traditions" id="traditions" aria-labelledby="traditions-title"><div class="lp-wrap">
    ${head(c,'traditions',t('국가·부산광역시 무형유산','National & Busan intangible heritage'),t('동래 다섯 마당','Five traditions of Dongnae'),t('탈놀이·학춤·풍물·북춤·부채춤. 협회가 전승하는 다섯 종목입니다.','Mask theatre, crane dance, village ritual, drum dance and fan dance, all kept by the association.'))}
    <div class="lp-arts">${items}</div>
    <a class="lp-arts-more" href="traditions.html#compare">${t('다섯 종목 특징 한눈에 보기','The five traditions at a glance')} →</a></div></section>`;
}

// Shown on the traditions page; the home page links there instead of repeating it.
export function compare(c) {
  const {t,v} = c;
  const rows = Object.entries(arts).map(([slug,item]) => `<tr style="--tone:${tone[slug]}">
      <th scope="row"><a href="${slug}.html"><i class="lp-dot" aria-hidden="true"></i>${escape(v(item.name))}</a><small>${escape(v(item.kind))} · ${escape(v(level(slug)))}</small></th>
      <td data-label="${t('특징','What it is')}">${escape(v(item.line))} <span class="lp-feature-more">${escape(v(learning[slug].meaning))}</span>
        <a class="lp-row-add" href="inquire.html?items=show.${slug}#basket">${t('문의에 담기','Add to enquiry')} <span aria-hidden="true">+</span></a></td></tr>`).join('');
  return `<section class="lp-sec lp-compare" id="compare" aria-labelledby="compare-title"><div class="lp-wrap">
    ${head(c,'compare',t('다섯 마당 한눈에','At a glance'),t('종목별 특징','What makes each one'))}
    <div class="lp-table-wrap" data-reveal><table class="lp-table lp-table-feature"><caption class="lp-sr">${t('동래 다섯 종목의 특징','What makes each of the five Dongnae traditions')}</caption>
      <thead><tr><th scope="col">${t('종목','Tradition')}</th><th scope="col">${t('특징','What it is')}</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
    <div class="lp-terms"><p>${t('다섯 종목 모두 학교·기업·관광·축제·해외 행사에 초청할 수 있습니다. 시간과 인원은 사무국과 협의하여 진행 가능합니다.','All five traditions can be booked for schools, companies, tour groups, festivals and events abroad. Time and group size are agreed with the office.')}</p><a href="programs.html">${t('공연·교육·체험 프로그램','Performances, classes and activities')} →</a></div>
  </div></section>`;
}

function process(c) {
  const {t} = c;
  const steps = [
    [t('날짜 확인','Pick a date'),t('달력에서 가능·협의·마감을 확인','See open, tentative and closed days')],
    [t('문의 접수','Send details'),t('종목·장소·인원을 보내면 접수번호 발급','Get a reference number on submission')],
    [t('편성·견적','Line-up & quote'),t('사무국이 편성·동선·비용을 확인해 회신','The office confirms the format and costs')],
    [t('확정·공연','Confirm & perform'),t('일정 확정 후 약속한 날 공연','Booked, then performed on the day')],
  ];
  const checklist = [t('희망 날짜와 시간','Preferred date and time'),t('장소 (실내·야외·강당)','Venue: indoor, outdoor or hall'),t('예상 관객 수','Expected audience size'),t('행사 목적과 희망 종목','Purpose and preferred tradition'),t('기관·단체명과 회신 이메일','Organisation and reply email')];
  return `<section class="lp-sec lp-process" id="process" aria-labelledby="process-title"><div class="lp-wrap">
    ${head(c,'process',t('초청 절차','How booking works'),t('문의부터 공연까지 4단계','Four steps from enquiry to stage'))}
    <div class="lp-steps-wrap" data-reveal><svg class="lp-steps-line" viewBox="0 0 1000 4" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="2" x2="1000" y2="2" pathLength="1"/></svg><ol class="lp-steps">
      ${steps.map(([title,body],i) => `<li style="--i:${i}"><span class="lp-step-n" aria-hidden="true">${i+1}</span><h3>${title}</h3><p>${body}</p></li>`).join('')}</ol></div>
    <div class="lp-process-foot">
      <div class="lp-check"><h3>${t('문의할 때 알려주세요','Include in your enquiry')}</h3><ul>${checklist.map(x => `<li>${x}</li>`).join('')}</ul></div>
      <div class="lp-process-cta"><p>${t('문의만으로 날짜가 예약되지는 않습니다. 사무국 회신 후 확정됩니다.','An enquiry does not reserve a date. Bookings are confirmed by the office.')}</p>
        <a class="lp-btn lp-btn-red" href="inquire.html#basket">${t('공연·교육·체험 문의','Send an enquiry')}<span aria-hidden="true">→</span></a>
        <a class="lp-call" href="${tel}"><span>${t('전화 문의','Call the office')}</span><b>${c.lang==='en'?'+82 51 555 0092':phone}</b></a></div>
    </div></div></section>`;
}

// The 2026 festival film leads; the five official films from the association's YouTube channel follow, each opening in place.
function films(c) {
  const {t,v} = c;
  const official = Object.entries(arts).map(([key,art]) => {
    const title = v(art.name)+' · '+t('공식 영상','official film');
    return `<figure class="lp-film lp-film-official"><div class="film-stage" data-film-stage>${photo(c,art.photos[1],{sizes:'(max-width: 860px) 46vw, 18vw',decorative:true})}
      <button class="film-start" type="button" hidden data-video="${art.video}" data-title="${escape(title)}" aria-label="${escape(title+' · '+t('재생','Play'))}"><span aria-hidden="true">▶</span></button></div>
      <figcaption><b>${escape(v(art.name))}</b><a href="https://youtu.be/${art.video}">YouTube ↗</a></figcaption></figure>`;
  }).join('');
  return `<section class="lp-sec lp-films" id="films" aria-labelledby="films-title"><div class="lp-wrap">
    ${head(c,'films',t('영상','Films'),t('영상으로 보는 동래 다섯 마당','Dongnae’s five traditions on film'))}
    <figure class="lp-film lp-film-main lp-film-lead"><button type="button" class="lp-play" data-film="festival-2026" data-title="${escape(t('2026 동래민속예술축제','Dongnae Folk Arts Festival 2026'))}" data-captions="none" aria-label="${escape(t('2026 동래민속예술축제 재생','Play the Dongnae Folk Arts Festival 2026'))}">
      <img src="${c.asset('media/films/festival-2026-poster.jpg')}" alt="" loading="lazy" decoding="async" width="1280" height="720"><span class="lp-play-icon" aria-hidden="true"></span></button>
      <figcaption><b>${t('2026 동래민속예술축제','Dongnae Folk Arts Festival 2026')}</b><span>2026.09.19–20</span></figcaption></figure>
    <div class="lp-official-head"><h3>${t('협회 공식 영상','Official films')}</h3><a href="${escape(connection.youtube)}">${t('협회 YouTube 채널','Association YouTube channel')}<span aria-hidden="true">↗</span></a></div>
    <div class="lp-official-grid">${official}</div>
    <a class="lp-arts-more" href="films.html">${t('홍보관에서 영상·사진 더 보기','More films and photos in the media room')} →</a>
  </div></section>`;
}

// The full stage record lives on the about page; the home page keeps the moving ticker.
export function trackRecord(c) {
  const {t,v} = c;
  const purposeOf = Object.fromEntries(Object.entries(services).flatMap(([k,s]) => s.cases.map(x => [x,k])));
  const list = Object.entries(cases).sort((a,b) => b[1][0].localeCompare(a[1][0]));
  return `<section class="lp-sec lp-record lp-record-solo" id="record" aria-labelledby="record-title"><div class="lp-wrap">
    ${head(c,'record',t('공연 기록','Track record'),t('<span class="lp-nw">학교·기업·축제·해외</span> 무대 기록','Schools, companies, festivals and abroad'))}
    <ol class="lp-timeline" data-reveal>${list.map(([key,[date,title,url]],i) => `<li style="--i:${i}"><time>${date}</time>${url ? `<a href="${escape(url)}">${escape(v(title))}${ext}</a>` : `<span class="lp-record-title">${escape(v(title))}</span>`}<span class="lp-tag">${escape(v(services[purposeOf[key]].name))}</span></li>`).join('')}</ol>
  </div></section>`;
}

// The association asked for performance information only here, the same as the performance calendar.
function notices(c, venueDates) {
  const {t} = c;
  return `<section class="lp-sec lp-record" id="notices" aria-labelledby="notices-title"><div class="lp-wrap">
    ${head(c,'notices',t('공연·행사 일정','Performance calendar'),t('다가오는 공연과 행사','Coming up'))}
    <div class="lp-record-grid">
      <div class="lp-news">${eventsBlock(c,venueDates,true)}<a class="lp-news-all" href="news.html">${t('공연·행사 일정 전체 보기','See the full calendar')} →</a></div>
      <div class="lp-record-side">
        <a class="lp-record-link" href="about.html#record"><b>${t(`공연 기록 ${Object.keys(cases).length}건`,`${Object.keys(cases).length} recorded engagements`)}</b><span>${t('학교·축제·기업·해외 무대를 날짜순으로 봅니다','Schools, festivals, companies and abroad, by date')}</span><span class="lp-record-go" aria-hidden="true">→</span></a>
        <a class="lp-anniv" href="${escape(history + '&sca=2025')}"><b>${t('창립 60주년','60th anniversary')}${ext}</b><span>${t('2025.09.27 다섯 종목이 한 마당에','27 Sep 2025 · all five traditions together')}</span></a>
      </div>
    </div></div></section>`;
}

export function homeQuestions(c) {
  const {t} = c;
  return [
    [t('부산 동래에서는 어떤 전통공연을 볼 수 있나요?','Which traditional performances come from Dongnae, Busan?'),
      t('국가무형유산 동래야류와 부산시 무형유산인 동래학춤·동래지신밟기·동래고무·동래한량춤, 다섯 종목입니다. 탈놀이와 전통춤, 풍물이 어우러진 부산의 전통연희·민속공연으로, 부산민속예술보존협회가 전승하며 회차마다 출연 종목과 장소가 다릅니다.','Five: Dongnae Yaryu (national intangible heritage) and four Busan intangible heritage traditions, Dongnae Hakchum, Jisinbalgi, Gomu and Hallyangchum: Korean mask theatre, folk dance and percussion. The Busan Folk Arts Preservation Association (Busan Folklore Conservation Association) keeps them; each event has its own line-up.')],
    [t('공연 초청 비용은 어떻게 정해지나요?','How are booking costs worked out?'),
      t('담은 공연·체험·교육과 장소, 이동 거리, 무대·장비 조건에 따라 달라집니다. 문의에 골라 담아 보내 주시면 사무국이 행사에 맞는 구성과 비용을 회신으로 안내합니다. 시간과 인원은 사무국과 협의하여 진행 가능합니다.','They depend on the programmes you choose, the venue and distance, and the stage and equipment. Send your selection and the office will reply with a programme and costs. Time and group size are agreed with the office.')],
    [t('학교로 전통공연을 초청하려면 무엇을 준비하나요?','What does a school need to book a performance?'),
      t('강당·교실 등 장소, 학년과 희망 교시를 알려 주세요. 학교로 찾아가는 공연과 예술관 단체 방문 가운데 고를 수 있고, 공연에 체험·교육을 함께 담을 수 있습니다. 시간과 인원은 사무국과 협의하여 진행 가능합니다. 학생 개인정보는 받지 않습니다.','Tell us the space, year groups and preferred period. Choose a performance at your school or a group visit to the centre, and add activities or classes. Time and group size are agreed with the office. We do not collect student details.')],
    [t('외국인이나 여행 단체도 체험할 수 있나요?','Can overseas visitors or tour groups take part?'),
      t('네. 전통악기와 장단, 동래학춤·동래고무 의상체험, 동래야류 탈 써보기 등 체험 8가지를 운영합니다. 시간과 인원은 사무국과 협의하여 진행 가능합니다. 통역은 별도이며 희망 언어와 일정을 함께 확인합니다.','Yes. There are eight activities, including traditional instruments and rhythm, crane- and drum-dance costumes and trying on a Dongnae Yaryu mask. Time and group size are agreed with the office. Interpreting is arranged separately; we confirm the language and date with you.')],
    [t('축제 개막식이나 길놀이도 가능한가요?','Do you perform festival openings and processions?'),
      t('네. 지역축제 초청공연, 개·폐막 공연, 기념행사와 문화행사 무대에 맞춰 종목과 구성을 정합니다. 시간과 인원은 사무국과 협의하여 진행 가능합니다. 동선·교통 통제와 무대·음향은 주최 측이 준비합니다.','Yes. We shape the traditions and programme for local festivals, openings and closings, ceremonies and cultural events. Time and group size are agreed with the office. The host manages the route, traffic, stage and sound.')],
    [t('문의하면 바로 예약되나요?','Does an enquiry reserve the date?'),
      t(`아니요. 달력에서 날짜를 골라 문의하면 접수번호가 나오고, 사무국이 편성과 비용을 확인해 회신한 뒤 확정합니다. 전화 ${phone}로도 문의할 수 있습니다.`,
        'No. Choose a date on the calendar and send your enquiry to receive a reference number. The office then confirms the format and costs. You can also call +82 51 555 0092.')],
    [t('부산민속예술관은 어디에 있나요?','Where is the Busan Folk Arts Center?'),
      t('부산 동래구 우장춘로 195-46, 금강공원 안에 있습니다. 1호선 온천장역 7번 출구에서 동래구 1-1 마을버스를 타고 온천119안전센터에서 내려 걸어서 약 5분입니다. 방문객 주차장이 없어 금강공원 공영주차장을 이용합니다.',
        'At 195-46 Ujangchun-ro, Dongnae-gu, inside Geumgang Park. From Oncheonjang Station (Line 1, exit 7) take village bus Dongnae 1-1 to Oncheon 119 Safety Center and walk about five minutes. There is no visitor car park; use the Geumgang Park public car park.')],
  ];
}

function faq(c) {
  const {t} = c;
  const qa = homeQuestions(c).map(([q,a,html]) => `<details name="lp-faq"><summary><span>${escape(q)}</span><i aria-hidden="true"></i></summary><div class="lp-answer"><p>${html ?? escape(a)}</p></div></details>`).join('');
  return `<section class="lp-sec lp-faq" id="faq" aria-labelledby="faq-title"><div class="lp-wrap lp-faq-grid">
    ${head(c,'faq',t('자주 묻는 질문','Questions'),t('초청 전에 가장 많이 묻는 7가지','Seven things people ask first'),t('답이 없으면 사무국에 바로 물어보세요.','Anything else? Ask the office directly.') + ` <a href="${tel}">${c.lang==='en'?'+82 51 555 0092':phone}</a>`)}
    <div class="lp-qa">${qa}</div></div></section>`;
}

function contact(c) {
  const {t,v} = c;
  return `<section class="lp-sec lp-contact" id="contact" aria-labelledby="contact-title"><div class="lp-wrap lp-contact-grid">
    <div class="lp-cta-card">
      <span class="lp-bars lp-bars-big" aria-hidden="true">${bars(toneDark)}</span>
      <h2 id="contact-title">${t('희망 날짜만 알려주세요','Just tell us your date')}</h2>
      <p>${t('편성과 비용은 사무국이 행사에 맞춰 안내합니다.','The office will suggest a line-up and costs for your event.')}</p>
      <a class="lp-btn lp-btn-red lp-btn-big" href="inquire.html#basket">${t('공연·교육·체험 문의하기','Send an enquiry')}<span aria-hidden="true">→</span></a>
      <div class="lp-contact-lines"><a href="${tel}"><span>${t('전화','Phone')}</span><b>${c.lang==='en'?'+82 51 555 0092':phone}</b></a><a href="mailto:${email}"><span>${t('이메일','Email')}</span><b>${email}</b></a></div>
    </div>
    <div class="lp-visit">
      <figure class="lp-visit-photo">${photo(c,'hall',{sizes:'(max-width: 860px) 92vw, 40vw'})}</figure>
      <div class="lp-visit-body"><h3>${escape(v(hall))}</h3><p>${escape(v(address))}</p>
        <ol class="lp-route" aria-label="${t('대중교통 경로','Public transport route')}">
          <li><b>${t('1호선','Line 1')}</b><span>${t('온천장역 7번 출구','Oncheonjang exit 7')}</span></li>
          <li><b>1-1</b><span>${t('마을버스 · 온천119안전센터','Village bus to Oncheon 119')}</span></li>
          <li><b>5${t('분','′')}</b><span>${t('걸어서 예술관','Walk to the centre')}</span></li>
        </ol>
        <div class="lp-visit-links"><a href="visit.html">${t('오시는 길·주차','Directions & parking')} →</a><a href="routes.html">${t('주변 연계 여행','Nearby itineraries')} →</a><a href="${escape(map)}">${t('협회 공식 지도','Official map')}${ext}</a></div>
      </div></div>
  </div></section>`;
}

export function landing(c, venueDates) {
  return `<div class="lp">${hero(c)}${ticker(c)}${finder(c)}${traditions(c)}${process(c)}${films(c)}${stages(c)}${notices(c, venueDates)}${faq(c)}${contact(c)}</div>`;
}
