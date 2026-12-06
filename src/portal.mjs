import { calendarPanel } from './calendar-panel.mjs';
import { address, arts, board, connection, email, hall, history, info, org, sections, services, tel, phone } from './catalog.mjs';
import { archive, collection, programmes } from './home.mjs';
import { boardList } from './news.mjs';
import { button, crumbs, escape, heading, photo, records } from './layout.mjs';
import { routeContent } from './routes.mjs';
import { filmContent } from './films.mjs';
import { exampleLinks } from './audience-guide.mjs';
import { partnerContent } from './partners.mjs';

function banner(c) {
  return `<header class="portal-title"><div class="wrap">${crumbs(c)}<p class="overline">${escape(c.v(org))}</p><h1>${escape(heading(c))}</h1><p>${escape(c.v(sections[c.slug].desc))}</p></div></header>`;
}
function about(c) {
  const {t,v}=c;
  return `<div class="wrap section-pad"><div class="about-grid"><figure>${photo(c,'hall',{high:true})}<figcaption>${escape(v(hall))}</figcaption></figure><div><p class="overline">${t('부산 동래 · 금강공원','Geumgang Park, Dongnae')}</p><h2>${t('동래의 마당을 이어 온 사람들','Keeping Dongnae’s traditions alive')}</h2><p>${t('부산민속예술보존협회는 동래에서 전해 내려온 탈놀이와 풍물, 춤을 보존하고 전승합니다. 부산민속예술관을 중심으로 공개 공연과 전수교육, 학교와 지역축제를 찾아가는 활동을 이어 왔습니다.','The association preserves the mask theatre, ritual music and dance passed down in Dongnae. Its work at the Busan Folk Arts Center extends to public performances, teaching, schools and local festivals.')}</p><p>${t('2025년 9월 27일에는 창립 60주년을 맞아 다섯 전승 종목을 금강공원과 예술관 놀이마당에서 선보였습니다.','On 27 September 2025, it celebrated its 60th anniversary by presenting all five traditions in the arts centre courtyard and Geumgang Park.')}</p><a class="text-link" href="${escape(history+'&sca=2025')}">${t('협회 연혁 원문','Association history')}</a></div></div>
    <div class="section-pad"><h2>${t('공연과 교육의 발자취','Selected performances and teaching')}</h2>${records(c,['stage','workshops','schoolGaya','indonesia'])}</div>${button('visit.html',t('예술관 방문 안내','Visit the centre'),'outline')}</div>`;
}
function admin(c,venueDates) {
  const {t} = c;
  const approval = new URL(connection.adminApp);
  approval.searchParams.set('view', 'authorize');
  const operatingSheet = 'https://drive.google.com/drive/search?q=' + encodeURIComponent('부산민속예술보존협회 홈페이지 운영');
  return `<div class="wrap section-pad admin-calendar-layout">${calendarPanel(c,venueDates,connection.adminApp,operatingSheet)}<section class="admin-entry"><p class="overline">${t('협회 사무국','Association office')}</p>
    <h2>${t('관리자 로그인','Administrator sign-in')}</h2>
    <p>${t('관리자 달력에서 날짜를 누르면 마감이나 시간 협의를 지정할 수 있습니다. 문의 접수함·공연요금·소식도 이곳에서 관리하세요.','Choose a date in the dashboard calendar to close it or arrange a time. You can also manage enquiries, fees and notices.')}</p>
    <p>${t('휴대폰의 Safari 또는 Chrome에서 관리자 달력을 열고 협회 운영 시트 소유자 계정으로 로그인하세요. 처음 접속하면 Google이 권한을 확인합니다.','Open the dashboard in Safari or Chrome and sign in as the owner of the operating sheet. Google requests authorisation on first use.')}</p>
    <div class="actions">${button(connection.adminApp,t('관리자 달력 열기','Open dashboard calendar'),'vermilion')} ${button(operatingSheet,t('운영 시트 찾기','Find operating sheet'),'outline')}</div>
    <p>${t('여러 Google 계정이 로그인되어 있다면 ‘운영 시트 찾기’에서 협회 시트를 열고 ‘홈페이지 관리 → 관리자 열기’를 누르세요. 휴대폰 브라우저의 비공개 창에서 소유자 계정 하나로 접속할 수도 있습니다.','If several Google accounts are signed in, open the operating sheet and select 홈페이지 관리 → 관리자 열기. On a phone you can also sign in as the owner in a private browser window.')} <a href="https://developers.google.com/apps-script/guides/support/troubleshooting#issues_with_multiple_google_accounts">${t('Google 도움말','Google help')}</a></p>
    <details><summary>${t('운영 시트에서 직접 관리','Manage the operating sheet directly')}</summary>
    <p>${t('‘문의 일정’ 탭에서 날짜별 마감·시간 협의를 지정하거나 기본 일정으로 되돌릴 수 있습니다. ‘공연요금’ 탭에서 금액을 수정하세요. 컴퓨터에서는 시트 상단의 ‘홈페이지 관리 → 관리자 열기’로도 관리 화면을 열 수 있습니다.','Use 문의 일정 to close dates, request time coordination or restore the default schedule. Edit fees under 공연요금. On a computer, use 홈페이지 관리 → 관리자 열기 in the sheet menu to open the dashboard.')}</p>
    ${button(approval.href,t('Google 권한 승인하기','Authorise with Google'),'outline')}</details></section></div>`;
}
function privacy(c) {
  const {t}=c;
  const pairs=[
    [t('수집 항목','Information collected'),t('필수 항목은 회신 이메일과 문의 내용입니다. 선택한 프로그램과 동의 시각·버전, 접수번호를 기록합니다. 기관·단체명, 희망일, 지역·장소, 예상 인원·예산과 연계 코스는 선택 입력입니다.','Your reply email and message are required. We record your programme selection, reference number and consent time/version. Organisation, date, place, group size, budget and itinerary are optional.')],
    [t('이용 목적·보관','Use and retention'),t('문의 답변, 일정·편성 조율, 중복 접수 방지를 위해 협회 전용 비공개 Google 시트에 보관합니다. 접수일부터 90일이 지난 자료는 매일 실행되는 삭제 작업에서 정리합니다.','Enquiries are stored in a private, dedicated Google Sheet for replies, planning and duplicate prevention. A daily job removes records older than 90 days.')],
    [t('동의와 삭제 요청','Consent and deletion'),t('동의는 선택할 수 있으며 온라인 문의 접수에는 동의가 필요합니다. 열람·정정·삭제를 원하시면 접수번호와 함께 협회 사무국으로 연락해 주세요.','Consent is required for an online submission. To request access, correction or deletion, contact the office with your reference number.')],
    [t('여행사 파트너','Travel trade partners'),t('여행사 파트너 신청에서는 회사명, 담당자 이름, 업무 이메일이 필수이고 관광사업자 등록번호, 연락처, 주요 고객, 안내 언어, 예상 단체 규모와 요청 사항은 선택 입력입니다. 승인 심사, 승인 안내와 로그인 코드 발송, 여행사 단가·홍보자료 제공에 사용합니다. 승인된 동안 보관하고, 거절·해지되거나 처리되지 않은 신청은 90일이 지나면 삭제합니다. 로그인 코드는 10분, 로그인 상태는 7일 동안 유효하며 코드와 로그인 정보는 원문이 아닌 변환값으로만 저장합니다.','A partner application requires your company, contact name and work email; registration number, phone, customers, languages, group size and notes are optional. We use them to review the application, send the approval and sign-in codes, and provide partner rates and material. Details are kept while you are a partner; declined, ended or unanswered applications are deleted after 90 days. Sign-in codes last 10 minutes and sessions 7 days, and both are stored only as hashes.'),'partners'],
    [t('영상과 외부 서비스','Films and external services'),t('유튜브 영상은 재생 버튼을 눌렀을 때 외부 플레이어가 연결됩니다. 외부 시설과 예매처의 예약·결제에는 해당 운영처의 안내가 적용됩니다.','The external YouTube player loads when you select a video. Outside venues and ticketing providers handle their own bookings and payments.')],
  ];return `<div class="wrap section-pad prose">${pairs.map(([a,b,id])=>`<section${id?` id="${id}"`:''}><h2>${a}</h2><p>${b}</p></section>`).join('')}<p><a href="${tel}">${t(phone,'+82 51 555 0092')}</a> · <a href="mailto:${email}">${email}</a></p></div>`;
}
export function portal(c,venueDates) {
  const {t}=c;
  let body;
  switch (c.slug) {
    case 'about': body=about(c);break;
    case 'traditions': body=collection(c);break;
    case 'programs': body=exampleLinks(c,'programs')+programmes(c)+`<div class="wrap link-aside">${button('fees.html',t('프로그램별 전체 정찰가','All programme fees'),'outline')} ${button('routes.html',t('연계 여행 코스','Local itineraries'),'outline')}</div>`;break;
    case 'news': body=`<section class="wrap section-pad"><h2>${t('공연과 교육 소식','Performance and education notices')}</h2><div data-live-posts="all"></div>${boardList(c)}</section>`+archive(c);break;
    case 'routes': body=routeContent(c);break;
    case 'films': body=filmContent(c);break;
    case 'privacy': body=privacy(c);break;
    case 'partners': body=partnerContent(c);break;
    case 'admin': body=admin(c,venueDates);break;
    default: throw Error('Unknown section '+c.slug);
  }
  return banner(c)+body;
}
