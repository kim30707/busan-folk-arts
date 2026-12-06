import { arts, info, level, media } from './catalog.mjs';
import { escape, photo, questions } from './layout.mjs';
import { feeFor, amount, note, policy, terms, costQuestion } from './pricing.mjs';
import { artGallery, artGuide, artFilm } from './spotlight.mjs';
import { audiences, learning, artQuestions } from './learning.mjs';
import { showSheet, showTags, showStory } from './show-sheet.mjs';

const icons = {
  school:'<path d="m2 9 10-5 10 5-10 5zM6 11v5q6 5 12 0v-5m3-2v7"/>',
  company:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V5h8v3M3 12q9 5 18 0m-11 0h4v3h-4z"/>',
  festival:'<path d="M4 21V3m0 2c5-5 9 5 16 0v10c-7 4-11-5-16 0"/>',
  venue:'<path d="M3 4h18v16H3zM5 5c0 6 2 8 5 9l-5 4M19 5c0 6-2 8-5 9l5 4M3 20h18"/>',
  family:'<circle cx="9" cy="7" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M2 20a7 7 0 0 1 14 0m-1-5a5 5 0 0 1 7 5"/>',
  international:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4.2" ry="9"/><path d="M3 12h18M5 7h14M5 17h14"/>',
  meaning:'<path d="M12 20S3 14 3 8a4.6 4.6 0 0 1 9-1 4.6 4.6 0 0 1 9 1c0 6-9 12-9 12Z"/>',
  action:'<path d="m4 18 4-8 4 4 3-9 5 3m-5-3 1 5"/>',
};
const relatedFees = {
  yaryu:['experiences.mask-story','experiences.paper-mask','festivals.opening'],
  hakchum:['experiences.crane','schools.narrated','venues.double'],
  jisinbalgi:['outreach.procession','festivals.parade','experiences.rhythm'],
  gomu:['experiences.drum-costume','venues.double','groups.company'],
  hallyangchum:['venues.solo','groups.company','international.delegation'],
};
function icon(key) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>';
}
const artLink = (slug, extra='') => 'inquire.html?program='+slug+'&amp;offer='+slug+extra+'#calendar';
const programmeExamples = {
  schools:[['yaryu','school'],['hakchum','school']],
  experiences:[['hakchum','family'],['yaryu','family']],
  outreach:[['jisinbalgi','festival'],['hallyangchum','festival']],
  festivals:[['gomu','festival'],['jisinbalgi','festival']],
  venues:[['hallyangchum','venue'],['gomu','venue']],
  international:[['jisinbalgi','international'],['hakchum','international']],
  groups:[['jisinbalgi','company'],['hallyangchum','company']],
  programs:[['yaryu','school'],['jisinbalgi','company'],['gomu','festival'],['hallyangchum','venue'],['hakchum','family'],['jisinbalgi','international']],
};
export function exampleLinks(c, group) {
  const options=programmeExamples[group];
  if (!options) return '';
  return '<section class="example-links wrap"><h2>'+c.t('이런 초청은 어떨까요?','Ideas for your invitation')+'</h2><div>'+options.map(([slug,audience])=>{
    const entry=learning[slug], [title]=c.v(entry.scenes[audience]);
    return '<a href="'+slug+'.html#example-'+audience+'">'+photo(c,entry.feature,{sizes:'78px',decorative:true})+
      '<span><small>'+escape(c.v(audiences[audience]))+' · '+escape(c.v(arts[slug].name))+'</small><strong>'+escape(title)+'</strong></span><b aria-hidden="true">↗</b></a>';
  }).join('')+'</div></section>';
}
function hero(c) {
  const {slug,t,v}=c, work=arts[slug], entry=learning[slug];
  const others=Object.entries(arts).map(([key,item])=>'<a href="'+key+'.html"'+(key===slug?' aria-current="page"':'')+'>'+escape(v(item.name))+'</a>').join('');
  return '<header class="learning-hero" id="overview"><div class="learn-wrap"><div class="learn-breadcrumb"><a href="traditions.html">'+t('전승 종목','Traditions')+'</a><span aria-hidden="true">/</span><span>'+escape(v(work.name))+'</span>'+
    '<details class="show-switcher"><summary>'+t('다른 공연','All performances')+'</summary><nav aria-label="'+t('종목 선택','Choose a tradition')+'">'+others+'</nav></details></div>'+
    '<div class="learn-cover"><div class="learn-title"><p class="learn-category">'+t('부산 동래','Dongnae, Busan')+' · '+escape(v(level(slug)))+'</p><h1>'+escape(v(work.name))+'</h1>'+
    '<p class="learn-subtitle">'+escape(v(entry.subtitle))+'</p>'+showTags(c)+'<p class="learn-meaning" id="sec-points">'+escape(v(entry.meaning))+'</p>'+
    '<div class="learn-actions"><a class="learn-primary" href="#audiences">'+t('우리 단체 초청 예시','Explore group ideas')+' ↓</a><a class="learn-secondary" href="#watch"><i aria-hidden="true">▶</i> '+t('공연 영상','Watch film')+'</a></div>'+
    '</div>'+
    '<figure class="learn-cover-photo">'+photo(c,entry.hero,{high:true,sizes:'(max-width: 700px) 100vw, 57vw'})+'<figcaption><a href="'+escape(media[entry.hero].post)+'">'+t('동래민속예술축제 · 협회 기록 사진','Dongnae Folk Arts Festival · association archive')+' ↗</a></figcaption></figure></div>'+
    showSheet(c)+'</div></header>';
}
// Every group at a glance, like a cast board: the recommended group large with its photograph, the rest as cards that open an enquiry.
function groupExamples(c) {
  const {slug,t,v}=c, entry=learning[slug];
  const rest=Object.keys(audiences).filter(k=>k!==entry.first);
  const [title,activity,meaning]=v(entry.scenes[entry.first]);
  const best='<article class="board-best" id="example-'+entry.first+'" data-audience-example="'+entry.first+'">'+
    '<figure>'+photo(c,entry.feature,{sizes:'(max-width: 760px) 100vw, 50vw'})+'<figcaption>'+t('협회 공연 기록','Association performance archive')+'</figcaption></figure>'+
    '<div class="board-best-body"><p class="board-tag"><b>BEST</b>'+icon(entry.first)+escape(v(audiences[entry.first]))+'</p><h3>'+escape(title)+'</h3>'+
    '<dl><div><dt>'+icon('action')+t('함께하는 활동','Activity')+'</dt><dd>'+escape(activity)+'</dd></div><div><dt>'+icon('meaning')+t('이 자리에 담는 뜻','Meaning for the group')+'</dt><dd>'+escape(meaning)+'</dd></div></dl>'+
    '<a class="learn-primary" href="'+artLink(slug,'&amp;audience='+entry.first)+'">'+t('이 구성으로 빈 일정 문의','Ask about this format and dates')+' →</a></div></article>';
  const cards=rest.map((key,i)=>{
    const [cardTitle]=v(entry.scenes[key]);
    return '<a class="board-card" id="example-'+key+'" data-audience-example="'+key+'" href="'+artLink(slug,'&amp;audience='+key)+'" style="--i:'+i+'">'+
      '<span class="board-icon">'+icon(key)+'</span><small>'+escape(v(audiences[key]))+'</small><strong>'+escape(cardTitle)+'</strong>'+
      '<span class="board-go">'+t('이 구성으로 문의','Enquire')+' <i aria-hidden="true">→</i></span></a>';
  }).join('');
  return '<section class="learn-audiences group-board" id="audiences" aria-labelledby="audiences-title"><div class="learn-wrap">'+
    '<div class="board-head"><p class="board-eyebrow">FOR YOUR GROUP</p><h2 id="audiences-title">'+t('우리 단체라면','For your group')+'</h2></div>'+
    best+'<div class="board-cards">'+cards+'</div>'+
    '<p class="learn-footnote">'+t('초청 구성 예시입니다. 편성은 단체의 연령, 공간, 일정에 맞춰 사무국과 조율합니다.','Suggested formats. Staging is agreed with the office for your audience, venue and date.')+'</p></div></section>';
}
function feeGuide(c) {
  const {slug,t,v}=c, row=feeFor(slug);
  const priceRow=key=>{
    const item=feeFor(key);
    return '<tr><th scope="row">'+escape(v(item.name))+'</th><td>'+amount(c,item,'admission')+'</td><td>'+amount(c,item,'invitation')+'</td><td><button type="button" class="learn-add" data-quote-btn="'+key+'">'+t('+ 견적함 담기','+ Add to estimate')+'</button></td></tr>';
  };
  return '<section class="learn-fees" id="sec-fees"><div class="learn-wrap" id="fees"><h2>'+t('공연 초청·관람 요금','Hosting and admission')+'</h2><div class="learn-prices"><div><small>'+t('1인 관람 기준','Per person')+'</small><strong>'+amount(c,row,'admission')+'</strong></div><div><small>'+t('단체 초청 1회','One group engagement')+'</small><strong>'+amount(c,row,'invitation')+'</strong></div></div>'+
    '<p>'+note(c,row)+'</p><div class="learn-actions"><a class="learn-primary" href="'+artLink(slug)+'">'+t('빈 일정 확인·공연 문의','Check dates and enquire')+' →</a><button class="learn-add" type="button" data-quote-btn="'+slug+'">'+t('+ 견적함 담기','+ Add to estimate')+'</button></div>'+
    '<details class="learn-disclosure"><summary>'+t('연계 프로그램 요금과 정찰제 기준','Related fees and pricing policy')+'</summary>'+policy(c)+'<div class="edition-table-wrap"><table class="editorial-table"><thead><tr>'+
    [t('연계 프로그램','Related option'),t('1인','Per person'),t('단체 1회','Per group'),t('견적','Estimate')].map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+relatedFees[slug].map(priceRow).join('')+
    '</tbody></table></div>'+terms(c)+'<a class="guide-link" href="fees.html">'+t('전체 요금표','All fees')+' →</a></details></div></section>';
}
export function audienceGuide(c, drawings, dialogs) {
  const {slug,t}=c, entry=learning[slug];
  const guideLinks=[['points',t('특징','Highlights')],['learn',t('배움·체험','Learn & try')],['compare',t('비교','Compare')],['audiences',t('단체별 예시','Group ideas')],['visual',t('관람 도해','Visual guide')],['gallery',t('사진','Photos')],['watch',t('영상','Film')],['fees',t('초청료','Fees')]];
  const poster=c.asset('media/editorial/'+entry.poster+'.webp');
  const detail=drawings ? '<div class="learn-diagrams learn-wrap">'+drawings+'</div>' : '';
  return '<article class="editorial learning-page performance-page edition-'+slug+' work-'+slug+'">'+hero(c)+
    '<nav class="learning-nav" aria-label="'+t('공연 안내 목차','Performance guide navigation')+'"><div class="learn-wrap">'+guideLinks.map(([id,label])=>'<a href="#'+id+'">'+label+'</a>').join('')+'</div></nav>'+
    showStory(c)+groupExamples(c)+artGuide(c)+detail+'<div id="sec-gallery">'+artGallery(c)+'</div><div class="learn-wrap learn-credits"><a class="guide-link" href="'+escape(info(arts[slug].intro))+'">'+t('협회 종목 해설','Association heritage notes')+' ↗</a>'+
    '<a class="guide-link" href="'+poster+'" data-enlarge="'+poster+'" data-caption="'+escape(c.v(arts[slug].name)+t(' · 공연 안내 포스터',' · editorial poster'))+'">'+t('공연 포스터 확대','Enlarge poster')+' ↗</a></div>'+
    artFilm(c)+feeGuide(c)+questions(c,[...artQuestions(c),...costQuestion(c,slug),...c.data.heritage[slug].facts])+dialogs+'</article>';
}
