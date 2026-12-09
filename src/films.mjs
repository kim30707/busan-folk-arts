import { arts, connection, media } from './catalog.mjs';
import { escape, photo } from './layout.mjs';

// The association's 2026 footage, plain recordings without caption files. The festival film leads the media room.
export const recentFilms=[
  ['festival-2026',['2026 동래민속예술축제','Dongnae Folk Arts Festival 2026'],'2026.09.19–20',40],
  ['urinadri-2026',['부산시민공원 「우리 유산 나들이」','Heritage day at Busan Citizens Park'],'2026.10.31–11.01',43],
  ['gijang-2026',['부산 프리미엄 아울렛(기장) 추석 무형유산 한마당','Chuseok heritage day at Busan Premium Outlets'],'2026.09.25–26',30],
  ['quantum-2026',['제12회 양자점 국제학술대회 동래야류·동래학춤','Dongnae Yaryu and Hakchum at the 12th International Conference on Quantum Dots'],'2026.05.20',44],
];
// Outside activities (홍보관 > 활동): a highlight film each where there is one, then a strip of photographs.
const activities=[
  ['urinadri-2026','urinadri-2026',['부산시민공원 「우리 유산 나들이」','Heritage day at Busan Citizens Park'],'2026.10.31–11.01',['단풍 든 시민공원 잔디마당에서 다섯 종목의 공연을 시민과 함께 나눴습니다.','Five traditions performed for families on the autumn lawns of Busan Citizens Park.']],
  ['gijang-2026','gijang-2026',['부산 프리미엄 아울렛 추석 「무형유산 한마당」','Chuseok heritage day at Busan Premium Outlets'],'2026.09.25–26',['추석 연휴 기장의 아울렛 광장에서 동래야류·동래학춤 공연과 체험을 열었습니다.','Dongnae Yaryu and Hakchum performances and activities for Chuseok holiday visitors in Gijang.']],
  ['quantum-2026','quantum-2026',['양자점 국제학술대회(QD 2026)','International Conference on Quantum Dots'],'2026.05.20',['국제학술대회 연회 무대에서 세계의 연구자들에게 동래야류와 동래학춤을 선보였습니다.','Dongnae Yaryu and Hakchum for researchers from around the world at the conference banquet.']],
];
const strip=['urinadri-2026','gijang-2026','bexco-2026','travelmart-2026','quantum-2026','festival-2026-yard','mask-2026','village-2026','drum-2026'];

function localFilm(c,key,title,date,lead=false) {
  const path=c.asset('media/films/'+key), name=c.v(title);
  return `<article class="hall-film${lead?' hall-film-lead':''}"><video controls playsinline preload="none" poster="${path}-poster.jpg" width="1280" height="720" aria-label="${escape(name)}"><source src="${path}.mp4" type="video/mp4"></video>
    <h3>${escape(name)}</h3><p>${date}</p></article>`;
}

