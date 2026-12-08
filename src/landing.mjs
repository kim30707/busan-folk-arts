// The home page is the enquiry desk: it answers who, what, which format and when before anyone writes.
// Every fact here is taken from the catalog, the programme list or the association's own records. No prices are shown.
import { address, arts, cases, connection, email, hall, history, inquiry, level, map, org, phone, services, tel } from './catalog.mjs';
import { escape, photo } from './layout.mjs';
import { formatNote, selection } from './pricing.mjs';
import { learning } from './learning.mjs';
import { boardList, officialLead } from './news.mjs';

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
const cast = { yaryu:8, hakchum:5, jisinbalgi:10, gomu:10, hallyangchum:2 };
const castNote = { hallyangchum:['춤 1·반주 1','1 dancer, 1 musician'] };
const fitFor = ['schools','festivals','venues','groups','international'];
const purposePhoto = { schools:'mask-play', experiences:'crane-line', outreach:'village-yard', festivals:'village-drums', venues:'drum', international:'mask-yard', groups:'fan' };
const purposeLine = {
  schools:['강당 공연부터 예술관 현장체험까지','From the school hall to a field trip'],
  experiences:['의상·장단·탈을 직접 해보는 40분','Forty minutes with costumes, rhythm and masks'],
  outreach:['기관·지역 행사장으로 찾아갑니다','We come to your civic or community event'],
  festivals:['개막 무대와 길놀이 퍼레이드','Opening sets and street processions'],
  venues:['극장 기획공연과 해설 복수 종목','Staged and narrated theatre programmes'],
  international:['해외 무대와 방문단 관람','Touring abroad and delegation visits'],
  groups:['기업 환영 무대와 단체 관람','Welcome sets and group visits'],
};
// Simple line pictograms; each is drawn on a 24px grid.
const icons = {
  schools:'<path d="M3 9.5 12 5l9 4.5-9 4.5z"/><path d="M7 11.6V16c1.4 1.3 3 2 5 2s3.6-.7 5-2v-4.4"/><path d="M21 9.5V15"/>',
  experiences:'<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  outreach:'<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10" r="2.3"/>',
  festivals:'<path d="M5 21V4"/><path d="M5 4.5h12l-2.6 4 2.6 4H5"/>',
  venues:'<path d="M3 4h18"/><path d="M4 4c0 6 2 9 5 10M20 4c0 6-2 9-5 10"/><path d="M3 20h18"/><path d="M8 20v-3h8v3"/>',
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
  // The five traditions sit along the bottom of the photograph: each one shows its slide, the current one links to its page.
  const picks = heroOrder.map(([art],i) => {
    const name = v(arts[art].name), pre = c.t('동래','Dongnae ');
    const rest = name.startsWith(pre) ? name.slice(pre.length) : name;
    return `<div class="lp-pick" style="--tone:${toneDark[art]}">
      <button type="button" class="lp-mark" data-go="${i}" aria-pressed="${i===0}"><span class="lp-mark-bar" aria-hidden="true"><i></i></span>
        <span class="lp-mark-name">${name.startsWith(pre) ? `<span class="lp-mark-pre">${escape(pre)}</span>` : ''}${escape(rest)}</span>
        <span class="lp-mark-kind">${escape(v(arts[art].kind))} · ${escape(v(level(art)))}</span></button>
      <a class="lp-now${i?'':' is-on'}" data-label="${i}" href="${art}.html"${i?' hidden':''}>${t('공연 상세 보기','Performance details')}<span aria-hidden="true">→</span><span class="lp-sr"> · ${escape(name)}</span></a>
    </div>`;
  }).join('');
  return `<section class="lp-hero" aria-labelledby="lp-title" data-hero>
    <div class="lp-slides">${slides}</div><div class="lp-hero-shade" aria-hidden="true"></div>
    <div class="lp-wrap lp-hero-news" data-hero-news data-official="${escape(JSON.stringify(officialLead()))}" hidden></div>
    <div class="lp-wrap lp-hero-grid">
      <div class="lp-hero-copy">
        <p class="lp-kicker" data-enter="1"><span class="lp-bars" aria-hidden="true">${bars(toneDark)}</span>${escape(v(org))} · ${t('부산 동래','Dongnae, Busan')}</p>
        <h1 id="lp-title" data-enter="2"><span class="lp-line"><span>${t('함께 보고 함께 노는','Watch, join and celebrate')}</span></span> <span class="lp-line"><span>${t('동래의 다섯 마당','the five arts of Dongnae')}</span></span></h1>
        <p class="lp-lead" data-enter="3">${t('국가무형유산 동래야류부터 학춤·지신밟기·고무·한량춤까지, 1965년부터 이어 온 부산 동래의 전통공연입니다. 부산민속예술관에 보러 오셔도 좋고, 학교·축제·기업 행사로 모셔 가셔도 좋습니다.','From Dongnae Yaryu, a national intangible heritage, to the crane dance, Jisinbalgi, Gomu and Hallyangchum, kept in Busan since 1965. See them at the Busan Folk Arts Center, or invite them to your school, festival or company event.')}</p>
        <div class="lp-actions" data-enter="4">
          <a class="lp-btn lp-btn-red" href="inquire.html#calendar">${t('빈 날짜 확인하고 문의','Check dates & enquire')}<span aria-hidden="true">→</span></a>
          <a class="lp-btn lp-btn-ghost" href="#finder">${t('행사별 추천 구성 보기','See formats by event')}</a>
        </div>
        <a class="lp-visit-link" href="visit.html" data-enter="4">${t('부산민속예술관에서 공연 보기','See a performance at the Folk Arts Center')}<span aria-hidden="true">→</span></a>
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
    ${head(c,'stages',t('2026 무대 기록','On stage in 2026'),t('올해 다녀온 무대','Where we performed this year'),t('축제와 학술대회, 박람회와 공원까지. 협회가 보내온 현장 사진입니다.','Festivals, a conference, a heritage fair and a city park, in the association’s own photographs.'))}
    <div class="lp-stage-grid" data-reveal>${list.map(card).join('')}</div>
    <a class="lp-arts-more lp-stages-more" href="about.html#record">${t('전체 공연 기록 보기','See the full stage record')} →</a></div></section>`;
}

