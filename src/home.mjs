import { arts, board, booklets, history, inquiry, media, notices, services, slides } from './catalog.mjs';
import { quickBoard } from './news.mjs';
import { button, contactBand, escape, photo, photoCredit, questions } from './layout.mjs';

function cover(c) {
  const {t, v} = c;
  const panels = slides.map(({art, image}, index) => {
    const picture = photo(c, image, { sizes: '(max-width: 650px) 100vw, 81vw', high: index === 0 });
    return `<figure class="cover-scene scene-${image}" data-scene ${index ? 'hidden' : ''}>
      <div class="cover-photo">${index ? `<template>${picture}</template>` : picture}</div>
      <figcaption><span class="scene-name">${escape(v(arts[art].name))}</span><span class="scene-credit">
        <a href="${escape(media[image].post)}">${t('제57주년 동래민속예술축제 · 협회 사진', 'Dongnae Folk Arts Festival · Association archive')}</a>
        <time datetime="2022-05-07">2022.05.07</time></span></figcaption></figure>`;
  }).join('');
  return `<section class="cover" aria-labelledby="cover-title">${panels}
    <div class="wrap cover-content"><div class="cover-copy">
      <p class="cover-kicker"><span aria-hidden="true"></span>${t('부산민속예술보존협회', 'Busan Folklore Conservation Association')}</p>
      <h1 id="cover-title">${t('동래의<br>다섯 마당', 'Five traditions<br>of Dongnae')}</h1>
      <p class="cover-lead">${t('말뚝이의 재담에서 부채 끝의 춤사위까지, <br>부산 동래가 이어 온 다섯 전통예술을 만납니다.', 'From the quick wit of a masked servant to the sweep of a folding fan, discover the folk arts of Busan’s Dongnae district.')}</p>
      <div class="cover-buttons">${button(inquiry(), t('초청·공연 문의', 'Invite a performance'), 'vermilion')}${button('traditions.html', t('다섯 종목 만나보기', 'Explore the five traditions'), 'ghost')}</div>
    </div></div>
    <div class="wrap cover-controls-wrap"><div class="cover-controls" data-carousel-controls hidden role="group" aria-label="${t('축제 사진 탐색', 'Browse festival photographs')}">
      <button type="button" data-step="-1" aria-label="${t('이전 사진', 'Previous photograph')}"><span class="chevron back" aria-hidden="true"></span></button>
      <span class="cover-count" aria-hidden="true"><b data-current>01</b><i></i>03</span>
      <button type="button" data-step="1" aria-label="${t('다음 사진', 'Next photograph')}"><span class="chevron" aria-hidden="true"></span></button>
    </div><span class="sr" aria-live="polite" data-slide-status></span></div></section>`;
}

export function collection(c) {
  const {t, v} = c;
  const filters = [['all', t('전체', 'All')], ['mask', t('탈놀이', 'Mask theatre')], ['dance', t('춤', 'Dance')], ['ritual', t('풍물', 'Ritual music')]];
  return `<section class="collection wrap section-pad" id="heritage" aria-labelledby="heritage-heading">
    <div class="section-heading"><div><p class="overline">${t('국가·부산광역시 무형유산', 'National and city heritage')}</p>
    <h2 id="heritage-heading">${t('동래의 전승 종목', 'Traditions of Dongnae')}</h2></div>
    <div class="filters" data-filters hidden role="group" aria-label="${t('종목 분류', 'Filter traditions')}">${filters.map(([key, title]) => `<button type="button" data-filter="${key}" aria-pressed="${key === 'all'}">${title}</button>`).join('')}</div></div>
    <div class="art-grid">${Object.entries(arts).map(([slug, item]) => `<article class="art-card work-${slug}" data-kind="${item.filter}">
      <a href="${slug}.html"><div class="art-photo">${photo(c, item.photos[0], {sizes:'(max-width: 520px) 45vw, (max-width: 930px) 29vw, 19vw', decorative:true})}</div>
      <div class="card-copy"><p class="art-kind">${escape(v(item.kind))}</p><h3>${escape(v(item.name))}</h3><p class="card-desc">${escape(v(item.line))}</p><span class="art-detail-link">${t('공연 상세 보기','Performance details')} <span aria-hidden="true">→</span></span></div></a></article>`).join('')}</div>
    <span class="sr" data-filter-status aria-live="polite"></span></section>`;
}

