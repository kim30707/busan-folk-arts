import { board, email, hall, phone, tel } from './catalog.mjs';
import { escape, photo } from './layout.mjs';

// Songyudang, the theatre of the Busan Folk Arts Center. Groups that hire it put up their shows here (association
// call, 7 December 2026); each show books first come or by chosen seat, free or paid by bank transfer to the group,
// and the audience books with an email address. Hire facts are taken from the association's own notice of hire
// forms and rules (form library, post 36).
export const stageConsent = '2026-12-09.2';
export const hireForms = board('reference', 36);
export const venueSchedule = board('schedule');

export function theaterContent(c, venueDates) {
  const {t,v} = c;
  const field = (label, control, full = false) => `<label class="field${full ? ' full' : ''}"><span>${escape(label)}</span>${control}</label>`;
  const text = {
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
    keep:t('예매번호를 저장해 두세요. 예매 확인·취소에 필요합니다. 입장 방법은 공연을 여는 단체의 안내를 따릅니다.','Keep the reference. You need it to check or cancel. Admission follows the presenting group’s instructions.'),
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
    lookupNone:t('예매번호와 이메일이 맞는 예매가 없습니다.','No booking matches that reference and email address.'),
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
  };
  const facts = [
    [t('대관 신청','How to apply'),t('대관신청서와 부대시설 사용 신청서를 작성해 이메일 또는 우편으로 접수합니다. 신청서에는 사용할 장소와 시간, 부대시설의 시간과 개수를 정확히 적어 주세요.','Fill in the hire form and the facilities form and send them by email or post, with the exact rooms, hours and equipment you need.')],
    [t('승인 뒤','After approval'),t('공연장 사용이 승인되면 대관료를 내고, 정해진 기간 안에 출연자의 공연장 안전교육 수료증을 제출합니다.','Once approved, pay the hire fee and send the performers’ venue-safety training certificates in time.')],
    [t('정기점검','Maintenance day'),t('매월 첫째 주 월요일은 공연장 정기점검으로 대관하지 않습니다.','The theatre is closed for hire on the first Monday of each month for maintenance.')],
    [t('대기실·연습실','Dressing rooms'),t('분장실과 송유당 옆 대기실이 있습니다. 인원이 많으면 대연습실·소연습실을 함께 대관해 주세요. 평일에는 동래전통문화대학 수업으로 연습실 사용이 어려울 수 있습니다.','There is a dressing room and a waiting room beside the hall. Large casts can also hire the large or small rehearsal room; on weekdays these may be taken by classes.')],
    [t('차량·장비','Vehicles and equipment'),t('금강공원 안은 차량이 들어올 수 없어 금강공원 공영주차장을 이용합니다. 음향기기 등 장비 반입은 미리 등록해 주세요.','Cars cannot enter Geumgang Park; use the park’s public car park. Register sound and other equipment before bringing it in.')],
    [t('음식물','Food'),t('공연장 안에는 음식물을 가져올 수 없고, 쓰레기는 대관 단체가 직접 수거합니다.','No food or drink in the theatre; hiring groups take their own rubbish away.')],
  ];
  const steps = [
    [t('일정 확인','Check dates'),t('아래 달력에서 예술관 행사·대관이 없는 날을 확인합니다.','Find a day without events in the calendar below.')],
    [t('대관 문의','Ask the office'),t('희망일과 공연 내용을 보내면 사무국이 일정을 확인해 회신합니다.','Send your date and plans; the office checks and replies.')],
    [t('신청서 제출','Send the forms'),t('협회 서식자료실의 대관신청서를 내려받아 작성해 보냅니다.','Download the hire forms from the association’s form library and send them in.')],
    [t('승인·예매 열기','Approval and bookings'),t('승인 뒤 사무국이 공연 단체 아이디를 드리면 공연과 포스터를 올리고 예매를 받습니다. 무료·유료, 선착순·지정석을 고를 수 있습니다.','After approval the office gives you a group login to post the show and take bookings, free or paid, first come or by seat.')],
  ];
  const calendar = JSON.stringify({checked:venueDates.checked, ranges:venueDates.ranges}).replace(/</g,'\\u003c');
  return `<div class="stage-page" data-stage-page>
  <script type="application/json" id="stage-text">${JSON.stringify(text).replace(/</g,'\\u003c')}</script>
  <script type="application/json" id="stage-venue">${calendar}</script>
  <section class="wrap section-pad stage-shows" id="shows" aria-labelledby="shows-title">
    <div class="stage-head"><div><p class="overline">${t('송유당 공연 예매','Songyudang tickets')}</p><h2 id="shows-title">${t('지금 예매 받는 공연','Shows taking bookings')}</h2>
      <p>${t('송유당을 대관한 단체의 공연을 예매합니다. 공연마다 무료·유료와 선착순·지정석 방식이 정해져 있고, 남은 좌석은 예매할 때마다 바로 줄어듭니다. 예매 안내는 적어 주신 이메일로 갑니다.','Shows by the groups who hire Songyudang. Each show is free or paid, first come or by chosen seat, and the seat count updates with every booking. Your booking details arrive by email.')}</p></div>
      <a class="button outline" href="#lookup">${t('예매 확인·취소','Check or cancel')}</a></div>
    <noscript><p class="stage-notice">${t('예매에는 자바스크립트가 필요합니다. 사무국 전화로 문의해 주세요.','Booking needs JavaScript. Please call the office.')}</p></noscript>
    <div class="stage-list" data-stage-shows aria-live="polite" aria-busy="true"><p class="stage-empty">${escape(text.loading)}</p></div>
  </section>

  <dialog class="stage-dialog" id="stage-dialog" aria-labelledby="stage-dialog-title">
    <form method="dialog" class="stage-close-form"><button class="stage-x" aria-label="${t('닫기','Close')}">×</button></form>
    <form id="stage-book-form" class="stage-book">
      <p class="overline" data-book-when></p><h2 id="stage-dialog-title" data-book-title></h2><p class="small" data-book-left></p>
      <div class="stage-seatmap" data-book-map hidden>
        <p class="small" data-map-help></p>
        <div class="stage-map-scroll"><p class="stage-map-stage" aria-hidden="true">${escape(text.stage)}</p><div class="stage-map" data-map role="group" aria-label="${t('좌석표','Seat plan')}"></div></div>
        <p class="stage-map-key" aria-hidden="true"><span class="is-free">${escape(text.keyFree)}</span><span class="is-mine">${escape(text.keyMine)}</span><span class="is-taken">${escape(text.keyTaken)}</span></p>
      </div>
      <div class="form-grid">
        ${field(t('이름 (필수)','Name (required)'),'<input name="name" autocomplete="name" maxlength="30" required>')}
        ${field(t('이메일 (필수 · 예매 안내를 받습니다)','Email (required · for your booking details)'),'<input name="email" type="email" autocomplete="email" inputmode="email" maxlength="160" required>')}
        ${field(t('휴대전화 (선택)','Mobile phone (optional)'),'<input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="20" placeholder="010-0000-0000">')}
        <label class="field" data-book-count><span>${t('매수','Seats')}</span><select name="count"></select></label>
        <label class="field" data-book-payer hidden><span>${t('입금자명 (빈칸이면 이름)','Payer name (blank: your name)')}</span><input name="payer" maxlength="30"></label>
      </div>
      <p class="stage-total" data-book-total aria-live="polite"></p>
      <label class="honey" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
      <p class="small">${t('예매 확인과 공연 안내를 위해 이름과 이메일을 받고, 휴대전화 번호와 입금자명은 적은 경우에만 받습니다. 예매·입금·취소 안내는 이 이메일로 보냅니다. 예매 정보는 공연을 여는 단체와 협회 사무국이 함께 확인하고, 공연일로부터 30일이 지나면 삭제합니다.','We take your name and email to confirm the booking and tell you about the show; a phone number and payer name only if you give them. Booking, payment and cancellation notices go to this email. The presenting group and the association office both see your booking, and it is deleted 30 days after the show.')}</p>
      <label class="consent"><input name="consent" type="checkbox" required>${t('예매를 위한 개인정보 수집·이용과 공연 단체 제공에 동의합니다 (필수).','I agree to the use of my details for this booking and to their sharing with the presenting group (required).')}</label>
      <a class="text-link" href="privacy.html#stage">${t('개인정보 안내 보기','Read the privacy notice')}</a>
      <div class="actions"><button type="submit" class="button vermilion" data-book-send>${t('무료 예매하기','Book free seats')}</button></div>
      <div class="form-status" data-book-result role="status" tabindex="-1"></div>
    </form>
  </dialog>

  <section class="wrap section-pad stage-lookup" id="lookup" aria-labelledby="lookup-title">
    <div><h2 id="lookup-title">${t('예매 확인·취소','Check or cancel a booking')}</h2>
      <p>${t('예매번호와 예매할 때 적은 이메일을 넣으세요. 입금 안내를 다시 보거나, 공연 시작 전까지 예매를 취소할 수 있습니다.','Enter your reference and the email you booked with to see your payment details again or cancel before the show starts.')}</p></div>
    <form id="stage-lookup-form" hidden><div class="form-grid">
      ${field(t('예매번호','Reference'),'<input name="receipt" autocomplete="off" maxlength="12" placeholder="SY" required>')}
      ${field(t('이메일','Email'),'<input name="email" type="email" autocomplete="email" inputmode="email" maxlength="160" required>')}
    </div><div class="actions"><button type="submit" class="button ink">${t('예매 확인','Check booking')}</button></div>
    <div class="form-status" data-lookup-result role="status" tabindex="-1"></div></form>
  </section>

  <section class="stage-hire section-pad" id="rental" aria-labelledby="rental-title"><div class="wrap">
    <div class="stage-hire-intro">
      <div><p class="overline">${t('부산민속예술관 송유당','Songyudang, Busan Folk Arts Center')}</p><h2 id="rental-title">${t('송유당 대관 안내','Hiring Songyudang')}</h2>
        <p>${t('송유당은 금강공원 안 부산민속예술관의 공연장입니다. 비어 있는 날을 확인하고 대관을 문의하세요. 승인된 공연은 이 페이지에서 무료 또는 유료 예매를 받을 수 있습니다.','Songyudang is the theatre of the Busan Folk Arts Center in Geumgang Park. Check the free days and ask about hiring; approved shows can take free or paid bookings on this page.')}</p>
        <div class="actions"><a class="button vermilion" href="#hire-form">${t('대관 문의하기','Ask about hiring')}</a><a class="button outline" href="${escape(hireForms)}">${t('대관신청서 내려받기 (협회 서식자료실)','Hire forms (association form library)')} ↗</a></div></div>
      <figure class="stage-hire-photo">${photo(c,'hall',{sizes:'(max-width: 860px) 92vw, 40vw'})}<figcaption>${escape(v(hall))}</figcaption></figure>
    </div>
    <ol class="stage-steps">${steps.map(([title,line]) => `<li><h3>${title}</h3><p>${line}</p></li>`).join('')}</ol>
    <div class="stage-hire-grid">
      <div class="stage-calendar" data-stage-calendar>
        <div class="stage-cal-head"><button type="button" class="stage-cal-step" data-cal-step="-1" aria-label="${t('이전 달','Previous month')}">‹</button><h3 data-cal-title aria-live="polite"></h3><button type="button" class="stage-cal-step" data-cal-step="1" aria-label="${t('다음 달','Next month')}">›</button></div>
        <div class="stage-cal-week" aria-hidden="true">${(c.lang === 'ko' ? ['일','월','화','수','목','금','토'] : ['S','M','T','W','T','F','S']).map(d => `<span>${d}</span>`).join('')}</div>
        <div class="stage-cal-grid" data-cal-grid role="group"></div>
        <p class="stage-cal-key"><span class="is-open">${escape(text.open)}</span><span class="is-busy">${escape(text.busyDay)}</span><span class="is-check">${escape(text.check)}</span></p>
        <p class="small" data-cal-note></p>
        <a class="text-link" href="${escape(venueSchedule)}">${t('예술관 공식 행사일정 보기','Official arts centre schedule')} ↗</a>
      </div>
      <dl class="stage-facts">${facts.map(([a,b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    </div>
    <section class="stage-hire-form" id="hire-form" aria-labelledby="hire-title">
      <h3 id="hire-title">${t('대관 문의','Hire enquiry')}</h3>
      <p class="small">${t('문의만으로 대관이 확정되지는 않습니다. 사무국이 일정을 확인해 회신하면 대관신청서를 보내 주세요.','An enquiry does not reserve the theatre. Send the hire forms once the office has replied.')}</p>
      <form id="stage-hire-form" hidden><div class="form-grid">
        ${field(t('단체·기관명 (필수)','Group or organisation (required)'),'<input name="organization" autocomplete="organization" maxlength="120" required>')}
        ${field(t('희망일','Preferred date'),'<input name="date" type="date">')}
        ${field(t('사용 공간','Rooms'),`<select name="place"><option>${t('송유당 공연장','Songyudang theatre')}</option><option>${t('송유당 공연장과 연습실','Theatre and a rehearsal room')}</option><option>${t('대연습실','Large rehearsal room')}</option><option>${t('소연습실','Small rehearsal room')}</option></select>`)}
        ${field(t('예상 관객 수','Expected audience'),'<input name="attendees" maxlength="45" inputmode="numeric">')}
        ${field(t('회신 이메일 (필수)','Reply email (required)'),'<input name="reply" type="email" autocomplete="email" maxlength="160" required>',true)}
        ${field(t('공연 내용과 시간 (필수)','Show and hours (required)'),`<textarea name="details" rows="4" maxlength="800" required placeholder="${t('공연 이름, 사용 시간(리허설 포함), 필요한 장비를 적어 주세요.','Show title, hours including rehearsal, and equipment you need.')}"></textarea>`,true)}
      </div>
      <label class="honey" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
      <label class="consent"><input name="consent" type="checkbox" required>${t('문의 개인정보 수집·이용에 동의합니다 (필수).','I agree to the use of my information for this enquiry (required).')}</label>
      <a class="text-link" href="privacy.html">${t('개인정보 안내 보기','Read the privacy notice')}</a>
      <div class="actions"><button type="submit" class="button vermilion">${t('대관 문의 보내기','Send hire enquiry')}</button></div>
      <div class="form-status" data-hire-result role="status" tabindex="-1"></div></form>
      <p class="small">${t('전화','Phone')} <a href="${tel}">${t(phone,'+82 51 555 0092')}</a> · ${t('이메일','Email')} <a href="mailto:${email}">${email}</a></p>
    </section>
  </div></section>

  <section class="wrap section-pad stage-groups" id="groups" aria-labelledby="groups-title">
    <div><h2 id="groups-title">${t('송유당에서 공연하는 단체라면','For groups performing at Songyudang')}</h2>
      <p>${t('사무국이 드린 공연 단체 아이디로 로그인하면 공연 소개와 포스터를 올리고, 선착순·지정석과 관람료·입금 계좌를 정하고, 입금을 확인하고, 예매자 명단을 내려받을 수 있습니다. 예매가 들어오면 담당자 이메일로 알림이 갑니다.','Sign in with the group login from the office to post your show and poster, set first-come or chosen seats, the price and your bank account, confirm payments and download the audience list. Each booking sends an alert to your manager’s email.')}</p></div>
    <a class="button ink" href="${c.lang === 'en' ? '../' : ''}stage.html">${t('공연 단체 로그인','Group sign-in')}</a>
  </section>
</div>`;
}
