// The fee board: every published fee as a card, the five traditions with their photographs,
// what can add to the base price, and the way to an automatic estimate on the enquiry page.
import { arts, board, services, inquiry, media } from './catalog.mjs';
import { escape, photo, questions } from './layout.mjs';
import { fees, feeGroup, selection, amount, note, policy, terms, feeQuestions } from './pricing.mjs';
import { feeAsOf } from './freshness.mjs';
import { learning } from './learning.mjs';
import { sheets } from './show-sheet.mjs';

const artPhoto = { yaryu:'mask-yard', hakchum:'crane', jisinbalgi:'village', gomu:'drum-yard', hallyangchum:'fan-close' };
const ask = key => escape(inquiry(feeGroup(key)) + '&offer=' + encodeURIComponent(key) + '#calendar');

const glyph = {
  pin:'<path d="M12 21s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/>',
  road:'<path d="M5 21 9 3m10 18L15 3M12 6v2m0 4v2m0 4v2"/>',
  spark:'<path d="M12 3v4m0 10v4M3 12h4m10 0h4M6 6l2.5 2.5m7 7L18 18M6 18l2.5-2.5m7-7L18 6"/>',
  gear:'<path d="M4 18h16M6 18V9l6-4 6 4v9M9 18v-5h6v5"/><path d="M3 9h3m12 0h3"/>',
};
const svg = key => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyph[key]+'</svg>';

function shortWon(c, value) {
  if (!Number.isFinite(value)) return c.t('사무국 확인','Contact office');
  return c.t((value >= 10000 && value % 10000 === 0 ? (value/10000).toLocaleString('ko-KR') + '만' : value.toLocaleString('ko-KR')) + '원', '₩' + value.toLocaleString('en-US'));
}

function card(c, row) {
  const {t,v} = c, group = row.invitation != null;
  const main = group
    ? '<p class="fb-price"><small>'+t('단체·초청 1회','Per engagement')+'</small><strong>'+amount(c,row,'invitation')+'</strong></p>'
    : '<p class="fb-price"><small>'+t('1인','Per person')+'</small><strong>'+amount(c,row,'admission')+'</strong></p>';
  const extraField=group?'admission':'invitation';
  const sub='<p class="fb-sub" data-optional-fee="'+row.key+'" data-field="'+extraField+'" data-applicable="'+(row[extraField]!=null)+'"'+(row[extraField]==null?' hidden':'')+'>'+
    (group?t('개별 회차 1인 ','Open session per person '):t('단체 초청 1회 ','Per engagement '))+amount(c,row,extraField)+'</p>';
  const actions = group
    ? '<button type="button" class="fb-add" data-quote-btn="'+row.key+'">'+t('+ 견적함 담기','+ Add to estimate')+'</button><a class="fb-ask" href="'+ask(row.key)+'">'+t('예상 금액 보기','See estimate')+' →</a>'
    : '<a class="fb-ask" href="news.html">'+t('회차별 공지 보기','See listings')+' →</a>';
  return '<article class="fb-card"><h3><a href="'+ask(row.key)+'">'+escape(v(row.name))+'</a></h3>'+main+sub+
    '<p class="fb-note">'+note(c,row)+'</p><div class="fb-actions">'+actions+'</div></article>';
}

function traditions(c) {
  const {t,v} = c;
  const cards = Object.keys(arts).map(key => {
    const row = selection('traditions').find(r => r.key === key), entry = learning[key], s = sheets[key];
    return '<article class="fb-art" data-art="'+key+'"><a class="fb-art-photo" href="'+key+'.html">'+
      photo(c, artPhoto[key], {sizes:'(max-width: 640px) 92vw, (max-width: 1050px) 45vw, 22vw', decorative:true})+
      '<span class="fb-art-name"><small>'+escape(v(arts[key].kind))+'</small>'+escape(v(arts[key].name))+'</span></a>'+
      '<div class="fb-art-body"><p class="fb-price"><small>'+t('단체 초청 1회','Group engagement')+'</small><strong>'+amount(c,row,'invitation')+'</strong></p>'+
      '<p class="fb-chips"><span>'+entry.minutes.join('~')+t('분',' min')+'</span><span>'+s.cast+t('명',' performers')+'</span><span>'+t('1인 관람 ','Seat ')+amount(c,row,'admission')+'</span></p>'+
      '<div class="fb-actions"><button type="button" class="fb-add" data-quote-btn="'+key+'">'+t('+ 견적함 담기','+ Add to estimate')+'</button><a class="fb-ask" href="'+ask(key)+'">'+t('예상 금액 보기','See estimate')+' →</a></div></div></article>';
  }).join('');
  return '<section class="fb-section fb-arts" id="fee-traditions" aria-labelledby="fb-arts-title"><div class="fb-wrap">'+
    '<div class="fb-head"><p class="fb-eyebrow">01 · '+t('전승 공연','Traditions')+'</p><h2 id="fb-arts-title">'+t('동래 다섯 마당 초청','Book one of the five')+'</h2>'+
    '<p>'+t('부산 시내 한 장소·한 회 공연 기준입니다. 카드를 누르면 공연 상세로 이동합니다.','Each fee covers one performance at one Busan venue. Open a card for the full performance page.')+'</p></div>'+
    '<div class="fb-art-grid">'+cards+'</div></div></section>';
}

