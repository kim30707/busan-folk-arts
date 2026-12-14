import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { board, email, phone, tel } from './catalog.mjs';
import { escape, photo } from './layout.mjs';
import { roomCalendar } from './events.mjs';

// The card and show-page renderer the browser also runs (src/show-render.js), loaded here for the static pages.
const renderer = {};
vm.runInNewContext(readFileSync(new URL('./show-render.js', import.meta.url), 'utf8'), renderer);
export const ShowRender = renderer.ShowRender;

// Songyudang, the theatre of the Busan Folk Arts Center. Groups that hire it put up their shows here (association
// call, 7 December 2026); each show books first come or by chosen seat, free or paid by bank transfer to the group,
// and the audience books with an email address. The tickets page lists the shows as ticket sites do (poster cards with
// D-day and sale state) and every show has its own page with the details, sessions and booking (9 December 2026). Hire facts are taken from the association's own notice of hire
// forms and rules (form library, post 36).
export const stageConsent = '2026-12-09.3';
export const hireForms = board('reference', 36);
export const venueSchedule = board('schedule');

const field = (label, control, full = false) => `<label class="field${full ? ' full' : ''}"><span>${escape(label)}</span>${control}</label>`;

// Words the page script needs on both the ticket page and the hire page.
function stageText(c) {
  const {t} = c;
  return {
    loading:t('공연 목록을 불러오는 중입니다…','Loading shows…'),
    none:t('지금 예매를 받는 송유당 공연이 없습니다. 새 공연이 올라오면 여기와 첫 화면에 나옵니다.','No Songyudang shows are taking bookings right now. New shows appear here and on the home page.'),
    failed:t('공연 목록을 불러오지 못했습니다. 잠시 후 새로고침하거나 사무국에 전화해 주세요.','The show list could not be loaded. Refresh in a moment or call the office.'),
    left:t('남은 좌석 {n}석','{n} seats left'), full:t('매진','Fully booked'), closed:t('예매 마감','Booking closed'),
    free:t('무료','Free'), price:t('1석 {n}','{n} a seat'), first:t('선착순','First come'), chosen:t('지정석','Choose your seats'),
    won:t('{n}원','₩{n}'), consent:stageConsent,
    book:t('예매하기','Book seats'), more:t('공연 소개','About the show'), seats:t('{n}석','{n}'), count:t('{n}매','{n} seats'),
    sending:t('예매 중입니다…','Booking…'),
    bookFree:t('무료 예매하기','Book free seats'), bookPaid:t('예매하고 입금 안내 받기','Book and get payment details'),
    doneFree:t('예매되었습니다. 예매번호 {r}','Booked. Reference {r}'),
    donePaid:t('예매가 접수되었습니다. 예매번호 {r}','Booking received. Reference {r}'),
    keep:t('예매 확인·취소는 공연안내 및 예매 페이지에서 이 이메일과 예매 비밀번호로 합니다. 입장 방법은 공연을 여는 단체의 안내를 따릅니다.','Check or cancel on the Shows & tickets page with this email and your booking password. Admission follows the presenting group’s instructions.'),
    mailed:t('예매 내용을 {e} 로 보냈습니다. 메일이 보이지 않으면 스팸함도 확인해 주세요.','We sent the details to {e}. Check your spam folder if you cannot see it.'),
    notMailed:t('확인 메일을 보내지 못했습니다. 이 화면의 예매 내용을 캡처하거나 적어 두세요.','The confirmation email could not be sent. Take a screenshot or note down the details on this screen.'),
    payHead:t('입금 안내','How to pay'), payAmount:t('금액','Amount'), payAccount:t('입금 계좌','Account'), payHolder:t('예금주','Account holder'),
    payDue:t('입금 기한','Pay by'), payDueAt:t('{d}까지','{d}'), payPayer:t('입금자명','Payer name'),
    payNote:t('입금은 공연을 여는 단체의 계좌로 직접 보냅니다. 단체가 입금을 확인하면 예매 확정 메일이 갑니다. 기한 안에 입금하지 않으면 예매가 취소될 수 있습니다.','Pay straight into the presenting group’s account. Once the group sees the transfer you get a confirmation email; unpaid bookings may be cancelled after the deadline.'),
    copy:t('계좌번호 복사','Copy account number'), copied:t('복사했습니다','Copied'),
    stage:t('무대','Stage'), keyFree:t('고를 수 있음','Available'), keyMine:t('고른 좌석','Your choice'), keyTaken:t('예매됨','Taken'),
    seatLabel:t('{r}열 {n}번','Row {r}, seat {n}'), seatTaken:t('{r}열 {n}번 · 예매됨','Row {r}, seat {n} · taken'),
    pick:t('좌석표에서 좌석을 고르세요. 한 번에 {n}석까지 고를 수 있습니다.','Pick your seats on the plan, up to {n} at a time.'),
    picked:t('고른 좌석 {s}','Seats {s}'), pickNone:t('좌석을 한 석 이상 골라 주세요.','Choose at least one seat.'),
    pickMax:t('한 번에 {n}석까지 고를 수 있습니다.','You can choose up to {n} seats at a time.'),
    total:t('합계 {n}','Total {n}'),
    taken:t('방금 다른 분이 예매한 좌석이 있습니다: {s}. 다른 좌석을 골라 주세요.','Someone has just booked {s}. Please choose other seats.'),
    short:t('남은 좌석이 {n}석입니다. 매수를 줄여 다시 예매해 주세요.','Only {n} seats are left. Choose fewer seats and try again.'),
    soldOut:t('좌석이 모두 찼습니다.','All seats are taken.'),
    shut:t('이 공연은 예매가 마감되었습니다.','Booking for this show has closed.'),
    limit:t('이 이메일로 예매할 수 있는 매수를 넘었습니다.','This email address has reached the seat limit for this show.'),
    busy:t('예매가 몰리고 있습니다. 잠시 후 다시 시도해 주세요.','Many people are booking. Please try again shortly.'),
    error:t('예매를 확인하지 못했습니다. 같은 내용으로 다시 보내거나 사무국에 전화해 주세요.','The booking could not be confirmed. Send it again or call the office.'),
    perMax:t('1인 최대 {n}매','Up to {n} seats each'),
    lookupNone:t('이메일과 예매 비밀번호가 맞는 예매가 없습니다. 비밀번호가 생각나지 않으면 ‘비밀번호를 잊으셨나요?’를 눌러 주세요.','No booking matches that email and password. If you have forgotten the password, choose ‘Forgot your password?’.'),
    lookupCount:t('이 이메일로 한 예매 {n}건','{n} bookings with this email'),
    pwMismatch:t('비밀번호와 비밀번호 확인이 서로 다릅니다.','The two passwords do not match.'),
    codeSent:t('이 이메일로 한 예매가 있으면 확인 번호 6자리를 보냈습니다. 15분 안에 아래에 넣고 새 비밀번호를 정하세요. 메일이 오지 않으면 스팸함을 보거나 공연 문의로 연락해 주세요.','If this email has bookings, we have sent it a six-digit number. Enter it below within 15 minutes and choose a new password. If nothing arrives, check your spam folder or contact the group.'),
    codeWrong:t('확인 번호가 맞지 않거나 15분이 지났습니다. 번호를 다시 받아 주세요.','The number is wrong or has expired. Ask for a new one.'),
    resetDone:t('새 비밀번호로 바꿨습니다. 이 이메일로 한 예매입니다.','Your new password is set. Here are the bookings with this email.'),
    sendCode:t('확인 번호 받기','Send me a number'), setPassword:t('새 비밀번호로 바꾸고 예매 보기','Set the new password and show my bookings'),
    lookupBusy:t('조회 횟수를 넘었습니다. 10분 뒤 다시 시도해 주세요.','Too many look-ups. Try again in ten minutes.'),
    booked:t('예매 확정','Confirmed'), waiting:t('입금 대기','Awaiting payment'), cancelled:t('취소됨','Cancelled'),
    cancel:t('예매 취소','Cancel booking'), cancelAsk:t('이 예매를 취소할까요? 취소한 좌석은 다른 분이 예매할 수 있습니다.','Cancel this booking? The seats go back on sale.'),
    cancelPaid:t('이 예매를 취소할까요? 이미 입금했다면 환불은 공연을 여는 단체에 문의해 주세요.','Cancel this booking? If you have already paid, ask the presenting group for a refund.'),
    cancelDone:t('예매를 취소했습니다. 취소 메일을 보냈습니다.','Your booking is cancelled and we have emailed you.'),
    hireSent:t('대관 문의가 접수되었습니다. 접수번호 {r}. 사무국이 일정을 확인해 회신합니다.','Hire enquiry received. Reference {r}. The office will check the schedule and reply.'),
    hireError:t('접수하지 못했습니다. 다시 보내거나 사무국에 전화해 주세요.','That did not go through. Send it again or call the office.'),
    busyDay:t('행사·대관 있음','Booked'), check:t('정기점검','Maintenance'), open:t('문의 가능','Ask'), past:t('지난 날','Past'),
    month:t('{y}년 {m}월','{m}/{y}'), locale:t('ko-KR','en-GB'),
    stale:t('예술관 행사표 확인일 {d}. 최신 일정은 사무국에 확인해 주세요.','Schedule checked {d}. Confirm the latest dates with the office.'),
    // The show list and show pages (src/show-render.js).
    weekdays:c.lang === 'ko' ? ['일','월','화','수','목','금','토'] : ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
    running:t('공연 중','On now'), dday:'D-DAY', onSale:t('예매 중','On sale'), opensAt:t('{d} 오픈','Opens {d}'), soonShort:t('오픈 예정','Opening soon'),
    sessions:t('{n}회','{n} sessions'), minutes:t('{n}분','{n} min'), intermission:t('인터미션 {n}분','{n}-min interval'), posterAlt:t(' 포스터',' poster'),
    period:t('공연 기간','Dates'), placeLabel:t('공연 장소','Venue'), runtimeLabel:t('관람 시간','Running time'), ageLabel:t('관람 연령','Age'),
    priceLabel:t('관람료','Price'), transfer:t('단체 계좌 입금','paid by bank transfer'), way:t('예매 방식','Booking'), opens:t('티켓 오픈','Tickets open'),
    presenter:t('공연 단체','Presented by'), host:t('주최','Host'), organizer:t('주관·기획','Organiser'), contact:t('공연 문의','Show enquiries'), cast:t('출연','Cast'),
    directions:t('오시는 길','Directions'), bookBox:t('회차 선택','Choose a session'), pickSession:t('관람할 회차를 고르세요.','Choose a session.'),
    pastSession:t('지난 회차','Past'), lookupLink:t('예매 확인·취소','Check or cancel a booking'),
    tabsLabel:t('공연 상세 정보','Show details'), tabInfo:t('공연 정보','About'), tabNotice:t('공지사항','Notices'), tabDiscount:t('할인 정보','Discounts'),
    tabGuide:t('관람 안내','Visiting'), tabRefund:t('취소·환불 규정','Cancellation and refunds'), tabSeller:t('판매자 정보','Seller'),
    noAbout:t('공연 단체가 아직 소개를 올리지 않았습니다.','The group has not added a description yet.'), noDiscount:t('할인 정보가 없습니다.','No discounts are offered.'),
    detailImage:t('{t} 상세 이미지 {n}','{t}, detail {n}'),
    guideChosen:t('지정석 공연입니다. 예매할 때 좌석표에서 좌석을 고릅니다.','Seats are chosen on the seat plan when you book.'),
    guideFirst:t('선착순 공연입니다. 예매는 매수로 받고, 자리는 공연 단체의 현장 안내를 따릅니다.','First come: you book a number of seats and the group seats you on the day.'),
    guidePaid:t('유료 공연은 예매 뒤 안내받은 공연 단체 계좌로 {n}일 안에 입금하고, 단체가 입금을 확인하면 예매가 확정됩니다.','Pay the group’s account within {n} days of booking; the booking is confirmed once the group sees the transfer.'),
    wheelchair:t('송유당 휠체어석은 온라인으로 판매하지 않습니다. 필요하시면 공연 문의로 연락해 주세요.','Wheelchair spaces are not sold online; please contact the group.'),
    guideMail:t('예매·입금·취소 안내는 예매할 때 적은 이메일로 갑니다.','Booking, payment and cancellation notices go to the email you book with.'),
    guideVisit:t('부산민속예술관 오시는 길과 주차 안내 보기','Directions and parking for the Busan Folk Arts Center'),
    refundCancel:t('예매 취소는 공연 시작 전까지 ‘예매 확인·취소’에서 이메일과 예매 비밀번호로 할 수 있습니다.','Cancel before the show starts under “Check or cancel a booking” with your email and booking password.'),
    refundPaid:t('입금한 관람료의 환불은 공연을 여는 단체가 처리합니다. 위 규정을 따르고, 규정이 없으면 공연 단체에 문의해 주세요.','Refunds of paid tickets are handled by the presenting group under the rules above; ask the group if none are given.'),
    platform:t('예매 접수','Booking desk'), platformName:t('부산민속예술보존협회 홈페이지','Busan Folklore Conservation Association website'),
    sellerNote:t('공연 내용과 관람료·환불은 공연을 여는 단체가 책임지고, 협회는 송유당 공연의 예매 접수를 돕습니다.','The presenting group is responsible for the show, the price and refunds; the association runs the booking desk for Songyudang shows.'),
    crumb:t('현재 위치','Breadcrumb'), home:t('홈','Home'), listName:t('공연안내·예매','Shows & tickets'),
    gone:t('이 공연은 끝났거나 내려가 지금은 예매를 받지 않습니다.','This show has ended or is no longer listed, so it is not taking bookings.'),
    loadingShow:t('공연 정보를 불러오는 중입니다…','Loading the show…'),
    notFound:t('공연을 찾지 못했습니다. 공연이 끝났거나 내려갔을 수 있습니다.','Show not found. It may have ended or been taken down.'),
    filterAll:t('전체','All'), filterOpen:t('예매 중','On sale'), filterSoon:t('오픈 예정','Opening soon'), filterFree:t('무료','Free'),
    noneFiltered:t('고른 조건에 맞는 공연이 없습니다.','No shows match.'),
    soon:t('아직 티켓 오픈 전입니다. 오픈 시각 뒤에 다시 예매해 주세요.','Tickets are not on sale yet. Try again after they open.'),
    sessionPicked:t('{d} 회차를 골랐습니다.','{d} chosen.'),
    mapSlide:t('좌석표를 옆으로 밀면 양쪽 좌석이 보입니다.','Slide the plan sideways to see the side blocks.'),
    miniTitle:t('지금 보는 곳','Where you are'),
    miniNote:t('빨간 네모 · 누르면 그리로 이동','Red box · tap to move'),
    miniLabel:t('좌석표 전체 지도. 빨간 네모가 지금 화면에 보이는 부분입니다.','Map of the whole seat plan. The red box marks the part on screen.'),
  };
}
const json = value => JSON.stringify(value).replace(/</g,'\\u003c');
const textScript = c => `<script type="application/json" id="stage-text">${json(stageText(c))}</script>`;