function finder(c) {
  const {t,v} = c;
  const keys = Object.keys(services);
  const tabs = keys.map((key,i) => `<button type="button" role="tab" id="tab-${key}" aria-controls="panel-${key}" aria-selected="${i===0}" tabindex="${i?-1:0}" class="lp-tab">${icon(key)}<span>${escape(v(services[key].name))}</span></button>`).join('');
  const panels = keys.map((key,i) => {
    const item = services[key];
    const rows = selection(key);
    const shown = rows.slice(0,3);
    const list = `<ul class="lp-offers" aria-label="${escape(v(item.title))} · ${t('추천 구성','Suggested formats')}">${shown.map(row => `<li><a href="${escape(inquiry(key)+'&offer='+encodeURIComponent(row.key))}">${escape(v(row.name))}<span aria-hidden="true">→</span></a><small>${formatNote(c,row)}</small></li>`).join('')}</ul>`;
    return `<div class="lp-panel" role="tabpanel" id="panel-${key}" aria-labelledby="tab-${key}"${i?' hidden':''}>
      <figure class="lp-panel-photo">${photo(c,purposePhoto[key],{sizes:'(max-width: 860px) 92vw, 46vw'})}
        <div class="lp-chips">${item.related.map(a => `<a href="${a}.html" style="--tone:${tone[a]}">${escape(v(arts[a].name))}</a>`).join('')}</div></figure>
      <div class="lp-panel-body">
        <h3>${escape(v(item.title))}</h3><p class="lp-panel-line">${escape(v(purposeLine[key]))}</p>
        ${list}
        ${rows.length > shown.length ? `<a class="lp-more" href="${key}.html#formats">${t(`이 분야 구성 ${rows.length}가지 모두 보기`,`See all ${rows.length} formats`)} →</a>` : ''}
        ${rolling(c,key)}
        <div class="lp-panel-actions"><a class="lp-btn lp-btn-red" href="${escape(inquiry(key))}">${t('이 구성으로 문의','Enquire about this')}<span aria-hidden="true">→</span></a><a class="lp-btn lp-btn-line" href="${key}.html">${t('자세히 보기','Details')}</a></div>
      </div></div>`;
  }).join('');
  return `<section class="lp-sec lp-finder" id="finder" aria-labelledby="finder-title"><div class="lp-wrap">
    ${head(c,'finder',t('행사별 추천 구성','Find your format'),t('어떤 행사를 준비하시나요?','What are you planning?'),t('행사를 고르면 맞는 종목과 편성, 최근 무대 기록이 바로 나옵니다.','Choose a setting to see the traditions, line-ups and recent stages that suit it.'))}
    <div class="lp-tabs" role="tablist" aria-label="${t('행사 유형','Event type')}">${tabs}</div>
    <div class="lp-panels">${panels}</div></div></section>`;
}

