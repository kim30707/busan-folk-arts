import { address, arts, email, hall, info, inquiry, level, map, media, notices, org, phone, services, tel } from './catalog.mjs';
import { artIntro, artGuide } from './spotlight.mjs';
import { sectionFees } from './pricing.mjs';
import { button, contactBand, crumbs, escape, heading, photo, photoCredit, questions, records } from './layout.mjs';

const list = (rows) => `<ul class="plain-list">${rows.map(row => `<li>${escape(row)}</li>`).join('')}</ul>`;

function intro(c, {eyebrow, lead, image, actions = ''}) {
  return `<section class="page-intro"><div class="wrap">${crumbs(c)}<div class="intro-layout${image ? '' : ' text-only'}">
    <div><p class="overline">${escape(eyebrow)}</p><h1>${escape(heading(c))}</h1><p class="intro-lead">${escape(lead)}</p>
    ${actions ? `<div class="actions">${actions}</div>` : ''}</div>${image ? `<figure class="intro-figure">${photo(c,image,{high:true})}${photoCredit(c,image)}</figure>` : ''}</div></div></section>`;
}

function related(c, keys, type) {
  const collection = type === 'arts' ? arts : services;
  return `<section class="related wrap"><h2>${type === 'arts' ? c.t('함께 살펴볼 종목', 'Related traditions') : c.t('관련 공연·체험 안내', 'Related programmes')}</h2>
    <div class="inline-links">${keys.map(id => `<a href="${id}.html">${escape(c.v(collection[id].name))}</a>`).join('')}</div></section>`;
}

function video(c, key) {
  const {t,v} = c;
  const item = arts[key];
  return `<div class="video-block"><h3>${escape(v(item.name))} ${t('공연 영상', 'on film')}</h3>
    <p class="small">${t('협회가 연결한 영상', 'Video linked by the association')} · Smile In-Mind · ${item.seconds}${t('초', ' sec')}</p>
    <div class="video-host"><button type="button" class="button ink video-button js-feature" hidden data-video="${item.video}"
      data-title="${escape(v(item.name))} · ${t('공연 영상','Performance video')}"><i class="play-icon" aria-hidden="true"></i>${t('영상 보기', 'Load video')}</button>
    <a href="https://www.youtube.com/watch?v=${item.video}" class="text-link">${t('YouTube에서 보기', 'Watch on YouTube')}</a> <a class="text-link" href="https://www.youtube.com/channel/UC_QlcAEfTslMxWMeBpiaFKA/videos">${t('협회 유튜브에서 더 보기','More on the association’s channel')}</a> <a class="text-link" href="films.html">${t('쇼츠·하이라이트·초청 영상','Shorts, highlights & promotional film')}</a></div></div>`;
}

export function tradition(c) {
  const {data,slug,t,v} = c;
  const art = arts[slug], item = data.heritage[slug];
  const first = artIntro(c);
  return first + `<section id="overview" class="wrap story-grid section-pad"><div><p class="overline">${t('종목 해설', 'About the tradition')}</p>
    <h2>${t('이 공연을 보는 법', 'Watching the performance')}</h2><p class="story-copy">${escape(item.desc)}</p>
    <a class="text-link" href="${escape(info(art.intro))}">${t('협회 종목 해설 원문', 'Association notes in Korean')}</a></div>
    <aside class="note-panel"><h3>${t('눈여겨볼 대목', 'What to look for')}</h3>${list(item.points)}</aside></section>
    ${artGuide(c)}<section id="gallery" class="detail-gallery"><div class="wrap section-pad"><div class="section-heading"><div><p class="overline">${t('제57주년 동래민속예술축제', 'Dongnae Folk Arts Festival')}</p>
      <h2>${t('공연 사진', 'In photographs')}</h2></div><a class="text-link" href="${escape(media[art.photos[0]].post)}">${t('협회 사진 기록', 'Original gallery')}</a></div>
      <div class="gallery-pair">${art.photos.slice(1).map(key => `<figure><a href="${c.asset(`media/${key}.jpg`)}" aria-label="${escape(t('사진 크게 보기', 'Enlarge photograph') + ' · ' + v(media[key].alt))}">${photo(c,key)}</a>
        <figcaption>${escape(v(media[key].alt))} · 2022.05.07</figcaption></figure>`).join('')}</div>
      <div id="watch">${video(c,slug)}</div></div></section>`
    + sectionFees(c,slug) + questions(c, item.facts) + related(c, art.related, 'services') + contactBand(c, slug);
}

function presenterSheet(c) {
  const {t,v} = c;
  return `<section class="wrap brief-section" id="brief"><div class="presenter-sheet">
    <p class="overline">${t('기획자용 한 장 자료', 'One-page presenter notes')}</p><h2>${t('공연 초청 기획 메모', 'Dongnae presenter brief')}</h2>
    <p>${t('행사 성격과 공간에 맞춰 아래 내용을 사무국과 협의할 수 있습니다.', 'Use these notes to discuss your stage, audience and programme with the association.')}</p>
    <div class="brief-columns"><div><h3>${t('전승 레퍼토리', 'Repertoire')}</h3>${list(Object.values(arts).map(a => `${v(a.name)} · ${v(a.kind)}`))}</div>
    <div><h3>${t('초청 협의 항목', 'Production questions')}</h3>${list(c.data.services.venues.prep)}
    <p>${t('일정과 무대 조건을 먼저 확인하고 종목별 정찰가를 적용합니다.', 'Confirm dates and staging conditions, then apply the published rate for the chosen format.')}</p></div></div>
    <p class="brief-contact">${escape(v(org))} · ${t(phone, '+82 51 555 0092')} · ${email}</p>
    <button type="button" class="button outline js-feature" hidden data-print>${t('한 장 인쇄 / PDF 저장', 'Print or save as PDF')}</button></div></section>`;
}