// Which shows have a page made by the build, and where their pictures are: pages of later shows are drawn live.
// stage: {today, shows, files:{pictureId:{src,width,height}}}, from the public show feed at build time.
function builtScript(c, stage) {
  return `<script type="application/json" id="stage-built">${json({today:stage.today, ids:stage.shows.map(s => s.id), files:pictureFiles(c, stage)})}</script>`;
}
function pictureFiles(c, stage) {
  const up = c.lang === 'en' ? '../' : '';
  return Object.fromEntries(Object.entries(stage.files || {}).map(([id, f]) => [id, {...f, src:up + f.src}]));
}
// The shows the build read from the public feed (build.mjs sets them before the pages are drawn).
let stageData = {today:'', shows:[], files:{}};
export function useStage(data) { stageData = data; }

// Korean show pages are made at build; English readers and shows newer than the build use the live page.
export const showFile = id => 'show-' + id + '.html';
function showHref(c, stage, show) { return c.lang === 'ko' && stage.shows.some(s => s.id === show.id) ? showFile(show.id) : 'show.html?id=' + show.id; }
function renderOptions(c, stage) {
  return {en:c.lang === 'en', today:stage.today, files:pictureFiles(c, stage), href:show => showHref(c, stage, show),
    home:'index.html', list:'theater.html', visit:'visit.html', lookup:'theater.html#lookup'};
}

