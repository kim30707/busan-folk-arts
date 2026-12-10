// The programme catalogue the association set out in December 2026 ("홍보페이지 수정"): five audiences with their
// formats, each tradition's performance composition, eight hands-on activities and five classes.
// The enquiry basket, the programme guide and the tradition pages all read from here. No times, cast sizes or prices:
// the office agrees those with each enquirer.

// The five audiences, in the association's order.
export const targets = {
  schools: {
    name: ['학교·교육기관', 'Schools & educators'],
    formats: [
      ['school-visit', ['학교로 찾아가는 공연', 'Performance at your school'], ['강당·체육관 등 학교 공간과 학사 일정에 맞춰 종목과 구성을 협의합니다.', 'We agree the traditions and programme with you to suit your hall and timetable.']],
      ['centre-visit', ['예술관 단체 방문', 'Group visit to the arts centre'], ['학생 단체가 부산민속예술관을 찾아 공연을 보고 체험·교육에 참여합니다.', 'Students come to the Busan Folk Arts Center to watch a performance and join an activity or class.']],
    ],
  },
  groups: {
    name: ['기업·단체', 'Companies & organisations'],
    formats: [
      ['event-stage', ['기업·컨벤션 현장 공연', 'Performance at your company event or convention'], ['개회·환영·본행사 등 행사 순서와 행사장 조건에 맞춰 종목을 정합니다.', 'Traditions chosen for your running order and venue, from the opening to the main event.']],
      ['centre-visit', ['예술관 단체 방문', 'Group visit to the arts centre'], ['기업·단체가 예술관을 찾아 공연 관람과 체험을 함께합니다.', 'Your group visits the arts centre for a performance and a hands-on activity.']],
    ],
  },
  experiences: {
    name: ['관광·여행', 'Tourism & travel'],
    formats: [
      ['on-site', ['현장 출장 프로그램', 'Programme at your location'], ['관광지·숙소·행사장 등 여행 일정 속 장소로 찾아가 공연과 체험을 진행합니다.', 'We bring a performance and activities to a stop on your itinerary: a sight, a hotel or an event.']],
      ['centre-visit', ['예술관 단체 방문', 'Group visit to the arts centre'], ['여행 단체가 금강공원 안 부산민속예술관에서 공연을 보고 체험합니다.', 'Tour groups watch and take part at the Busan Folk Arts Center in Geumgang Park.']],
    ],
  },
  festivals: {
    name: ['축제·행사', 'Festivals & events'],
    formats: [
      ['local-festival', ['지역축제 초청공연', 'Local festival performance'], ['지역축제의 무대와 야외 마당에 맞는 종목과 구성을 정합니다.', 'Traditions arranged for a festival stage or an open-air courtyard.']],
      ['opening', ['개·폐막 공연', 'Opening and closing performances'], ['축제와 행사의 개막·폐막 순서에 맞춘 공연입니다.', 'A performance built around the opening or closing of your festival or event.']],
      ['ceremony', ['기념행사', 'Commemorative events'], ['기념식·창립 행사 등 뜻깊은 날의 무대에 오르는 공연입니다.', 'Performances for anniversaries, foundings and other ceremonies.']],
      ['culture', ['문화행사', 'Cultural events'], ['공연장·문화시설의 기획공연과 지역 문화 프로그램입니다.', 'Programmed performances at theatres, cultural centres and community arts events.']],
    ],
  },
  international: {
    name: ['해외초청·국제교류', 'Overseas & exchanges'],
    formats: [
      ['overseas', ['해외 초청공연', 'Performances abroad'], ['해외 축제·공연장·문화원의 초청 무대입니다.', 'Invitations from festivals, theatres and cultural centres overseas.']],
      ['international-event', ['국제문화행사', 'International cultural events'], ['국제회의·박람회·문화행사의 공연입니다.', 'Performances for international conferences, fairs and cultural events.']],
      ['exchange', ['전통예술 교류 프로그램', 'Traditional arts exchange'], ['해외 단체·방문단과 공연·체험을 함께 나누는 교류 프로그램입니다.', 'An exchange programme sharing performances and activities with visiting groups and partners abroad.']],
    ],
  },
};
export const targetOrder = Object.keys(targets);

