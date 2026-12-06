import { arts, info, level, inquiry, media, connection } from './catalog.mjs';
import { button, crumbs, escape, photo } from './layout.mjs';
import { feeFor, amount, note } from './pricing.mjs';


const programmeNotes = {
  yaryu: {
    headline: ['탈과 재담으로 펼치는 네 과장', 'Four acts played through masks and wit'],
    guide: ['네 과장의 등장인물', 'The four acts and their characters'],
    chapters: [
      [['문둥이', 'Mundungi'], ['문둥이의 춤으로 첫 과장을 엽니다.', 'Mundungi’s dance opens the first act.']],
      [['양반', 'Yangban'], ['말뚝이가 양반과 나누는 재담에서 풍자의 방향이 드러납니다.', 'The exchanges between Malttugi and the aristocrats give the satire its bite.']],
      [['영노', 'Yeongno'], ['영노와 양반이 마주하는 장면입니다.', 'Yeongno comes face to face with an aristocrat.']],
      [['할미·영감', 'Halmi and Yeonggam'], ['할미와 영감의 이야기로 네 과장을 맺습니다.', 'The story of the old couple closes the fourth act.']],
    ],
  },
  hakchum: {
    headline: ['흰 도포가 그리는 학의 몸짓', 'A crane traced in white sleeves'],
    guide: ['갓에서 발끝까지', 'From hat to footsteps'],
    chapters: [
      [['갓과 도포', 'Hat and robe'], ['검은 갓 아래 흰 도포가 움직이면서 춤사위의 윤곽이 보입니다.', 'The white robe beneath a black hat makes each movement easy to follow.']],
      [['소매와 팔사위', 'Sleeves and arms'], ['팔을 벌리고 소매를 거둘 때 학이 날개를 펴고 접는 모습이 겹칩니다.', 'As the sleeves open and fold, the arms suggest a crane’s wings.']],
      [['발디딤', 'Footwork'], ['상체를 본 뒤 굿거리장단에 실리는 발의 무게를 따라가 보세요.', 'Then follow the weight of each step against the gutgeori rhythm.']],
    ],
  },
  jisinbalgi: {
    headline: ['풍물 소리가 잇는 마을과 집', 'A village linked by percussion'],
    guide: ['축원이 이어지는 길', 'The route of the blessing'],
    chapters: [
      [['마을의 안녕', 'Village blessing'], ['마을 공동체의 평안을 비는 의식에서 시작합니다.', 'The rite begins with a blessing for the community.']],
      [['풍물패의 이동', 'The procession'], ['꽹과리와 장구, 북을 든 풍물패가 장단에 맞춰 집집을 찾아갑니다.', 'Gongs and drums carry the ensemble from house to house.']],
      [['집안의 축원', 'Household blessing'], ['집 안에서 지신풀이와 소고춤이 이어지며 한 해의 복을 기원합니다.', 'At each house, sung blessings and hand-drum dancing welcome good fortune.']],
    ],
  },
  gomu: {
    headline: ['큰북을 둘러선 여덟 무원', 'Eight dancers around a great drum'],
    guide: ['북을 중심으로 보는 대형', 'The formation around the drum'],
    chapters: [
      [['큰북', 'The drum'], ['마당 중앙에 놓인 큰북이 무원들의 움직임을 읽는 기준점입니다.', 'The drum at the centre anchors the dancers’ changing formation.']],
      [['원무 네 명', 'Four principal dancers'], ['원무가 먼저 북을 둘러 돌며 춤을 시작합니다.', 'Four principal dancers enter first and circle the drum.']],
      [['협무 네 명', 'Four supporting dancers'], ['협무의 노래와 원무의 북춤이 맞물리는 대목을 살펴보세요.', 'Listen for the supporting dancers’ singing as the principals strike the drum.']],
    ],
  },
  hallyangchum: {
    headline: ['부채 끝을 따라 읽는 홀춤', 'A solo dance at the tip of a fan'],
    guide: ['손끝과 옷자락의 움직임', 'Reading the fan, the robe and the pause'],
    chapters: [
      [['부채', 'The fan'], ['부채를 펴고 메고 어르는 손동작을 따라가 보세요.', 'Follow the hand as it opens, carries and plays with the fan.']],
      [['도포자락', 'The robe'], ['춤꾼이 팔을 움직일 때 도포자락이 선을 이어 그립니다.', 'The robe continues each line drawn by the dancer’s arm.']],
      [['춤꾼의 호흡', 'The dancer’s phrasing'], ['몸짓을 잠시 거두었다 풀어낼 때 절제와 즉흥이 함께 드러납니다.', 'Pauses and releases make space for both restraint and improvisation.']],
    ],
  },
};