export function programme(c) {
  const {data,slug,t,v} = c;
  const entry = services[slug], item = data.services[slug];
  const first = intro(c, {eyebrow:v(entry.name), lead:item.lead, image:entry.photo,
    actions:button(inquiry(slug),t('이 프로그램 문의','Enquire about this programme'),'vermilion') +
      (slug === 'venues' ? button('#brief',t('한 장 기획자료','Presenter brief'),'outline') : '') +
      (slug === 'experiences' ? button(notices,t('개인 관람 일정','Public performance notices'),'outline') : '') +
      (slug === 'groups' ? button('visit.html',t('예술관 방문 안내','Visitor information'),'outline') : '')});
  const format = `<section class="wrap section-pad"><div class="section-heading"><div><p class="overline">${escape(item.who)}</p>
    <h2>${t('함께 정할 수 있는 구성', 'Formats to discuss')}</h2></div></div><p class="section-intro">${escape(item.desc)}</p>
    <div class="format-grid">${item.formats.map(([a,b]) => `<article><h3>${escape(a)}</h3><p>${escape(b)}</p></article>`).join('')}</div></section>`;
  const prep = `<section class="program-notes"><div class="wrap story-grid section-pad"><div><p class="overline">${t('협회 연혁·공연 자료', 'From the association archive')}</p>
    <h2>${t('지난 공연과 활동', 'Past performances & activities')}</h2>${records(c, entry.cases)}
    <a class="text-link" href="${escape(notices)}">${t('공식 공연 안내', 'Official performance notices')}</a></div>
    <aside class="note-panel"><h3>${t('문의 전 준비할 내용', 'Before you enquire')}</h3>${list(item.prep)}
    <p>${t('기본 편성의 비용은 정찰가 표에서 확인하고 희망 일정과 장소는 사무국에 알려주세요.', 'See the fixed fees for the standard format, then contact the office about your dates and venue.')}</p></aside></div></section>`;
  const supplement = slug === 'venues' ? presenterSheet(c) : slug === 'international' ? `<div class="wrap film-note">${video(c,'yaryu')}</div>` : '';
  return first + format + sectionFees(c,slug) + (['experiences','schools','groups'].includes(slug) ? `<div class="wrap link-aside">${button('routes.html',t('민속관과 함께하는 동래·금정 여행','Explore nearby places'),'outline')}</div>` : '') + prep + supplement + questions(c,item.facts) + related(c,entry.related,'arts') + contactBand(c,slug);
}

export function visit(c) {
  const {t,v} = c;
  const first = intro(c,{eyebrow:t('부산 동래 · 금강공원', 'Geumgang Park, Dongnae'), image:'hall',
    lead:t('부산민속예술관은 동래구 금강공원에 있습니다. 관람하실 공연의 날짜와 장소는 회차별 공지에서 확인해 주세요.', 'The Busan Folk Arts Center is in Geumgang Park, Dongnae. Check the notice for your performance before travelling.'),
    actions:button(map,t('공식 지도·오시는 길','Official map & directions'),'vermilion') + button(notices,t('공연 일정','Performance notices'),'outline')});
  return first + `<section class="wrap story-grid section-pad"><div><p class="overline">${t('대중교통과 주차', 'Transport and parking')}</p>
    <h2>${t('예술관에 오시는 길', 'Getting to the centre')}</h2>
    <div class="route"><h3>${t('지하철·마을버스', 'Metro and local bus')}</h3><ol>
      <li>${t('부산도시철도 1호선 온천장역 7번 출구에서 육교를 건넙니다.', 'Take Metro Line 1 to Oncheonjang Station. Leave by exit 7 and cross the pedestrian overpass.')}</li>
      <li>${t('동래구 1-1 마을버스를 타고 온천119안전센터에서 내립니다.', 'Take the Dongnae-gu 1-1 village bus and get off at Oncheon 119 Safety Center.')}</li>
      <li>${t('정류장에서 부산민속예술관까지 도보로 약 5분입니다.', 'Walk approximately five minutes from the stop to the arts centre.')}</li></ol>
      <h3>${t('자동차·단체 방문', 'Driving and group access')}</h3><p>${t('협회는 금강공원 공영주차장을 안내합니다. 예술관에는 방문객 주차장이 없으며 주차 요금은 이용자 부담입니다. 단체 승하차와 이동 지원은 사무국에 문의해 주세요.', 'Use the public car park at Geumgang Park. Visitor parking is unavailable at the centre and public parking fees apply. Contact the office about group drop-off and step-free access.')}</p>
      <a class="text-link" href="${escape(map)}">${t('협회 교통 안내 원문', 'Official transport information')}</a></div></div>
    <aside class="note-panel visit-contact"><h3>${escape(v(hall))}</h3><address>${escape(v(address))}${c.lang === 'en' ? '<br><span lang="ko">부산 동래구 우장춘로 195-46</span>' : ''}</address>
      <a href="${tel}">${t(phone,'+82 51 555 0092')}</a><a href="mailto:${email}">${email}</a>
      ${button(inquiry('visit'),t('예술관 방문 문의','Ask about a visit'),'outline')}</aside></section>` + `<div class="wrap link-aside">${button('routes.html',t('주변 연계 체험과 여행 코스','Nearby activities & itineraries'),'outline')}</div>` + contactBand(c,'visit');
}
