import { readFileSync } from 'node:fs';

// The keyword plan made when the site was first designed (부산민속예술보존협회/03_키워드_검색전략), kept in
// src/content/search-keywords.json: one entry per page with its audience, priority (1 or 2), main phrase, the Korean and
// English phrases people search, and the fixed question to ask AI answers. Entries with "added" came later.
// The Korean title and description of each page carry its main phrase (the build warns if not), and the status board
// (board.html) lists every phrase with its place on the page and links to check it on each search engine and AI.
const plan = JSON.parse(readFileSync(new URL('./content/search-keywords.json', import.meta.url), 'utf8'));
export const searchTerms = plan.map(entry => ({ key: entry.slug, page: entry.slug, label: entry.audience, priority: entry.priority,
  added: entry.added || '', main: entry.main, mainEn: entry.mainEn, ko: entry.ko, en: entry.en, focus: entry.focus, question: entry.question }));

// Korean search titles for pages whose on-page heading is written for people already on the site.
// Each title is true to the page and carries that page's main phrase. The office can still override a title.
export const searchTitles = {
  index: '부산 동래 전통예술 공연 초청·체험',
  schools: '부산 학교 전통문화 체험·전통공연 초청',
  experiences: '부산 전통문화 체험 · 여행자·외국인 단체',
  outreach: '부산 찾아가는 전통공연 · 행사 전통공연 섭외',
  festivals: '축제 전통공연 섭외 · 길놀이·개막 무대',
  venues: '문화예술회관 전통공연 초청 · 극장 기획공연',
  international: '해외 문화원 한국 전통공연 초청 · 국제교류',
  groups: '기업행사 전통공연 · 부산 단체 전통문화 체험·관람',
  theater: '송유당 공연 · 부산민속예술관 공연안내·예매',
  rental: '송유당 대관 · 부산민속예술관 공연장',
  visit: '부산민속예술관 오시는 길·주차 (금강공원)',
  films: '동래학춤 영상 · 동래야류 외 다섯 마당 공연 영상',
  traditions: '동래 전승 종목 · 동래야류·동래학춤 외 3종',
  inquire: '공연 초청·체험 문의 · 빈 날짜 달력',
};

// Longer Korean descriptions where the page's own lead is too short for a search result.
export const searchDescriptions = {
  about: '1965년 창립한 부산민속예술보존협회는 국가무형유산 동래야류와 동래학춤·동래지신밟기·동래고무·동래한량춤을 전승합니다. 협회 활동, 공연 기록과 부산민속예술관(금강공원)을 소개합니다.',
  news: '부산민속예술보존협회의 공연 공지, 교육·체험 모집, 송유당 공연과 지난 공연 기록을 날짜순으로 확인하세요. 협회 공식 게시판의 새 글도 함께 모았습니다.',
  privacy: '공연 문의, 송유당 예매·대관 문의를 받을 때 모으는 정보 항목과 이용 목적, 보관 기간, 열람·삭제 요청 방법과 문의처를 안내합니다.',
};

// Where a visit came from, worked out from the referring site or a promotion link (utm_source).
// The site's tracker and the status board share these names.
export const sourceKinds = [
  ['naver', '네이버 검색'], ['blog', '블로그·카페'], ['google', '구글 검색'], ['daum', '다음 검색'],
  ['bing', '빙 검색'], ['other-search', '다른 검색'], ['ai', 'AI 답변(챗GPT 등)'], ['sns', 'SNS·메신저'],
  ['official', '협회 기존 홈페이지'], ['campaign', '홍보 링크'], ['direct', '직접 방문'], ['other', '다른 사이트'],
];
