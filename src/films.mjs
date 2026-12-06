import { arts, connection } from './catalog.mjs';
import { button, escape, photo } from './layout.mjs';
export function filmContent(c) {
  const films=[
    ['shorts',c.t('동래의 다섯 마당 · 쇼츠','Five traditions · short film'),24,720,1280],
    ['highlights',c.t('다섯 종목의 공연 장면 · 하이라이트','Five performance scenes · highlights'),44,1280,720],
    ['ad',c.t('동래의 마당을 초대하세요 · 공연 초청 광고','Invite Dongnae to your stage · promotional film'),20,1280,720]
  ];
  const screening=films.map(([key,title,seconds,w,h])=>{
    const path=c.asset('media/films/'+key);
    return `<article class="${key==='shorts'?'vertical-film':''}" id="${key}"><video controls playsinline preload="none" poster="${path}-poster.jpg" width="${w}" height="${h}" aria-label="${escape(title)}"><source src="${path}.mp4" type="video/mp4"><track kind="captions" srclang="ko" label="한국어" src="${path}-ko.vtt"><track kind="subtitles" srclang="en" label="English" src="${path}-en.vtt" ${c.lang==='en'?'default':''}></video><h3>${title}</h3><p>${seconds}${c.t('초',' sec')} · ${w>h?'16:9':'9:16'}</p></article>`;
  }).join('');
  return `<div class="wrap section-pad films"><p class="overline">${c.t('제57주년 동래민속예술축제','Dongnae Folk Arts Festival')}</p><h2>${c.t('현장사진으로 만나는 동래','Dongnae in performance photographs')}</h2><p class="section-intro">${c.t('2022년 5월 7일 현장사진으로 제작한 세 편입니다. 영상의 소리는 편집용으로 만든 음향입니다.','Three films made from festival photographs taken on 7 May 2022. The soundtrack was created for these edits.')}</p><div class="screening">${screening}</div><h2>${c.t('동래 다섯 종목의 공연 영상','Watch the five traditions')}</h2>
    <div class="film-grid">${Object.entries(arts).map(([key,art])=>`<article><a href="${key}.html#watch">${photo(c,art.photos[1])}<h3>${escape(c.v(art.name))}</h3></a><p>${art.seconds}${c.t('초',' sec')} · Smile In-Mind</p></article>`).join('')}</div>
    ${button(connection.youtube,c.t('협회 유튜브에서 더 많은 영상 보기','More films on the association’s YouTube channel'),'ink')}</div>`;
}