function categories(c) {
  const {t,v} = c;
  return Object.entries(services).map(([key,service],i) => {
    const rows = selection(key);
    if (!rows.length) return '';
    const no = String(i+2).padStart(2,'0');
    return '<section class="fb-section fb-group" id="fee-'+key+'" aria-labelledby="fb-'+key+'-title"><div class="fb-wrap fb-group-grid">'+
      '<header class="fb-group-head"><figure>'+photo(c, service.photo, {sizes:'(max-width: 760px) 92vw, 24vw', decorative:true})+'</figure>'+
      '<p class="fb-eyebrow">'+no+' · '+rows.length+t('개 항목',' options')+'</p><h2 id="fb-'+key+'-title">'+escape(v(service.name))+'</h2><p>'+escape(v(service.title))+'</p>'+
      '<a class="fb-more" href="'+key+'.html">'+t('구성 안내 보기','About this programme')+' →</a></header>'+
      '<div class="fb-cards">'+rows.map(row => card(c,row)).join('')+'</div></div></section>';
  }).join('');
}

function extras(c) {
  const {t} = c;
  const items = [
    ['pin',t('기본 기준','The base fee'),t('부산 시내 한 장소에서 한 회 공연·체험을 기준으로 합니다.','One session at one venue in Busan.')],
    ['road',t('거리·지역','Distance and region'),t('부산 밖이나 먼 거리는 교통·숙박 등 추가 금액이 붙을 수 있습니다.','Travel and accommodation may be added outside Busan or over long distances.')],
    ['spark',t('행사 상황','Event conditions'),t('공연 횟수, 행사 시간, 공간 조건 등 상황에 따라 추가 금액이 붙을 수 있습니다.','Extra sessions, event hours or the space may add to the fee.')],
    ['gear',t('장비·추가 품목','Equipment and extras'),t('무대·음향·조명 장비와 재료 등 추가 품목은 별도 금액입니다.','Stage, sound and lighting equipment, materials and other extras are charged separately.')],
  ];
  return '<section class="fb-section fb-extra" id="fee-extra" aria-labelledby="fb-extra-title"><div class="fb-wrap">'+
    '<div class="fb-head"><p class="fb-eyebrow">'+t('추가 금액 안내','Extra charges')+'</p><h2 id="fb-extra-title">'+t('이럴 때는 금액이 더해질 수 있어요','When the fee can change')+'</h2></div>'+
    '<div class="fb-extra-grid">'+items.map(([icon,title,line],i) => '<div class="fb-extra-card'+(i?'':' is-base')+'"><span>'+svg(icon)+'</span><h3>'+title+'</h3><p>'+line+'</p></div>').join('')+'</div>'+
    '<p class="fb-extra-foot">'+t('추가 금액은 항목별로 미리 안내하고, 동의하신 뒤에 진행합니다.','Any extra is itemised in advance and goes ahead only with your agreement.')+'</p></div></section>';
}