// Each tradition's composition, as the association's own heritage notes (busanminsok.or.kr) describe it.
// The basket offers the whole performance, and Yaryu's four acts one by one.
export const compositions = {
  yaryu: {
    lead: ['군무로 판을 열고 네 과장으로 이어집니다.', 'An ensemble dance opens the ground, then four acts follow.'],
    parts: [
      ['mundungi', ['문둥이과장', 'The Mundungi act'], ['문둥이의 춤으로 첫 과장을 엽니다.', 'Mundungi’s dance opens the first act.']],
      ['yangban', ['양반과장', 'The Yangban act'], ['말뚝이가 양반을 재담과 몸짓으로 놀리는 동래야류의 중심 과장입니다.', 'Malttugi mocks the aristocrats with wit and gesture: the heart of Dongnae Yaryu.']],
      ['yeongno', ['영노과장', 'The Yeongno act'], ['영노와 양반이 마주하는 과장입니다.', 'Yeongno comes face to face with an aristocrat.']],
      ['halmi', ['할미·영감과장', 'The Halmi and Yeonggam act'], ['할미와 영감의 이야기로 네 과장을 맺습니다.', 'The story of the old couple closes the fourth act.']],
    ],
    pick: true,
  },
  hakchum: {
    lead: ['검정 갓과 흰 도포 차림의 춤꾼이 사물 굿거리장단에 맞춰 춥니다.', 'Dancers in black hats and white robes dance to the gutgeori rhythm of four percussion instruments.'],
    parts: [
      ['dress', ['갓과 도포', 'Hat and robe'], ['검정 갓과 흰 도포자락의 움직임이 학이 나는 모습을 떠올리게 합니다.', 'The black hat and the white robe in motion call a crane in flight to mind.']],
      ['dutbaegi', ['덧배기춤과 배김사위', 'Dutbaegi dance and the baegim step'], ['동래 덧배기춤을 바탕으로 학의 움직임을 더해 다듬은 춤입니다.', 'Dongnae’s dutbaegi dance, refined with the movements of a crane.']],
      ['gutgeori', ['사물 굿거리장단', 'Gutgeori rhythm'], ['꽹과리·징·장구·북의 굿거리장단이 춤을 받칩니다.', 'Gong, drums and hourglass drum carry the dance in the gutgeori rhythm.']],
    ],
  },
  jisinbalgi: {
    lead: ['풍물을 치며 마을과 집집의 안녕을 비는 축원 놀이입니다.', 'A percussion rite that blesses the village and each household.'],
    parts: [
      ['gosa', ['고사와 풀이', 'Offerings and blessings'], ['주산과 당산, 마을 우물에서 고사를 올리고 풀이를 합니다.', 'Offerings and sung blessings at the guardian hill, the village shrine and the well.']],
      ['houses', ['집집 지신밟기', 'Blessing each house'], ['풍물패가 집집을 돌며 지신풀이로 한 해의 복을 빕니다.', 'The ensemble goes from house to house, singing blessings for the year.']],
      ['madang', ['마당놀이', 'Courtyard play'], ['소고춤과 북놀음, 잡색들의 해학적인 연희가 이어집니다.', 'Hand-drum dancing, drum play and the comic characters follow.']],
    ],
  },
  gomu: {
    lead: ['큰 북을 가운데 두고 무원 여덟이 추는 북춤입니다.', 'Eight dancers perform around a great drum.'],
    parts: [
      ['wonmu', ['원무 4인의 등장', 'Four principal dancers'], ['원무 넷이 나란히 나와 북 주위를 돌며 춤을 춥니다.', 'Four principal dancers enter side by side and dance around the drum.']],
      ['jihwaja', ['협무 4인의 지화자', 'The supporting dancers’ song'], ['협무 넷이 지화자를 부르면 원무가 그 소리에 맞춰 북을 칩니다.', 'Four supporting dancers sing jihwaja while the principals strike the drum.']],
      ['music', ['영산회상 반주', 'Yeongsan hoesang'], ['잔영산·염불·도드리·지화자·타령·군악 순으로 연주합니다.', 'The accompaniment moves from janyeongsan to yeombul, dodeuri, jihwaja, taryeong and gunak.']],
    ],
  },
  hallyangchum: {
    lead: ['정해진 형식 없이 춤꾼의 흥과 호흡을 따르는 홀춤입니다.', 'A solo dance with no fixed form, following the dancer’s own spirit and breath.'],
    parts: [
      ['robe', ['도포자락 놀리는 사위', 'Playing the robe'], ['도포자락을 놀리며 춤의 선을 그립니다.', 'The robe traces the lines of the dance.']],
      ['fan', ['부채 사위', 'Fan movements'], ['부채를 펴고, 메고, 어르는 손짓이 이어집니다.', 'The fan opens, rests on the shoulder and plays in the hand.']],
      ['music', ['굿거리장단과 구음', 'Gutgeori rhythm and mouth music'], ['삼현육각이나 사물의 굿거리장단에 구음을 얹어 반주합니다.', 'Six-piece ensemble or percussion plays gutgeori with mouth music.']],
    ],
  },
};

