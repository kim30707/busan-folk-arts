// What a presenter or parent looks for on a performance page: the facts at a glance,
// what makes the work special, what it teaches, how to try it and how it differs from the others.
// Every line restates the association's programme notes, fee notes or the heritage descriptions.
import { arts, level } from './catalog.mjs';
import { escape } from './layout.mjs';
import { feeFor, amount, note } from './pricing.mjs';
import { audiences, learning } from './learning.mjs';

const order = ['yaryu','hakchum','jisinbalgi','gomu','hallyangchum'];

export const sheets = {
  yaryu: {
    tags:[['탈놀이','mask theatre'],['말뚝이','Malttugi'],['풍자','satire'],['굿거리장단','gutgeori rhythm']],
    cast:8, crew:['연희·반주','players and musicians'], space:['야외 마당·무대','Courtyard or stage'], prop:['탈','Masks'],
    points:[
      [['말뚝이의 큰 탈과 입담','Malttugi’s big mask and quick tongue'],['하인 말뚝이가 양반 앞에서 거침없이 말을 건넵니다.','A servant speaks his mind to the aristocrats.']],
      [['굿거리장단에 맞춘 덧배기춤','Deotbaegi dance to the gutgeori rhythm'],['탈을 쓴 채 동래 덧배기춤과 배김사위를 춥니다.','The masked players dance Dongnae’s deotbaegi steps.']],
      [['웃음으로 비튼 양반 사회','Laughter aimed at the aristocracy'],['양반과 서민의 관계를 익살스러운 몸짓으로 풀어냅니다.','Comic gestures play out the gap between classes.']],
    ],
    learn:[
      [['국어','Language'],['같은 말도 누가 하느냐에 따라 뜻이 달라지는 풍자를 읽어요.','Read satire: the same words change with the speaker.']],
      [['미술','Art'],['고정된 탈도 몸의 각도에 따라 표정이 달라 보이는 걸 발견해요.','See a fixed mask change expression as the head turns.']],
      [['음악·체육','Music and movement'],['굿거리장단에 맞춘 덧배기춤의 박을 몸으로 느껴요.','Feel the beat of deotbaegi dance in the gutgeori rhythm.']],
      [['사회','Social studies'],['정월대보름 동래 마을의 놀이 문화를 만나요.','Meet the full-moon festivities of old Dongnae.']],
    ],
    try:['experiences.mask-story','experiences.paper-mask'],
    differ:[
      ['only',['다섯 마당 중 유일한 국가무형유산','The only national heritage of the five'],['나머지 네 종목은 부산광역시 무형유산입니다.','The other four are Busan city heritage.']],
      ['key',['춤에 재담을 더한 네 과장의 이야기','A story in four acts, with dialogue'],['문둥이·양반·영노·할미와 영감 과장이 차례로 이어집니다.','Mundungi, the aristocrats, Yeongno and the old couple follow in turn.']],
    ],
  },
  hakchum: {
    tags:[['학춤','crane dance'],['흰 도포','white robe'],['검은 갓','black hat'],['굿거리장단','gutgeori rhythm']],
    cast:5, crew:['춤·반주','dancers and musicians'], space:['무대·야외 마당','Stage or courtyard'], prop:['갓·흰 도포','Hat and white robe'],
    points:[
      [['검은 갓과 흰 도포의 대비','Black hat, white robe'],['학으로 분장하지 않고 갓과 도포 차림 그대로 춥니다.','Danced in hat and robe, with no crane costume.']],
      [['학이 날개를 펴는 듯한 움직임','Arms that open like wings'],['흰 소매를 펼치고 접으며 학의 자태를 그립니다.','White sleeves open and fold in a crane’s poise.']],
      [['느긋하면서도 힘 있는 발디딤','Unhurried yet grounded steps'],['가벼운 날갯짓을 묵직한 동래 덧배기춤이 받칩니다.','Weighty Dongnae footwork carries the light wings.']],
    ],
    learn:[
      [['체육·표현','Movement'],['학의 날갯짓을 관찰해 팔사위로 옮겨 봐요.','Turn a crane’s wingbeat into an arm phrase.']],
      [['음악','Music'],['소매가 펼쳐지는 순간과 발을 디디는 순간을 비교해요.','Compare the opening sleeve with the landing step.']],
      [['사회','Social studies'],['궁중 학무와 다른 지역 춤의 바탕을 알아요.','Learn how a local dance differs from the court crane dance.']],
      [['협동','Teamwork'],['옆 사람과 소매를 여는 시점을 맞춰요.','Match the moment you open your sleeves with a partner.']],
    ],
    try:['experiences.crane','schools.field-trip'],
    differ:[
      ['vs',['궁중 학무','Court crane dance'],['학으로 분장해 추는 궁중 춤','Danced in a crane costume at court'],['동래학춤','Dongnae Hakchum'],['갓·도포 차림에 민속 굿거리장단','Hat and robe, to the folk gutgeori rhythm']],
      ['vs',['동래한량춤','Dongnae Hallyangchum'],['부채와 즉흥 표현이 중심','Built on a fan and improvisation'],['동래학춤','Dongnae Hakchum'],['학을 닮은 팔사위가 중심','Built on crane-like arm movement']],
    ],
  },
  jisinbalgi: {
    tags:[['풍물','percussion'],['지신풀이','blessing song'],['길놀이','procession'],['새해 축원','New Year blessing']],
    cast:10, crew:['이동 편성','travelling ensemble'], space:['행렬 이동 · 한 장소 기준','Procession, priced for one site'], prop:['풍물 악기','Percussion'],
    points:[
      [['꽹과리·징·장구·북과 태평소','Gongs, drums and the taepyeongso'],['장단이 행렬을 이끌고 마을을 하나로 잇습니다.','The rhythm leads the procession and links the village.']],
      [['복을 비는 지신풀이와 소고춤','Blessing songs and hand-drum dance'],['집집마다 한 해의 복을 비는 소리와 춤이 이어집니다.','At each house, song and dance call in a good year.']],
      [['사대부·포수·각시 배역','Scholar, hunter and bride'],['여러 배역의 해학이 행렬에 웃음을 더합니다.','The comic roles add laughter to the procession.']],
    ],
    learn:[
      [['음악','Music'],['꽹과리 신호에 손뼉으로 답하며 장단을 익혀요.','Answer the gong’s signal with claps and learn the rhythm.']],
      [['사회','Social studies'],['이웃의 평안을 빌던 마을 공동체 풍습을 알아요.','Learn how villagers wished their neighbours well.']],
      [['표현','Performing arts'],['풍물·노래·춤이 의례 안에서 맡는 역할을 구별해요.','Tell apart the parts music, song and dance play in a rite.']],
      [['인성','Character'],['새해 덕담을 주고받으며 축원의 뜻을 나눠요.','Share New Year wishes and the meaning of a blessing.']],
    ],
    try:['experiences.rhythm','festivals.workshop-stage'],
    differ:[
      ['key',['자리를 옮겨 다니는 행렬 공연','A performance on the move'],['풍물패가 자리를 옮기며 입구에서 마당까지 길을 엽니다.','The ensemble moves, leading guests from the gate to the yard.']],
      ['key',['관객의 공간을 찾아가는 의례','A rite that comes to you'],['마을과 집집을 돌며 평안과 복을 빌던 놀이입니다.','It once went from house to house to bless each home.']],
    ],
  },
  gomu: {
    tags:[['큰북','great drum'],['여덟 무원','eight dancers'],['교방춤','gyobang dance'],['대형','formation']],
    cast:10, crew:['무원·반주','dancers and musicians'], space:['큰북을 놓는 무대','A stage for the great drum'], prop:['큰북','Great drum'],
    points:[
      [['중앙의 큰북을 중심으로 바뀌는 대형','Formations around a central drum'],['모든 움직임의 기준은 한가운데 놓인 큰북입니다.','Every move is read from the drum at the centre.']],
      [['네 원무와 네 협무','Four principals, four supporting dancers'],['원무의 북춤과 협무의 노래가 맞물립니다.','The principals’ drumming meets the supporting dancers’ song.']],
      [['손짓이 북소리로 이어지는 순간','Gestures that become drumbeats'],['섬세한 팔사위가 활달한 북춤으로 넘어갑니다.','Delicate arm movement turns into lively drumming.']],
    ],
    learn:[
      [['수학·체육','Maths and movement'],['대칭과 방향 전환을 눈으로 읽어요.','Read symmetry and changes of direction.']],
      [['협동','Teamwork'],['다른 역할이 같은 순간을 준비하는 과정을 봐요.','See how different roles prepare for one moment.']],
      [['사회','Social studies'],['궁중 무고가 동래 교방으로 이어진 길을 알아요.','Trace how a court drum dance reached Dongnae.']],
      [['음악','Music'],['여럿의 걸음이 한 박에 모이는 순간을 느껴요.','Feel many steps land on a single beat.']],
    ],
    try:['experiences.drum-costume','experiences.rhythm'],
    differ:[
      ['vs',['궁중 무고','Court drum dance'],['궁중에서 추던 북춤','A drum dance of the royal court'],['동래고무','Dongnae Gomu'],['동래관아 교방에 전해진 계통','The line handed down at the Dongnae office school']],
      ['only',['무대 한가운데 큰북을 설치하는 공연','The one with a great drum on stage'],['부산 시내는 북 운반·설치가 초청료에 포함됩니다.','Drum transport and setup in Busan are included.']],
    ],
  },
  hallyangchum: {
    tags:[['홀춤','solo dance'],['부채','fan'],['도포자락','robe'],['즉흥','improvisation']],
    cast:2, crew:['춤꾼 1·반주 1','one dancer, one musician'], space:['소극장·실내 무대','Small theatre or indoor stage'], prop:['부채·도포','Fan and robe'],
    points:[
      [['도포자락을 놀리는 팔사위','Arm lines drawn by the robe'],['팔이 움직일 때 도포자락이 선을 이어 그립니다.','The robe continues each line of the arm.']],
      [['부채를 펴고 메고 어르는 움직임','Opening, carrying and playing the fan'],['펴기 전의 멈춤과 펼친 뒤의 선이 춤의 표정이 됩니다.','The pause before the fan opens is part of the dance.']],
      [['호흡에 따라 달라지는 표현','Shaped by the dancer’s breath'],['같은 장단 위에서 춤꾼의 호흡에 따라 즉흥이 더해집니다.','Within the rhythm, the dancer improvises by breath.']],
    ],
    learn:[
      [['표현','Expression'],['동작의 크기와 타이밍을 스스로 고르는 즉흥을 경험해요.','Try improvising: choose the size and timing of a move.']],
      [['음악','Music'],['작은 손목 움직임과 쉼이 표현을 바꾸는 걸 읽어요.','See how a small wrist turn or a rest changes the dance.']],
      [['사회','Social studies'],['동래 한량들이 즐긴 풍류 문화를 만나요.','Meet the leisure culture of Dongnae’s gentlemen.']],
      [['미술','Art'],['부채 끝이 지나간 선을 허공에 따라 그려 봐요.','Trace in the air the line the fan has drawn.']],
    ],
    try:['schools.field-trip','international.delegation'],
    tryNote:['한량춤 동작 체험은 인원과 공간에 맞춰 사무국과 구성을 협의합니다.','Fan-dance activities are arranged with the office for your group and space.'],
    differ:[
      ['only',['다섯 마당 중 가장 작은 편성','The smallest company of the five'],['춤꾼 1명과 반주 1명, 10~15분으로 실내 행사에도 맞습니다.','One dancer and one musician for 10–15 minutes suits indoor events.']],
      ['vs',['동래학춤','Dongnae Hakchum'],['학을 닮은 팔사위가 중심','Built on crane-like arm movement'],['동래한량춤','Dongnae Hallyangchum'],['부채와 즉흥 표현이 중심','Built on a fan and improvisation']],
    ],
  },
};

