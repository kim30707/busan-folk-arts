import { readFileSync } from 'node:fs';

// The keyword plan made when the site was first designed (부산민속예술보존협회/03_키워드_검색전략), kept in
// src/content/search-keywords.json: one entry per page with its audience, priority (1 or 2), main phrase, the Korean and
// English phrases people search, and the fixed question to ask AI answers. Entries with "added" came later: the
// Songyudang and film pages on 9 December 2026, and the programme, calendar, association, heritage, itinerary and
// travel-trade pages on 10 December, when GPT and Gemini reviewed the plan and three phrases that did not fit were dropped.
// The Korean title and description of each page carry its main phrase (the build warns if not), and the status board
// (board.html) lists every phrase with its place on the page and links to check it on each search engine and AI.
const plan = JSON.parse(readFileSync(new URL('./content/search-keywords.json', import.meta.url), 'utf8'));
// The visiting-performance and arts-centre pages were folded into festivals and events (December 2026); their phrases
// are still tracked, on the page that now answers them.
const movedTo = { outreach: 'festivals', venues: 'festivals' };
export const searchTerms = plan.map(entry => ({ key: entry.slug, page: movedTo[entry.slug] || entry.slug, label: entry.audience, priority: entry.priority,
  added: entry.added || '', main: entry.main, mainEn: entry.mainEn, ko: entry.ko, en: entry.en, focus: entry.focus, question: entry.question }));

// Korean search titles for pages whose on-page heading is written for people already on the site.
// Each title is true to the page and carries that page's main phrase. The office can still override a title.
export const searchTitles = {
  index: '부산 동래 전통예술 공연 초청·체험',
  schools: '부산 학교 전통문화 체험·전통공연 초청',
  experiences: '부산 전통문화 체험 · 관광·여행 단체',
  festivals: '축제 전통공연 섭외 · 부산 찾아가는 전통공연',
  international: '해외 문화원 한국 전통공연 초청 · 국제교류',
  groups: '기업행사 전통공연 · 부산 단체 전통문화 체험·관람',
  theater: '송유당 공연 · 부산민속예술관 공연안내·예매',
  rental: '송유당 대관 · 부산민속예술관 공연장·연습실·야외마당',
  news: '공연·행사 일정 · 부산민속예술관 송유당 공연과 협회 행사 달력',
  programs: '부산 전통예술 공연·교육·체험 프로그램 · 전통문화 체험 8가지',
  about: '협회소개 · 부산민속예술보존협회와 부산민속예술관',
  visit: '부산민속예술관 오시는 길·주차 (금강공원)',
  films: '동래학춤 영상 · 홍보관 공식 영상·사진·언론보도',
  traditions: '동래 무형유산 안내 · 동래야류·동래학춤 외 3종',
  inquire: '공연·교육·체험 문의 · 골라 담아 한 번에 문의',
};

// Longer Korean descriptions where the page's own lead is too short for a search result.
export const searchDescriptions = {
  about: '사단법인 부산민속예술보존협회는 국가무형유산 동래야류와 부산광역시 무형유산 동래학춤·동래지신밟기·동래고무·동래한량춤을 보존·전승합니다. 무형유산 전수교육과 전통예술문화대학, 동래민속예술축제, 송유당 대관 운영을 소개합니다.',
  news: '송유당 대관 공연과 협회 일정, 보존회 기획공연, 외부 초청 행사를 한 달력에서 확인하세요. 일정을 누르면 공연일시·시각·장소·관람연령·관람료·예매·문의가 나옵니다.',
  festivals: '지역축제 초청공연, 개·폐막 공연, 기념행사와 문화행사까지. 부산 찾아가는 전통공연과 문화예술회관 전통공연 초청, 축제 전통공연 섭외를 부산민속예술보존협회에 문의하세요.',
  privacy: '공연 문의, 송유당 예매·대관 문의를 받을 때 모으는 정보 항목과 이용 목적, 보관 기간, 열람·삭제 요청 방법과 문의처를 안내합니다.',
};

// Where a visit came from, worked out from the referring site or a promotion link (utm_source).
// The site's tracker and the status board share these names.
export const sourceKinds = [
  ['naver', '네이버 검색'], ['blog', '블로그·카페'], ['google', '구글 검색'], ['daum', '다음 검색'],
  ['bing', '빙 검색'], ['other-search', '다른 검색'], ['ai', 'AI 답변(챗GPT 등)'], ['sns', 'SNS·메신저'],
  ['official', '협회 기존 홈페이지'], ['campaign', '홍보 링크'], ['direct', '직접 방문'], ['other', '다른 사이트'],
];
