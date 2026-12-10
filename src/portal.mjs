import { address, arts, board, connection, email, hall, history, info, org, sections, services, tel, phone } from './catalog.mjs';
import { archive, collection, programmes } from './home.mjs';
import { boardList } from './news.mjs';
import { button, crumbs, escape, heading, photo } from './layout.mjs';
import { compare, trackRecord } from './landing.mjs';
import { routeContent } from './routes.mjs';
import { filmContent } from './films.mjs';
import { exampleLinks } from './audience-guide.mjs';
import { partnerContent } from './partners.mjs';
import { rentalContent, theaterContent } from './theater.mjs';
import { eventsBlock } from './events.mjs';
import { programmeGuide } from './programs.mjs';

function banner(c) {
  return `<header class="portal-title"><div class="wrap">${crumbs(c)}<p class="overline">${escape(c.v(org))}</p><h1>${escape(heading(c))}</h1><p>${escape(c.v(sections[c.slug].desc))}</p></div></header>`;
}
// The association's own introduction and fact table (December 2026), in both languages.
function about(c) {
  const {t,v}=c;
  const work=[['무형유산 전수교육','Intangible heritage training'],['부산동래 전국전통예술경연대회','Busan Dongnae National Traditional Arts Competition'],['동래민속예술축제','Dongnae Folk Arts Festival'],['정기 공개 행사','Annual public presentations'],['부산동래 전통예술문화대학','Busan Dongnae Traditional Arts College'],['전수관 활성화 사업 PLAY 동래','PLAY Dongnae, the training centre programme'],['공연장 운영 (전통 문화 예술 관련 대관 운영)','Running the theatre (hire for traditional arts)']];
  const rows=[[t('기관명','Organisation'),escape(v(org))],[t('주소','Address'),escape(v(address))],[t('대표 연락처','Contact'),`<a href="${tel}">${t(phone,'+82 51 555 0092')}</a> / <a href="mailto:${email}">${email}</a>`],
    [t('주요 사업','Main work'),`<ul class="about-work">${work.map(x=>`<li>${escape(v(x))}</li>`).join('')}</ul>`]];
  return `<div class="wrap section-pad"><div class="about-grid"><figure>${photo(c,'hall',{high:true})}<figcaption>${escape(v(hall))}</figcaption></figure><div><p class="overline">${t('부산 동래 · 금강공원','Geumgang Park, Dongnae')}</p><h2>${t('금강공원 숲속에 열린 전통예술의 마당','A ground for traditional arts in the woods of Geumgang Park')}</h2>
    <p>${t('부산민속예술관은 국가무형유산인 동래야류와 부산광역시 무형유산인 동래학춤, 동래지신밟기, 동래고무, 동래한량춤 등 다섯 종목의 보존과 전승이 이루어지는 살아 있는 문화 공간입니다.','The Busan Folk Arts Center is a living home for five traditions: Dongnae Yaryu, a national intangible heritage, and Dongnae Hakchum, Dongnae Jisinbalgi, Dongnae Gomu and Dongnae Hallyangchum, intangible heritage of Busan.')}</p>
    <p>${t('무형유산 전수교육과 시민 대상 전통예술문화대학을 운영하며, 매년 정기 공개공연과 부산동래 전국전통예술경연대회, 동래민속예술축제를 개최하고 있습니다.','It runs heritage training and a traditional arts college for citizens, and every year holds public presentations, the Busan Dongnae National Traditional Arts Competition and the Dongnae Folk Arts Festival.')}</p>
    <p>${t('또한 전수관 활성화 사업인 ‘PLAY동래’를 통해 시민과 외국인이 부산의 무형유산을 가까이에서 만나고 경험할 수 있는 기회를 마련하고 있습니다.','Through PLAY Dongnae, its training-centre programme, residents and visitors from abroad can meet Busan’s intangible heritage up close.')}</p>
    <table class="about-facts"><tbody>${rows.map(([k,val])=>`<tr><th scope="row">${k}</th><td>${val}</td></tr>`).join('')}</tbody></table></div></div>
    ${button('visit.html',t('예술관 방문 안내','Visit the centre'),'outline')}</div><div class="lp">${trackRecord(c)}</div>`;
}
function privacy(c) {
  const {t}=c;
  const pairs=[
    [t('수집 항목','Information collected'),t('필수 항목은 회신 이메일과 문의 내용입니다. 선택한 프로그램과 동의 시각·버전, 접수번호를 기록합니다. 기관·단체명, 희망일, 지역·장소, 예상 인원·예산과 연계 코스는 선택 입력입니다.','Your reply email and message are required. We record your programme selection, reference number and consent time/version. Organisation, date, place, group size, budget and itinerary are optional.')],
    [t('이용 목적·보관','Use and retention'),t('문의 답변, 일정·편성 조율, 중복 접수 방지를 위해 협회 전용 비공개 Google 시트에 보관합니다. 접수일부터 90일이 지난 자료는 매일 실행되는 삭제 작업에서 정리합니다. 빠른 답변을 위해 접수 내용은 협회 사무국 메일(92@pusanminsok.or.kr)로도 보냅니다. 자동 삭제는 시트 자료에 적용되며, 메일 사본의 삭제는 사무국에 요청해 주세요.','Enquiries are stored in a private, dedicated Google Sheet for replies, planning and duplicate prevention. A daily job removes records older than 90 days. So that we can reply quickly, each enquiry is also sent to the association office mailbox (92@pusanminsok.or.kr). The automatic deletion covers the sheet; ask the office to delete the mailed copy.')],
    [t('동의와 삭제 요청','Consent and deletion'),t('동의는 선택할 수 있으며 온라인 문의 접수에는 동의가 필요합니다. 열람·정정·삭제를 원하시면 접수번호와 함께 협회 사무국으로 연락해 주세요.','Consent is required for an online submission. To request access, correction or deletion, contact the office with your reference number.')],
    [t('여행사 파트너','Travel trade partners'),t('여행사 파트너 신청에서는 회사명, 담당자 이름, 업무 이메일이 필수이고 관광사업자 등록번호, 연락처, 주요 고객, 안내 언어, 예상 단체 규모와 요청 사항은 선택 입력입니다. 승인 심사, 승인 안내와 로그인 코드 발송, 여행사 단가·홍보자료 제공에 사용합니다. 승인된 동안 보관하고, 거절·해지되거나 처리되지 않은 신청은 90일이 지나면 삭제합니다. 로그인 코드는 10분, 로그인 상태는 7일 동안 유효하며 코드와 로그인 정보는 원문이 아닌 변환값으로만 저장합니다.','A partner application requires your company, contact name and work email; registration number, phone, customers, languages, group size and notes are optional. We use them to review the application, send the approval and sign-in codes, and provide partner rates and material. Details are kept while you are a partner; declined, ended or unanswered applications are deleted after 90 days. Sign-in codes last 10 minutes and sessions 7 days, and both are stored only as hashes.'),'partners'],
    [t('송유당 공연 예매','Songyudang bookings'),t('송유당 공연 예매에는 이름과 이메일, 예매 비밀번호가 필수이고, 휴대전화 번호와 입금자명은 적은 경우에만 받습니다. 예매 비밀번호는 되돌릴 수 없는 확인값으로만 저장하며 사무국도 볼 수 없습니다. 예매 확인·취소, 입금 확인과 공연 안내에 사용하며, 공연을 여는 단체와 협회 사무국이 함께 확인합니다. 예매·입금 확인·취소 안내 메일은 적어 주신 이메일로만 보내고, 메일에는 예매할 때 적은 이름 등은 넣지 않습니다. 유료 공연의 관람료는 공연을 여는 단체의 계좌로 직접 입금하며, 협회와 이 홈페이지는 결제 정보를 받지 않습니다. 공연 담당자에게는 새 예매·취소 알림 메일이 가지만 메일에는 관객의 이름과 연락처를 넣지 않습니다. 예매 정보는 공연일로부터 30일이 지나면 매일 실행되는 삭제 작업에서 정리합니다. 송유당 대관 문의는 위의 공연·체험 문의와 같은 방식으로 보관합니다.','Booking a Songyudang show requires your name, email address and a booking password; a mobile number and payer name only if you give them. The password is kept only as a one-way check value that not even the office can read. We use them to confirm, pay for or cancel the booking and to tell you about the show; the presenting group and the association office both see them. Booking, payment and cancellation notices go only to the email you give and do not repeat the name you typed. For paid shows you pay by bank transfer straight to the presenting group; neither the association nor this website takes payment details. The show manager gets an email for each new booking or cancellation without your name or contact details. Bookings are deleted 30 days after the show by a daily clean-up. Hire enquiries are kept like the performance enquiries above.'),'stage'],
    ...(connection.visitCounting ? [[t('방문 통계','Visit statistics'),t('홈페이지를 얼마나, 어디서 찾아오는지 알기 위해 페이지를 열 때마다 날짜, 본 페이지, 들어온 곳(검색 엔진·AI 답변·SNS·홍보 링크·직접 방문과 그 사이트 이름), 기기 종류(휴대폰·태블릿·컴퓨터)와 언어만 협회 운영 시트에 기록합니다. 이름·연락처·IP 주소·검색어는 기록하지 않고 쿠키나 개인 식별값도 쓰지 않습니다. 같은 창에서 처음 들어온 경로는 창을 닫으면 지워지는 브라우저 저장공간(sessionStorage)에만 둡니다. 문의·대관 문의·예매가 접수되면 그 사실만 같은 방식으로 셉니다. 브라우저에서 추적 거부(Do Not Track·GPC)를 켜면 세지 않으며, 기록은 약 13개월 뒤 지웁니다.','To learn how people find the site, each page view records only the date, the page, where the visit came from (a search engine, an AI answer, social media, a promotion link or direct, with that site’s name), the device type (phone, tablet or computer) and the language, in the association’s office sheet. No name, contact, IP address or search words are recorded, and no cookies or personal identifiers are used. Where the visit started is kept only in this browser tab’s session storage, which is cleared when the tab closes. A completed enquiry, hire enquiry or booking is counted the same way. Browsers that send Do Not Track or Global Privacy Control are not counted, and records are removed after about thirteen months.')]] : []),
    [t('영상과 외부 서비스','Films and external services'),t('유튜브 영상은 재생 버튼을 눌렀을 때 외부 플레이어가 연결됩니다. 외부 시설과 예매처의 예약·결제에는 해당 운영처의 안내가 적용됩니다.','The external YouTube player loads when you select a video. Outside venues and ticketing providers handle their own bookings and payments.')],
  ];return `<div class="wrap section-pad prose">${pairs.map(([a,b,id])=>`<section${id?` id="${id}"`:''}><h2>${a}</h2><p>${b}</p></section>`).join('')}<p><a href="${tel}">${t(phone,'+82 51 555 0092')}</a> · <a href="mailto:${email}">${email}</a></p></div>`;
}
export function portal(c,venueDates) {
  const {t}=c;
  let body;
  switch (c.slug) {
    case 'about': body=about(c);break;
    case 'traditions': body=collection(c)+`<div class="lp">${compare(c)}</div>`;break;
    case 'programs': body=programmeGuide(c);break;
    case 'news': body=eventsBlock(c,venueDates)+`<section class="wrap section-pad office-notices"><h2>${t('공연 안내','Performance notices')}</h2><div data-live-posts="all"></div>${boardList(c)}</section>`+archive(c);break;
    case 'routes': body=routeContent(c);break;
    case 'films': body=filmContent(c);break;
    case 'privacy': body=privacy(c);break;
    case 'partners': body=partnerContent(c);break;
    case 'theater': body=theaterContent(c);break;
    case 'rental': body=rentalContent(c,venueDates);break;
    default: throw Error('Unknown section '+c.slug);
  }
  return banner(c)+body;
}
