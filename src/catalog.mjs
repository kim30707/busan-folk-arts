import { readFileSync } from 'node:fs';

function readContent(name) {
  return JSON.parse(readFileSync(new URL(`./content/${name}.json`, import.meta.url), 'utf8'));
}

export const content = { ko: readContent('ko'), en: readContent('en') };
export const media = readContent('media');
export const connection = readContent('connection');
export const org = ['부산민속예술보존협회', 'Busan Folklore Conservation Association'];
export const hall = ['부산민속예술관', 'Busan Folk Arts Center'];
export const address = ['부산광역시 동래구 우장춘로 195-46', '195-46 Ujangchun-ro, Dongnae-gu, Busan'];
export const email = '92@pusanminsok.or.kr';
export const phone = '051-555-0092';
export const tel = 'tel:+82515550092';
export const official = 'https://www.busanminsok.or.kr/';
export const board = (table, id) => `${official}bbs/board.php?bo_table=${table}${id ? `&wr_id=${id}` : ''}`;
export const info = (page) => `${official}bbs/content.php?co_id=${page}`;
export const map = info('map');
export const notices = board('performance');
export const history = board('history');

export const arts = {
  yaryu: {
    name: ['동래야류', 'Dongnae Yaryu'], kind: ['탈놀이', 'Mask theatre'], filter: 'mask',
    line: ['탈을 쓴 말뚝이가 춤과 재담으로 양반을 놀립니다.', 'A masked servant takes the upper classes to task with wit and dance.'],
    photos: ['mask', 'mask-play', 'mask-yard'], intro: 'yaintro', video: '7KE5X_Nx_44', seconds: 89,
    related: ['schools', 'festivals', 'international'],
  },
  hakchum: {
    name: ['동래학춤', 'Dongnae Hakchum'], kind: ['학춤', 'Crane dance'], filter: 'dance',
    line: ['흰 도포의 너른 소매가 학의 두 날개처럼 펼쳐집니다.', 'Wide white sleeves open and fold like the wings of a crane.'],
    photos: ['crane', 'crane-above', 'crane-line'], intro: 'hakintro', video: 'nCm5zue2MqM', seconds: 66,
    related: ['experiences', 'venues', 'schools'],
  },
  jisinbalgi: {
    name: ['동래지신밟기', 'Dongnae Jisinbalgi'], kind: ['풍물·민속의례', 'Village ritual'], filter: 'ritual',
    line: ['풍물패가 집집을 돌며 장단과 소리로 한 해의 안녕을 빕니다.', 'A travelling ensemble offers New Year blessings through music and ritual.'],
    photos: ['village', 'village-drums', 'village-yard'], intro: 'jiintro', video: 'uoBjZq4iJ1s', seconds: 64,
    related: ['festivals', 'outreach', 'groups'],
  },
  gomu: {
    name: ['동래고무', 'Dongnae Gomu'], kind: ['북춤', 'Drum dance'], filter: 'dance',
    line: ['큰 북을 에워싼 무원들의 섬세한 손짓이 북소리로 이어집니다.', 'Dancers circle a large drum, their delicate gestures giving way to strong beats.'],
    photos: ['drum', 'drum-yard', 'musicians'], intro: 'gomuintro', video: 'wRsMG6iLU1k', seconds: 66,
    related: ['venues', 'outreach', 'festivals'],
  },
  hallyangchum: {
    name: ['동래한량춤', 'Dongnae Hallyangchum'], kind: ['부채를 든 홀춤', 'Improvised solo dance'], filter: 'dance',
    line: ['부채를 펴고 도포자락을 놀리며 춤꾼의 호흡대로 장단을 탑니다.', 'A fan and a flowing robe follow the dancer’s own phrasing of the rhythm.'],
    photos: ['fan', 'fan-close', 'fan-above'], intro: 'hanintro', video: 'GKEtTOM4p4Y', seconds: 63,
    related: ['venues', 'groups', 'outreach'],
  },
};

export const services = {
  schools: { name: ['학교·교육기관', 'Schools & educators'], title: ['학교 공연과 현장체험', 'School performances & visits'], photo: 'mask-play', related: ['yaryu', 'hakchum'], cases: ['schoolGaya', 'schoolSuan'] },
  experiences: { name: ['여행·체험', 'Travel & workshops'], title: ['여행자를 위한 전통예술 체험', 'Folk arts for visitors'], photo: 'crane-line', related: ['hakchum', 'yaryu'], cases: ['workshops','festivalWorkshop'] },
  outreach: { name: ['찾아가는 공연', 'Community events'], title: ['행사장으로 찾아가는 공연', 'Performances at your event'], photo: 'village-yard', related: ['jisinbalgi', 'yaryu', 'gomu'], cases: ['outdoor', 'procession'] },
  festivals: { name: ['축제·길놀이', 'Festivals & processions'], title: ['축제 무대와 길놀이', 'Festival stages & processions'], photo: 'village-drums', related: ['yaryu', 'jisinbalgi'], cases: ['procession', 'andong'] },
  venues: { name: ['극장·문화예술회관', 'Theatres & arts centres'], title: ['극장·문화예술회관 초청', 'Presenting Dongnae on stage'], photo: 'drum', related: ['hakchum', 'gomu', 'hallyangchum'], cases: ['stage', 'theatre'] },
  international: { name: ['해외 초청·국제교류', 'International exchanges'], title: ['해외 초청과 국제교류', 'International invitations'], photo: 'mask', related: ['yaryu', 'hakchum'], cases: ['indonesia'] },
  groups: { name: ['기업·단체', 'Companies & groups'], title: ['기업행사와 단체 관람', 'Company events & group visits'], photo: 'fan', related: ['hallyangchum', 'gomu'], cases: ['convention', 'joint'] },
};