const galleryNotes = {
  yaryu: {
    title:['가까이 보는 탈, 넓게 보는 놀이판','The mask up close, the whole playing space'],
    labels:[['두 인물의 재담','An exchange in masks'],['춤꾼 한 사람의 몸짓','A single figure at the centre'],['한 마당에 모인 탈','The masked ensemble']],
  },
  hakchum: {
    title:['흰 소매가 그리는 대열','A formation traced by white sleeves'],
    labels:[['펼쳐진 소매','Open sleeves'],['위에서 본 대열','The formation from above'],['갓 아래 이어지는 팔사위','Arms in line beneath black hats']],
  },
  jisinbalgi: {
    title:['풍물패를 따라 마당으로','Into the courtyard with the ensemble'],
    labels:[['고깔과 장단','Headdresses and rhythm'],['작은북을 들어 올린 풍물패','Small drums held aloft'],['객석 앞의 마당','Playing before the audience']],
  },
  gomu: {
    title:['무원과 악사가 함께 만드는 북춤','The drum dance from both sides of the stage'],
    labels:[['북을 에워싼 소매','Sleeves around the drum'],['마당에 펼쳐진 대형','The dancers in formation'],['북춤을 받치는 반주','Accompanying the dance']],
  },
  hallyangchum: {
    title:['부채 끝에서 마당 전체까지','From the tip of a fan to the entire courtyard'],
    labels:[['도포 위로 펼친 부채','Fans above white robes'],['부채와 고갯짓','A fan and a bow'],['멀리서 본 춤꾼들','The dancers from above']],
  },
};

const masks = `<g stroke="currentColor" stroke-width="3" fill="none">
  ${[57,147,237,327].map((x,i)=>`<g transform="translate(${x} 64) rotate(${i%2?5:-6})">
    <g class="guide-mask" style="--beat:${i*120}ms"><path class="mask-edge" d="M-25-25 Q0-38 24-23 Q30 7 6 28 Q-5 36-22 10Z"/>
    <path d="M-17-6 Q-12-12-5-7 M3-7 Q10-14 16-8 M-2-6l-3 13 8-1 M-10 14 Q1 ${i%2?8:23} 12 13"/></g></g>`).join('')}</g>`;
const wings = `<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
  <path class="guide-wing" d="M26 83Q64 38 99 71Q119 83 130 51 M132 70Q165 28 196 59Q214 77 247 41 M262 72Q286 25 314 54Q335 73 359 48"/>
  <path class="guide-feather" d="M28 91Q66 59 97 81 M137 80Q170 43 194 69 M266 82Q286 47 311 65"/></g>`;
const homes = `<g stroke="currentColor" stroke-width="3" fill="none">
  <path class="guide-route" d="M84 76q36-24 80 0m49 0q37 23 79 0" pathLength="100"/>
  ${[60,188,317].map((x,i)=>`<g transform="translate(${x} 70)"><path class="guide-home" style="--beat:${i*180}ms" d="M-24-3L0-26 24-3 M-18-7V19H17V-7 M-5 19V5H5V19"/></g>`).join('')}</g>`;
const drum = `<g fill="none" stroke="currentColor" stroke-width="3">
  <ellipse cx="190" cy="67" rx="88" ry="42" stroke-dasharray="3 6"/><g class="guide-drum"><circle cx="190" cy="67" r="24"/><circle cx="190" cy="67" r="17"/></g>
  ${Array.from({length:8},(_,i)=>`<circle class="guide-dancer" style="--beat:${i*95}ms" cx="${190+88*Math.cos(i*Math.PI/4)}" cy="${67+42*Math.sin(i*Math.PI/4)}" r="6"/>`).join('')}</g>`;
const fan = `<g stroke="currentColor" stroke-width="2.5" fill="none">
  <path class="fan-paper" d="M190 110L102 65Q177-25 280 56L190 110Z"/>
  ${[[112,53],[130,39],[149,30],[171,24],[193,22],[214,25],[238,33],[261,43]].map(([x,y],i)=>`<path class="fan-rib" style="--beat:${i*65}ms" d="M190 110L${x} ${y}"/>`).join('')}
  <circle cx="190" cy="110" r="4" fill="currentColor"/></g>`;
const illustrations = {yaryu:masks,hakchum:wings,jisinbalgi:homes,gomu:drum,hallyangchum:fan};