function traditions(c) {
  const {t,v} = c;
  const items = Object.entries(arts).map(([slug,item],i) => {
    const [lo,hi] = learning[slug].minutes;
    return `<a class="lp-art" href="${slug}.html" style="--tone:${tone[slug]}">
      ${photo(c,item.photos[0],{sizes:'(max-width: 860px) 80vw, 44vw',decorative:true})}
      <span class="lp-art-shade" aria-hidden="true"></span><span class="lp-art-vert" aria-hidden="true">${escape(v(item.name))}</span>
      <span class="lp-art-num" aria-hidden="true">0${i+1}</span>
      <span class="lp-art-body">
        <span class="lp-art-grade">${escape(v(level(slug)))}</span>
        <span class="lp-art-name">${escape(v(item.name))}</span>
        <span class="lp-art-kind">${escape(v(item.kind))}</span>
        <span class="lp-art-line">${escape(v(item.line))}</span>
        <span class="lp-art-facts"><span>${lo}–${hi}${t('분',' min')}</span><span>${cast[slug]}${t('명',' artists')}</span></span>
        <span class="lp-art-go">${t('공연 상세','Performance details')} →</span>
      </span></a>`;
  }).join('');
  return `<section class="lp-sec lp-traditions" id="traditions" aria-labelledby="traditions-title"><div class="lp-wrap">
    ${head(c,'traditions',t('국가·부산광역시 무형유산','National & Busan intangible heritage'),t('동래 다섯 마당','Five traditions of Dongnae'),t('탈놀이·학춤·풍물·북춤·부채춤. 협회가 전승하는 다섯 종목입니다.','Mask theatre, crane dance, village ritual, drum dance and fan dance, all kept by the association.'))}
    <div class="lp-arts">${items}</div>
    <a class="lp-arts-more" href="traditions.html#compare">${t('다섯 종목 시간·인원 비교표','Compare time and cast for all five')} →</a></div></section>`;
}

// Shown on the traditions page; the home page links there instead of repeating it.
export function compare(c) {
  const {t,v} = c;
  const fitLabel = { schools:t('학교','Schools'), festivals:t('축제','Festivals'), venues:t('극장','Theatres'), groups:t('기업','Companies'), international:t('해외','Abroad') };
  const maxMin = 30, maxCast = 10;
  const rows = Object.entries(arts).map(([slug,item]) => {
    const [lo,hi] = learning[slug].minutes;
    const fits = new Set([...item.related, ...Object.entries(services).filter(([,s]) => s.related.includes(slug)).map(([k]) => k)]);
    return `<tr style="--tone:${tone[slug]}">
      <th scope="row"><a href="${slug}.html"><i class="lp-dot" aria-hidden="true"></i>${escape(v(item.name))}</a><small>${escape(v(item.kind))}</small></th>
      <td data-label="${t('공연 시간','Running time')}"><span class="lp-bar" style="--from:${lo/maxMin};--to:${hi/maxMin}" aria-hidden="true"><i></i></span><span>${lo}–${hi}${t('분',' min')}</span></td>
      <td data-label="${t('출연','Artists')}"><span class="lp-people" aria-hidden="true">${Array.from({length:maxCast},(_,n)=>`<i${n<cast[slug]?' class="on"':''} style="--n:${n}"></i>`).join('')}</span><span>${cast[slug]}${t('명',' artists')}${castNote[slug] ? ` <small>(${escape(v(castNote[slug]))})</small>` : ''}</span></td>
      <td data-label="${t('잘 맞는 행사','Best for')}"><span class="lp-fits">${fitFor.map(k => fits.has(k) ? `<span class="on">${fitLabel[k]}</span>` : `<span aria-hidden="true">${fitLabel[k]}</span>`).join('')}</span></td></tr>`;
  }).join('');
  return `<section class="lp-sec lp-compare" id="compare" aria-labelledby="compare-title"><div class="lp-wrap">
    ${head(c,'compare',t('종목별 초청 조건','Booking at a glance'),t('시간·인원 한눈에 비교','Time and cast side by side'))}
    <div class="lp-table-wrap" data-reveal><table class="lp-table"><caption class="lp-sr">${t('동래 다섯 종목의 공연 시간, 출연 인원과 잘 맞는 행사','Running time, cast size and best-suited events for the five Dongnae traditions')}</caption>
      <thead><tr><th scope="col">${t('종목','Tradition')}</th><th scope="col">${t('공연 시간','Running time')}</th><th scope="col">${t('출연 인원','Artists')}</th><th scope="col">${t('잘 맞는 행사','Best for')}</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
    <div class="lp-terms"><p>${t('※공연 시간 및 편성은 행사 성격과 구성에 따라 달라질 수 있습니다.','※ Running times and line-ups vary with the nature and format of each event.')}</p><a href="programs.html">${t('대상별 초청 구성','Formats by audience')} →</a></div>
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
        <a class="lp-btn lp-btn-red" href="inquire.html#calendar">${t('달력 열고 문의','Open the calendar')}<span aria-hidden="true">→</span></a>
        <a class="lp-call" href="${tel}"><span>${t('전화 문의','Call the office')}</span><b>${c.lang==='en'?'+82 51 555 0092':phone}</b></a></div>
    </div></div></section>`;
}

