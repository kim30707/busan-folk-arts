import { arts, connection } from './catalog.mjs';
import { button, escape, photo } from './layout.mjs';
export const recentFilms=[
  ['festival-2026',['2026 동래민속예술축제 현장','Dongnae Folk Arts Festival 2026'],'2026.09.19–20',40],
  ['urinadri-2026',['부산시민공원 「우리 유산 나들이」','Heritage day at Busan Citizens Park'],'2026.10.31–11.01',43],
  ['gijang-2026',['부산 프리미엄 아울렛(기장) 추석 무형유산 한마당','Chuseok heritage day at Busan Premium Outlets'],'2026.09.25–26',30],
  ['quantum-2026',['제12회 양자점 국제학술대회 동래야류·동래학춤','Dongnae Yaryu and Hakchum at the 12th International Conference on Quantum Dots'],'2026.05.20',44],
];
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
  // Footage the association sent from its 2026 stages. Plain recordings, so they carry no caption files.
  const recent=recentFilms.map(([key,title,date,seconds])=>{
    const path=c.asset('media/films/'+key), name=c.v(title);
    return `<article id="${key}"><video controls playsinline preload="none" poster="${path}-poster.jpg" width="1280" height="720" aria-label="${escape(name)}"><source src="${path}.mp4" type="video/mp4"></video><h3>${escape(name)}</h3><p>${date} · ${seconds}${c.t('초',' sec')}</p></article>`;
  }).join('');
  return `<div class="wrap section-pad films"><p class="overline">${c.t('2026 현장 영상','On stage in 2026')}</p><h2>${c.t('올해의 무대를 영상으로','This year’s stages on film')}</h2><div class="screening screening-recent">${recent}</div>
    <p class="overline">${c.t('제57주년 동래민속예술축제','Dongnae Folk Arts Festival')}</p><h2>${c.t('현장사진으로 만나는 동래','Dongnae in performance photographs')}</h2><div class="screening">${screening}</div><h2>${c.t('동래 다섯 종목의 공연 영상','Watch the five traditions')}</h2>
    <div class="film-grid">${Object.entries(arts).map(([key,art])=>`<article><a href="${key}.html#watch">${photo(c,art.photos[1])}<h3>${escape(c.v(art.name))}</h3></a><p>${art.seconds}${c.t('초',' sec')} · Smile In-Mind</p></article>`).join('')}</div>
    ${button(connection.youtube,c.t('협회 유튜브에서 더 많은 영상 보기','More films on the association’s YouTube channel'),'ink')}</div>`;
}