const year = (y) => `${history}&sca=${y}`;
export const cases = {
  schoolGaya: ['2025.07.11', ['가야여자중학교 동래야류 방문공연', 'Dongnae Yaryu at Gaya Girls’ Middle School'], year(2025)],
  schoolSuan: ['2025.10.29', ['수안초등학교 학예발표 동래야류', 'Dongnae Yaryu at Suan Elementary School'], year(2025)],
  workshops: ['2025.10.25–26', ['부산종합예술제 동래학춤 체험부스', 'Crane dance activity booth at the Busan arts festival'], year(2025)],
  festivalWorkshop: ['2023', ['제58주년 동래민속예술축제 의상·악기·탈 체험 안내', 'Costumes, instruments and mask activities in the 2023 festival programme'], board('notice',95)],
  outdoor: ['2025.06.28', ['용두산공원 동래고무·동래지신밟기', 'Drum dance and village ritual at Yongdusan Park'], year(2025)],
  procession: ['2025.10.24', ['동래읍성역사축제 길놀이', 'Dongnae Eupseong History Festival procession'], year(2025)],
  andong: ['2025.10.03', ['안동국제탈춤페스티벌 동래야류', 'Dongnae Yaryu at the Andong Maskdance Festival'], year(2025)],
  stage: ['2026.11.25', ['국립부산국악원 연악당, 동래학춤 창작공연 「몽·몽·몽」 공연안내', 'Programme notice for Dongnae Hakchum at Yeonakdang, Busan National Gugak Center'], board('performance', 69)],
  theatre: ['2025.10.12', ['동래문화회관 동래학춤 공연', 'Dongnae Hakchum at Dongnae Cultural Center'], year(2025)],
  indonesia: ['2024.11.13–20', ['인도네시아 동래야류 공연', 'Dongnae Yaryu performances in Indonesia'], year(2024)],
  convention: ['2025.10.25', ['도모헌 사회참여예술 컨벤션 한량춤', 'Hallyangchum at a participatory arts convention at Domoheon'], year(2025)],
  joint: ['2026.05.03', ['부산민속예술관 무형유산 합동공개행사', 'Joint heritage presentation at the Busan Folk Arts Center'], board('performance', 59)],
};

export const booklets = [
  { image: 'festival-2026', date: ['2026.09.19–20', '19–20 Sep 2026'], title: ['동래민속예술축제', 'Dongnae Folk Arts Festival'], ref: 68 },
  { image: 'ritual-2026', date: ['2026.09.04–05', '4–5 Sep 2026'], title: ['성주신을 울러메고, 세병교 넘어', 'Carrying the House Guardian across Sebyeong Bridge'], ref: 67 },
  { image: 'joint-2026', date: ['2026.05.03', '3 May 2026'], title: ['부산시지정 무형유산 합동공개행사', 'Joint Presentation of Busan Intangible Heritage'], ref: 59 },
];

export const slides = [
  { art: 'hallyangchum', image: 'fan-close', intro: ['부채와 도포자락으로 그리는 동래의 풍류.', 'A folding fan traces the rhythm of a solo dance.'] },
  { art: 'gomu', image: 'drum-yard', intro: ['큰북을 에워싼 여덟 무원의 북춤.', 'Eight dancers circle a great drum.'] },
  { art: 'hakchum', image: 'crane', intro: ['흰 도포의 소매로 펼치는 학의 날갯짓.', 'White sleeves unfold like a crane’s wings.'] },
  { art: 'yaryu', image: 'mask', intro: ['춤과 재담으로 양반을 풍자하는 탈놀이.', 'Masked dancers poke fun at the gentry with jokes and dance.'] },
  { art: 'jisinbalgi', image: 'village', intro: ['풍물패가 집집을 돌며 한 해의 복을 빕니다.', 'A percussion troupe goes door to door offering New Year blessings.'] },
];
export const sections = readContent('sections');
export const pages = ['index', ...Object.keys(arts), ...Object.keys(services), ...Object.keys(sections), 'visit', 'inquire'];
export const inquiry = (key = 'general') => `inquire.html?program=${encodeURIComponent(key)}`;
export const level = (key) => key === 'yaryu' ? ['국가무형유산', 'National intangible heritage'] : ['부산광역시 무형유산', 'Busan intangible heritage'];
export const tr = (lang, values) => values[lang === 'ko' ? 0 : 1];