function films(c) {
  const {t} = c;
  const film = (key, title, seconds, cls, captions = true) => `<figure class="lp-film ${cls}"><button type="button" class="lp-play" data-film="${key}" data-title="${escape(title)}"${captions ? '' : ' data-captions="none"'} aria-label="${escape(title)} ${t('재생','play')}">
      <img src="${c.asset(`media/films/${key}-poster.jpg`)}" alt="" loading="lazy" decoding="async" width="${key==='shorts'?720:1280}" height="${key==='shorts'?1280:720}">
      <span class="lp-play-icon" aria-hidden="true"></span></button>
      <figcaption><b>${escape(title)}</b><span>${seconds}${t('초','s')}</span></figcaption></figure>`;
  return `<section class="lp-sec lp-films" id="films" aria-labelledby="films-title"><div class="lp-wrap">
    ${head(c,'films',t('영상','Films'),t('영상으로 보는 동래 다섯 마당','Dongnae’s five traditions on film'))}
    <div class="lp-film-grid">
      ${film('festival-2026',t('2026 동래민속예술축제 현장','Dongnae Folk Arts Festival 2026'),40,'lp-film-main',false)}
      ${film('shorts',t('동래의 다섯 마당 쇼츠','Five traditions · short'),24,'lp-film-tall')}
      <div class="lp-film-col">${film('highlights',t('다섯 종목의 공연 장면','Five performance scenes'),44,'lp-film-side')}
        <div class="lp-film-links"><a href="films.html">${t('영상관 전체 보기','All films')}<span aria-hidden="true">→</span></a><a href="${escape(connection.youtube)}">${t('협회 유튜브 채널 · 실황 영상','Live recordings on YouTube')}<span aria-hidden="true">↗</span></a></div></div>
    </div>
  </div></section>`;
}

// The full stage record lives on the about page; the home page keeps the moving ticker.
export function trackRecord(c) {
  const {t,v} = c;
  const purposeOf = Object.fromEntries(Object.entries(services).flatMap(([k,s]) => s.cases.map(x => [x,k])));
  const list = Object.entries(cases).sort((a,b) => b[1][0].localeCompare(a[1][0]));
  return `<section class="lp-sec lp-record lp-record-solo" id="record" aria-labelledby="record-title"><div class="lp-wrap">
    ${head(c,'record',t('공연 기록','Track record'),t('<span class="lp-nw">학교·축제·극장·해외</span> 무대 기록','Schools, festivals, theatres and abroad'))}
    <ol class="lp-timeline" data-reveal>${list.map(([key,[date,title,url]],i) => `<li style="--i:${i}"><time>${date}</time>${url ? `<a href="${escape(url)}">${escape(v(title))}${ext}</a>` : `<span class="lp-record-title">${escape(v(title))}</span>`}<span class="lp-tag">${escape(v(services[purposeOf[key]].name))}</span></li>`).join('')}</ol>
  </div></section>`;
}