const coverMarks = {
  yaryu:'<path d="M13 29Q47 6 77 28Q84 63 48 83Q12 68 13 29Z"/><path d="M22 41Q32 31 41 41M51 41Q63 31 72 40M42 48L39 56 50 56M29 62Q47 72 65 61"/>',
  hakchum:'<path d="M7 62Q28 45 40 26Q38 45 47 55Q64 52 87 22Q77 54 50 69Q30 64 9 73"/><path d="M16 60Q29 56 39 48M54 58Q68 53 78 39"/>',
  jisinbalgi:'<circle cx="32" cy="48" r="17"/><circle cx="57" cy="55" r="17"/><path d="M16 29L35 13M53 34L74 16M29 64L26 79M55 72L52 83"/>',
  gomu:'<ellipse cx="48" cy="47" rx="31" ry="25"/><ellipse cx="48" cy="38" rx="22" ry="13"/><path d="M26 38V56Q48 71 70 56V38M32 48L37 59 44 51 51 63 58 52 65 57"/>',
  hallyangchum:'<path d="M47 77L8 44Q42-1 86 39L47 77Z"/><path d="M47 77L20 31M47 77L32 24M47 77L45 19M47 77L58 23M47 77L72 29"/>',
};

function duration(c, seconds) {
  const minutes = Math.floor(seconds / 60);
  return c.t(`${minutes}분 ${seconds % 60}초`, `${minutes}:${String(seconds % 60).padStart(2, '0')}`);
}

export function artIntro(c) {
  const {slug, t, v} = c, art = arts[slug], fee = feeFor(slug);
  const otherLanguage = c.lang === 'ko' ? 'en' : 'ko';
  const sections = [['overview',t('작품 소개','Story')], ['visual',t('관람 도해','Guide')],
    ['gallery',t('공연 사진','Photos')], ['watch',t('공연 영상','Film')], ['fees',t('요금 안내','Fees')]];
  const showsLabel = t('전승 종목별 공연','Browse the five performances');
  const showLinks = Object.entries(arts).map(([id,other])=>
    `<a class="work-${id}" href="${id}.html"${id===slug?' aria-current="page"':''}><svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">${coverMarks[id]}</svg><span>${escape(v(other.name))}</span></a>`
  ).join('');
  const switcher = `<details class="show-switcher"><summary>${t('공연 바꾸기','Choose a performance')}</summary>
    <nav aria-label="${showsLabel}">${showLinks}</nav></details>`;
  return `<div class="programme-cover"><div class="wrap programme-crumb">${crumbs(c)}${switcher}</div>
    <nav class="wrap programme-tabs" aria-label="${showsLabel}">${showLinks}</nav>
    <div class="wrap poster-spread">
      <div class="poster-type"><svg class="poster-mark" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${coverMarks[slug]}</svg><p class="poster-category">${escape(v(level(slug)))}<span aria-hidden="true"> / </span>${escape(v(art.kind))}</p>
        <h1>${escape(v(art.name))}</h1><p class="poster-alternate" lang="${otherLanguage}">${escape(art.name[c.lang==='ko'?1:0])}</p>
        <p class="poster-line">${escape(v(art.line))}</p>
        <div class="poster-actions">${button(inquiry(slug),t('이 공연 초청 문의','Invite this performance'),'poster-primary')}
          <a class="poster-film-link" href="#watch"><span class="poster-play" aria-hidden="true">▶</span>${t('공연 영상','Watch film')} <span>${duration(c,art.seconds)}</span></a></div>
      </div>
      <figure class="poster-image">${photo(c,art.photos[0],{high:true,sizes:'(max-width: 720px) 100vw, 57vw'})}
        <figcaption>${t('동래민속예술축제','Dongnae Folk Arts Festival')} <span aria-hidden="true">·</span> <time datetime="2022-05-07">2022.05.07</time></figcaption></figure>
    </div>
    <div class="wrap programme-ticket"><div class="ticket-fee"><span>${t('1인 관람 기준','Standard admission')}</span><strong>${amount(c,fee,'admission')}</strong></div>
      <div class="ticket-fee"><span>${t('초청 공연 1회','One engagement')}</span><strong>${amount(c,fee,'invitation')}</strong></div>
      <div class="ticket-format"><span>${t('초청 기본 편성','Standard format')}</span><p>${note(c,fee)}</p></div></div></div>
    <nav class="programme-navigation" aria-label="${t('공연 상세 목차','Performance contents')}"><div class="wrap">${sections.map(([id,label])=>`<a href="#${id}">${label}</a>`).join('')}</div></nav>`;
}

export function artOverview(c) {
  const {t, slug, v} = c, art = arts[slug], item = c.data.heritage[slug];
  return `<section id="overview" class="wrap programme-story"><div class="programme-description"><p class="programme-kicker">${t('작품 소개','About this performance')}</p>
    <h2>${escape(v(programmeNotes[slug].headline))}</h2><p>${escape(item.desc)}</p>
    <a class="text-link" href="${escape(info(art.intro))}">${t('협회 종목 해설','Association notes')}</a></div>
    <aside class="viewing-points"><h3>${t('눈여겨볼 대목','What to watch for')}</h3><ul>${item.points.map(s=>`<li>${escape(s)}</li>`).join('')}</ul></aside></section>`;
}