// The eight activities. "kids" marks the association's 유아추천 (good for young children).
export const activities = [
  ['instrument', ['전통악기와 장단 체험', 'Traditional instruments and rhythm'], ['장구·북·꽹과리 같은 전통악기로 동래의 장단을 직접 쳐 봅니다.', 'Play Dongnae’s rhythms on the janggu, drum and small gong.'], ['yaryu','hakchum','jisinbalgi','gomu','hallyangchum'], true],
  ['costume', ['동래학춤·동래고무 의상체험', 'Hakchum and Gomu costumes'], ['학춤의 검정 갓과 흰 도포, 고무의 녹의홍상과 한삼을 입어 봅니다.', 'Try on the crane dance’s black hat and white robe, or the drum dance’s green jacket, red skirt and sleeves.'], ['hakchum','gomu'], false],
  ['mask', ['동래야류 탈 써보기', 'Try a Dongnae Yaryu mask'], ['말뚝이·양반 같은 동래야류 탈을 써 보고 인물의 몸짓을 따라 합니다.', 'Put on a Dongnae Yaryu mask such as Malttugi or an aristocrat and copy the character’s moves.'], ['yaryu'], true],
  ['fan', ['한량춤 부채 그림 그리기', 'Paint a Hallyangchum fan'], ['한량춤에 쓰는 부채에 나만의 그림을 그려 봅니다.', 'Paint your own design on a fan like the one used in Hallyangchum.'], ['hallyangchum'], true],
  ['jokduri', ['동래고무 미니 족두리 만들기', 'Make a mini Gomu headdress'], ['동래고무 원무가 쓰는 족두리를 작게 만들어 봅니다.', 'Make a small version of the headdress worn by the Gomu dancers.'], ['gomu'], false],
  ['gat', ['동래학춤 미니 갓 만들기 (펠트)', 'Make a mini felt hat from Hakchum'], ['펠트로 동래학춤의 검정 갓을 작게 만들어 봅니다.', 'Make a small felt version of the crane dancer’s black hat.'], ['hakchum'], false],
  ['sotdae', ['동래지신밟기 솟대 무드등 만들기', 'Make a sotdae mood light'], ['마을의 안녕을 비는 솟대를 무드등으로 만들어 봅니다.', 'Make a mood light shaped like a sotdae, the village’s guardian pole.'], ['jisinbalgi'], true],
  ['papertoy', ['동래야류 페이퍼토이 만들기', 'Make a Dongnae Yaryu paper toy'], ['동래야류 등장인물을 종이 인형으로 만들어 봅니다.', 'Build a paper figure of a Dongnae Yaryu character.'], ['yaryu'], false],
].map(([key, name, desc, arts, kids]) => ({ key: 'try.' + key, name, desc, arts, kids }));

// The five classes, one per tradition.
const lessonText = {
  yaryu: ['말뚝이와 양반의 기본 춤사위와 덧배기춤을 배웁니다.', 'Learn the basic moves of Malttugi and the aristocrats, and the dutbaegi dance.'],
  hakchum: ['도포자락으로 그리는 학의 팔사위와 발디딤을 배웁니다.', 'Learn the crane-like arm movements and footwork in a white robe.'],
  jisinbalgi: ['풍물 장단과 소고춤, 지신풀이 가락을 배웁니다.', 'Learn the percussion rhythms, hand-drum dance and blessing songs.'],
  gomu: ['북을 둘러싼 북춤사위와 손을 여미는 사위를 배웁니다.', 'Learn the drum-dance movements and gestures around the drum.'],
  hallyangchum: ['부채를 펴고 메고 어르는 한량춤의 기본 사위를 배웁니다.', 'Learn the basic fan movements of the gentleman’s solo dance.'],
};
export const lessonFor = (art, artName) => ({ key: 'learn.' + art, name: [artName[0] + ' 배워보기', 'Learn ' + artName[1]], desc: lessonText[art], arts: [art] });

// Basket keys: show.<art>, show.<art>.<part> for traditions whose parts can be chosen, try.<activity>, learn.<art>.
export function basketItems(arts) {
  const items = [];
  for (const [art, item] of Object.entries(arts)) {
    const set = compositions[art];
    items.push({ key: 'show.' + art, kind: 'show', art, name: [item.name[0] + ' 공연', item.name[1] + ' performance'], desc: set.lead });
    if (set.pick) for (const [part, name, desc] of set.parts) items.push({ key: 'show.' + art + '.' + part, kind: 'show', art, name: [item.name[0] + ' · ' + name[0], item.name[1] + ' · ' + name[1]], desc });
  }
  for (const row of activities) items.push({ ...row, kind: 'try' });
  for (const [art, item] of Object.entries(arts)) items.push({ ...lessonFor(art, item.name), kind: 'learn' });
  return items;
}