const shortPurpose = {
  schools: ['학교 방문공연과 현장체험학습', 'School performances and field trips'],
  experiences: ['관람과 의상·악기 체험', 'Costumes, instruments and visits'],
  outreach: ['지역·공공기관 행사 초청', 'Invitations to local events'],
  festivals: ['야외 무대와 길놀이 동선', 'Outdoor stages and processions'],
  venues: ['무대 편성 및 반입·리허설', 'Staging, load-in and rehearsal'],
  international: ['해외 무대와 문화기관 교류', 'Touring and cultural exchanges'],
  groups: ['기업행사 초청과 단체관람', 'Group visits and event hosting'],
};

export function programmes(c) {
  const {t,v} = c;
  return `<section class="program-section" id="programs" aria-labelledby="program-title"><div class="wrap section-pad">
    <div class="section-heading"><div><p class="overline">${t('학교·축제·기관·방문객', 'For visitors and presenters')}</p>
    <h2 id="program-title">${t('공연과 체험', 'Performances & workshops')}</h2></div><a class="text-link" href="${notices}">${t('공식 공연 일정', 'Official performance notices')}</a></div>
    <div class="program-spread"><figure class="program-photo">${photo(c, 'crane-above', {sizes:'(max-width: 760px) 90vw, 37vw'})}
      ${photoCredit(c, 'crane-above')}</figure><div class="purpose-list">${Object.entries(services).map(([id, item]) => `<a href="${id}.html"><strong>${escape(v(item.name))}</strong><span>${escape(v(shortPurpose[id]))}</span></a>`).join('')}
      <a href="visit.html"><strong>${t('개인 관람·오시는 길', 'Individual visits')}</strong><span>${t('예술관 위치와 관람 안내', 'Directions and audience information')}</span></a></div>
    </div></div></section>`;
}

export function archive(c) {
  const {t,v} = c;
  return `<section id="archive" class="wrap archive section-pad" aria-labelledby="archive-title">
    <div class="section-heading"><div><p class="overline">${t('지난 공연 팸플릿', 'Past programme booklets')}</p><h2 id="archive-title">${t('공연 기록', 'Performance archive')}</h2></div>
      <a class="text-link" href="${history}">${t('협회 연혁 보기', 'Association history')}</a></div>
    <div class="booklets">${booklets.map((item) => `<article><a href="${escape(board('performance', item.ref))}">
      <div class="booklet-cover"><img src="${c.asset(`media/${item.image}.jpg`)}" width="410" height="575" alt="" loading="lazy"></div>
      <div><p class="record-date">${v(item.date)}</p><h3>${escape(v(item.title))}</h3><span class="text-link">${t('공식 공연 자료', 'Official programme')}</span></div></a></article>`).join('')}</div>
    <div class="association-note"><h3>${t('부산민속예술보존협회', 'Busan Folklore Conservation Association')}</h3><div>
    <p>${t('2025년 9월 27일, 협회는 창립 60주년을 맞아 부산민속예술관 놀이마당과 금강공원 일대에서 「동래민속예술 톺아보기」를 열었습니다. 이날 동래의 다섯 전승 종목이 한 마당에 올랐습니다.', 'On 27 September 2025, the association marked its 60th anniversary with all five traditions at the Busan Folk Arts Center courtyard and in Geumgang Park.')}</p>
    <a class="text-link" href="${escape(history + '&sca=2025')}">${t('창립 60주년 기록', '60th anniversary record')}</a></div></div></section>`;
}

export function home(c) {
  return cover(c) + quickBoard(c) + collection(c) + programmes(c) + archive(c) + questions(c, [
    [c.t('다섯 종목을 한 자리에서 볼 수 있나요?', 'Can I see all five traditions on the same day?'),
      c.t('출연 종목과 장소는 공연마다 다릅니다. ‘공식 공연 일정’에서 관람하려는 회차의 프로그램을 확인해 주세요.', 'Each event has its own programme and venue. Open the official performance notices to check the line-up for a particular date.')],
    [c.t('학교나 축제로 공연을 초청하려면 어떻게 하나요?', 'How do I invite a performance to a school or festival?'),
      c.t('공연·체험 안내에서 행사에 맞는 항목을 고른 뒤 희망일, 장소, 예상 인원을 정리해 사무국에 문의해 주세요.', 'Choose a programme that fits your setting, then contact the office with your preferred dates, venue and estimated audience size.')],
  ]) + contactBand(c);
}
