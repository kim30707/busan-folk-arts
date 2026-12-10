// 공연·교육·체험 프로그램: the explanation page behind the enquiry basket. Five audiences with their formats, then the
// performances, the eight activities and the five classes, each with a button that puts it in the basket.
import { arts, services } from './catalog.mjs';
import { escape, photo } from './layout.mjs';
import { learning } from './learning.mjs';
import { activities, compositions, lessonFor, targetOrder, targets } from './offer.mjs';
import { basketLink } from './show-sheet.mjs';

export const agreedLine = ['시간과 인원은 사무국과 협의하여 진행 가능합니다.', 'Time and group size are agreed with the office.'];

export function programmeGuide(c) {
  const { t, v } = c;
  const add = (key, label = t('문의에 담기', 'Add to enquiry')) => `<a class="pg-add" href="${basketLink(key)}">${label} <span aria-hidden="true">+</span></a>`;
  const audiences = targetOrder.map((key, i) => `<article class="pg-target" style="--i:${i}"><a class="pg-target-photo" href="${key}.html">${photo(c, services[key].photo, { sizes: '(max-width: 700px) 93vw, 30vw', decorative: true })}</a>
    <div><h3><a href="${key}.html">${escape(v(targets[key].name))}</a></h3><ul>${targets[key].formats.map(([fk, name, line]) => `<li><strong>${escape(v(name))}</strong><span>${escape(v(line))}</span></li>`).join('')}</ul>
    <a class="pg-more" href="inquire.html?target=${key}#basket">${t('이 대상으로 문의하기', 'Enquire as this audience')} →</a></div></article>`).join('');
  const shows = Object.entries(arts).map(([key, art]) => {
    const set = compositions[key];
    return `<article class="pg-show" id="show-${key}"><a class="pg-show-photo" href="${key}.html#composition">${photo(c, learning[key].hero, { sizes: '(max-width: 700px) 93vw, 22vw', decorative: true })}</a>
      <div><h3><a href="${key}.html#composition">${escape(v(art.name))}</a></h3><p>${escape(v(set.lead))}</p>
      <ol>${set.parts.map(([pk, name]) => `<li>${escape(v(name))}${set.pick ? ` ${add('show.' + key + '.' + pk, t('담기', 'Add'))}` : ''}</li>`).join('')}</ol>
      ${add('show.' + key, t(v(art.name) + ' 공연 담기', 'Add ' + v(art.name)))}</div></article>`;
  }).join('');
  const tries = activities.map(item => `<article class="pg-try">${item.kids ? `<span class="kid-badge">${t('유아추천', 'Good for young children')}</span>` : ''}<h3>${escape(v(item.name))}</h3><p>${escape(v(item.desc))}</p>
    <p class="pg-arts">${item.arts.length === 5 ? t('다섯 종목 모두', 'All five traditions') : item.arts.map(a => escape(v(arts[a].name))).join(' · ')}</p>${add(item.key)}</article>`).join('');
  const lessons = Object.entries(arts).map(([key, art]) => { const l = lessonFor(key, art.name);
    return `<article class="pg-try pg-lesson"><h3>${escape(v(l.name))}</h3><p>${escape(v(l.desc))}</p>${add(l.key)}</article>`; }).join('');
  return `<nav class="hall-tabs" aria-label="${t('프로그램 메뉴', 'Programme sections')}"><div class="wrap"><a href="#audiences">${t('대상별 초청', 'By audience')}</a><a href="#shows">${t('공연', 'Performances')}</a><a href="#activities">${t('체험', 'Activities')}</a><a href="#classes">${t('교육', 'Classes')}</a><a class="pg-cart-link" href="inquire.html#basket">${t('문의 장바구니', 'Enquiry basket')} →</a></div></nav>
  <section class="wrap section-pad pg-section" id="audiences"><p class="overline">${t('대상별 초청', 'By audience')}</p><h2>${t('어떤 자리에 초청하시나요?', 'Who is the audience?')}</h2>
    <p class="section-intro">${t('공연, 체험, 교육을 골라 담고 시간·인원·예산과 함께 문의하면 사무국이 구성을 제안합니다. 예: 동래야류 양반과장 + 학춤 의상체험 + 장구 교육, 고등학생 200명.', 'Pick performances, activities and classes, add your time, group size and budget, and the office will suggest a programme. For example: the Yangban act of Dongnae Yaryu, a crane-dance costume session and a janggu class for 200 high-school students.')}</p>
    <div class="pg-targets">${audiences}</div></section>
  <section class="pg-band" id="shows"><div class="wrap section-pad pg-section"><p class="overline">${t('공연', 'Performances')}</p><h2>${t('다섯 종목의 공연 구성', 'How each performance runs')}</h2>
    <p class="section-intro">${escape(v(agreedLine))} ${t('동래야류는 과장별로 골라 담을 수 있습니다.', 'Dongnae Yaryu can be booked act by act.')}</p><div class="pg-shows">${shows}</div></div></section>
  <section class="wrap section-pad pg-section" id="activities"><p class="overline">${t('체험', 'Activities')}</p><h2>${t('직접 해 보는 체험 8가지', 'Eight hands-on activities')}</h2>
    <p class="section-intro">${t('‘유아추천’ 표시는 유아·저학년에게 알맞은 체험입니다. 전통악기와 장단 체험은 다섯 종목 모두와 함께할 수 있습니다.', '“Good for young children” marks activities suited to pre-school and early-years groups. Traditional instruments and rhythm goes with all five traditions.')}</p><div class="pg-tries">${tries}</div></section>
  <section class="pg-band" id="classes"><div class="wrap section-pad pg-section"><p class="overline">${t('교육', 'Classes')}</p><h2>${t('종목별 배워보기', 'Learn a tradition')}</h2>
    <p class="section-intro">${t('전통춤 배우기, 탈춤 배우기, 장구와 풍물 장단 배우기까지 다섯 종목의 기본 춤사위와 장단을 직접 배워 봅니다.', 'Korean folk dance and drum classes: learn the basic movements and rhythms of each tradition.')} ${escape(v(agreedLine))}</p><div class="pg-tries">${lessons}</div></div></section>
  <div class="wrap link-aside"><a class="button vermilion" href="inquire.html#basket">${t('담은 프로그램으로 문의하기', 'Enquire with your selection')}</a> <a class="button outline" href="routes.html">${t('주변 연계 여행', 'Nearby trips')}</a></div>`;
}
