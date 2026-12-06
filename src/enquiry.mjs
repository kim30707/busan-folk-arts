import { arts, services, org, email, tel, phone } from './catalog.mjs';
import { escape, button, crumbs, heading } from './layout.mjs';
import { feeGroup, fees, price } from './pricing.mjs';
import { calendarPanel } from './calendar-panel.mjs';
import { trails } from './routes.mjs';
import { learning, audiences } from './learning.mjs';

// The session capacity in a fee note, such as "20명까지" or "정원 20명", lets the estimate count sessions.
const capacity = text => (text.match(/정원 (\d+)명/) || text.match(/(\d+)명까지/) || [])[1] || '';

export function enquiries(c,venueDates) {
 const {t,v}=c;
 const scenarios = Object.fromEntries(Object.entries(learning).map(([slug,entry])=>[slug,
   Object.fromEntries(Object.entries(entry.scenes).map(([key,scene])=>[key,v(audiences[key])+' · '+v(scene)[0]]))]));
 const categories=[['general',t('일반 문의','General enquiry')],...Object.entries(arts).map(([k,a])=>[k,v(a.name)]),...Object.entries(services).map(([k,a])=>[k,v(a.name)]),['visit',t('예술관 방문','Visit the arts centre')]];
 const field=(label,field,full=false)=>`<label class="field ${full?'full':''}"><span>${escape(label)}</span>${field}</label>`;
 return `<section class="portal-title"><div class="wrap">${crumbs(c)}<p class="overline">${escape(v(org))}</p><h1>${heading(c)}</h1><p>${t('달력에서 문의 가능한 날짜를 확인하고 희망 공연이나 체험을 알려주세요.','Check the calendar for available dates, then tell us about your performance or workshop.')}</p></div></section>
 <section class="wrap enquiry-layout section-pad"><div>
 <noscript><p>${t('온라인 접수에는 자바스크립트가 필요합니다. 사무국 전화 또는 이메일로도 문의할 수 있습니다.','Enable JavaScript to use the form, or contact the office by phone or email.')}</p></noscript>
 <form id="inquiry-form" hidden>
 <script id="inquiry-scenarios" type="application/json">${JSON.stringify(scenarios).replace(/</g,'\\u003c')}</script>
 ${calendarPanel(c,venueDates)}
 <h2 id="enquiry-fields">${t('문의 내용','Enquiry details')}</h2><div class="form-grid">
 ${field(t('문의 유형','Enquiry type'),`<select name="program">${categories.map(([key,name])=>`<option value="${key}">${escape(name)}</option>`).join('')}</select>`)}
 ${field(t('세부 공연·체험','Performance or activity'),`<select name="offer"><option value="">${t('선택하세요','Choose if known')}</option>${fees.map(row=>`<option value="${row.key}" data-group="${feeGroup(row.key)}" data-admission="${row.admission??''}" data-invitation="${row.invitation??''}" data-cap="${capacity(row.note[0])}">${escape(v(row.name))}</option>`).join('')}</select>`)}
 ${field(t('예상 인원','Estimated group size'),`<input name="attendees" maxlength="45" inputmode="numeric" placeholder="${t('예: 40명','e.g. 40')}">`)}
 ${field(t('공연 지역','Region'),`<select name="region"><option value="">${t('선택하세요','Choose')}</option><option value="busan">${t('부산 시내','Within Busan')}</option><option value="korea">${t('부산 밖 국내','Elsewhere in Korea')}</option><option value="abroad">${t('해외','Overseas')}</option></select>`)}
 <label class="field-check"><input type="checkbox" name="gear" value="1">${t('무대·음향·조명 등 장비가 필요해요','We need stage, sound or lighting equipment')}</label>
 <div class="quote-box" id="quote" aria-labelledby="quote-title"><div class="quote-top"><h3 id="quote-title">${t('예상 금액','Estimated fee')}</h3><span>${t('선택하면 자동 계산','Updates as you choose')}</span></div>
 <ul class="quote-lines" data-quote-lines><li class="is-empty">${t('문의 유형과 공연·체험을 고르면 예상 금액이 바로 계산됩니다.','Choose an enquiry type and a programme to see the estimate.')}</li></ul>
 <p class="quote-total"><span data-quote-label>${t('기본 금액 합계','Base total')}</span><strong data-quote-total aria-live="polite">—</strong></p>
 <p class="quote-note">${t('기본 정찰가로 계산한 예상 금액입니다. <b>거리와 지역, 행사 상황에 따라 추가 금액이 붙을 수 있고</b>, 장비 등 추가 품목은 별도 금액입니다. 확정 금액은 사무국이 회신으로 안내합니다.','This estimate uses the published base fees. <b>Distance, region and event conditions may add to it</b>, and equipment and other extras are charged separately. The office confirms the final amount in its reply.')}</p></div>
 ${field(t('기관·단체명','Organisation or group'),'<input name="organization" autocomplete="organization" maxlength="120">')}
 ${field(t('장소 (행사장·주소)','Venue or address'),'<input name="place" maxlength="120">')}
 ${field(t('예상 예산','Budget'),`<input name="budget" maxlength="45" placeholder="${t('예: 200만원 내외, 미정','e.g. ₩2 million, not set')}">`)}
 ${field(t('함께 둘러볼 코스','Local itinerary'),`<select name="route"><option value="">${t('선택 사항','Optional')}</option>${trails.map(([key,ko,en])=>`<option value="${key}">${escape(t(ko,en))}</option>`).join('')}</select>`)}
 ${field(t('회신 이메일 (필수)','Reply email (required)'),'<input name="reply" type="email" autocomplete="email" maxlength="160" required>',true)}
 ${field(t('문의 내용 (필수)','Message (required)'),`<textarea name="details" rows="5" maxlength="650" required placeholder="${t('희망 종목, 인원이나 행사 목적을 적어주세요.','Tell us about your group and event.')}"></textarea>`,true)}</div>
 <label class="honey" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
 <p class="small">${t('회신 이메일·문의 내용은 답변과 일정 협의를 위해 90일간 보관합니다. 참가자 명단은 적지 않으셔도 됩니다.','Your email and enquiry are kept for 90 days for a reply and scheduling. Participant names are unnecessary.')}</p>
 <label class="consent"><input name="consent" type="checkbox" required>${t('문의 개인정보 수집·이용에 동의합니다 (필수).','I agree to the use of my information for this enquiry (required).')}</label>
 <a class="text-link" href="privacy.html">${t('개인정보 안내 보기','Read the privacy notice')}</a>
 <div class="actions"><button type="submit" class="button vermilion">${t('문의 접수하기','Send enquiry')}</button></div><div id="submit-result" class="form-status" role="status" tabindex="-1"></div></form></div>
 <aside class="note-panel visit-contact"><h3>${t('협회 사무국','Association office')}</h3><a href="${tel}">${t(phone,'+82 51 555 0092')}</a><a href="mailto:${email}">${email}</a>
 <p>${t('문의 접수 후 사무국과 일정·인원·편성을 확인합니다. 별도 시설의 예약은 해당 운영처에서 진행해 주세요.','The office will confirm dates, group size and format. Reserve other venues directly with their operators.')}</p>${button('fees.html',t('정찰가 확인','View fees'),'outline')}
 <div class="trade-note"><h3>${t('여행사이신가요?','Travel agency?')}</h3><p>${t('여행사 전용 단가와 홍보자료는 파트너 신청 후 승인되면 볼 수 있습니다.','Partner rates and promotional material are available once your partner application is approved.')}</p>${button('partners.html',t('여행사 파트너 신청','Apply as a partner'),'outline')}</div></aside></section>`;
}