// The hire page: guide, the arts centre's calendar and the hire enquiry (split from the ticket page, 9 December 2026).
// The rental page (December 2026, the association's revision): the room calendar leads, then Songyudang, the three
// rehearsal rooms and the outdoor yard, each with its own steps and notes in the association's words.
export function rentalContent(c, venueDates) {
  const {t} = c;
  // The form itself is served from this site so one press downloads it (the association asked for that; its own site
  // refuses a direct file address). src/docs/hire-form.hwp is a copy of "1_부산민속예술관_대관신청서_2025.hwp" taken from
  // the form library post on 14 December 2026: replace it when the association changes the form.
  const forms = `<a class="button outline" href="${escape(c.asset('docs/hire-form.hwp'))}" download="${t('부산민속예술관_대관신청서.hwp','Busan-Folk-Arts-Center-hire-form.hwp')}">${t('대관신청서 내려받기 (한글 파일)','Download the hire form (HWP)')} ↓</a><a class="text-link" href="${escape(hireForms)}">${t('대관료 기준·취소 신청서 등 서식 전체','All forms, fees and the cancellation form')} ↗</a>`;
  const ask = [t('일정 확인','Check dates'),t('위 대관 캘린더에서 공간별 일정을 확인합니다.','Check each room in the calendar above.')];
  const tell = [t('대관 문의','Ask the office'),t('희망일과 사용 내용을 보내면 사무국이 일정을 확인해 회신합니다.','Send your date and plans; the office checks and replies.')];
  const send = [t('신청서 제출','Send the form'),t('대관신청서를 내려받아 작성해 이메일 또는 우편으로 보냅니다.','Download the hire form, fill it in and send it by email or post.')];
  const stageSteps = [ask,tell,send,[t('승인·예매 열기','Approval and bookings'),t('승인 뒤 사무국이 공연 단체 아이디를 드리면 공연과 포스터를 올리고 예매를 받습니다. 무료·유료, 선착순·지정석을 고를 수 있습니다.','After approval the office gives you a group login to post the show and take bookings, free or paid, first come or by seat.')]];
  const roomSteps = [ask,tell,send,[t('승인·사용','Approval and use'),t('승인 뒤 대관일자에 맞춰 연습실을 사용하실 수 있습니다.','Once approved, use the room on your booked dates.')]];
  const steps = list => `<ol class="stage-steps">${list.map(([title,line]) => `<li><h3>${title}</h3><p>${line}</p></li>`).join('')}</ol>`;
  const note = text => `<p class="rental-note">${text}</p>`;
  const gallery = (rows, label) => `<ul class="stage-rooms-grid" aria-label="${escape(label)}">${rows.map(([key,caption]) => `<li><figure>${photo(c,key,{sizes:'(max-width: 620px) 46vw, (max-width: 1100px) 30vw, 300px'})}<figcaption>${caption}</figcaption></figure></li>`).join('')}</ul>`;
  const stageFacts = [
    [t('정기점검','Maintenance day'),t('매월 첫째 주 월요일은 공연장 정기점검으로 대관하지 않습니다.','The theatre is closed for hire on the first Monday of each month for maintenance.')],
    [t('승인 뒤','After approval'),t('대관료를 내고, 정해진 기간 안에 출연자의 공연장 안전교육 수료증을 제출합니다.','Pay the hire fee and send the performers’ venue-safety training certificates in time.')],
    [t('대기실','Dressing rooms'),t('1층에 남·여 분장실과 따로 쓰는 탈의실, 2층 송유당 옆에 대기실이 있습니다. 인원이 많으면 연습실을 함께 대관해 주세요.','Men’s and women’s dressing rooms and separate changing rooms are on the ground floor, with a waiting room beside the hall upstairs. Large casts can also hire a rehearsal room.')],
    [t('차량·장비','Vehicles and equipment'),t('금강공원 안은 차량이 들어올 수 없어 금강공원 공영주차장을 이용합니다. 음향기기 등 장비 반입은 미리 등록해 주세요.','Cars cannot enter Geumgang Park; use the park’s public car park. Register sound and other equipment before bringing it in.')],
    [t('음식물','Food'),t('공연장 안에는 음식물을 가져올 수 없고, 쓰레기는 대관 단체가 직접 수거합니다.','No food or drink in the theatre; hiring groups take their own rubbish away.')],
  ];
  const stageRooms = [
    ['songyudang-stage', t('송유당 · 댄스플로어 없이 나무 무대','Songyudang with the bare wooden stage')],
    ['songyudang-seats', t('무대에서 바라본 객석','The seats seen from the stage')],
    ['songyudang-lobby', t('송유당 로비','The lobby')],
    ['waiting-room', t('2층 송유당 옆 대기실','Waiting room beside the hall, upstairs')],
    ['dressing-room', t('1층 남·여 분장실','Dressing rooms, ground floor')],
    ['changing-room', t('1층 분장실 옆 탈의실 (남·여 따로)','Changing rooms by the dressing rooms, separate for men and women')],
  ];
  const practiceRooms = [
    ['rehearsal-large', t('대연습실 (10~30명 권장)','Large rehearsal room (10–30 people)')],
    ['rehearsal-small-1', t('소연습실1 (10~15명 권장)','Small room 1 (10–15 people)')],
    ['rehearsal-small', t('소연습실2 (5~10명 권장)','Small room 2 (5–10 people)')],
  ];
  const jump = [['rental-calendar',t('대관 캘린더','Calendar')],['songyudang',t('송유당','Songyudang')],['practice-rooms',t('연습실','Rehearsal rooms')],['yard',t('야외 놀이마당','Outdoor yard')],['hire-form',t('대관 문의','Enquiry')]];
  return `<div class="stage-page stage-page-hire" data-stage-page>
  ${textScript(c)}
  <section class="stage-hire section-pad" id="rental" aria-labelledby="rental-title"><div class="wrap">
    <div class="rental-head"><p class="overline">${t('부산민속예술관','Busan Folk Arts Center')}</p><h2 id="rental-title">${t('부산민속예술관 대관 안내','Hiring the Busan Folk Arts Center')}</h2>
      <p>${t('송유당 공연장과 대연습실·소연습실1·소연습실2, 야외 놀이마당을 대관합니다. 대관 캘린더에서 공간별 일정을 확인하고 문의해 주세요.','The Songyudang theatre, the large rehearsal room, small rehearsal rooms 1 and 2 and the outdoor yard are available for hire. Check each room in the calendar, then ask the office.')}</p>
      <nav class="rental-jump" aria-label="${t('대관 안내 바로가기','On this page')}">${jump.map(([id,label]) => `<a href="#${id}">${label}</a>`).join('')}</nav></div>
    <section class="rental-calendar" id="rental-calendar" aria-labelledby="rental-cal-title"><h3 id="rental-cal-title">${t('대관 캘린더','Rental calendar')}</h3>
      ${roomCalendar(c, venueDates)}
      <a class="text-link" href="${escape(venueSchedule)}">${t('예술관 공식 행사일정 보기','Official arts centre schedule')} ↗</a></section>

    <section class="rental-space" id="songyudang" aria-labelledby="songyudang-title">
      <div class="stage-hire-intro">
        <div><p class="overline">${t('공연장','Theatre')}</p><h3 id="songyudang-title">${t('송유당','Songyudang')}</h3>
          <p>${t('송유당은 금강공원 안 부산민속예술관의 공연장입니다. 승인된 공연은 홈페이지 공연 예매 페이지에서 무료 또는 유료 예매를 받을 수 있습니다.','Songyudang is the theatre of the Busan Folk Arts Center in Geumgang Park. Approved shows can take free or paid bookings on the tickets page.')}</p>
          <div class="actions"><a class="button vermilion" href="#hire-form">${t('대관 문의하기','Ask about hiring')}</a>${forms}</div>
          ${note(t('*무형유산 전수교육이 있는 매달 일요일(1월, 8월 제외) 13시 이전은 공연장 사용이 어려울 수 있습니다. (사무국 문의)','*On the Sundays of heritage training (every month except January and August), the theatre may not be available before 1 pm. Ask the office.'))}</div>
        <figure class="stage-hire-photo">${photo(c,'songyudang',{sizes:'(max-width: 860px) 92vw, 40vw',high:true})}<figcaption>${t('송유당 공연장 · 무대에 댄스플로어를 깐 모습','Songyudang with the dance floor laid on the stage')}</figcaption></figure>
      </div>
      ${steps(stageSteps)}
      <dl class="stage-facts rental-facts">${stageFacts.map(([a,b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      <div class="stage-rooms"><div class="stage-rooms-head"><h4>${t('송유당과 부대시설','The hall and its rooms')}</h4>
        <p class="small">${t('사진은 협회 서식자료실의','Photos from the association’s')} <a href="${escape(hireForms)}">${t('‘부산민속예술관 송유당 관련 사진’','Songyudang photo sheet')} ↗</a>${t('에서 옮겼습니다.',' in its form library.')}</p></div>
        ${gallery(stageRooms,t('송유당 사진','Songyudang photos'))}</div>
    </section>

    <section class="rental-space" id="practice-rooms" aria-labelledby="practice-title">
      <p class="overline">${t('연습실','Rehearsal rooms')}</p><h3 id="practice-title">${t('대연습실 · 소연습실1 · 소연습실2','Large room · Small room 1 · Small room 2')}</h3>
      <p>${t('공연 준비와 단체 연습에 연습실을 대관합니다. 신청 절차는 송유당과 같습니다.','The rehearsal rooms can be hired for rehearsals and group practice. The steps are the same as for Songyudang.')}</p>
      ${gallery(practiceRooms,t('연습실 사진','Rehearsal room photos'))}
      ${steps(roomSteps)}
      ${note(t('*평일 동래전통문화대학 수업으로 연습실 사용이 어려울 수 있습니다.','*On weekdays the rooms may be in use for Dongnae Traditional Arts College classes.'))}
      ${note(t('*무형유산 전수교육이 있는 매달 일요일(1월, 8월 제외) 13시 이전은 연습실 사용이 어렵습니다.','*On the Sundays of heritage training (every month except January and August), the rooms are not available before 1 pm.'))}
      <div class="actions"><a class="button vermilion" href="#hire-form">${t('연습실 대관 문의','Ask about a rehearsal room')}</a>${forms}</div>
    </section>

    <section class="rental-space rental-yard" id="yard" aria-labelledby="yard-title">
      <figure>${photo(c,'festival-2026-yard',{sizes:'(max-width: 860px) 92vw, 44vw'})}</figure>
      <div><p class="overline">${t('야외마당','Outdoor yard')}</p><h3 id="yard-title">${t('야외 놀이마당','The outdoor yard')}</h3>
        <p>${t('부산민속예술관 야외 놀이마당에서 공연, 행사 대관이 가능합니다. (사무국 협의)','The outdoor yard of the Busan Folk Arts Center can be hired for performances and events, by arrangement with the office.')}</p>
        <div class="actions"><a class="button vermilion" href="#hire-form">${t('야외마당 대관 문의','Ask about the yard')}</a></div></div>
    </section>

    <section class="stage-hire-form" id="hire-form" aria-labelledby="hire-title">
      <h3 id="hire-title">${t('대관 문의','Hire enquiry')}</h3>
      <p class="small">${t('문의만으로 대관이 확정되지는 않습니다. 사무국이 일정을 확인해 회신하면 대관신청서를 보내 주세요.','An enquiry does not reserve a room. Send the hire form once the office has replied.')}</p>
      <form id="stage-hire-form" hidden><div class="form-grid">
        ${field(t('단체·기관명 (필수)','Group or organisation (required)'),'<input name="organization" autocomplete="organization" maxlength="120" required>')}
        ${field(t('희망일','Preferred date'),'<input name="date" type="date">')}
        ${field(t('사용 공간','Rooms'),`<select name="place">${[t('송유당 공연장','Songyudang theatre'),t('대연습실','Large rehearsal room'),t('소연습실1','Small rehearsal room 1'),t('소연습실2','Small rehearsal room 2'),t('야외 놀이마당','Outdoor yard'),t('여러 공간 (내용에 적어 주세요)','Several rooms (say which below)')].map(x => `<option>${x}</option>`).join('')}</select>`)}
        ${field(t('예상 인원','Expected numbers'),'<input name="attendees" maxlength="45" inputmode="numeric">')}
        ${field(t('회신 이메일 (필수)','Reply email (required)'),'<input name="reply" type="email" autocomplete="email" maxlength="160" required>',true)}
        ${field(t('사용 내용과 시간 (필수)','Use and hours (required)'),`<textarea name="details" rows="4" maxlength="800" required placeholder="${t('공연·행사·연습 내용, 사용 시간(리허설 포함), 필요한 장비를 적어 주세요.','What you will do, the hours including rehearsal, and the equipment you need.')}"></textarea>`,true)}
      </div>
      <label class="honey" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
      <label class="consent"><input name="consent" type="checkbox" required>${t('문의 개인정보 수집·이용에 동의합니다 (필수).','I agree to the use of my information for this enquiry (required).')}</label>
      <a class="text-link" href="privacy.html">${t('개인정보 안내 보기','Read the privacy notice')}</a>
      <div class="actions"><button type="submit" class="button vermilion">${t('대관 문의 보내기','Send hire enquiry')}</button></div>
      <div class="form-status" data-hire-result role="status" tabindex="-1"></div></form>
      <p class="small">${t('전화','Phone')} <a href="${tel}">${t(phone,'+82 51 555 0092')}</a> · ${t('이메일','Email')} <a href="mailto:${email}">${email}</a></p>
    </section>
  </div></section>

  <section class="wrap section-pad stage-groups" aria-labelledby="hired-title">
    <div><h2 id="hired-title">${t('대관이 승인된 단체라면','Already approved to hire?')}</h2>
      <p>${t('사무국이 드린 공연 단체 아이디로 로그인해 공연과 포스터를 올리면 공연 예매 페이지에 예매가 열립니다.','Sign in with the group login from the office and post your show; bookings open on the tickets page.')}</p></div>
    <div class="actions"><a class="button ink" href="${c.lang === 'en' ? '../' : ''}stage.html">${t('공연 단체 로그인','Group sign-in')}</a><a class="button outline" href="theater.html">${t('공연 예매 페이지','Tickets page')}</a></div>
  </section>
</div>`;
}

