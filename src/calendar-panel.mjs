import { escape } from './layout.mjs';

export function calendarPanel(c,venueDates,owner='',sheet='') {
 const {t}=c,manage=Boolean(owner);
 return ` <section class="enquiry-calendar" id="calendar" data-mode="${manage?'admin':'inquire'}" aria-labelledby="calendar-title">
 <div class="calendar-intro"><h2 id="calendar-title">${manage?t('일정 관리 달력','Schedule management calendar'):t('공연·체험 일정 달력','Performance & workshop calendar')}</h2><p>${manage?t('날짜를 선택해 사무국 일정을 확인하세요. 변경 사항은 소유자 계정으로 저장할 수 있습니다.','Choose a day to check its status. Sign in as the owner to save changes.'):t('한국시간 기준입니다. 희망일을 선택하면 문의서에 담깁니다. 공연 시간과 예약 확정은 사무국에서 안내합니다.','Dates use Korea Standard Time. Choose a day to add it to your enquiry. The office will confirm the time and booking.')}</p></div>
 <div class="calendar-toolbar"><div class="calendar-month"><button type="button" id="cal-prev" aria-label="${t('이전 달','Previous month')}">‹</button><h3 id="cal-month" aria-live="polite"></h3><button type="button" id="cal-next" aria-label="${t('다음 달','Next month')}">›</button></div><button type="button" id="cal-soon" disabled>${t('가장 빠른 빈 날짜','First available date')}</button></div>
 <div class="calendar-week" aria-hidden="true">${(c.lang==='ko'?['일','월','화','수','목','금','토']:['Sun','Mon','Tue','Wed','Thu','Fri','Sat']).map(day=>'<span>'+day+'</span>').join('')}</div>
 <div class="calendar-grid" id="cal-days" role="group" aria-labelledby="cal-month"></div>
 <div class="calendar-key"><span data-key="open">${t('문의 가능','Available')}</span><span data-key="partial">${t('시간 협의','Check time')}</span><span data-key="closed">${t('마감','Closed')}</span></div>
 <div class="calendar-selection"><div><b>${manage?t('관리할 날짜','Date to manage'):t('선택한 희망일','Preferred date')}</b><output id="cal-selected" aria-live="polite">${manage?t('날짜 선택','Choose a date'):t('날짜 미정','Undecided')}</output></div>${manage?`<a class="button vermilion" id="cal-manage" data-owner="${escape(owner)}" href="${escape(owner)}" hidden>${t('선택한 날짜 관리','Manage selected date')}</a>`:''}<button type="button" id="cal-clear" disabled>${manage?t('선택 해제','Clear selection'):t('날짜 미정으로 변경','Leave date open')}</button></div>
 <input type="hidden" name="date">
 <div class="calendar-foot"><p id="cal-info" role="status">${t('협회 일정을 확인하고 있습니다…','Checking the association schedule…')}</p><button type="button" id="cal-refresh">${t('일정 새로고침','Refresh dates')}</button></div>
 ${manage?`<p class="calendar-sheet-access"><a href="${escape(sheet)}">${t('운영 시트에서 달력 열기','Open the calendar from the operating sheet')}</a><span>${t('시트 메뉴에서 홈페이지 관리 → 관리자 열기','In the sheet, choose 홈페이지 관리 → 관리자 열기.')}</span></p>`:''}
 <a class="calendar-source" href="https://www.busanminsok.or.kr/bbs/board.php?bo_table=schedule">${t('예술관 공식 행사표 보기','View the official venue calendar')}</a>
 </section>
 <script type="application/json" id="venue-dates">${JSON.stringify(venueDates).replace(/</g,'\\u003c')}</script>`;
}