function notices(c) {
  const {t} = c;
  return `<section class="lp-sec lp-record" id="notices" aria-labelledby="notices-title"><div class="lp-wrap">
    ${head(c,'notices',t('협회 소식','Notices'),t('공연·교육 소식','Performance and teaching news'))}
    <div class="lp-record-grid">
      <div class="lp-news"><div data-live-posts="compact"></div>${boardList(c,true)}<a class="lp-news-all" href="news.html">${t('소식 전체 보기','All notices')} →</a></div>
      <div class="lp-record-side">
        <a class="lp-record-link" href="about.html#record"><b>${t(`공연 기록 ${Object.keys(cases).length}건`,`${Object.keys(cases).length} recorded engagements`)}</b><span>${t('학교·축제·극장·해외 무대를 날짜순으로 봅니다','Schools, festivals, theatres and abroad, by date')}</span><span class="lp-record-go" aria-hidden="true">→</span></a>
        <a class="lp-anniv" href="${escape(history + '&sca=2025')}"><b>${t('창립 60주년','60th anniversary')}${ext}</b><span>${t('2025.09.27 다섯 종목이 한 마당에','27 Sep 2025 · all five traditions together')}</span></a>
      </div>
    </div></div></section>`;
}

export function homeQuestions(c) {
  const {t} = c;
  return [
    [t('부산 동래에서는 어떤 전통공연을 볼 수 있나요?','Which traditional performances come from Dongnae, Busan?'),
      t('국가무형유산 동래야류와 부산시 무형유산인 동래학춤·동래지신밟기·동래고무·동래한량춤, 다섯 종목입니다. 부산민속예술보존협회가 전승하며 회차마다 출연 종목과 장소가 다릅니다.','Five: Dongnae Yaryu (national intangible heritage) and four Busan intangible heritage traditions, Dongnae Hakchum, Jisinbalgi, Gomu and Hallyangchum. The Busan Folklore Conservation Association keeps them; each event has its own line-up.')],
    [t('공연 초청 비용은 어떻게 정해지나요?','How are booking costs worked out?'),
      t('종목과 출연 인원, 공연 시간, 장소와 이동 거리, 무대·장비 조건에 따라 달라집니다. 달력에서 희망 날짜를 골라 문의하시면 사무국이 행사에 맞는 편성과 비용을 회신으로 안내합니다.','They depend on the tradition, the number of artists, the running time, the venue and distance, and the stage and equipment. Choose a date on the calendar and enquire; the office replies with a line-up and costs for your event.')],
    [t('학교로 전통공연을 초청하려면 무엇을 준비하나요?','What does a school need to book a performance?'),
      t('강당·교실 등 장소, 학년과 인원, 희망 교시를 알려 주세요. 학교 방문 공연(30분), 해설 공연(40분), 예술관 단체 방문(20명 한 반) 가운데 고를 수 있습니다. 학생 개인정보는 받지 않습니다.','Tell us the space, year groups, numbers and preferred period. Choose a school performance (30 min), a narrated performance (40 min) or a class visit to the centre (up to 20). No student personal data is needed.')],
    [t('외국인이나 여행 단체도 체험할 수 있나요?','Can overseas visitors or tour groups take part?'),
      t('네. 학춤 의상·전통악기 장단·탈 체험을 30~40분, 20명 단위로 운영합니다. 통역은 별도이며 희망 언어와 일정을 함께 확인합니다.','Yes. Crane-dance costume, rhythm and mask sessions run for 30–40 minutes in groups of up to 20. Interpreting is arranged separately; we confirm the language and date with you.')],
    [t('축제 개막식이나 길놀이도 가능한가요?','Do you perform festival openings and processions?'),
      t('개막 공연(8인·25~30분)과 길놀이 퍼레이드(12인·40분)를 운영합니다. 동선·교통 통제와 무대·음향은 주최 측이 준비합니다.','Yes: an opening set (8 artists, 25–30 min) and a parade (12 artists, 40 min). The host manages the route, traffic, stage and sound.')],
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
      <a class="lp-btn lp-btn-red lp-btn-big" href="inquire.html#calendar">${t('빈 날짜 확인하고 문의','Check dates & enquire')}<span aria-hidden="true">→</span></a>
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

export function landing(c) {
  return `<div class="lp">${hero(c)}${ticker(c)}${finder(c)}${traditions(c)}${process(c)}${films(c)}${stages(c)}${notices(c)}${faq(c)}${contact(c)}</div>`;
}
