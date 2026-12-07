import { email, phone, tel } from './catalog.mjs';
import { escape } from './layout.mjs';
import { fees } from './pricing.mjs';

// The travel-trade page: what partners get, the application, and the email-code sign-in.
// Partner rates and files are never written into this page; partners.js asks the backend for them
// with the session token once the office has approved the address.
export const partnerConsent = '2026-12-07';

export function partnerContent(c) {
  const {t,v} = c;
  const field = (label, control, full = false) => `<label class="field${full ? ' full' : ''}"><span>${escape(label)}</span>${control}</label>`;
  const markets = [['inbound',t('외국인 단체 (인바운드)','Inbound international groups')],['domestic',t('국내 단체','Domestic groups')],['school',t('수학여행·교육여행','School and study trips')],['mice',t('기업·MICE','Corporate and MICE')],['other',t('기타','Other')]];
  const text = {
    sending:t('보내는 중…','Sending…'),
    applied:t('신청을 받았습니다. 사무국이 확인하고 승인되면 신청하신 이메일로 알려 드립니다. 이미 승인된 이메일이라면 로그인에서 코드를 받으세요.','Application received. The office will email you once it is approved. If your address is already approved, request a sign-in code instead.'),
    limited:t('요청 횟수 한도에 도달했습니다. 잠시 후 다시 시도하거나 사무국에 연락해 주세요.','Too many requests. Try again later or contact the office.'),
    failed:t('보내지 못했습니다. 다시 시도하거나 사무국에 전화해 주세요.','That did not go through. Try again or call the office.'),
    codeSent:t('승인된 이메일이라면 로그인 코드가 곧 도착합니다. 메일이 보이지 않으면 스팸함을 확인해 주세요.','If this address is approved, a sign-in code is on its way. Check your spam folder if it does not arrive.'),
    codeFor:t('{email}(으)로 보낸 8자리 코드를 입력하세요. 10분 동안 쓸 수 있습니다.','Enter the eight-digit code sent to {email}. It works for 10 minutes.'),
    codeWrong:t('코드가 맞지 않습니다. 메일의 숫자 8자리를 다시 확인해 주세요.','That code does not match. Check the eight digits in the email.'),
    codeExpired:t('코드가 만료되었거나 입력 횟수를 넘었습니다. 코드를 다시 받아 주세요.','The code has expired or too many attempts were made. Request a new code.'),
    expired:t('로그인 시간이 지났습니다. 이메일 코드로 다시 로그인해 주세요.','Your session has ended. Sign in again with an email code.'),
    loading:t('파트너 자료를 불러오는 중입니다…','Loading partner information…'),
    until:t('이 기기에서는 {date}까지 로그인 상태가 유지됩니다.','You stay signed in on this device until {date}.'),
    asOf:t('단가 수정일 {date}','Rates updated {date}'),
    person:t('1인','Per person'), booking:t('1회','Per booking'), ask:t('사무국 확인','Ask the office'), none:'—',
    noRates:t('사무국이 여행사 단가를 준비하고 있습니다. 필요한 프로그램은 단체 일정 문의로 요청해 주세요.','The office is preparing partner rates. Ask about the programmes you need through a group enquiry.'),
    noFiles:t('사무국이 홍보자료를 준비하고 있습니다.','The office is preparing promotional material.'),
    open:t('열기·내려받기','Open or download'),
    locale:t('ko-KR','en-GB'),
    names:Object.fromEntries(fees.map(row => [row.key, v(row.name)])),
  };
  const offer = [
    ['rate',t('여행사 전용 단가','Partner rates'),t('공개 정찰가와 별도로, 단체 상품을 만들 때 쓰는 여행사 단가를 프로그램별로 안내합니다.','Alongside the public fees, approved partners see the rates for building group packages, programme by programme.')],
    ['kit',t('홍보자료 내려받기','Promotional material'),t('사무국이 올린 종목 소개문, 공연 사진, 영상, 팸플릿을 한곳에서 내려받습니다.','Download the tradition introductions, performance photos, films and leaflets the office provides, all in one place.')],
    ['date',t('단체 일정 문의','Group dates'),t('빈 날짜 달력에서 날짜를 고르고 인원과 일정을 사무국에 바로 문의합니다.','Pick a date on the availability calendar and send your group size and schedule to the office.')],
  ];
  const steps = [
    [t('파트너 신청','Apply'),t('회사와 담당자 정보를 보내 주세요.','Send your company and contact details.'),'apply'],
    [t('사무국 확인','Office review'),t('확인을 마치고 승인되면 신청하신 이메일로 안내 메일이 갑니다.','Once approved, you receive an email at the address you applied with.')],
    [t('이메일 코드로 로그인','Sign in by email code'),t('메일로 받은 8자리 코드로 들어와 단가와 자료를 확인합니다. 비밀번호는 없습니다.','Enter the eight-digit code from your inbox to see rates and material. There is no password.'),'signin'],
  ];
  return `<div class="wrap section-pad partner-page" data-partner-page>
  <script type="application/json" id="partner-text">${JSON.stringify(text).replace(/</g,'\\u003c')}</script>
  <noscript><p class="partner-notice">${t('파트너 신청과 로그인에는 자바스크립트가 필요합니다. 사무국 전화 또는 이메일로도 신청할 수 있습니다.','Applying and signing in need JavaScript. You can also apply by phone or email.')}</p></noscript>

  <section class="partner-area" id="partner-area" aria-labelledby="partner-area-title" hidden>
    <div class="partner-area-head"><div><p class="overline">${t('파트너 전용','Partners only')}</p><h2 id="partner-area-title" data-partner-company></h2><p class="small" data-partner-until></p></div>
      <button type="button" class="button outline" data-partner-logout>${t('로그아웃','Sign out')}</button></div>
    <div class="partner-block"><div class="partner-block-head"><h3>${t('여행사 단가','Partner rates')}</h3><p class="small" data-partner-updated></p></div>
      <p class="partner-caution">${t('승인된 파트너에게만 안내하는 금액입니다. 외부 게시와 공유를 삼가 주세요. 거리와 지역, 행사 상황에 따라 추가 금액이 붙을 수 있고, 장비 등 추가 품목은 별도 금액입니다.','These rates are for approved partners only. Please do not publish or share them. Distance, region and event conditions may add to them, and equipment and other extras are charged separately.')}</p>
      <div data-partner-rates></div></div>
    <div class="partner-block"><div class="partner-block-head"><h3>${t('홍보자료','Promotional material')}</h3></div>
      <p class="small">${t('자료별 사용 조건은 설명을 확인해 주세요.','Check each item’s description for how it may be used.')}</p>
      <ul class="partner-files" data-partner-files></ul></div>
    <div class="actions"><a class="button vermilion" href="inquire.html?program=experiences">${t('단체 일정 문의','Ask about group dates')}</a> <a class="button outline" href="fees.html">${t('공개 정찰가 보기','Public fees')}</a></div>
  </section>

  <div class="partner-intro" data-partner-public>
    <section aria-labelledby="partner-offer-title"><h2 id="partner-offer-title">${t('파트너가 받는 것','What partners get')}</h2>
      <ul class="partner-offer">${offer.map(([key,title,line]) => `<li class="partner-offer-${key}"><h3>${title}</h3><p>${line}</p></li>`).join('')}</ul></section>
    <section aria-labelledby="partner-steps-title"><h2 id="partner-steps-title">${t('이용 절차','How it works')}</h2>
      <ol class="partner-steps">${steps.map(([title,line,target]) => `<li><h3>${target ? `<a href="#${target}">${title}</a>` : title}</h3><p>${line}</p></li>`).join('')}</ol></section>
  </div>

  <div class="partner-desk" data-partner-public>
    <section class="partner-apply" id="apply" aria-labelledby="apply-title">
      <h2 id="apply-title">${t('파트너 신청','Apply')}</h2>
      <p>${t('여행사·랜드사·단체 여행 기획사라면 신청할 수 있습니다. 승인 여부와 로그인 안내는 이메일로 드립니다.','Travel agencies, ground handlers and group tour planners can apply. Approval and sign-in details are sent by email.')}</p>
      <form id="partner-apply-form" hidden><div class="form-grid">
        ${field(t('회사명 (필수)','Company (required)'),'<input name="company" autocomplete="organization" maxlength="120" required>')}
        ${field(t('관광사업자 등록번호','Tourism business registration no.'),`<input name="license" maxlength="40" placeholder="${t('있으면 입력','If you have one')}">`)}
        ${field(t('담당자 이름 (필수)','Contact name (required)'),'<input name="contact" autocomplete="name" maxlength="60" required>')}
        ${field(t('연락처','Phone'),'<input name="phone" type="tel" autocomplete="tel" maxlength="40">')}
        ${field(t('업무 이메일 (필수 · 로그인에 사용)','Work email (required, used to sign in)'),'<input name="email" type="email" autocomplete="email" maxlength="160" required>',true)}
        ${field(t('주요 고객','Main customers'),`<select name="market"><option value="">${t('선택하세요','Choose')}</option>${markets.map(([key,name]) => `<option value="${key}">${escape(name)}</option>`).join('')}</select>`)}
        ${field(t('안내 언어','Guiding languages'),`<input name="languages" maxlength="80" placeholder="${t('예: 영어, 일본어','e.g. English, Japanese')}">`)}
        ${field(t('예상 단체 규모','Typical groups'),`<input name="groupSize" maxlength="45" placeholder="${t('예: 연 10회, 회당 30명','e.g. 10 a year, 30 people each')}">`,true)}
        ${field(t('요청 사항','Notes'),`<textarea name="details" rows="4" maxlength="600" placeholder="${t('관심 있는 종목이나 상품 계획을 적어 주세요.','Tell us which traditions or packages you have in mind.')}"></textarea>`,true)}
      </div>
      <label class="honey" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
      <p class="small">${t('신청 정보는 파트너 승인과 안내에 사용합니다. 파트너로 승인된 동안 보관하고, 거절·해지되거나 처리되지 않은 신청은 90일 뒤 삭제합니다.','We use these details to review and serve your partnership. They are kept while you are a partner; declined, ended or unanswered applications are deleted after 90 days.')}</p>
      <label class="consent"><input name="consent" type="checkbox" required>${t('파트너 신청을 위한 개인정보 수집·이용에 동의합니다 (필수).','I agree to the use of my details for this application (required).')}</label>
      <a class="text-link" href="privacy.html#partners">${t('개인정보 안내 보기','Read the privacy notice')}</a>
      <div class="actions"><button type="submit" class="button vermilion">${t('파트너 신청하기','Send application')}</button></div>
      <div class="form-status" data-apply-result role="status" tabindex="-1"></div></form>
    </section>

    <section class="partner-signin" id="signin" aria-labelledby="signin-title">
      <h2 id="signin-title">${t('승인된 파트너 로그인','Partner sign-in')}</h2>
      <p>${t('신청하신 이메일을 입력하면 8자리 로그인 코드를 메일로 보내 드립니다.','Enter the email you applied with and we will send you an eight-digit sign-in code.')}</p>
      <form id="partner-email-form" hidden>
        ${field(t('업무 이메일','Work email'),'<input name="email" type="email" autocomplete="email" maxlength="160" required>')}
        <div class="actions"><button type="submit" class="button ink">${t('코드 받기','Send code')}</button></div></form>
      <form id="partner-code-form" hidden>
        <p class="partner-code-for" data-code-for></p>
        ${field(t('로그인 코드','Sign-in code'),'<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{8}" maxlength="8" required>')}
        <div class="actions"><button type="submit" class="button ink">${t('로그인','Sign in')}</button>
          <button type="button" class="button outline" data-code-again>${t('코드 다시 받기','Resend code')}</button>
          <button type="button" class="text-button" data-code-other>${t('다른 이메일','Use another email')}</button></div></form>
      <div class="form-status" data-signin-result role="status" tabindex="-1"></div>
      <p class="small partner-office">${t('문의','Questions')}: <a href="${tel}">${t(phone,'+82 51 555 0092')}</a> · <a href="mailto:${email}">${email}</a></p>
    </section>
  </div>
</div>`;
}