const glyph = {
  genre:'<path d="M4 5h16v14H4zM4 9h16M9 9v10"/>',
  badge:'<circle cx="12" cy="9" r="5"/><path d="m9 13-2 8 5-3 5 3-2-8"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  people:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0m1-4.5a4.5 4.5 0 0 1 6 4.5"/>',
  space:'<path d="M3 20h18M5 20V9l7-5 7 5v11M10 20v-5h4v5"/>',
  heart:'<path d="M12 20S3 14 3 8a4.6 4.6 0 0 1 9-1 4.6 4.6 0 0 1 9 1c0 6-9 12-9 12Z"/>',
  won:'<path d="M4 8h16M4 12h16M6 5l3 14 3-10 3 10 3-14"/>',
  hand:'<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6m0-1V4a1.5 1.5 0 0 1 3 0v6m0-1V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7 6 6 0 0 1-5-3l-3-5a1.5 1.5 0 0 1 2.5-1.6L8 13"/>',
};
const svg = key => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyph[key]+'</svg>';

// The kids-show "공연정보" table, with the presenter's fields (cast, space) beside the family's (time, audience, price).
export function showSheet(c) {
  const {slug,t,v}=c, s=sheets[slug], entry=learning[slug], row=feeFor(slug);
  const cells=[
    ['genre',t('장르','Genre'),escape(v(arts[slug].kind))],
    ['badge',t('지정','Designation'),escape(v(level(slug)))],
    ['clock',t('공연 시간','Running time'),entry.minutes.join('~')+t('분',' min')],
    ['people',t('기본 편성','Company'),s.cast+t('명',' performers')+' <small>'+escape(v(s.crew))+'</small>'],
    ['space',t('공연 공간','Space'),escape(v(s.space))],
    ['heart',t('추천 관객','Best for'),escape(v(audiences[entry.first]))],
    ['won',t('초청 1회','Group fee'),amount(c,row,'invitation')],
  ];
  return '<dl class="show-sheet" id="sheet">'+cells.map(([k,label,value])=>'<div><dt>'+svg(k)+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>';
}
export function showTags(c) {
  const s=sheets[c.slug];
  return '<p class="show-tags">'+s.tags.map(tag=>'<span>#'+escape(c.v(tag)).replace(/ /g,'')+'</span>').join('')+'</p>';
}

// POINT 01–03, the way ticketing pages lead with what makes the show worth seeing.
function points(c) {
  const {t,v,slug}=c;
  return '<section class="show-points" id="points" aria-labelledby="points-title"><div class="learn-wrap">'+
    '<div class="show-head"><p class="show-eyebrow">POINT</p><h2 id="points-title">'+t('이 공연만의 매력','What makes it special')+'</h2></div>'+
    '<ol class="point-cards">'+sheets[slug].points.map(([title,line],i)=>'<li style="--i:'+i+'"><span class="point-no">'+String(i+1).padStart(2,'0')+'</span><h3>'+escape(v(title))+'</h3><p>'+escape(v(line))+'</p></li>').join('')+'</ol></div></section>';
}

// Learning outcomes beside the real hands-on programmes, each with its live fee.
function learnAndTry(c) {
  const {t,v,slug}=c, s=sheets[slug];
  const outcomes=s.learn.map(([area,line])=>'<li><span class="learn-area">'+escape(v(area))+'</span><p>'+escape(v(line))+'</p></li>').join('');
  const cards=s.try.map(key=>{
    const row=feeFor(key);
    return '<article class="try-card"><span class="try-icon">'+svg('hand')+'</span><div><h4>'+escape(v(row.name))+'</h4><p>'+note(c,row)+'</p>'+
      '<p class="try-price"><span>'+t('1인','Per person')+' <b>'+amount(c,row,'admission')+'</b></span><span>'+t('단체 1회','Per group')+' <b>'+amount(c,row,'invitation')+'</b></span></p></div>'+
      '<button type="button" class="learn-add" data-quote-btn="'+key+'">'+t('+ 견적함','+ Estimate')+'</button></article>';
  }).join('');
  return '<section class="show-learn" id="learn" aria-labelledby="learn-title"><div class="learn-wrap">'+
    '<div class="show-head"><p class="show-eyebrow">LEARN &amp; TRY</p><h2 id="learn-title">'+t('보고, 배우고, 직접 해 봐요','Watch, learn and try it')+'</h2><p class="show-lead">'+escape(v(learning[slug].learn))+'</p></div>'+
    '<div class="learn-try"><div class="learn-col"><h3>'+t('이런 걸 배워요','What you learn')+'</h3><ul class="learn-list">'+outcomes+'</ul>'+
    '<p class="learn-footnote">'+t('수업 연계는 구성 예시이며 학년과 시간에 맞춰 협의합니다.','Subject links are suggestions, adjusted to age and time.')+'</p></div>'+
    '<div class="learn-col try-col"><h3>'+t('이렇게 체험해요','Hands-on options')+'</h3>'+cards+
    (s.tryNote?'<p class="learn-footnote">'+escape(v(s.tryNote))+'</p>':'')+'</div></div></div></section>';
}

// How it differs: a contrast or a "only one" fact, then where it sits among the five.
function differences(c) {
  const {t,v,slug}=c, s=sheets[slug];
  const cards=s.differ.map(item=>{
    if (item[0]==='vs') {
      const [,aName,aLine,bName,bLine]=item;
      return '<div class="differ-card differ-vs"><div><small>'+escape(v(aName))+'</small><p>'+escape(v(aLine))+'</p></div><b aria-hidden="true">VS</b><div class="is-this"><small>'+escape(v(bName))+'</small><p>'+escape(v(bLine))+'</p></div></div>';
    }
    const [kind,title,line]=item;
    return '<div class="differ-card differ-'+kind+'"><b>'+(kind==='only'?'ONLY':'KEY')+'</b><h3>'+escape(v(title))+'</h3><p>'+escape(v(line))+'</p></div>';
  }).join('');
  const most=Math.max(...order.map(k=>sheets[k].cast));
  const rows=order.map(key=>{
    const here=key===slug, m=learning[key].minutes, tag=here?'div':'a';
    return '<'+tag+' class="five-row'+(here?' is-here':'')+'"'+(here?' aria-current="page"':' href="'+key+'.html"')+'>'+
      '<span class="five-name">'+escape(v(arts[key].name))+'</span><span class="five-prop">'+escape(v(sheets[key].prop))+'</span>'+
      '<span class="five-bar" style="--w:'+(sheets[key].cast/most).toFixed(2)+'"><i></i><em>'+sheets[key].cast+t('명','')+'</em></span>'+
      '<span class="five-time">'+m.join('~')+t('분',' min')+'</span></'+tag+'>';
  }).join('');
  return '<section class="show-differ" id="compare" aria-labelledby="compare-title"><div class="learn-wrap">'+
    '<div class="show-head"><p class="show-eyebrow">DIFFERENCE</p><h2 id="compare-title">'+t('무엇이 다를까요?','How is it different?')+'</h2></div>'+
    '<div class="differ-grid"><div class="differ-cards">'+cards+'</div>'+
    '<div class="five-board"><h3>'+t('동래 다섯 마당 한눈에','The five side by side')+'</h3><div class="five-key" aria-hidden="true"><span>'+t('종목','Tradition')+'</span><span>'+t('대표 도구','Signature')+'</span><span>'+t('기본 편성','Company')+'</span><span>'+t('시간','Time')+'</span></div>'+rows+'</div></div></div></section>';
}

export function showStory(c) {
  return points(c)+learnAndTry(c)+differences(c);
}