// The booking dialog of a show page: session and seats are chosen on the page, then name and email here.
function bookingDialog(c) {
  const {t} = c;
  const text = stageText(c);
  return `  <dialog class="stage-dialog" id="stage-dialog" aria-labelledby="stage-dialog-title">
    <form method="dialog" class="stage-close-form"><button class="stage-x" aria-label="${t('닫기','Close')}">×</button></form>
    <form id="stage-book-form" class="stage-book">
      <p class="overline" data-book-when></p><h2 id="stage-dialog-title" data-book-title></h2><p class="small" data-book-left></p>
      <div class="stage-seatmap" data-book-map hidden>
        <p class="small" data-map-help></p>
        <div class="stage-mini" data-map-mini hidden><canvas role="img" aria-label="${escape(text.miniLabel)}"></canvas><p><b>${escape(text.miniTitle)}</b>${escape(text.miniNote)}</p></div>
        <div class="stage-map-scroll"><div class="stage-map-inner"><p class="stage-map-stage" aria-hidden="true">${escape(text.stage)}</p><div class="stage-map" data-map role="group" aria-label="${t('좌석표','Seat plan')}"></div></div></div>
        <p class="stage-map-key" aria-hidden="true"><span class="is-free">${escape(text.keyFree)}</span><span class="is-mine">${escape(text.keyMine)}</span><span class="is-taken">${escape(text.keyTaken)}</span></p>
      </div>
      <div class="form-grid">
        ${field(t('이름 (필수)','Name (required)'),'<input name="name" autocomplete="name" maxlength="30" required>')}
        ${field(t('이메일 (필수 · 예매 안내를 받습니다)','Email (required · for your booking details)'),'<input name="email" type="email" autocomplete="email" inputmode="email" maxlength="160" required>')}
        ${field(t('예매 비밀번호 (필수 · 4자 이상)','Booking password (required · 4+ characters)'),'<input name="password" type="password" autocomplete="new-password" minlength="4" maxlength="30" required>')}
        ${field(t('비밀번호 확인','Password again'),'<input name="password2" type="password" autocomplete="new-password" minlength="4" maxlength="30" required>')}
        <p class="small stage-pw-help">${t('예매를 확인하거나 취소할 때 이메일과 함께 넣습니다.','You enter it with your email to check or cancel the booking.')} <label class="stage-showpw"><input type="checkbox" data-showpw> ${t('비밀번호 보이기','Show password')}</label></p>
        ${field(t('휴대전화 (선택)','Mobile phone (optional)'),'<input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="20" placeholder="010-0000-0000">')}
        <label class="field" data-book-count><span>${t('매수','Seats')}</span><select name="count"></select></label>
        <label class="field" data-book-payer hidden><span>${t('입금자명 (빈칸이면 이름)','Payer name (blank: your name)')}</span><input name="payer" maxlength="30"></label>
      </div>
      <p class="stage-total" data-book-total aria-live="polite"></p>
      <label class="honey" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
      <p class="small">${t('예매 확인과 공연 안내를 위해 이름과 이메일을 받고, 휴대전화 번호와 입금자명은 적은 경우에만 받습니다. 예매·입금·취소 안내는 이 이메일로 보냅니다. 예매 비밀번호는 되돌릴 수 없는 확인값으로만 저장합니다. 예매 정보는 공연을 여는 단체와 협회 사무국이 함께 확인하고, 공연일로부터 30일이 지나면 삭제합니다.','We take your name and email to confirm the booking and tell you about the show; a phone number and payer name only if you give them. Booking, payment and cancellation notices go to this email. Your booking password is kept only as a one-way check value. The presenting group and the association office both see your booking, and it is deleted 30 days after the show.')}</p>
      <label class="consent"><input name="consent" type="checkbox" required>${t('예매를 위한 개인정보 수집·이용과 공연 단체 제공에 동의합니다 (필수).','I agree to the use of my details for this booking and to their sharing with the presenting group (required).')}</label>
      <a class="text-link" href="privacy.html#stage">${t('개인정보 안내 보기','Read the privacy notice')}</a>
      <div class="actions"><button type="submit" class="button vermilion" data-book-send>${t('무료 예매하기','Book free seats')}</button></div>
      <div class="form-status" data-book-result role="status" tabindex="-1"></div>
    </form>
  </dialog>

`;
}

