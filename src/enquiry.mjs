import { arts, services, org, email, tel, phone } from './catalog.mjs';
import { escape, button, crumbs, heading } from './layout.mjs';
import { feeGroup, fees, price } from './pricing.mjs';
import { trails } from './routes.mjs';

export function enquiries(c,venueDates) {
 const {t,v}=c;
 const categories=[['general',t('일반 문의','General enquiry')],...Object.entries(arts).map(([k,a])=>[k,v(a.name)]),...Object.entries(services).map(([k,a])=>[k,v(a.name)]),['visit',t('예술관 방문','Visit the arts centre')]];
 const field=(label,field,full=false)=>`<label class="field ${full?'full':''}"><span>${escape(label)}</span>${field}</label>`;
 return `<section class="portal-title"><div class="wrap">${crumbs(c)}<p class="overline">${escape(v(org))}</p><h1>${heading(c)}</h1><p>${t('달력에서 문의 가능한 날짜를 확인하고 희망 공연이나 체험을 알려주세요.','Check the calendar for available dates, then tell us about your performance or workshop.')}</p></div></section>
 <section class="wrap enquiry-layout section-pad"><div>
 <noscript><p>${t('온라인 접수에는 자바스크립트가 필요합니다. 사무국 전화 또는 이메일로도 문의할 수 있습니다.','Enable JavaScript to use the form, or contact the office by phone or email.')}</p></noscript>
 <form id="inquiry-form" hidden>
 <section class="enquiry-calendar" id="calendar" aria-labelledby="calendar-title">
 <div class="calendar-intro"><h2 id="calendar-title">${t('공연·체험 일정 달력','Performance & workshop calendar')}</h2><p>${t('한국시간 기준입니다. 희망일을 선택하면 문의서에 담깁니다. 공연 시간과 예약 확정은 사무국에서 안내합니다.','Dates use Korea Standard Time. Choose a day to add it to your enquiry. The office will confirm the time and booking.')}</p></div>
 <div class="calendar-toolbar"><div class="calendar-month"><button type="button" id="cal-prev" aria-label="${t('이전 달','Previous month')}">‹</button><h3 id="cal-month" aria-live="polite"></h3><button type="button" id="cal-next" aria-label="${t('다음 달','Next month')}">›</button></div><button type="button" id="cal-soon" disabled>${t('가장 빠른 빈 날짜','First available date')}</button></div>
 <div class="calendar-week" aria-hidden="true">${(c.lang==='ko'?['일','월','화','수','목','금','토']:['Sun','Mon','Tue','Wed','Thu','Fri','Sat']).map(day=>'<span>'+day+'</span>').join('')}</div>
 <div class="calendar-grid" id="cal-days" role="group" aria-labelledby="cal-month"></div>
 <div class="calendar-key"><span data-key="open">${t('문의 가능','Available')}</span><span data-key="partial">${t('시간 협의','Check time')}</span><span data-key="closed">${t('마감','Closed')}</span></div>
 <div class="calendar-selection"><div><b>${t('선택한 희망일','Preferred date')}</b><output id="cal-selected" aria-live="polite">${t('날짜 미정','Undecided')}</output></div><button type="button" id="cal-clear" disabled>${t('날짜 미정으로 변경','Leave date open')}</button></div>
 <input type="hidden" name="date">
 <div class="calendar-foot"><p id="cal-info" role="status">${t('협회 일정을 확인하고 있습니다…','Checking the association schedule…')}</p><button type="button" id="cal-refresh">${t('일정 새로고침','Refresh dates')}</button></div>
 <a class="calendar-source" href="https://www.busanminsok.or.kr/bbs/board.php?bo_table=schedule">${t('예술관 공식 행사표 보기','View the official venue calendar')}</a>
 </section>
 <script type="application/json" id="venue-dates">${JSON.stringify(venueDates).replace(/</g,'\\u003c')}</script>
 <h2 id="enquiry-fields">${t('문의 내용','Enquiry details')}</h2><div class="form-grid">
 ${field(t('문의 유형','Enquiry type'),`<select name="program">${categories.map(([key,name])=>`<option value="${key}">${escape(name)}</option>`).join('')}</select>`)}
 ${field(t('세부 공연·체험','Performance or activity'),`<select name="offer"><option value="">${t('선택하세요','Choose if known')}</option>${fees.map(row=>`<option value="${row.key}" data-group="${feeGroup(row.key)}" data-admission="${row.admission??''}" data-invitation="${row.invitation??''}">${escape(v(row.name))}</option>`).join('')}</select>`)}
 <p id="offer-price" class="full form-price" hidden></p>
 ${field(t('함께 둘러볼 코스','Local itinerary'),`<select name="route"><option value="">${t('선택 사항','Optional')}</option>${trails.map(([key,ko,en])=>`<option value="${key}">${escape(t(ko,en))}</option>`).join('')}</select>`,true)}
 ${field(t('기관·단체명','Organisation or group'),'<input name="organization" autocomplete="organization" maxlength="120">')}
 ${field(t('지역·장소','City or venue'),'<input name="place" maxlength="120">')}
 ${field(t('예상 인원','Estimated group size'),'<input name="attendees" maxlength="45">')}
 ${field(t('회신 이메일 (필수)','Reply email (required)'),'<input name="reply" type="email" autocomplete="email" maxlength="160" required>',true)}
 ${field(t('문의 내용 (필수)','Message (required)'),`<textarea name="details" rows="5" maxlength="650" required placeholder="${t('희망 종목, 인원이나 행사 목적을 적어주세요.','Tell us about your group and event.')}"></textarea>`,true)}</div>
 <label class="honey" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
 <p class="small">${t('회신 이메일·문의 내용은 답변과 일정 협의를 위해 90일간 보관합니다. 참가자 명단은 적지 않으셔도 됩니다.','Your email and enquiry are kept for 90 days for a reply and scheduling. Participant names are unnecessary.')}</p>
 <label class="consent"><input name="consent" type="checkbox" required>${t('문의 개인정보 수집·이용에 동의합니다 (필수).','I agree to the use of my information for this enquiry (required).')}</label>
 <a class="text-link" href="privacy.html">${t('개인정보 안내 보기','Read the privacy notice')}</a>
 <div class="actions"><button type="submit" class="button vermilion">${t('문의 접수하기','Send enquiry')}</button></div><div id="submit-result" class="form-status" role="status" tabindex="-1"></div></form></div>
 <aside class="note-panel visit-contact"><h3>${t('협회 사무국','Association office')}</h3><a href="${tel}">${t(phone,'+82 51 555 0092')}</a><a href="mailto:${email}">${email}</a>
 <p>${t('문의 접수 후 사무국과 일정·인원·편성을 확인합니다. 별도 시설의 예약은 해당 운영처에서 진행해 주세요.','The office will confirm dates, group size and format. Reserve other venues directly with their operators.')}</p>${button('fees.html',t('정찰가 확인','View fees'),'outline')}</aside></section>`;
}
