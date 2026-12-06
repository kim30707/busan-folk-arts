// Heritage descriptions follow the association's five programme notes.
// Audience examples describe possible invitations, not historical bookings.
export const audiences = {
  school: ['학교·청소년', 'Schools'],
  company: ['기업·직장', 'Companies'],
  festival: ['축제·공공기관', 'Community festivals'],
  venue: ['극장·문화회관', 'Theatres'],
  family: ['가족·여행 단체', 'Families & visitors'],
  international: ['국제교류', 'Cultural exchanges'],
};

export const learning = {
  yaryu: {
    first: 'school', minutes: [25,30], poster:'yaryu-poster', hero:'mask-play', feature:'mask',
    subtitle:['탈 뒤에서 양반에게 말을 건네다','Speaking up from behind a mask'],
    meaning:['말뚝이가 양반을 놀리는 재담에, 권위를 웃음으로 비틀던 동래 사람들의 시선이 담겼습니다.','Malttugi teases the aristocrats. His wit lets us hear how Dongnae audiences laughed at authority.'],
    learn:['같은 말도 탈의 표정과 몸짓에 따라 어떻게 다르게 들리는지 살펴봅니다.','Notice how the same words change with a mask, a gesture or a pause.'],
    search:['동래야류 탈놀이 공연·학교 초청','Dongnae Yaryu mask theatre for schools and festivals'],
    desc:['부산 동래의 탈놀이 동래야류. 말뚝이와 양반의 재담으로 풍자를 배우는 학교 공연, 축제와 기업 초청 예시, 공연 영상과 정찰가를 확인하세요.','Discover Dongnae Yaryu, Busan’s satirical mask play. Explore school and festival formats, the four acts, performance footage and invitation fees.'],
    scenes:{
      school:[['국어 시간에 만나는 말뚝이','말뚝이와 양반의 짧은 대사를 역할을 바꿔 읽어봅니다.','누가 누구를 놀리는지 짚으며 풍자와 인물의 관점을 배웁니다.'],['Malttugi in language class','Read a short exchange, then swap the servant and aristocrat roles.','Identify who is teasing whom and how a line changes with the speaker.']],
      company:[['서로의 자리에서 듣는 재담','재담 한 대목을 본 뒤 같은 장면을 두 인물의 말로 다시 들려줍니다.','직급이 다른 사람이 같은 말을 어떻게 받아들이는지 이야기할 계기가 됩니다.'],['Two sides of a conversation','Watch a comic exchange, then retell it from each character’s position.','Discuss how the same remark can sound different across a hierarchy.']],
      festival:[['관객이 웃음으로 완성하는 마당','말과 몸짓이 분명한 양반과장 발췌로 야외 마당을 엽니다.','관객의 웃음과 반응이 놀이판의 호흡을 어떻게 바꾸는지 느낍니다.'],['A festival courtyard for laughter','Open with an excerpt from the aristocrats’ act, rich in words and gesture.','Notice how the crowd’s laughter alters the rhythm of the play.']],
      venue:[['객석에서 읽는 네 과장','등장인물 안내 후 네 과장 중 선택한 대목과 탈의 움직임을 봅니다.','해학의 표적과 인물 관계를 알면 작은 몸짓의 뜻까지 보입니다.'],['Reading the four acts','Introduce the characters before an excerpt from one of the four acts.','Recognising the relationships helps the audience read small gestures.']],
      family:[['아이와 함께 찾는 탈 표정','사진에서 말뚝이 탈을 찾아보고 배우가 고개를 돌릴 때의 표정을 따라봅니다.','고정된 탈도 몸의 각도에 따라 다르게 보인다는 점을 발견합니다.'],['Spot the mask','Find Malttugi in a photograph, then watch how the performer turns the head.','See how a fixed mask appears to change expression as the body moves.']],
      international:[['말을 몰라도 읽히는 풍자','인물 관계를 짧게 소개하고 같은 재담을 목소리와 몸짓으로 나눠 봅니다.','자기 문화의 익살꾼과 말뚝이를 비교하며 부산 탈놀이를 이해합니다.'],['Satire across languages','Introduce the two roles and watch what the gestures convey before interpreting the lines.','Compare Malttugi with a comic trickster from the visitors’ own traditions.']],
    },
  },
  hakchum: {
    first:'school', minutes:[15,20],poster:'hakchum-poster',hero:'crane',feature:'crane-above',
    subtitle:['흰 소매 하나가 학의 날개가 되다','When a white sleeve becomes a wing'],
    meaning:['검은 갓과 흰 도포를 입은 춤꾼이 학의 자태를 빌려 동래 춤의 멋을 보여줍니다.','In a black hat and white robe, the dancer draws on the crane’s poise to express Dongnae’s own dance style.'],
    learn:['소매가 펼쳐지는 순간과 발을 디디는 순간을 비교하며 춤의 호흡을 읽습니다.','Compare the opening of a sleeve with the landing of a step to read the dance’s phrasing.'],
    search:['동래학춤 공연·몸짓 교육','Dongnae Hakchum crane dance and movement workshops'],
    desc:['부산 동래학춤의 흰 도포와 학의 날갯짓을 사진·영상으로 살펴보세요. 학교 몸짓 교육, 기업·국제교류 초청 예시와 공연·체험 요금을 안내합니다.','See how white sleeves suggest wings in Dongnae Hakchum. Find school, workplace and cultural-exchange ideas, a film and Busan performance fees.'],
    scenes:{
      school:[['학의 날개를 소매로 그리는 수업','학이 날개를 펼치는 사진과 춤꾼이 소매를 여는 순간을 비교합니다.','관찰한 동물의 특징을 사람의 몸짓으로 표현하는 법을 배웁니다.'],['From bird to movement','Compare a crane opening its wings with the dancer opening the sleeves.','Explore how an observed animal movement can become a human gesture.']],
      company:[['동료와 호흡을 맞추는 워크숍','기본 팔사위를 나란히 따라 하며 소매를 여는 시점을 맞춰봅니다.','옆 사람의 움직임을 살피며 함께 속도를 맞추는 경험을 나눕니다.'],['Finding a shared tempo','Try a simple arm phrase side by side and choose when to open the sleeves.','Notice a colleague’s timing and adjust the pace together.']],
      festival:[['흰 소매로 여는 봄맞이 마당','소매가 한꺼번에 펼쳐지는 대목을 야외 개막 장면으로 구성합니다.','멀리 있는 관객도 대열의 모양으로 학춤의 특징을 알아봅니다.'],['An opening in white sleeves','Feature the moment the sleeves open together in an outdoor opening set.','Even distant spectators can recognise the crane through the formation.']],
      venue:[['발끝까지 보는 해설 공연','같은 대목을 두 번 보고, 처음에는 소매를 다음에는 발디딤을 따라갑니다.','가벼워 보이는 날갯짓을 묵직한 동래 덧배기춤이 받친다는 점을 읽습니다.'],['Watching from the feet up','Watch a phrase twice, first following the sleeves and then the steps.','See how grounded Dongnae footwork supports the light-looking wings.']],
      family:[['아이와 따라 하는 날갯짓','공연에서 가장 크게 펼쳐진 날개 모양을 찾아 가족끼리 재현해 봅니다.','형태를 관찰하고 한 가지 몸짓에 자기 표현을 더해 봅니다.'],['Find your own wing shape','Pick out the widest wing shape and recreate it together after the show.','Look closely at a silhouette and add a personal variation.']],
      international:[['말보다 먼저 보이는 학의 형상','학의 사진과 갓·도포를 소개한 뒤 소매가 날개로 보이는 대목을 관람합니다.','지역마다 새의 이미지를 춤으로 바꾸는 방식을 비교할 수 있습니다.'],['A crane without words','Introduce the bird, hat and robe, then watch the sleeves become wings.','Compare how different cultures turn the image of a bird into dance.']],
    },
  },
  jisinbalgi: {
    first:'company',minutes:[25,30],poster:'jisin-scene',hero:'village',feature:'village-drums',
    subtitle:['풍물패를 따라 한 해의 복을 빌다','Following the drums to welcome a new year'],
    meaning:['정초에 풍물패가 마을과 집집을 돌며 한 해의 평안과 복을 빌던 동래의 공동체 놀이입니다.','At the start of the lunar year, Dongnae musicians visited the village and its homes to wish the community peace and good fortune.'],
    learn:['꽹과리가 이끄는 행렬과 지신풀이를 보며, 이웃이 서로의 안녕을 비는 방식을 배웁니다.','Follow the lead gong and the blessing songs to discover how neighbours expressed care for one another.'],
    search:['동래지신밟기 공연·기업 시무식 초청','Dongnae Jisinbalgi for company New Year ceremonies'],
    desc:['동래지신밟기는 부산 동래의 새해 축원 풍물놀이입니다. 기업 시무식에서 한 해의 무사안녕과 번영을 함께 비는 초청 예시, 학교 체험, 공연 영상과 요금을 확인하세요.','Dongnae Jisinbalgi is Busan’s New Year blessing procession. Explore a company opening ceremony, school rhythm activities, performance footage and invitation fees.'],
    scenes:{
      company:[['한 해의 안녕을 비는 시무식','풍물패의 길놀이로 새해를 열고, 지신풀이 뒤에 임직원이 서로 덕담을 건넵니다.','집집의 복을 빌던 전통을 빌려 구성원의 무사안녕과 회사의 번영을 함께 기원합니다.'],['A blessing at the company’s New Year opening','Open with a percussion procession. After the blessing song, colleagues exchange New Year wishes.','Adapt a village tradition to wish colleagues a safe year and the organisation prosperity.']],
      school:[['장단이 이끄는 마을 한 바퀴','꽹과리 신호를 듣고 손뼉으로 답한 뒤 풍물패의 이동 경로를 그립니다.','장단이 행렬을 이끌고 놀이가 마을 사람들을 이어주는 방식을 배웁니다.'],['A route drawn in rhythm','Answer the lead gong with claps, then sketch the route of the ensemble.','Learn how musical signals guide a procession and connect neighbours.']],
      festival:[['동네가 함께 여는 축제 길놀이','입구에서 마당까지 풍물패를 맞이하고 주민의 덕담으로 축제를 엽니다.','골목을 돌며 마을의 평안을 빌던 풍습을 오늘의 공동 행사로 이어봅니다.'],['A procession to open the neighbourhood festival','Welcome the musicians from gate to courtyard and invite residents to exchange wishes.','Connect a village custom of communal blessing with a present-day gathering.']],
      venue:[['극장에서 만나는 지신풀이','행렬의 장단이 멈추고 축원 소리가 시작되는 순간을 해설과 함께 봅니다.','풍물·노래·춤이 한 편의 민속의례 안에서 맡는 역할을 구별합니다.'],['The blessing on stage','Listen for the moment a travelling rhythm gives way to a sung blessing.','Distinguish the roles of percussion, song and movement within the rite.']],
      family:[['가족이 한마디씩 건네는 덕담','작은북의 움직임을 찾고 공연 뒤에 가족끼리 새해 덕담을 주고받습니다.','옛 마을 사람들이 이웃의 건강과 평안을 빌었던 마음을 나눕니다.'],['A wish for the family','Spot the small hand drums, then exchange a New Year wish after the show.','Share the care for neighbours expressed in the traditional blessing.']],
      international:[['세계의 새해 인사를 잇는 환영 공연','축원의 뜻을 소개하고 각자 자기 언어로 새해 인사 한마디를 나눕니다.','부산의 공동체 풍습과 방문단의 새해 문화를 자연스럽게 비교합니다.'],['New Year greetings across cultures','Introduce the blessing and invite guests to exchange wishes in their own languages.','Compare Busan’s neighbourhood tradition with the visitors’ New Year customs.']],
    },
  },
  gomu: {
    first:'festival',minutes:[20,25],poster:'gomu-poster',hero:'drum-yard',feature:'drum',
    subtitle:['큰북 하나를 여덟 사람이 둘러서다','Eight dancers gather around one drum'],
    meaning:['궁중 무고가 동래 교방으로 전해진 북춤입니다. 원무와 협무의 서로 다른 역할이 한 무대를 이룹니다.','A drum dance passed from court tradition to Dongnae’s gyobang. Principal and supporting dancers bring different roles into one formation.'],
    learn:['가운데 북을 기준으로 네 원무와 네 협무가 자리를 바꾸는 모양을 읽습니다.','Use the central drum to trace how four principal and four supporting dancers change places.'],
    search:['동래고무 북춤 공연·축제 개막 초청','Dongnae Gomu drum dance for festival openings'],
    desc:['부산 동래 교방의 북춤 동래고무. 여덟 무원의 대형과 큰북을 도해로 살펴보고 학교 예술 수업, 축제 개막, 기업 초청의 예시와 비용을 확인하세요.','Explore the formations of Dongnae Gomu, an eight-dancer drum dance from Busan. See school, ceremonial and festival applications, footage and fees.'],
    scenes:{
      festival:[['큰북으로 문을 여는 개막식','원무와 협무가 대형을 갖추고 북을 울리는 대목으로 행사의 시작을 알립니다.','여럿의 걸음이 한 박에 모이는 장면으로 개막의 뜻을 전합니다.'],['Opening with the great drum','Begin the festival with the formation gathering and the drum sounding.','Mark the shared beginning through the moment many steps meet on one beat.']],
      school:[['교실에서 풀어보는 여덟 무원의 대형','바닥에 북 자리를 표시하고 원무와 협무의 위치를 색으로 구분해 봅니다.','대칭과 방향 전환을 눈으로 읽으며 춤과 공간의 관계를 배웁니다.'],['Map the eight dancers','Mark the drum on a floor plan and colour-code the two groups of dancers.','Read symmetry and changes of direction as part of choreography.']],
      company:[['역할이 만나는 기념식','한 팀은 원무, 다른 팀은 협무의 움직임을 관찰하고 북이 울리는 순간을 비교합니다.','서로 다른 역할이 같은 순간을 준비하는 과정을 이야기할 수 있습니다.'],['Different roles at an anniversary','Invite two groups to follow different dancers and compare what happens at the drumbeat.','Discuss how distinct roles prepare the same shared moment.']],
      venue:[['북을 중심으로 보는 교방춤','해설자가 북과 무원의 자리를 먼저 보여준 뒤 팔사위에서 북춤으로 넘어가는 대목을 올립니다.','궁중 무고가 동래에서 전승된 계통과 무대 구성을 함께 이해합니다.'],['A theatre introduction to gyobang dance','Introduce the drum and positions before the arms give way to drumming.','Connect the court-dance lineage with the layout of the Dongnae stage.']],
      family:[['큰북 주위의 모양 찾기','북을 기준으로 누가 가까워지고 멀어지는지 손가락으로 그려봅니다.','여덟 사람이 함께 만드는 원과 줄을 어린 관객도 따라갈 수 있습니다.'],['Spot the changing shapes','Trace who moves towards or away from the large drum with a finger.','Young viewers can follow the circles and lines drawn by eight dancers.']],
      international:[['한국 전통 북춤으로 여는 환영 무대','큰북과 여덟 무원의 배치를 그림으로 소개하고 북을 치는 대목을 관람합니다.','대사 없이도 대형과 소리를 통해 한국 군무의 짜임을 읽습니다.'],['A drum-dance welcome','Show a diagram of the drum and eight dancers before the drumming scene.','Read the structure of a Korean ensemble dance through shape and sound.']],
    },
  },
  hallyangchum: {
    first:'venue',minutes:[10,15],poster:'hallyang-hero',hero:'fan-close',feature:'fan',
    subtitle:['부채 끝에서 멈추고, 다시 흐르는 춤','A pause and release at the tip of a fan'],
    meaning:['동래 한량들이 즐기던 홀춤에서 온 춤입니다. 부채와 도포자락으로 절제와 즉흥의 풍류를 드러냅니다.','Rooted in the solo dancing of Dongnae’s hallyang, the fan and flowing robe express restraint, improvisation and a taste for the arts.'],
    learn:['같은 장단에 부채를 펴고 거두는 시점을 보며 춤꾼이 자기 호흡을 만드는 법을 읽습니다.','Watch when the fan opens or folds against a repeating rhythm to discover the dancer’s own phrasing.'],
    search:['동래한량춤 부채 홀춤·소극장 초청','Dongnae Hallyangchum solo fan dance for intimate stages'],
    desc:['부산 동래한량춤의 부채와 즉흥 홀춤을 사진·영상으로 만나보세요. 소극장 해설 공연, 기업 환영 행사, 학교 표현 활동과 기본 초청료를 안내합니다.','Discover Dongnae Hallyangchum, Busan’s improvised solo fan dance. Explore small-theatre, workplace and school formats, a film and hosting fees.'],
    scenes:{
      venue:[['소극장에서 가까이 보는 부채 끝','부채를 펴기 전의 멈춤과 펼친 뒤의 선을 가까운 객석에서 지켜봅니다.','작은 손목 움직임과 쉼이 홀춤의 표현을 어떻게 바꾸는지 읽습니다.'],['A fan at close range','Watch the pause before the fan opens and the line it leaves in a small theatre.','Read how a slight turn of the wrist or a silence can shape a solo.']],
      school:[['부채 한 자루로 만드는 자기 표현','같은 장단에 부채를 여는 때를 달리해 서로 다른 느낌을 비교합니다.','즉흥은 동작의 크기와 타이밍을 스스로 선택하는 일임을 경험합니다.'],['One fan, many expressions','Try opening a fan at different moments in the same rhythmic phrase.','Experience improvisation through personal choices of scale and timing.']],
      company:[['가까운 거리에서 맞이하는 환영 공연','간담회나 기념 행사 앞에 홀춤과 반주로 짧은 환영 무대를 구성합니다.','도포자락과 부채의 여백을 함께 바라보며 손님을 정성껏 맞는 시간을 만듭니다.'],['An intimate welcome','Open a reception with a short solo dance and live accompaniment.','Offer guests a moment of attention through the quiet lines of fan and robe.']],
      festival:[['마당 한가운데의 홀춤','여럿이 선 무대 사이에 부채 홀춤 한 대목을 배치합니다.','군무와 달리 한 사람의 호흡이 마당을 채우는 방식을 보여줍니다.'],['A solo in the festival courtyard','Place a fan-dance excerpt between larger ensemble pieces.','Show how one dancer’s phrasing can fill the same performance space.']],
      family:[['부채가 그린 선 따라가기','춤꾼의 부채 끝이 지나간 길을 손가락으로 허공에 따라 그려봅니다.','아이와 어른이 같은 동작에서 발견한 모양을 서로 나눕니다.'],['Tracing the fan’s path','Follow the tip of the fan by tracing its path in the air.','Compare the different shapes children and adults notice in the same gesture.']],
      international:[['부채의 움직임으로 전하는 인사','도포와 부채를 보여주고 열기·멈추기·접기의 세 순간을 함께 관람합니다.','방문객이 한국의 풍류와 즉흥 표현을 몸짓으로 접합니다.'],['A greeting in fan gestures','Introduce the robe and fan, then watch the opening, pause and folding.','Encounter Korean pungnyu and improvisation through visible choices of movement.']],
    },
  },
};

export function artQuestions(c) {
  const entry = learning[c.slug];
  const [title,activity,purpose] = c.v(entry.scenes[entry.first]);
  const invitationQuestions={
    yaryu:['동래야류를 학교 국어 수업에 어떻게 활용하나요?','How can a school use Dongnae Yaryu in a language class?'],
    hakchum:['동래학춤으로 학생들이 몸짓 표현을 어떻게 배우나요?','How can students explore movement through Dongnae Hakchum?'],
    jisinbalgi:['기업 시무식에 동래지신밟기를 초청하면 어떤 뜻이 있나요?','What does Dongnae Jisinbalgi mean at a company New Year ceremony?'],
    gomu:['동래고무는 축제 개막에 어떻게 어울리나요?','How can Dongnae Gomu open a festival?'],
    hallyangchum:['소극장에서 동래한량춤의 어떤 점을 가까이 볼 수 있나요?','What can a small-theatre audience see in Dongnae Hallyangchum?'],
  };
  return [
    [c.t( '이 공연에서 무엇을 배울 수 있나요?', 'What can the audience learn?'), c.v(entry.learn)],
    [c.v(invitationQuestions[c.slug]), title+' · '+activity+' '+purpose],
  ];
}
