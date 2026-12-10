import { address, arts, email, hall, info, inquiry, level, map, media, notices, org, phone, services, tel } from './catalog.mjs';
import { artFilm, artGallery, artIntro, artOverview } from './spotlight.mjs';
import { activities, targets } from './offer.mjs';
import { agreedLine } from './programs.mjs';
import { exampleLinks } from './audience-guide.mjs';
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
    <p class="small">${t('부산민속예술보존협회 공식 영상', 'Official association film')}</p>
    <div class="video-host"><button type="button" class="button ink video-button js-feature" hidden data-video="${item.video}"
      data-title="${escape(v(item.name))} · ${t('공연 영상','Performance video')}"><i class="play-icon" aria-hidden="true"></i>${t('영상 보기', 'Load video')}</button>
    <a href="https://www.youtube.com/watch?v=${item.video}" class="text-link">${t('YouTube에서 보기', 'Watch on YouTube')}</a> <a class="text-link" href="https://www.youtube.com/channel/UC_QlcAEfTslMxWMeBpiaFKA/videos">${t('협회 유튜브에서 더 보기','More on the association’s channel')}</a> <a class="text-link" href="films.html">${t('쇼츠·하이라이트·초청 영상','Shorts, highlights & promotional film')}</a></div></div>`;
}

export function tradition(c) {
  const {slug} = c, item = c.data.heritage[slug];
  return '<article class="performance-page work-' + slug + '">' +
    artIntro(c) + artOverview(c) + artGallery(c) + artFilm(c) +
    questions(c,item.facts) + related(c,arts[slug].related,'services') + contactBand(c,slug) + '</article>';
}


// The visiting-performance and arts-centre pages were folded into festivals and events; that page keeps their
// guidance as two blocks and answers their questions too, so searches for either still land on real content.
const folded = { festivals: ['outreach', 'venues'] };
export const programmeFacts = (c, slug = c.slug) => [...c.data.services[slug].facts, ...(folded[slug] || []).flatMap(key => c.data.services[key].facts)];

// The five audience pages (December 2026): the association's formats for each audience, then what can go in the
// basket. Time and group size are agreed with the office, so no running times or headcounts are given here.
export function programme(c) {
  const {data,slug,t,v} = c;
  const entry = services[slug], item = data.services[slug], target = targets[slug], ask = `inquire.html?target=${slug}#basket`;
  const first = intro(c, {eyebrow:v(target.name), lead:item.lead, image:entry.photo,
    actions:button(ask,t('이 대상으로 문의','Enquire for this audience'),'vermilion') + button('programs.html',t('공연·체험·교육 프로그램','Performances, activities and classes'),'outline') +
      (slug === 'experiences' ? button('news.html',t('공연·행사 일정','Performance calendar'),'outline') : '') +
      (slug === 'groups' ? button('visit.html',t('예술관 방문 안내','Visitor information'),'outline') : '')});
  const format = `<section class="wrap section-pad"><div class="section-heading"><div><p class="overline">${escape(v(target.name))}</p>
    <h2>${t('진행 형태', 'Formats')}</h2></div></div><p class="section-intro">${escape(item.desc)} ${escape(v(agreedLine))}</p>
    <div class="format-grid">${target.formats.map(([fk,name,line]) => `<article><h3>${escape(v(name))}</h3><p>${escape(v(line))}</p><a class="text-link" href="${ask}">${t('이 형태로 문의','Enquire about this')}</a></article>`).join('')}</div></section>`;
  const more = folded[slug] ? `<section class="wrap section-pad" id="visiting"><div class="section-heading"><div><p class="overline">${t('방문공연 · 공연장 초청','Visiting performances · theatres')}</p>
    <h2>${t('찾아가는 전통공연과 문화예술회관 초청','Performances at your venue and in theatres')}</h2></div></div>
    <div class="format-grid pair">${folded[slug].map(key => { const part = data.services[key]; return `<article id="${key}"><h3>${escape(part.title)}</h3><p>${escape(part.lead)}</p><p>${escape(part.desc)}</p><a class="text-link" href="${ask}">${t('이 내용으로 문의','Enquire about this')}</a></article>`; }).join('')}</div></section>` : '';
  const kids = activities.filter(x => x.kids).length;
  const basket = `<section class="pg-band"><div class="wrap section-pad pg-section"><p class="overline">${t('골라 담기','Build your programme')}</p><h2>${t('공연·체험·교육을 함께 담아 문의하세요','Combine performances, activities and classes')}</h2>
    <p class="section-intro">${t(`다섯 종목 공연과 체험 ${activities.length}가지(유아추천 ${kids}가지), 종목별 배워보기를 골라 담아 한 번에 문의할 수 있습니다. 예: 동래야류 양반과장 + 학춤 의상체험 + 장구 교육.`,`Choose from the five performances, ${activities.length} activities and a class for each tradition, and send them in one enquiry. For example: the Yangban act of Dongnae Yaryu, crane-dance costumes and a janggu class.`)}</p>
    <div class="actions"><a class="button vermilion" href="${ask}">${t('문의 장바구니 열기','Open the enquiry basket')}</a><a class="button outline" href="programs.html#activities">${t('체험 프로그램 보기','See the activities')}</a></div></div></section>`;
  const prep = `<section class="program-notes"><div class="wrap story-grid section-pad"><div><p class="overline">${t('협회 연혁·공연 자료', 'From the association archive')}</p>
    <h2>${t('지난 공연과 활동', 'Past performances & activities')}</h2>${records(c, entry.cases)}
    <a class="text-link" href="films.html#activities">${t('홍보관 · 활동', 'Media room · activities')}</a></div>
    <aside class="note-panel"><h3>${t('문의 전 준비할 내용', 'Before you enquire')}</h3>${list(item.prep)}
    <p>${t('희망 일정과 장소를 알려주시면 사무국이 구성과 비용을 안내합니다. 시간과 인원은 사무국과 협의하여 진행 가능합니다.', 'Send your dates and venue, and the office will reply with a programme and costs. Time and group size are agreed with the office.')}</p></aside></div></section>`;
  const supplement = slug === 'international' ? `<div class="wrap film-note">${video(c,'yaryu')}</div>` : '';
  return first + exampleLinks(c,slug) + format + more + basket + (['experiences','schools','groups'].includes(slug) ? `<div class="wrap link-aside">${button('routes.html',t('민속관과 함께하는 동래·금정 여행','Explore nearby places'),'outline')}</div>` : '') + prep + supplement + questions(c,programmeFacts(c))
}

export function visit(c) {
  const {t,v} = c;
  const first = intro(c,{eyebrow:t('부산 동래 · 금강공원', 'Geumgang Park, Dongnae'), image:'hall',
    lead:t('부산민속예술관은 동래구 금강공원에 있습니다. 송유당 공연장과 야외 놀이마당에서 동래의 무형유산 전통공연과 전통춤 공연이 열립니다. 관람하실 공연의 날짜와 장소는 회차별 공지에서 확인해 주세요.', 'The Busan Folk Arts Center is in Geumgang Park, Dongnae. Traditional Korean performances are held in the Songyudang theatre and the outdoor yard. See the schedule and the notice for your performance before travelling.'),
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