export function artGuide(c) {
  const {t,v,slug}=c, guide=programmeNotes[slug];
  return `<section id="visual" class="programme-guide"><div class="wrap"><p class="programme-kicker">${t('관람 도해','Illustrated guide')}</p><h2>${escape(v(guide.guide))}</h2>
    <div class="notation-grid"><figure class="stage-diagram"><svg viewBox="0 0 380 135" aria-hidden="true" focusable="false">${illustrations[slug]}</svg>
      <figcaption>${guide.chapters.map(([label])=>`<span>${escape(v(label))}</span>`).join('')}</figcaption><button type="button" class="guide-replay" data-guide-replay hidden>↻ ${t('움직임 다시 보기','Replay motion')}</button></figure>
      <div class="programme-chapters">${guide.chapters.map(([label,desc],i)=>`<details name="guide-${slug}"${i===0?' open':''}><summary>${escape(v(label))}</summary><p>${escape(v(desc))}</p></details>`).join('')}</div>
    </div></div></section>`;
}

export function artGallery(c) {
  const {t,v,slug}=c, art=arts[slug], gallery=galleryNotes[slug];
  const plates = [1,0,2].map((index,position)=>{
    const key = art.photos[index], label = v(gallery.labels[index]), alt = v(media[key].alt);
    const sizes = position === 0 ? '(max-width: 720px) 93vw, 58vw' : '(max-width: 720px) 45vw, 29vw';
    return `<figure><a data-gallery-photo href="${c.asset('media/'+key+'.jpg')}" aria-label="${escape(t('사진 크게 보기','Enlarge photograph')+' · '+label)}">${photo(c,key,{sizes})}</a>
      <figcaption><strong>${escape(label)}</strong> <span>${escape(alt)}</span></figcaption></figure>`;
  }).join('');
  return `<section id="gallery" class="wrap programme-gallery"><header><div><p class="programme-kicker">${t('공연 사진','Performance photographs')}</p><h2>${escape(v(gallery.title))}</h2></div>
      <a class="text-link" href="${escape(media[art.photos[0]].post)}">${t('협회 사진 기록','Original gallery')}</a></header>
    <div class="programme-plates" data-photo-gallery>${plates}</div>
    <dialog class="photo-viewer" aria-label="${t('공연 사진 크게 보기','Enlarged performance photographs')}"><div class="viewer-shell">
      <div class="viewer-top"><strong>${escape(v(art.name))}</strong><button type="button" data-viewer-close>${t('닫기','Close')} ×</button></div>
      <figure><img data-viewer-image alt=""><figcaption data-viewer-caption></figcaption></figure>
      <div class="viewer-nav"><button type="button" data-viewer-prev aria-label="${t('이전 사진','Previous photograph')}">←</button><span data-viewer-count role="status"></span><button type="button" data-viewer-next aria-label="${t('다음 사진','Next photograph')}">→</button></div>
    </div></dialog></section>`;
}

export function artFilm(c) {
  const {t,v,slug}=c, art=arts[slug];
  const title=v(art.name)+' · '+t('공연 영상','Performance film');
  return `<section id="watch" class="programme-screen"><div class="wrap screen-grid"><div class="screen-copy"><p class="programme-kicker">${t('공연 영상','Performance film')}</p>
    <h2>${t('영상으로 보는 ','Watch ')}${escape(v(art.name))}</h2>
    <p>Smile In-Mind <span aria-hidden="true">·</span> ${duration(c,art.seconds)}</p>
    <a href="https://www.youtube.com/watch?v=${art.video}">${t('YouTube에서 보기','Watch on YouTube')} ↗</a>
    <a href="films.html">${t('협회 영상관','Association film room')} →</a>
    <a href="${escape(connection.youtube)}">${t('협회 YouTube 채널의 더 많은 영상','More videos on the association’s YouTube channel')} ↗</a></div>
    <div class="video-block performance-player"><div class="film-stage" data-film-stage>
      ${photo(c,art.photos[1],{sizes:'(max-width: 720px) 93vw, 60vw',decorative:true})}
      <button class="film-start" type="button" hidden data-video="${art.video}" data-title="${escape(title)}" aria-label="${escape(title+' · '+t('재생','Play'))}"><span aria-hidden="true">▶</span></button>
      <span class="film-duration">${duration(c,art.seconds)}</span></div>
      <p>${t('표지 사진 · 협회 동래민속예술축제 기록','Cover photograph · association festival archive')}</p></div></div></section>`;
}
