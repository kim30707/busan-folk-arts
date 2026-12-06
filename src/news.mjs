import { board, official, history, connection } from './catalog.mjs';
import { escape } from './layout.mjs';

export const entries=[
 ['교육','Education','2026.09–2027.02','제50기 동래전통예술문화대학','50th Dongnae traditional arts course','9월 1일부터 이듬해 2월 26일까지 주 1회 수업입니다. 공지 수강료는 월 30,000원, 6개월 180,000원이며 방문 또는 전화로 접수합니다.','Weekly classes run from 1 September to 26 February. The published fee is ₩30,000 per month or ₩180,000 for six months. Apply by phone or in person.',board('education',29)],
 ['공연 기록','Past performance','2026.11.25','동래학춤 창작공연 「몽·몽·몽」','Dongnae Hakchum · Mong Mong Mong','국립부산국악원 연악당에서 열린 동래학춤 창작공연의 공식 안내입니다. 이 회차는 무료로 공지됐습니다.','The official notice for the Dongnae crane-dance production at Yeonakdang. This performance was advertised with free admission.',board('performance',69)],
 ['축제 기록','Festival archive','2026.09.19–20','동래민속예술축제','Dongnae Folk Arts Festival','다섯 종목을 비롯한 공연·전시·체험을 축제 프로그램에서 살펴볼 수 있습니다.','Browse the festival programme for performances, exhibits and hands-on activities.',board('performance',68)],
 ['교육 자료','Learning resource','상시','동래와 함께하는 부산의 민속예술','Folk arts of Busan · illustrated e-book','동래의 무형유산을 만화로 소개하는 협회 교육 자료입니다.','An illustrated introduction to the living heritage of Dongnae.',board('education',6)]
];
export function boardList(c,compact=false) {
  const {t}=c;
  return `<div class="news-list">${entries.slice(0,compact?3:entries.length).map(([kind,kindEn,date,ko,en,body,bodyEn,url])=>`<article><div class="news-meta"><span>${t(kind,kindEn)}</span><time>${date==='상시'?t(date,'Ongoing'):date}</time></div><h3><a href="${escape(url)}">${t(ko,en)}</a></h3>${compact?'':`<p>${t(body,bodyEn)}</p>`}</article>`).join('')}</div>`;
}
export function quickBoard(c) {
  const {t}=c;
  const links=[['fees',t('정찰가 한눈에 보기','Admission & hosting fees')],['inquire',t('공연·체험 문의','Performance enquiries')],['routes',t('동래 연계 여행','Explore the neighbourhood')],['visit',t('예술관 오시는 길','Getting to the centre')],['films',t('공연 영상관','Performance films')],['about',t('협회 소개','About the association')]];
  return `<section class="wrap home-desk" aria-label="${t('방문자 안내','Visitor services')}"><div><p class="overline">${t('예술관 안내','Plan your visit')}</p><h2>${t('자주 찾는 안내','Visitor essentials')}</h2><div class="quick-links">${links.map(([id,label])=>`<a href="${id}.html">${label}<span aria-hidden="true">↗</span></a>`).join('')}</div></div>
    <div><div class="desk-heading"><h2>${t('소식과 일정','News & calendar')}</h2><a class="text-link" href="news.html">${t('전체 보기','View all')}</a></div><div data-live-posts="compact"></div>${boardList(c,true)}</div></section>`;
}