function steps(c) {
  const {t} = c;
  const list = [
    [t('날짜·종목 고르기','Pick a date and programme'),t('문의 화면의 달력과 목록에서 선택','Use the calendar and list on the enquiry page')],
    [t('예상 금액 바로 확인','See the estimate at once'),t('인원·지역을 넣으면 자동으로 계산','It updates as you add group size and region')],
    [t('사무국 확정 견적','Confirmed quote'),t('추가 금액까지 항목별로 회신','The office replies with every item listed')],
    [t('공연·체험','Performance day'),t('합의한 편성으로 진행','Delivered as agreed')],
  ];
  return '<section class="fb-section fb-steps" aria-labelledby="fb-steps-title"><div class="fb-wrap">'+
    '<div class="fb-steps-copy"><p class="fb-eyebrow">'+t('예상 금액 계산','Instant estimate')+'</p><h2 id="fb-steps-title">'+t('날짜와 내용만 고르면 금액이 바로 보여요','Choose a date and a programme, and the estimate appears')+'</h2>'+
    '<a class="fb-cta" href="inquire.html#calendar">'+t('예상 금액 계산하기','Calculate an estimate')+' →</a></div>'+
    '<ol class="fb-step-list">'+list.map(([title,line]) => '<li><strong>'+title+'</strong><span>'+line+'</span></li>').join('')+'</ol></div></section>';
}

export function feeBoard(c) {
  const {t,v} = c;
  const artRows = Object.keys(arts).map(key => fees.find(r => r.key === key));
  const fromShow = Math.min(...artRows.map(r => r.invitation).filter(Number.isFinite));
  const fromWorkshop = Math.min(...selection('experiences').map(r => r.admission).filter(Number.isFinite));
  const groups = [['traditions',t('전승 공연','Traditions'),5],...Object.entries(services).map(([k,s]) => [k,v(s.name),selection(k).length])];
  const credit = '<p class="fb-credit">'+t('사진: 제57주년 동래민속예술축제(2022.05.07) · ','Photographs: Dongnae Folk Arts Festival, 7 May 2022 · ')+
    '<a href="'+escape(media.mask.post)+'">'+t('협회 사진 기록','association photo archive')+' ↗</a></p>';
  return '<div class="fee-board">'+
    '<header class="fb-hero"><div class="fb-wrap"><p class="fb-eyebrow">FIXED FEES · '+fees.length+t('개 항목 공개',' published fees')+'</p>'+
    '<h1>'+t('공연·체험 정찰가','Performance and workshop fees')+'</h1>'+
    '<p class="fb-lead">'+t('모든 공연·체험의 기본 금액을 공개합니다. 날짜와 내용을 고르면 문의 화면에서 예상 금액이 바로 계산됩니다.','Every base fee is published. Pick a date and a programme on the enquiry page and the estimate is calculated for you.')+'</p>'+
    (feeAsOf ? '<p class="fb-asof">'+t('요금 기준일 ','Fees as of ')+'<time datetime="'+feeAsOf+'">'+feeAsOf.replaceAll('-','.')+'</time></p>' : '')+'<dl class="fb-stats"><div><dt>'+t('공연 초청','Performances')+'</dt><dd data-fee-min="traditions">'+shortWon(c,fromShow)+(Number.isFinite(fromShow)?t('부터',' and up'):'')+'</dd></div>'+
    '<div><dt>'+t('체험 1인','Workshops per person')+'</dt><dd data-fee-min="experiences">'+shortWon(c,fromWorkshop)+(Number.isFinite(fromWorkshop)?t('부터',' and up'):'')+'</dd></div>'+
    '<div><dt>'+t('기본 기준','Base')+'</dt><dd>'+t('부산 시내 한 장소·한 회','One session, one Busan venue')+'</dd></div></dl>'+
    '<div class="fb-hero-actions"><a class="fb-cta" href="inquire.html#calendar">'+t('예상 금액 계산하기','Calculate an estimate')+' →</a><a class="fb-link" href="#fee-extra">'+t('추가 금액 안내','Extra charges')+' ↓</a></div></div></header>'+
    '<nav class="fb-jumps" aria-label="'+t('요금 분류','Fee categories')+'"><div class="fb-wrap">'+groups.map(([key,name,count]) => '<a href="#fee-'+key+'">'+escape(name)+'<b>'+count+'</b></a>').join('')+'</div></nav>'+
    traditions(c)+categories(c)+extras(c)+steps(c)+questions(c,feeQuestions(c))+
    '<section class="fb-section fb-policy"><div class="fb-wrap">'+policy(c)+terms(c)+
    '<p class="fb-course">'+t('모집 중인 정규 문화대학 강좌는 공지된 수강료를 적용합니다.','The continuing education course follows its published tuition.')+' <a href="'+escape(board('education',29))+'">'+t('문화대학 수강 안내','Course tuition and enrolment')+' ↗</a></p>'+credit+'</div></section></div>';
}