// The tickets page: poster cards of every show on sale or coming, look-up and cancel, and the group sign-in.
export function theaterContent(c, stage = stageData) {
  const {t} = c;
  const text = stageText(c), options = renderOptions(c, stage);
  const cards = stage.shows.map(show => ShowRender.card(show, text, options)).join('');
  return `<div class="stage-page stage-page-tickets" data-stage-page>
  ${textScript(c)}
  ${builtScript(c, stage)}
  <section class="wrap section-pad stage-shows" id="shows" aria-labelledby="shows-title">
    <div class="stage-head"><div><p class="overline">${t('부산민속예술관 송유당','Songyudang, Busan Folk Arts Center')}</p><h2 id="shows-title">${t('송유당 공연','Shows at Songyudang')}</h2>
      <p>${t('송유당에서 열리는 공연의 일정과 관람료, 남은 좌석을 확인하세요. 포스터를 누르면 공연 상세 정보와 회차가 나오고 바로 예매할 수 있습니다. 예매 안내는 적어 주신 이메일로 갑니다.','Dates, prices and seats left for every show at Songyudang. Open a poster for the details and sessions, and book there. Your booking details arrive by email.')}</p></div>
      <a class="button outline" href="#lookup">${t('예매 확인·취소','Check or cancel')}</a></div>
    <noscript><p class="stage-notice">${t('예매에는 자바스크립트가 필요합니다. 사무국 전화로 문의해 주세요.','Booking needs JavaScript. Please call the office.')}</p></noscript>
    <div class="show-filters" data-show-filters role="group" aria-label="${t('공연 고르기','Filter shows')}" hidden></div>
    <div class="show-grid" data-stage-shows aria-live="polite" aria-busy="true">${cards || `<p class="stage-empty">${escape(text.loading)}</p>`}</div>
  </section>

  <section class="wrap section-pad stage-lookup" id="lookup" aria-labelledby="lookup-title">
    <div><h2 id="lookup-title">${t('예매 확인·취소','Check or cancel a booking')}</h2>
      <p>${t('예매할 때 적은 이메일과 예매 비밀번호를 넣으세요. 이 이메일로 한 예매가 모두 나오고, 입금 안내를 다시 보거나 공연 시작 전까지 예매를 취소할 수 있습니다.','Enter the email and booking password you booked with. Every booking with that email appears; you can see the payment details again or cancel before the show starts.')}</p></div>
    <div class="stage-lookup-box">
    <form id="stage-lookup-form" hidden><div class="form-grid">
      ${field(t('이메일','Email'),'<input name="email" type="email" autocomplete="email" inputmode="email" maxlength="160" required>')}
      ${field(t('예매 비밀번호','Booking password'),'<input name="password" type="password" autocomplete="current-password" minlength="4" maxlength="30" required>')}
    </div><label class="stage-showpw"><input type="checkbox" data-showpw> ${t('비밀번호 보이기','Show password')}</label>
    <div class="actions"><button type="submit" class="button ink">${t('예매 확인','Check booking')}</button><button type="button" class="text-link stage-forgot-link" data-forgot>${t('비밀번호를 잊으셨나요?','Forgot your password?')}</button></div>
    <div class="form-status" data-lookup-result role="status" tabindex="-1"></div></form>
    <form id="stage-forgot-form" hidden><h3>${t('예매 비밀번호 다시 정하기','Choose a new booking password')}</h3>
      <p class="small">${t('예매할 때 적은 이메일로 확인 번호 6자리를 보내 드립니다. 새 비밀번호는 이 이메일로 한 모든 예매에 적용됩니다.','We email a six-digit number to the address you booked with. The new password applies to every booking with that email.')}</p>
      <div class="form-grid">
      ${field(t('이메일','Email'),'<input name="email" type="email" autocomplete="email" inputmode="email" maxlength="160" required>')}
      <label class="field" data-reset-step hidden><span>${t('확인 번호 6자리','Six-digit number')}</span><input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6"></label>
      <label class="field" data-reset-step hidden><span>${t('새 비밀번호 (4자 이상)','New password (4+ characters)')}</span><input name="password" type="password" autocomplete="new-password" minlength="4" maxlength="30"></label>
      <label class="field" data-reset-step hidden><span>${t('새 비밀번호 확인','New password again')}</span><input name="password2" type="password" autocomplete="new-password" minlength="4" maxlength="30"></label>
      </div><label class="stage-showpw" data-reset-step hidden><input type="checkbox" data-showpw> ${t('비밀번호 보이기','Show password')}</label>
      <div class="actions"><button type="submit" class="button ink" data-forgot-send>${t('확인 번호 받기','Send me a number')}</button><button type="button" class="text-link" data-forgot-back>${t('예매 확인으로 돌아가기','Back to checking')}</button></div>
      <div class="form-status" data-forgot-result role="status" tabindex="-1"></div></form>
    </div>
  </section>

  <section class="wrap section-pad stage-hire-link" aria-labelledby="hire-link-title">
    <div><p class="overline">${t('송유당 대관','Hiring Songyudang')}</p><h2 id="hire-link-title">${t('송유당에서 공연을 여시려면','Want to put on a show here?')}</h2>
      <p>${t('대관 일정 확인과 대관 문의는 따로 받습니다. 비어 있는 날을 보고 사무국에 문의해 주세요.','Hire dates and enquiries have their own page. Check the free days and ask the office.')}</p></div>
    <a class="button vermilion" href="rental.html">${t('대관 문의 페이지로','Go to theatre hire')}</a>
  </section>

  <section class="wrap section-pad stage-groups" id="groups" aria-labelledby="groups-title">
    <div><h2 id="groups-title">${t('송유당에서 공연하는 단체라면','For groups performing at Songyudang')}</h2>
      <p>${t('사무국이 드린 공연 단체 아이디로 로그인하면 공연 소개와 포스터를 올리고, 선착순·지정석과 관람료·입금 계좌를 정하고, 입금을 확인하고, 예매자 명단을 내려받을 수 있습니다. 예매가 들어오면 담당자 이메일로 알림이 갑니다.','Sign in with the group login from the office to post your show and poster, set first-come or chosen seats, the price and your bank account, confirm payments and download the audience list. Each booking sends an alert to your manager’s email.')}</p></div>
    <a class="button ink" href="${c.lang === 'en' ? '../' : ''}stage.html">${t('공연 단체 로그인','Group sign-in')}</a>
  </section>
</div>`;
}

// A show page: the static page the build makes for each listed show, or the live page (show.html?id=) when show is
// null. The page script draws the show again with live sessions and seats.
export function showContent(c, show, stage = stageData) {
  const text = stageText(c);
  const body = show ? ShowRender.detail(show, text, renderOptions(c, stage))
    : `<div class="wrap section-pad"><p class="stage-empty">${escape(text.loadingShow)}</p></div>`;
  return `<div class="stage-page stage-page-show" data-stage-page data-show-page>
  ${textScript(c)}
  ${builtScript(c, stage)}
  ${show ? `<script type="application/json" id="show-data">${json(show)}</script>` : ''}
  <noscript><p class="wrap stage-notice">${c.t('예매에는 자바스크립트가 필요합니다. 사무국 전화로 문의해 주세요.','Booking needs JavaScript. Please call the office.')}</p></noscript>
  <div data-show-detail>${body}</div>
  ${bookingDialog(c)}
</div>`;
}