export function filmContent(c) {
  const {t,v}=c;
  const tabs=[['video',t('영상','Films')],['photos',t('사진','Photos')],['activities',t('활동','Activities')],['press',t('언론보도','Press')]];
  const festival=recentFilms[0];
  // The association's own vertical short from the 2026 festival is the main film, opening in place like the official films.
  const shortId='JKyXhcw_uY0', shortTitle=t('2026 동래민속예술축제 쇼츠','Dongnae Folk Arts Festival 2026 short');
  const short=`<article class="hall-short"><div class="film-stage" data-film-stage><img src="${c.asset('media/films/festival-2026-poster.jpg')}" alt="" loading="lazy" decoding="async" width="1280" height="720">
      <button class="film-start" type="button" hidden data-video="${shortId}" data-title="${escape(shortTitle)}" aria-label="${escape(shortTitle+' · '+t('재생','Play'))}"><span aria-hidden="true">▶</span></button></div>
      <h3>${shortTitle}</h3><p><a href="https://youtube.com/shorts/${shortId}">${t('YouTube에서 보기','Watch on YouTube')} ↗</a></p></article>`;
  // The five official films from the association's YouTube channel, each opening in place when played.
  const official=Object.entries(arts).map(([key,art])=>{
    const title=v(art.name)+' · '+t('공식 영상','official film');
    return `<article class="hall-official"><div class="film-stage" data-film-stage>${photo(c,art.photos[1],{sizes:'(max-width: 700px) 93vw, 30vw',decorative:true})}
      <button class="film-start" type="button" hidden data-video="${art.video}" data-title="${escape(title)}" aria-label="${escape(title+' · '+t('재생','Play'))}"><span aria-hidden="true">▶</span></button></div>
      <h3><a href="${key}.html#watch">${escape(v(art.name))}</a></h3><p><a href="https://youtu.be/${art.video}">${t('YouTube에서 보기','Watch on YouTube')} ↗</a></p></article>`;
  }).join('');
  const made=[['shorts',t('동래의 다섯 마당 · 쇼츠','Five traditions · short film'),720,1280],['highlights',t('다섯 종목의 공연 장면 · 하이라이트','Five performance scenes · highlights'),1280,720],['ad',t('동래의 마당을 초대하세요 · 공연 초청 광고','Invite Dongnae to your stage · promotional film'),1280,720]].map(([key,title,w,h])=>{
    const path=c.asset('media/films/'+key);
    return `<article class="${w<h?'vertical-film':''}" id="${key}"><video controls playsinline preload="none" poster="${path}-poster.jpg" width="${w}" height="${h}" aria-label="${escape(title)}"><source src="${path}.mp4" type="video/mp4"><track kind="captions" srclang="ko" label="한국어" src="${path}-ko.vtt"><track kind="subtitles" srclang="en" label="English" src="${path}-en.vtt" ${c.lang==='en'?'default':''}></video><h3>${title}</h3></article>`;
  }).join('');
  // Official photographs: the pictures on each tradition's own page, all from the association's photo records.
  const photos=Object.entries(arts).map(([key,art])=>`<div class="hall-photo-set"><h3><a href="${key}.html">${escape(v(art.name))}</a></h3><div class="hall-photo-grid">${art.photos.map(name=>
    `<a href="${c.asset('media/'+name+'.jpg')}" data-hall-photo aria-label="${escape(t('사진 크게 보기','Enlarge photograph')+' · '+v(media[name].alt))}">${photo(c,name,{sizes:'(max-width: 700px) 46vw, 24vw'})}</a>`).join('')}</div></div>`).join('');
  const outings=activities.map(([film,,title,date,line])=>`<article class="hall-activity">${localFilm(c,film,title,date)}<p>${escape(v(line))}</p></article>`).join('');
  const slides=strip.map(name=>`<figure><a href="${c.asset('media/'+name+'.jpg')}" data-hall-photo aria-label="${escape(t('사진 크게 보기','Enlarge photograph')+' · '+v(media[name].alt))}">${photo(c,name,{sizes:'(max-width: 700px) 80vw, 34vw'})}</a><figcaption>${escape(v(media[name].alt))}</figcaption></figure>`).join('');
  return `<nav class="hall-tabs" aria-label="${t('홍보관 메뉴','Media room sections')}"><div class="wrap">${tabs.map(([id,label])=>`<a href="#${id}">${label}</a>`).join('')}</div></nav>
  <section id="video" class="wrap section-pad hall-section"><p class="overline">${t('영상','Films')}</p><h2>${t('2026 동래민속예술축제','Dongnae Folk Arts Festival 2026')}</h2>
    <div class="hall-main">${short}${localFilm(c,festival[0],festival[1],festival[2],true)}</div>
    <div class="hall-head"><h2>${t('협회 공식 영상','Official films')}</h2><a class="text-link" href="${escape(connection.youtube)}">${t('협회 YouTube 채널','Association YouTube channel')} ↗</a></div>
    <p class="section-intro">${t('무형문화재와 함께하는 「판타지 부산」 다섯 종목 편입니다. 재생 버튼을 누르면 YouTube 플레이어가 열립니다.','“Fantasy Busan”, one film for each of the five traditions. The YouTube player opens when you press play.')}</p>
    <div class="hall-official-grid">${official}</div>
    <h2 class="hall-sub">${t('현장사진으로 만나는 동래','Dongnae in performance photographs')}</h2><div class="screening">${made}</div></section>
  <section id="photos" class="hall-band"><div class="wrap section-pad hall-section"><p class="overline">${t('사진','Photos')}</p><h2>${t('협회 공식 사진','Official photographs')}</h2>
    <p class="section-intro">${t('다섯 종목의 공연 사진입니다. 사진을 누르면 크게 볼 수 있습니다.','Performance photographs of the five traditions. Select one to see it larger.')}</p>${photos}</div></section>
  <section id="activities" class="wrap section-pad hall-section"><p class="overline">${t('활동','Activities')}</p><h2>${t('찾아가는 무대','Out and about')}</h2>
    <p class="section-intro">${t('협회가 부산 곳곳의 축제와 행사에 찾아간 무대입니다.','Stages the association brought to festivals and events around Busan.')}</p>
    <div class="hall-activities">${outings}</div>
    <div class="hall-strip-head"><h3>${t('활동 사진','Activity photographs')}</h3><div class="hall-strip-buttons"><button type="button" data-strip="-1" aria-label="${t('이전 사진','Previous photographs')}" hidden>←</button><button type="button" data-strip="1" aria-label="${t('다음 사진','Next photographs')}" hidden>→</button></div></div>
    <div class="hall-strip" data-hall-strip tabindex="0" aria-label="${t('활동 사진 넘겨 보기','Scroll through activity photographs')}">${slides}</div></section>
  <section id="press" class="hall-band"><div class="wrap section-pad hall-section"><p class="overline">${t('언론보도','Press')}</p><h2>${t('언론에 소개된 협회','The association in the press')}</h2>
    <div class="press-list" data-live-posts="press"><p class="small" data-press-empty>${t('언론보도를 불러오는 중입니다.','Loading press coverage.')}</p></div></div></section>
  <dialog class="photo-viewer hall-viewer" aria-label="${t('사진 크게 보기','Enlarged photograph')}"><div class="viewer-shell"><div class="viewer-top"><strong data-viewer-title></strong><button type="button" data-viewer-close>${t('닫기','Close')} ×</button></div><figure><img data-viewer-image alt=""></figure></div></dialog>`;
}
